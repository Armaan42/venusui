"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

type BarometerTrend = "rising" | "falling" | "steady"

interface BarometerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Air pressure in hPa (millibars). The scale runs from 950 to 1060. */
  value: number
  /** Units printed on the dial and in the readout. */
  unit?: "hPa" | "inHg"
  /** Which way the pressure is heading. Tapping the glass frees the needle that way. */
  trend?: BarometerTrend
  /** The brass set-hand, in hPa, when controlled. */
  reference?: number
  /** Where the set-hand starts, in hPa. Defaults to `value`. */
  defaultReference?: number
  onReferenceChange?: (reference: number) => void
  /** Names the instrument for screen readers. */
  label?: string
  /** A soft knock when the glass is tapped. */
  sound?: boolean
}

const MIN = 950
const MAX = 1060
const SWEEP = 270
const C = 150
const HG = 0.02953

const WORDS: { at: number; word: string }[] = [
  { at: 960, word: "Stormy" },
  { at: 980, word: "Rain" },
  { at: 1000, word: "Change" },
  { at: 1020, word: "Fair" },
  { at: 1045, word: "Very dry" },
]

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)")
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

function useReducedMotion() {
  return React.useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  )
}

const clamp = (v: number) => Math.min(MAX, Math.max(MIN, v))
/** Degrees clockwise from twelve o'clock. */
const angleOf = (hpa: number) => -SWEEP / 2 + ((clamp(hpa) - MIN) / (MAX - MIN)) * SWEEP
const point = (deg: number, r: number) => {
  const rad = (deg * Math.PI) / 180
  return [C + r * Math.sin(rad), C - r * Math.cos(rad)] as const
}

function forecast(hpa: number) {
  if (hpa < 970) return "Stormy"
  if (hpa < 990) return "Rain"
  if (hpa < 1010) return "Change"
  if (hpa < 1030) return "Fair"
  return "Very dry"
}

function format(hpa: number, unit: "hPa" | "inHg") {
  return unit === "inHg" ? `${(hpa * HG).toFixed(2)} inHg` : `${Math.round(hpa)} hPa`
}

function formatChange(delta: number, unit: "hPa" | "inHg") {
  const size = unit === "inHg" ? Math.abs(delta * HG).toFixed(2) : String(Math.round(Math.abs(delta) * 10) / 10)
  return `${size} ${unit}`
}

function knock() {
  const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextClass) return
  const ctx = new AudioContextClass()
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = "triangle"
  osc.frequency.setValueAtTime(420, now)
  osc.frequency.exponentialRampToValueAtTime(160, now + 0.08)
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.22, now + 0.005)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12)
  osc.connect(gain).connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.14)
  osc.onended = () => void ctx.close()
}

/**
 * A brass aneroid barometer. The steel needle reads the pressure; turn the brass
 * set-hand to mark it, then come back later and see how far it has moved.
 */
