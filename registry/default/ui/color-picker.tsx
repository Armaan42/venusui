"use client"

import * as React from "react"
import { Check, Pipette } from "lucide-react"

import { cn } from "@/lib/utils"

export interface ColorSwatch {
  value: string
  /** Read out instead of the hex code, e.g. "Brand green". */
  label?: string
}

interface ColorPickerProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  /** A hex colour such as "#22a05a". */
  value?: string
  defaultValue?: string
  onValueChange?: (hex: string) => void
  /** Visible label above the field. */
  label?: string
  swatches?: (string | ColorSwatch)[]
  /** Show the panel on the page instead of in a pop-up. */
  inline?: boolean
}

type Hsv = { h: number; s: number; v: number }

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))

function parseHex(text: string): string | null {
  const m = text.trim().replace(/^#/, "").toLowerCase()
  if (/^[0-9a-f]{3}$/.test(m)) return "#" + [...m].map((c) => c + c).join("")
  if (/^[0-9a-f]{6}$/.test(m)) return "#" + m
  return null
}
const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const hexOf = (rgb: number[]) =>
  "#" +
  rgb
    .map((c) =>
      Math.round(clamp(c, 0, 255))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")

function toHsv(hex: string): Hsv {
  const [r, g, b] = rgbOf(hex).map((c) => c / 255)
  const max = Math.max(r, g, b)
  const d = max - Math.min(r, g, b)
  const h = d === 0 ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return { h: (h * 60 + 360) % 360, s: max === 0 ? 0 : d / max, v: max }
}

function toHex({ h, s, v }: Hsv) {
  const f = (n: number) => {
    const k = (n + h / 60) % 6
    return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255
  }
  return hexOf([f(5), f(3), f(1)])
}

/** WCAG contrast ratio between two hex colours. */
function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const [r, g, bl] = rgbOf(hex).map((c) => {
      const s = c / 255
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

const DEFAULT_SWATCHES = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#14b8a6",
  "#3b82f6",
  "#6366f1",
  "#a855f7",
  "#ec4899",
  "#737373",
  "#0a0a0a",
  "#ffffff",
]

interface EyeDropperResult {
  sRGBHex: string
}
type EyeDropperCtor = new () => { open: () => Promise<EyeDropperResult> }

function subscribeNothing() {
  return () => {}
}

/**
 * A colour picker: drag in the colour area and along the hue bar, type a hex
 * code, choose a swatch, or pick a colour from anywhere on screen where the
 * browser allows it. It also says whether white or black text reads better on
 * the colour. Every part works with the keyboard.
 */
function ColorPicker({
  value: valueProp,
  defaultValue = "#22a05a",
  onValueChange,
  label = "Colour",
  swatches = DEFAULT_SWATCHES,
  inline = false,
  className,
  ...props
}: ColorPickerProps) {
  const [uncontrolled, setUncontrolled] = React.useState(parseHex(defaultValue) ?? "#000000")
  const value = parseHex(valueProp ?? "") ?? uncontrolled
  // Hue and saturation are kept separately, so dragging to grey or black doesn't lose them.
  const [hsv, setHsv] = React.useState<Hsv>(() => toHsv(value))
  const [shownFor, setShownFor] = React.useState(value)
  const [draft, setDraft] = React.useState<string | null>(null)
  const [open, setOpen] = React.useState(false)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const id = React.useId()
  const canPick = React.useSyncExternalStore(
    subscribeNothing,
    () => "EyeDropper" in window,
    () => false,
  )

  // When the value changes from outside, follow it.
  if (value !== shownFor) {
    setShownFor(value)
    if (toHex(hsv) !== value) setHsv(toHsv(value))
  }

  const commit = (next: Hsv) => {
    setHsv(next)
    const hex = toHex(next)
    setShownFor(hex)
    setUncontrolled(hex)
    onValueChange?.(hex)
  }
  const setHex = (hex: string) => commit(toHsv(hex))

  React.useEffect(() => {
    if (!open) return
    const onDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", onDown)
    return () => document.removeEventListener("pointerdown", onDown)
  }, [open])

  const fromArea = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    commit({ ...hsv, s: clamp((event.clientX - box.left) / box.width, 0, 1), v: clamp(1 - (event.clientY - box.top) / box.height, 0, 1) })
  }
  const fromHue = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    commit({ ...hsv, h: clamp(((event.clientX - box.left) / box.width) * 360, 0, 359.9) })
  }
  const drag = (handler: (event: React.PointerEvent<HTMLDivElement>) => void) => ({
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return
      event.currentTarget.setPointerCapture(event.pointerId)
      event.currentTarget.focus({ preventScroll: true })
      handler(event)
    },
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => event.currentTarget.hasPointerCapture(event.pointerId) && handler(event),
  })

  const white = contrast(value, "#ffffff")
  const black = contrast(value, "#000000")
  const best = white >= black ? { name: "White", ratio: white, ink: "#ffffff" } : { name: "Black", ratio: black, ink: "#000000" }
  const pct = (x: number) => Math.round(x * 100)

  const panel = (
    <div className={cn("w-[17rem] space-y-3 p-3", inline && "rounded-xl border bg-card text-card-foreground")}>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Saturation and brightness"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct(hsv.s)}
        aria-valuetext={`Saturation ${pct(hsv.s)}%, brightness ${pct(hsv.v)}%`}
        {...drag(fromArea)}
        onKeyDown={(event) => {
          const step = event.shiftKey ? 0.1 : 0.01
          const moves: Record<string, Partial<Hsv>> = {
            ArrowRight: { s: clamp(hsv.s + step, 0, 1) },
            ArrowLeft: { s: clamp(hsv.s - step, 0, 1) },
            ArrowUp: { v: clamp(hsv.v + step, 0, 1) },
            ArrowDown: { v: clamp(hsv.v - step, 0, 1) },
          }
          if (event.key in moves) {
            event.preventDefault()
            commit({ ...hsv, ...moves[event.key] })
          }
        }}
        style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsv.h} 100% 50%))` }}
        className="relative h-40 cursor-crosshair touch-none rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute size-4 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,.3),0_2px_4px_rgba(0,0,0,.3)]"
          style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: value }}
        />
      </div>

      <div
        role="slider"
        tabIndex={0}
        aria-label="Hue"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(hsv.h)}
        aria-valuetext={`Hue ${Math.round(hsv.h)} degrees`}
        {...drag(fromHue)}
        onKeyDown={(event) => {
          const step = event.shiftKey ? 15 : 1
          const keys: Record<string, number> = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step }
          if (event.key in keys) {
            event.preventDefault()
            commit({ ...hsv, h: (hsv.h + keys[event.key] + 360) % 360 })
          } else if (event.key === "Home" || event.key === "End") {
            event.preventDefault()
            commit({ ...hsv, h: event.key === "Home" ? 0 : 359.9 })
          }
        }}
        style={{ background: "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)" }}
        className="relative h-3 cursor-pointer touch-none rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 size-4 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,.3),0_2px_4px_rgba(0,0,0,.3)]"
          style={{ left: `${(hsv.h / 360) * 100}%`, background: `hsl(${hsv.h} 100% 50%)` }}
        />
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor={`${id}-hex`} className="sr-only">
          Hex code
        </label>
        <span aria-hidden="true" className="size-9 shrink-0 rounded-md border" style={{ background: value }} />
        <input
          id={`${id}-hex`}
          value={draft ?? value.toUpperCase()}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={draft !== null && !parseHex(draft)}
          onChange={(event) => {
            setDraft(event.target.value)
            const hex = parseHex(event.target.value)
            if (hex && event.target.value.replace("#", "").length === 6) setHex(hex)
          }}
          onBlur={() => {
            const hex = parseHex(draft ?? "")
            if (hex) setHex(hex)
            setDraft(null)
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") (event.target as HTMLInputElement).blur()
          }}
          className="h-9 min-w-0 flex-1 rounded-md border bg-background px-2.5 font-mono text-sm uppercase outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-red-500"
        />
        {canPick ? (
          <button
            type="button"
            aria-label="Pick a colour from the screen"
            onClick={async () => {
              try {
                const picked = await new (window as unknown as { EyeDropper: EyeDropperCtor }).EyeDropper().open()
                const hex = parseHex(picked.sRGBHex)
                if (hex) setHex(hex)
              } catch {
                // Cancelled with Escape.
              }
            }}
            className="grid size-9 shrink-0 place-items-center rounded-md border outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Pipette aria-hidden="true" className="size-4" />
          </button>
        ) : null}
      </div>

      {swatches.length ? (
        <div role="group" aria-label="Swatches" className="grid grid-cols-6 gap-1.5">
          {swatches.map((swatch) => {
            const s = typeof swatch === "string" ? { value: swatch } : swatch
            const hex = parseHex(s.value) ?? "#000000"
            const on = hex === value
            return (
              <button
                key={hex}
                type="button"
                aria-label={s.label ?? hex.toUpperCase()}
                aria-pressed={on}
                onClick={() => setHex(hex)}
                className="relative grid aspect-square place-items-center rounded-md border outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                style={{ background: hex }}
              >
                {on ? (
                  <Check
                    aria-hidden="true"
                    className="size-3.5"
                    style={{ color: contrast(hex, "#fff") >= contrast(hex, "#000") ? "#fff" : "#000" }}
                  />
                ) : null}
              </button>
            )
          })}
        </div>
      ) : null}

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="rounded px-1.5 py-0.5 text-[13px] font-semibold" style={{ background: value, color: best.ink }} aria-hidden="true">
          Aa
        </span>
        <span>
          {best.name} text: {best.ratio.toFixed(1)}:1
          {best.ratio >= 4.5 ? ", passes for body text" : best.ratio >= 3 ? ", large text only" : ", too low for text"}
        </span>
      </p>
    </div>
  )

  if (inline)
    return (
      <div className={cn("text-start", className)} role="group" aria-label={label} {...props}>
        {panel}
      </div>
    )

  return (
    <div ref={rootRef} data-slot="color-picker" className={cn("relative w-full max-w-xs text-start", className)} {...props}>
      <p id={`${id}-label`} className="mb-1.5 text-sm font-medium">
        {label}
      </p>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 w-full items-center gap-2.5 rounded-lg border bg-background px-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span aria-hidden="true" className="size-6 rounded border" style={{ background: value }} />
        <span id={`${id}-value`} className="font-mono uppercase">
          {value}
        </span>
      </button>
      {open ? (
        <div
          role="dialog"
          aria-label={`Choose ${label.toLowerCase()}`}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation()
              setOpen(false)
              triggerRef.current?.focus()
            }
          }}
          className="absolute top-full left-0 z-50 mt-2 rounded-xl border bg-popover text-popover-foreground shadow-xl transition-[opacity,scale] duration-150 starting:scale-95 starting:opacity-0 motion-reduce:transition-none"
        >
          {panel}
        </div>
      ) : null}
    </div>
  )
}

export { ColorPicker }
export type { ColorPickerProps }
