"use client"

import * as React from "react"
import { Clock } from "lucide-react"

import { cn } from "@/lib/utils"

interface TimePickerProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  /** "HH:mm" in 24-hour time, e.g. "14:30". */
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null) => void
  /** Visible label above the field. */
  label?: string
  hourCycle?: 12 | 24
  /** Minutes between times in the list. */
  step?: number
  /** Earliest and latest times in the list, "HH:mm". */
  min?: string
  max?: string
  /** The time zone the time is in (IANA, e.g. "Europe/Lisbon"). Defaults to the viewer's. */
  timeZone?: string
  /** Show the same moment in these zones, e.g. ["America/New_York", "Asia/Tokyo"]. */
  compareZones?: string[]
}

type Time = { h: number; m: number }
const parse = (s?: string | null): Time | null => {
  const m = s?.match(/^(\d{1,2}):(\d{2})$/)
  if (!m) return null
  const t = { h: +m[1], m: +m[2] }
  return t.h < 24 && t.m < 60 ? t : null
}
const fmt = (t: Time) => `${String(t.h).padStart(2, "0")}:${String(t.m).padStart(2, "0")}`
const minutes = (t: Time) => t.h * 60 + t.m
const pad = (n: number) => String(n).padStart(2, "0")
const display = (t: Time, cycle: 12 | 24) => (cycle === 24 ? fmt(t) : `${t.h % 12 || 12}:${pad(t.m)} ${t.h < 12 ? "AM" : "PM"}`)
const city = (zone: string) => zone.split("/").pop()!.replaceAll("_", " ")

/** Wall-clock parts of an instant in a zone. */
function partsIn(ms: number, zone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  }).formatToParts(ms)
  const get = (type: string) => +parts.find((p) => p.type === type)!.value
  return { y: get("year"), mo: get("month"), d: get("day"), h: get("hour") % 24, mi: get("minute") }
}

/** The same moment in other zones, for today's date in the source zone (so daylight saving is right). */
function convert(t: Time, from: string, to: string[]) {
  const today = partsIn(Date.now(), from)
  const wall = Date.UTC(today.y, today.mo - 1, today.d, t.h, t.m)
  const offset = (ms: number) => {
    const p = partsIn(ms, from)
    return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi) - ms
  }
  let instant = wall - offset(wall)
  instant = wall - offset(instant)
  return to.map((zone) => {
    const p = partsIn(instant, zone)
    const days = Math.round((Date.UTC(p.y, p.mo - 1, p.d) - Date.UTC(today.y, today.mo - 1, today.d)) / 86_400_000)
    return { zone, time: { h: p.h, m: p.mi }, days }
  })
}

function subscribeNothing() {
  return () => {}
}

/**
 * A time field you can type into or pick from. Each part (hour, minute,
 * AM/PM) is its own control: type digits, or use the arrow keys. The clock
 * button lists times at a set step. Optionally it shows the same moment in
 * other cities, using today's date so daylight saving is right.
 */