function Barometer({
  value,
  unit = "hPa",
  trend = "steady",
  reference,
  defaultReference,
  onReferenceChange,
  label = "Barometer",
  sound = true,
  className,
  ...props
}: BarometerProps) {
  const reduce = useReducedMotion()
  const id = `bar${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`
  const [ownReference, setOwnReference] = React.useState(() => Math.round(clamp(defaultReference ?? value)))
  const setHand = Math.round(clamp(reference ?? ownReference))
  // A real needle sticks a little behind the pressure until the glass is tapped.
  const [freedAt, setFreedAt] = React.useState<number | null>(null)
  const body = React.useRef<HTMLDivElement>(null)
  const [message, setMessage] = React.useState("")
  const dragging = React.useRef(false)

  const lag = trend === "rising" ? -1.6 : trend === "falling" ? 1.6 : 0
  const shown = freedAt === value ? value : value + lag

  const commit = (next: number) => {
    const v = Math.round(clamp(next))
    if (v === setHand) return
    if (reference === undefined) setOwnReference(v)
    onReferenceChange?.(v)
  }

  const tap = () => {
    if (sound) knock()
    if (!reduce)
      body.current?.animate(
        [{ transform: "none" }, { transform: "translate(1.5px, -1px)" }, { transform: "translate(-1px, 1px)" }, { transform: "none" }],
        { duration: 260, easing: "ease-out" },
      )
    const moved = value - shown
    setFreedAt(value)
    if (Math.abs(moved) < 0.05) setMessage(`The needle stayed at ${format(value, unit)}. Pressure is steady.`)
    else
      setMessage(
        `The needle moved ${moved > 0 ? "up" : "down"} ${formatChange(moved, unit)} to ${format(value, unit)}. Pressure is ${moved > 0 ? "rising" : "falling"}.`,
      )
  }

  const fromPointer = (event: React.PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const dx = event.clientX - (box.left + box.width / 2)
    const dy = event.clientY - (box.top + box.height / 2)
    let deg = (Math.atan2(dx, -dy) * 180) / Math.PI
    // The gap at the bottom of the dial snaps to the nearer end.
    if (Math.abs(deg) > SWEEP / 2) deg = deg > 0 ? SWEEP / 2 : -SWEEP / 2
    commit(MIN + ((deg + SWEEP / 2) / SWEEP) * (MAX - MIN))
  }

  const delta = value - setHand
  const since =
    Math.abs(delta) < 0.5
      ? "No change since you set it"
      : `${delta > 0 ? "Up" : "Down"} ${formatChange(delta, unit)} since you set it`

  const ticks: React.ReactNode[] = []
  for (let v = MIN; v <= MAX; v += 2) {
    const major = v % 10 === 0
    const [x1, y1] = point(angleOf(v), major ? 106 : 111)
    const [x2, y2] = point(angleOf(v), 118)
    ticks.push(<line key={v} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#2b2217" strokeWidth={major ? 1.6 : 0.8} strokeLinecap="round" />)
  }

  const numbers =
    unit === "inHg"
      ? [28.25, 28.75, 29.25, 29.75, 30.25, 30.75, 31.25].map((inch) => ({ at: inch / HG, text: inch.toFixed(2) }))
      : Array.from({ length: 12 }, (_, i) => ({ at: MIN + i * 10, text: String(MIN + i * 10) }))

  const needle = angleOf(shown)
  const hand = angleOf(setHand)

  return (
    <div data-slot="barometer" className={cn("w-full max-w-80", className)} {...props}>
      <div ref={body} className="relative aspect-square w-full">
        <svg viewBox="0 0 300 300" aria-hidden="true" className="size-full drop-shadow-[0_16px_22px_rgb(0_0_0/0.35)]">
          <defs>
            <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f3d68f" />
              <stop offset="0.35" stopColor="#b8893c" />
              <stop offset="0.6" stopColor="#e7c375" />
              <stop offset="1" stopColor="#7d5a20" />
            </linearGradient>
            <radialGradient id={`${id}-face`} cx="0.45" cy="0.4" r="0.7">
              <stop offset="0" stopColor="#fbf6ea" />
              <stop offset="1" stopColor="#e6dcc4" />
            </radialGradient>
            <radialGradient id={`${id}-glass`} cx="0.3" cy="0.22" r="0.6">
              <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
              <stop offset="0.45" stopColor="#fff" stopOpacity="0.06" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Bezel and face. */}
          <circle cx={C} cy={C} r="147" fill={`url(#${id}-brass)`} />
          <circle cx={C} cy={C} r="136" fill="#5e4318" />
          <circle cx={C} cy={C} r="133" fill={`url(#${id}-face)`} />
          <circle cx={C} cy={C} r="122" fill="none" stroke="#2b2217" strokeWidth="0.8" />

          {ticks}
          {numbers.map(({ at, text }) => {
            const [x, y] = point(angleOf(at), 94)
            return (
              <text
                key={text}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={unit === "inHg" ? 8.5 : 9.5}
                fill="#2b2217"
                className="font-serif tabular-nums"
              >
                {text}
              </text>
            )
          })}
          {WORDS.map(({ at, word }) => {
            const deg = angleOf(at)
            const [x, y] = point(deg, 70)
            return (
              <text
                key={word}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="11"
                fill="#5b2a1a"
                transform={`rotate(${deg} ${x} ${y})`}
                className="font-serif italic"
              >
                {word}
              </text>
            )
          })}
          <text x={C} y={C + 46} textAnchor="middle" fontSize="9" fill="#5e513d" className="font-serif tracking-[0.2em]">
            {unit === "inHg" ? "INCHES" : "HECTOPASCALS"}
          </text>

          {/* Steel needle. */}
          <g
            style={{ transform: `rotate(${needle}deg)`, transformOrigin: `${C}px ${C}px` }}
            className={cn(!reduce && "transition-transform duration-[900ms] ease-[cubic-bezier(.3,1.8,.5,1)]")}
          >
            <path d={`M${C} ${C + 30} L${C - 3} ${C} L${C - 0.8} ${C - 112} L${C + 0.8} ${C - 112} L${C + 3} ${C} Z`} fill="#252b35" />
            <circle cx={C} cy={C + 26} r="6" fill="none" stroke="#252b35" strokeWidth="2.4" />
          </g>

          {/* Glass. */}
          <circle cx={C} cy={C} r="133" fill={`url(#${id}-glass)`} />

          {/* Brass set-hand, on the glass. */}
          <g style={{ transform: `rotate(${hand}deg)`, transformOrigin: `${C}px ${C}px` }}>
            <path
              d={`M${C - 1.2} ${C} L${C - 1.2} ${C - 108} L${C} ${C - 121} L${C + 1.2} ${C - 108} L${C + 1.2} ${C} Z`}
              fill="#c99a45"
              stroke="#6e4f1d"
              strokeWidth="0.6"
            />
          </g>
          <circle cx={C} cy={C} r="11" fill={`url(#${id}-brass)`} stroke="#6e4f1d" strokeWidth="0.8" />
          <circle cx={C} cy={C} r="4" fill="#6e4f1d" />
        </svg>

        {/* Hit target for the set-hand. */}
        <div
          role="slider"
          tabIndex={0}
          aria-label={`${label} set-hand`}
          aria-valuemin={MIN}
          aria-valuemax={MAX}
          aria-valuenow={setHand}
          aria-valuetext={format(setHand, unit)}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            dragging.current = true
            fromPointer(event)
          }}
          onPointerMove={(event) => {
            if (dragging.current) fromPointer(event)
          }}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          onKeyDown={(event) => {
            const step: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }
            if (event.key === "Home") commit(MIN)
            else if (event.key === "End") commit(MAX)
            else if (event.key in step) commit(setHand + step[event.key])
            else return
            event.preventDefault()
          }}
          className="absolute inset-[3%] cursor-grab touch-none rounded-full outline-none focus-visible:ring-4 focus-visible:ring-ring/60 active:cursor-grabbing"
        />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium tabular-nums">
            {format(value, unit)} · {forecast(value)}
          </p>
          <p className="text-sm text-muted-foreground tabular-nums">{since}</p>
        </div>
        <button
          type="button"
          onClick={tap}
          className="inline-flex h-9 shrink-0 items-center rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          Tap the glass
        </button>
      </div>
      <p role="status" className="sr-only">
        {message}
      </p>
    </div>
  )
}

export { Barometer }
export type { BarometerProps, BarometerTrend }
