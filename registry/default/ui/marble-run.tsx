"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface MarbleRunProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The chimes as marbles pass the tubes. */
  sound?: boolean
  /** Marble colours, used in turn. */
  colors?: string[]
  /** Called each time a marble lands in the cup, with the new count. */
  onLand?: (count: number) => void
}

type Point = [number, number]

const R = 7
const GRAVITY = 900
const ROLL = 150
const MAX_LIVE = 6
const BELLS = [1047, 1319, 1568]
const TUBES = [
  { x: 272, top: 132, bottom: 162 },
  { x: 28, top: 212, bottom: 240 },
  { x: 272, top: 292, bottom: 322 },
]
const RAMPS: [Point, Point][] = [
  [
    [60, 92],
    [250, 128],
  ],
  [
    [270, 170],
    [50, 206],
  ],
  [
    [30, 250],
    [250, 286],
  ],
]
const DEFAULT_COLORS = ["#e0473b", "#257de0", "#f2a600", "#00a888", "#8e5bd8", "#ee7fac"]

const on = (ramp: [Point, Point], x: number) => {
  const [[x1, y1], [x2, y2]] = ramp
  return y1 + ((x - x1) * (y2 - y1)) / (x2 - x1) - R
}

const START: Point = [85, 26]
const LEGS: { from: Point; to: Point; fall: boolean; bell?: number }[] = [
  { from: START, to: [85, on(RAMPS[0], 85)], fall: true },
  { from: [85, on(RAMPS[0], 85)], to: [244, on(RAMPS[0], 244)], fall: false },
  { from: [244, on(RAMPS[0], 244)], to: [258, on(RAMPS[1], 258)], fall: true, bell: 0 },
  { from: [258, on(RAMPS[1], 258)], to: [56, on(RAMPS[1], 56)], fall: false },
  { from: [56, on(RAMPS[1], 56)], to: [42, on(RAMPS[2], 42)], fall: true, bell: 1 },
  { from: [42, on(RAMPS[2], 42)], to: [244, on(RAMPS[2], 244)], fall: false },
  { from: [244, on(RAMPS[2], 244)], to: [258, 372], fall: true, bell: 2 },
]
const PATH = LEGS.reduce<((typeof LEGS)[number] & { start: number; end: number })[]>((list, leg) => {
  const start = list.length ? list[list.length - 1].end : 0
  const duration = leg.fall
    ? Math.sqrt((2 * Math.max(1, leg.to[1] - leg.from[1])) / GRAVITY)
    : Math.hypot(leg.to[0] - leg.from[0], leg.to[1] - leg.from[1]) / ROLL
  list.push({ ...leg, start, end: start + duration })
  return list
}, [])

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

/** Read only from event handlers and effects. */
const clock = () => performance.now()

let audio: AudioContext | null = null
function tone(partials: [number, number, number][], at = 0) {
  const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextClass) return
  audio ??= new AudioContextClass()
  const ctx = audio
  const t = ctx.currentTime + at
  partials.forEach(([freq, level, length]) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.setValueAtTime(freq, t)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(level, t + 0.003)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + length + 0.05)
  })
}
// A tubular chime: the fundamental rings on, the inharmonic partials fade fast.
const chime = (freq: number, at = 0) =>
  tone(
    [
      [freq, 0.12, 1.6],
      [freq * 2.76, 0.04, 0.6],
      [freq * 5.4, 0.02, 0.25],
    ],
    at,
  )
const clink = () =>
  tone([
    [2400, 0.05, 0.12],
    [3900, 0.03, 0.08],
  ])

/**
 * A wooden marble run. Drop a marble in the funnel and it rolls down the
 * ramps, ringing a chime at every drop, and lands in the cup.
 */