function TimePicker({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  label = "Time",
  hourCycle = 24,
  step = 15,
  min = "00:00",
  max = "23:59",
  timeZone,
  compareZones = [],
  className,
  ...props
}: TimePickerProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue)
  const value = parse(valueProp !== undefined ? valueProp : uncontrolled)
  const [open, setOpen] = React.useState(false)
  const [buffer, setBuffer] = React.useState("")
  const rootRef = React.useRef<HTMLDivElement>(null)
  const listRef = React.useRef<HTMLUListElement>(null)
  const segRefs = React.useRef<(HTMLSpanElement | null)[]>([])
  const id = React.useId()
  // The viewer's zone and "today" are only known in the browser.
  const zone = React.useSyncExternalStore(
    subscribeNothing,
    () => timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => null,
  )

  const commit = (t: Time | null) => {
    const s = t ? fmt(t) : null
    setUncontrolled(s)
    onValueChange?.(s)
  }

  const lo = parse(min) ?? { h: 0, m: 0 }
  const hi = parse(max) ?? { h: 23, m: 59 }
  const options: Time[] = []
  for (let x = minutes(lo); x <= minutes(hi); x += step) options.push({ h: Math.floor(x / 60), m: x % 60 })

  React.useEffect(() => {
    if (!open) return
    const list = listRef.current
    const target = list?.querySelector<HTMLElement>('[aria-selected="true"]') ?? list?.querySelector<HTMLElement>("[role=option]")
    target?.scrollIntoView({ block: "center" })
    target?.focus()
    const onDown = (event: PointerEvent) => !rootRef.current?.contains(event.target as Node) && setOpen(false)
    document.addEventListener("pointerdown", onDown)
    return () => document.removeEventListener("pointerdown", onDown)
  }, [open])

  const segments = hourCycle === 12 ? (["hour", "minute", "period"] as const) : (["hour", "minute"] as const)
  const focusSeg = (i: number) => segRefs.current[Math.max(0, Math.min(segments.length - 1, i))]?.focus()
  const base = value ?? { h: hourCycle === 12 ? 9 : 9, m: 0 }

  const onSegKey = (event: React.KeyboardEvent, i: number) => {
    const seg = segments[i]
    const t = { ...base }
    const bump = (by: number) => {
      if (seg === "hour") t.h = (t.h + by + 24) % 24
      else if (seg === "minute") t.m = (t.m + by + 60) % 60
      else t.h = (t.h + 12) % 24
      commit(t)
    }
    const keys: Record<string, () => void> = {
      ArrowUp: () => bump(1),
      ArrowDown: () => bump(-1),
      PageUp: () => bump(seg === "minute" ? 10 : 1),
      PageDown: () => bump(seg === "minute" ? -10 : -1),
      ArrowRight: () => focusSeg(i + 1),
      ArrowLeft: () => focusSeg(i - 1),
      Backspace: () => commit(null),
      Delete: () => commit(null),
    }
    if (event.key in keys) {
      event.preventDefault()
      setBuffer("")
      keys[event.key]()
      return
    }
    if (seg === "period" && /^[ap]$/i.test(event.key)) {
      event.preventDefault()
      const pm = event.key.toLowerCase() === "p"
      commit({ ...t, h: (t.h % 12) + (pm ? 12 : 0) })
      return
    }
    if (/^\d$/.test(event.key) && seg !== "period") {
      event.preventDefault()
      const typed = buffer + event.key
      const n = +typed
      if (seg === "minute") {
        if (typed.length === 1 && n <= 5) {
          setBuffer(typed)
          commit({ ...t, m: n })
        } else {
          setBuffer("")
          commit({ ...t, m: Math.min(59, typed.length === 1 ? n : n) })
          if (hourCycle === 12) focusSeg(i + 1)
        }
      } else {
        const limitFirst = hourCycle === 12 ? 1 : 2
        const toH = (h: number) => (hourCycle === 12 ? (h % 12) + (t.h >= 12 ? 12 : 0) : h)
        if (typed.length === 1 && n <= limitFirst) {
          setBuffer(typed)
          if (hourCycle === 12 ? n >= 1 : true) commit({ ...t, h: toH(n) })
        } else {
          const h = typed.length === 1 ? n : Math.min(n, hourCycle === 12 ? 12 : 23)
          setBuffer("")
          commit({ ...t, h: toH(h === 0 && hourCycle === 12 ? 12 : h) })
          focusSeg(i + 1)
        }
      }
    }
  }

  const segText = (seg: (typeof segments)[number]) => {
    if (!value) return seg === "period" ? "AM" : "--"
    if (seg === "hour") return hourCycle === 12 ? String(value.h % 12 || 12) : pad(value.h)
    if (seg === "minute") return pad(value.m)
    return value.h < 12 ? "AM" : "PM"
  }

  const equivalents =
    value && zone && compareZones.length
      ? convert(
          value,
          zone,
          compareZones.filter((z) => z !== zone),
        )
      : []

  return (
    <div ref={rootRef} data-slot="time-picker" className={cn("relative w-full max-w-xs text-start", className)} {...props}>
      <p id={`${id}-label`} className="mb-1.5 text-sm font-medium">
        {label}
      </p>
      <div
        role="group"
        aria-labelledby={`${id}-label`}
        className="flex h-10 items-center rounded-lg border bg-background pr-1 pl-3 text-sm shadow-xs focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50"
      >
        <div className="flex flex-1 items-center tabular-nums">
          {segments.map((seg, i) => (
            <React.Fragment key={seg}>
              {seg === "minute" ? <span className="px-0.5 text-muted-foreground">:</span> : null}
              {seg === "period" ? <span className="w-1.5" /> : null}
              <span
                ref={(el) => {
                  segRefs.current[i] = el
                }}
                role="spinbutton"
                tabIndex={0}
                aria-label={seg === "hour" ? "Hours" : seg === "minute" ? "Minutes" : "AM or PM"}
                aria-valuenow={
                  value
                    ? seg === "hour"
                      ? hourCycle === 12
                        ? value.h % 12 || 12
                        : value.h
                      : seg === "minute"
                        ? value.m
                        : value.h < 12
                          ? 0
                          : 1
                    : undefined
                }
                aria-valuemin={seg === "hour" ? (hourCycle === 12 ? 1 : 0) : 0}
                aria-valuemax={seg === "hour" ? (hourCycle === 12 ? 12 : 23) : seg === "minute" ? 59 : 1}
                aria-valuetext={value ? (seg === "period" ? segText(seg) : display(value, hourCycle)) : "Empty"}
                onKeyDown={(event) => onSegKey(event, i)}
                onBlur={() => setBuffer("")}
                className={cn(
                  "rounded px-1 py-0.5 outline-none focus:bg-primary focus:text-primary-foreground",
                  !value && "text-muted-foreground",
                )}
              >
                {segText(seg)}
              </span>
            </React.Fragment>
          ))}
        </div>
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label="Choose from a list"
          onClick={() => setOpen((o) => !o)}
          className="grid size-8 place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Clock aria-hidden="true" className="size-4" />
        </button>
      </div>

      {equivalents.length ? (
        <ul aria-label="The same time elsewhere" className="mt-2 space-y-0.5 text-xs text-muted-foreground">
          {equivalents.map((e) => (
            <li key={e.zone} className="flex justify-between gap-3">
              <span>{city(e.zone)}</span>
              <span className="text-foreground tabular-nums">
                {display(e.time, hourCycle)}
                {e.days ? <span className="ml-1 text-muted-foreground">({e.days > 0 ? "+" : "−"}1 day)</span> : null}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {open ? (
        <ul
          ref={listRef}
          role="listbox"
          aria-label={label}
          onKeyDown={(event) => {
            const items = [...(listRef.current?.querySelectorAll<HTMLElement>("[role=option]") ?? [])]
            const at = items.indexOf(document.activeElement as HTMLElement)
            const go = (i: number) => items[Math.max(0, Math.min(items.length - 1, i))]?.focus()
            const keys: Record<string, () => void> = {
              ArrowDown: () => go(at + 1),
              ArrowUp: () => go(at - 1),
              Home: () => go(0),
              End: () => go(items.length - 1),
              Escape: () => {
                setOpen(false)
                focusSeg(0)
              },
            }
            if (event.key in keys) {
              event.preventDefault()
              event.stopPropagation()
              keys[event.key]()
            }
          }}
          className="absolute top-[4.5rem] right-0 z-50 max-h-64 w-40 overflow-y-auto rounded-lg border bg-popover p-1 text-sm text-popover-foreground shadow-lg transition-[opacity,scale] duration-100 starting:scale-95 starting:opacity-0"
        >
          {options.map((t) => {
            const on = !!value && minutes(t) === minutes(value)
            return (
              <li
                key={fmt(t)}
                role="option"
                aria-selected={on}
                tabIndex={-1}
                onClick={() => {
                  commit(t)
                  setOpen(false)
                  focusSeg(0)
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault()
                    commit(t)
                    setOpen(false)
                    focusSeg(0)
                  }
                }}
                className={cn(
                  "cursor-pointer rounded-md px-2.5 py-1.5 tabular-nums outline-none hover:bg-muted focus:bg-muted",
                  on && "bg-primary/10 font-medium",
                )}
              >
                {display(t, hourCycle)}
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}

export { TimePicker }
export type { TimePickerProps }
