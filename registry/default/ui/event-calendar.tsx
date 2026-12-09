"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

interface CalendarEvent {
  id: string
  title: string
  /** "YYYY-MM-DD" for all day, or "YYYY-MM-DDTHH:mm". */
  start: string
  /** Same format as `start`. Events spanning several days show on each of them. */
  end?: string
  /** Any CSS colour for the event's dot and chip. */
  color?: string
}

interface EventCalendarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  events: CalendarEvent[]
  /** The month shown first, as "YYYY-MM". Defaults to the month of the first event. */
  defaultMonth?: string
  /** First day of the week: 1 for Monday, 0 for Sunday. */
  weekStart?: 0 | 1
  /** Chips shown in a day before "+N more". */
  maxPerDay?: number
  /** Called when a day is chosen, as "YYYY-MM-DD". */
  onSelectDate?: (date: string) => void
}

const DAY = 86_400_000
const toDay = (iso: string) => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / DAY)
const toIso = (day: number) => new Date(day * DAY).toISOString().slice(0, 10)
const monthTitle = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })
const weekdayShort = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" })
const longDay = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
const PALETTE = ["#257de0", "#f47230", "#00a888", "#d28e05", "#e24d8b", "#0aac23"]

const subscribeNothing = () => () => {}
const localToday = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
}

/**
 * A month of events. Days show their first few events and "+N more"; choosing a
 * day lists everything on it underneath. Arrow keys move between days, Page Up
 * and Page Down between months.
 */