function MarbleRun({ sound = true, colors = DEFAULT_COLORS, onLand, className, ...props }: MarbleRunProps) {
  const reduce = useReducedMotion()
  const [live, setLive] = React.useState<{ id: number; color: string }[]>([])
  const [count, setCount] = React.useState(0)
  const [ring, setRing] = React.useState([0, 0, 0])
  const [status, setStatus] = React.useState("")
  const flights = React.useRef(new Map<number, { t0: number; leg: number }>())
  const nodes = React.useRef(new Map<number, SVGGElement>())
  const landed = React.useRef(0)
  const nextId = React.useRef(0)
  const id = `mr${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`
  const active = live.length > 0

  const land = React.useCallback(() => {
    landed.current += 1
    const n = landed.current
    setCount(n)
    setStatus(`${n} ${n === 1 ? "marble" : "marbles"} in the cup.`)
    onLand?.(n)
  }, [onLand])

  React.useEffect(() => {
    if (!active) return
    let frame = 0
    const step = () => {
      const now = clock()
      flights.current.forEach((flight, key) => {
        const t = (now - flight.t0) / 1000
        let leg = flight.leg
        while (leg < PATH.length && t >= PATH[leg].end) {
          const bell = PATH[leg].bell
          if (bell !== undefined) {
            if (sound) chime(BELLS[bell])
            setRing((r) => r.map((v, j) => (j === bell ? v + 1 : v)))
          }
          leg++
        }
        flight.leg = leg
        if (leg >= PATH.length) {
          flights.current.delete(key)
          setLive((list) => list.filter((m) => m.id !== key))
          if (sound) clink()
          land()
          return
        }
        const p = PATH[leg]
        const local = (t - p.start) / (p.end - p.start)
        const x = p.from[0] + (p.to[0] - p.from[0]) * local
        // Falls speed up under gravity; rolls pick up a little speed down the slope.
        const ease = p.fall ? local * local : local * (0.7 + 0.3 * local)
        const y = p.from[1] + (p.to[1] - p.from[1]) * ease
        nodes.current.get(key)?.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`)
      })
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [active, sound, land])

  const drop = () => {
    const key = nextId.current++
    const color = colors[key % colors.length]
    if (reduce) {
      if (sound) BELLS.forEach((f, i) => chime(f, i * 0.18))
      land()
      return
    }
    if (flights.current.size >= MAX_LIVE) return
    flights.current.set(key, { t0: clock(), leg: 0 })
    setLive((list) => [...list, { id: key, color }])
  }

  const empty = () => {
    landed.current = 0
    setCount(0)
    setStatus("The cup is empty.")
  }

  const peeking = Math.min(count, 3)

  return (
    <div data-slot="marble-run" className={cn("flex w-full max-w-80 flex-col items-center gap-3", className)} {...props}>
      <svg
        viewBox="0 0 300 410"
        role="img"
        aria-label={`A wooden marble run with three ramps and three chimes. ${count} ${count === 1 ? "marble" : "marbles"} in the cup.`}
        className="block h-auto w-full"
      >
        <defs>
          <pattern id={`${id}-holes`} width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="10" cy="10" r="1.6" fill="#d8c6a4" />
          </pattern>
          <linearGradient id={`${id}-brass`} x1="0" x2="1">
            <stop offset="0" stopColor="#9c7a2c" />
            <stop offset="0.45" stopColor="#f3dc8a" />
            <stop offset="1" stopColor="#8a6a22" />
          </linearGradient>
          {colors.map((c, i) => (
            <radialGradient key={c + i} id={`${id}-m${i}`} cx="0.35" cy="0.3" r="0.75">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="0.25" stopColor={c} stopOpacity="0.95" />
              <stop offset="1" stopColor={c} />
            </radialGradient>
          ))}
        </defs>

        {/* Pegboard. */}
        <rect x={6} y={6} width={288} height={398} rx={14} fill="#efe3cc" />
        <rect x={6} y={6} width={288} height={398} rx={14} fill={`url(#${id}-holes)`} />
        <rect x={6} y={6} width={288} height={398} rx={14} fill="none" stroke="#c9b28a" strokeWidth={2} />

        {/* Ramps on their pegs. */}
        {RAMPS.map(([[x1, y1], [x2, y2]], i) => (
          <g key={i}>
            <line x1={x1} y1={y1 + 3} x2={x2} y2={y2 + 3} stroke="#7c4f2a" strokeWidth={7} strokeLinecap="round" />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#c48a52" strokeWidth={6} strokeLinecap="round" />
            {[0.15, 0.85].map((f) => (
              <circle key={f} cx={x1 + (x2 - x1) * f} cy={y1 + (y2 - y1) * f + 8} r={3.4} fill="#7c4f2a" />
            ))}
          </g>
        ))}

        {/* Chime tubes. */}
        {TUBES.map((tube, i) => (
          <g
            key={`${i}-${ring[i]}`}
            style={{
              transformOrigin: `${tube.x}px ${tube.top - 4}px`,
              animation: ring[i] && !reduce ? "marble-chime 700ms ease-out" : undefined,
            }}
          >
            <line x1={tube.x} y1={tube.top - 6} x2={tube.x} y2={tube.top} stroke="#7c4f2a" strokeWidth={1.4} />
            <rect x={tube.x - 3} y={tube.top} width={6} height={tube.bottom - tube.top} rx={3} fill={`url(#${id}-brass)`} />
          </g>
        ))}

        {/* Marbles in flight, behind the glass funnel and the cup. */}
        {live.map((m) => (
          <g
            key={m.id}
            ref={(node) => {
              if (node) nodes.current.set(m.id, node)
              else nodes.current.delete(m.id)
            }}
            transform={`translate(${START[0]} ${START[1]})`}
          >
            <circle r={R} fill={`url(#${id}-m${colors.indexOf(m.color)})`} />
          </g>
        ))}

        {/* Funnel. */}
        <path
          d="M44 14 H126 L93 50 V62 H77 V50 Z"
          fill="#a8d8ef"
          fillOpacity={0.55}
          stroke="#5f9fbf"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <path d="M54 18 L80 46" stroke="#ffffff" strokeOpacity={0.7} strokeWidth={2} strokeLinecap="round" />

        {/* Cup, with a few marbles peeking over the rim. */}
        {[
          [252, 338],
          [266, 336],
          [279, 339],
        ]
          .slice(0, peeking)
          .map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={R} fill={`url(#${id}-m${i % colors.length})`} />
          ))}
        <path d="M234 340 L241 396 H285 L292 340 Z" fill="#3a6ea5" stroke="#28507a" strokeWidth={2} strokeLinejoin="round" />
        <text
          x={263}
          y={375}
          textAnchor="middle"
          fontSize={16}
          fontWeight={600}
          fill="#ffffff"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {count}
        </text>
      </svg>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={drop}
          className="inline-flex h-9 items-center rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Drop a marble
        </button>
        {count > 0 && (
          <button
            type="button"
            onClick={empty}
            className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Tip out the cup
          </button>
        )}
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}

export { MarbleRun }
export type { MarbleRunProps }