function EventCalendar({ events, defaultMonth, weekStart = 1, maxPerDay = 3, onSelectDate, className, ...props }: EventCalendarProps) {
  const today = React.useSyncExternalStore(subscribeNothing, localToday, () => null)
  const [month, setMonth] = React.useState(() => defaultMonth ?? events[0]?.start.slice(0, 7) ?? "2026-01")
  const [selected, setSelected] = React.useState<number | null>(null)
  const [focusDay, setFocusDay] = React.useState<number | null>(null)
  const cells = React.useRef(new Map<number, HTMLButtonElement>())
  const shouldFocus = React.useRef(false)

  const year = +month.slice(0, 4)
  const m = +month.slice(5, 7) - 1
  const first = Math.round(Date.UTC(year, m, 1) / DAY)
  const last = Math.round(Date.UTC(year, m + 1, 0) / DAY)
  const dow = (day: number) => (day + 4) % 7 // 0 = Sunday
  const gridStart = first - ((dow(first) - weekStart + 7) % 7)
  const weeks = Math.ceil((last - gridStart + 1) / 7)
  const active =
    focusDay !== null && focusDay >= first && focusDay <= last
      ? focusDay
      : selected !== null && selected >= first && selected <= last
        ? selected
        : first

  // Events by day, sorted with all-day ones first, then by time.
  const byDay = React.useMemo(() => {
    const map = new Map<number, (CalendarEvent & { color: string; time: string | null })[]>()
    events.forEach((event, i) => {
      const s = toDay(event.start)
      const e = event.end ? Math.max(s, toDay(event.end)) : s
      const time =
        event.start.length > 10
          ? `${event.start.slice(11, 16)}${event.end && event.end.length > 10 && toDay(event.end) === s ? `–${event.end.slice(11, 16)}` : ""}`
          : null
      for (let d = s; d <= e; d++) {
        const list = map.get(d) ?? []
        list.push({ ...event, color: event.color ?? PALETTE[i % PALETTE.length], time: d === s ? time : null })
        map.set(d, list)
      }
    })
    for (const list of map.values()) list.sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""))
    return map
  }, [events])

  React.useEffect(() => {
    if (!shouldFocus.current) return
    shouldFocus.current = false
    cells.current.get(active)?.focus()
  })

  const moveTo = (day: number) => {
    const iso = toIso(day)
    if (iso.slice(0, 7) !== month) setMonth(iso.slice(0, 7))
    setFocusDay(day)
    shouldFocus.current = true
  }

  const choose = (day: number) => {
    setSelected(day)
    setFocusDay(day)
    onSelectDate?.(toIso(day))
  }

  const shiftMonth = (by: number) => {
    const d = new Date(Date.UTC(year, m + by, 1))
    setMonth(d.toISOString().slice(0, 7))
    setFocusDay(null)
  }

  const onKeyDown = (event: React.KeyboardEvent, day: number) => {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    let next: number | null = null
    if (event.key in moves) next = day + moves[event.key]
    else if (event.key === "Home") next = day - ((dow(day) - weekStart + 7) % 7)
    else if (event.key === "End") next = day + (6 - ((dow(day) - weekStart + 7) % 7))
    else if (event.key === "PageUp" || event.key === "PageDown") {
      const date = new Date(day * DAY)
      const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + (event.key === "PageUp" ? -1 : 1), 1))
      const lastOfTarget = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
      next = Math.round(Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), Math.min(date.getUTCDate(), lastOfTarget)) / DAY)
    }
    if (next === null) return
    event.preventDefault()
    moveTo(next)
  }

  const todayDay = today ? toDay(today) : null
  const selectedEvents = selected !== null ? (byDay.get(selected) ?? []) : []

  return (
    <div data-slot="event-calendar" className={cn("w-full rounded-xl border bg-card text-card-foreground", className)} {...props}>
      <div className="flex items-center gap-2 border-b p-3">
        <h2 className="flex-1 pl-1 font-semibold tracking-tight" aria-live="polite">
          {monthTitle.format(first * DAY)}
        </h2>
        {todayDay !== null && (
          <button
            type="button"
            onClick={() => {
              setMonth(toIso(todayDay).slice(0, 7))
              choose(todayDay)
            }}
            className="h-8 rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Today
          </button>
        )}
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => shiftMonth(-1)}
          className="inline-flex size-8 items-center justify-center rounded-md border bg-background outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => shiftMonth(1)}
          className="inline-flex size-8 items-center justify-center rounded-md border bg-background outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </button>
      </div>

      <table role="grid" aria-label={monthTitle.format(first * DAY)} className="w-full table-fixed border-collapse">
        <thead>
          <tr>
            {Array.from({ length: 7 }, (_, i) => {
              const day = gridStart + i
              return (
                <th
                  key={i}
                  scope="col"
                  abbr={longDay.format(day * DAY).split(" ")[0]}
                  className="py-2 text-xs font-medium text-muted-foreground"
                >
                  {weekdayShort.format(day * DAY)}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: weeks }, (_, w) => (
            <tr key={w}>
              {Array.from({ length: 7 }, (_, i) => {
                const day = gridStart + w * 7 + i
                const inMonth = day >= first && day <= last
                const list = byDay.get(day) ?? []
                const extra = list.length - maxPerDay
                const isToday = day === todayDay
                return (
                  <td
                    key={day}
                    onClick={() => inMonth && choose(day)}
                    className={cn(
                      "h-16 border-t border-r align-top last:border-r-0 sm:h-28",
                      inMonth ? "cursor-pointer" : "bg-muted/40",
                      selected === day && "bg-primary/5",
                    )}
                  >
                    {inMonth ? (
                      <div className="flex h-full flex-col gap-0.5 p-1">
                        <button
                          ref={(el) => {
                            if (el) cells.current.set(day, el)
                            else cells.current.delete(day)
                          }}
                          type="button"
                          tabIndex={day === active ? 0 : -1}
                          aria-pressed={selected === day}
                          aria-current={isToday ? "date" : undefined}
                          aria-label={`${longDay.format(day * DAY)}, ${list.length ? `${list.length} ${list.length === 1 ? "event" : "events"}` : "no events"}`}
                          onKeyDown={(event) => onKeyDown(event, day)}
                          onFocus={() => setFocusDay(day)}
                          onClick={(event) => {
                            event.stopPropagation()
                            choose(day)
                          }}
                          className={cn(
                            "inline-flex size-7 items-center justify-center self-start rounded-full text-xs tabular-nums outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                            isToday && "bg-primary font-semibold text-primary-foreground hover:bg-primary/90",
                            selected === day && !isToday && "bg-foreground font-semibold text-background hover:bg-foreground/90",
                          )}
                        >
                          {new Date(day * DAY).getUTCDate()}
                        </button>
                        <ul aria-hidden="true" className="hidden min-w-0 space-y-0.5 sm:block">
                          {list.slice(0, extra > 0 ? maxPerDay - 1 : maxPerDay).map((event) => (
                            <li
                              key={event.id}
                              className="flex min-w-0 items-center gap-1 rounded px-1 py-px text-[11px] leading-4"
                              style={{ background: `color-mix(in oklab, ${event.color} 14%, transparent)` }}
                            >
                              <span className="size-1.5 shrink-0 rounded-full" style={{ background: event.color }} />
                              <span className="truncate">
                                {event.time && <span className="text-foreground/70 tabular-nums">{event.time.slice(0, 5)} </span>}
                                {event.title}
                              </span>
                            </li>
                          ))}
                          {extra > 0 && <li className="px-1 text-[11px] font-medium text-muted-foreground">+{extra + 1} more</li>}
                        </ul>
                        {list.length > 0 && (
                          <span aria-hidden="true" className="flex gap-0.5 pl-1.5 sm:hidden">
                            {list.slice(0, 3).map((event) => (
                              <span key={event.id} className="size-1.5 rounded-full" style={{ background: event.color }} />
                            ))}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span aria-hidden="true" className="block p-2 text-xs text-muted-foreground tabular-nums">
                        {new Date(day * DAY).getUTCDate()}
                      </span>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <section aria-live="polite" className={cn(selected !== null && "border-t p-4")}>
        {selected !== null && (
          <>
            <h3 className="text-sm font-semibold">{longDay.format(selected * DAY)}</h3>
            {selectedEvents.length ? (
              <ul className="mt-3 space-y-2">
                {selectedEvents.map((event) => (
                  <li key={event.id} className="flex items-baseline gap-3 text-sm">
                    <span className="size-2 shrink-0 translate-y-[-1px] rounded-full" style={{ background: event.color }} />
                    <span className="w-24 shrink-0 text-muted-foreground tabular-nums">{event.time ?? "All day"}</span>
                    <span className="min-w-0">{event.title}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Nothing planned.</p>
            )}
          </>
        )}
      </section>
    </div>
  )
}

export { EventCalendar }
export type { CalendarEvent, EventCalendarProps }
