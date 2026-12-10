"use client"

import * as React from "react"
import { RotateCcw, Send } from "lucide-react"

import { cn } from "@/lib/utils"

interface PaperPlaneProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Paper colour. */
  color?: string
  /** Called with the distance in metres after each flight. */
  onLand?: (metres: number) => void
}

type Pt = [number, number]
type Stage = { body: Pt[]; right: Pt[]; left: Pt[] }

// The sheet seen from above, centred on (0, 0), at each stage of folding. Every
// stage has the same points in the same order, so the folds can be tweened.
const STAGES: Stage[] = [
  {
    body: [
      [0, -80],
      [60, -80],
      [60, -80],
      [60, 80],
      [-60, 80],
      [-60, -80],
      [-60, -80],
    ],
    right: [
      [0, -80],
      [60, -80],
      [60, -20],
    ],
    left: [
      [0, -80],
      [-60, -80],
      [-60, -20],
    ],
  },
  {
    body: [
      [0, -80],
      [60, -20],
      [60, -20],
      [60, 80],
      [-60, 80],
      [-60, -20],
      [-60, -20],
    ],
    right: [
      [0, -80],
      [0, -20],
      [60, -20],
    ],
    left: [
      [0, -80],
      [0, -20],
      [-60, -20],
    ],
  },
  {
    body: [
      [0, -80],
      [30, 4],
      [60, 26],
      [60, 80],
      [-60, 80],
      [-60, 26],
      [-30, 4],
    ],
    right: [
      [0, -80],
      [0, 26],
      [30, 4],
    ],
    left: [
      [0, -80],
      [0, 26],
      [-30, 4],
    ],
  },
  {
    body: [
      [0, -84],
      [9, 20],
      [56, 74],
      [9, 64],
      [-9, 64],
      [-56, 74],
      [-9, 20],
    ],
    right: [
      [0, -84],
      [4, 58],
      [9, 20],
    ],
    left: [
      [0, -84],
      [-4, 58],
      [-9, 20],
    ],
  },
]
const FOLDS = ["Fold the corners in", "Fold the edges in", "Fold the wings down"]
const VW = 640
const VH = 300
const START: Pt = [120, 150]
const GROUND = 262
const PX_PER_M = 26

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
const mix = (a: Pt[], b: Pt[], t: number) => a.map(([x, y], i) => `${x + (b[i][0] - x) * t},${y + (b[i][1] - y) * t}`).join(" ")
const ease = (t: number) => 1 - (1 - t) ** 3

/**
 * A sheet of paper folded into a dart in three steps, then thrown across the
 * room. Flick the finished plane to the right, or press Throw.
 */
function PaperPlane({ color = "#f7f4ec", onLand, className, ...props }: PaperPlaneProps) {
  const reduce = useReducedMotion()
  const [stage, setStage] = React.useState(0)
  const [tween, setTween] = React.useState(1)
  const [flight, setFlight] = React.useState<{ x: number; y: number; a: number; scale: number } | null>(null)
  const [landed, setLanded] = React.useState<number | null>(null)
  const [best, setBest] = React.useState<number | null>(null)
  const [status, setStatus] = React.useState("")
  const throws = React.useRef(0)
  const frame = React.useRef(0)
  const flick = React.useRef<{ x: number; t: number; v: number } | null>(null)
  const id = `pp${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`

  React.useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const fold = () => {
    if (stage >= 3) return
    const next = stage + 1
    setStage(next)
    setStatus(next === 3 ? "Folded. Ready to throw." : `${FOLDS[stage]}: done.`)
    if (reduce) return
    setTween(0)
    const start = clock()
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 520)
      setTween(ease(t))
      if (t < 1) frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
  }

  const launch = (power: number) => {
    if (stage < 3 || (flight && landed === null)) return
    setLanded(null)
    throws.current += 1
    // A little variety from throw to throw, the same on every load.
    const wobble = ((throws.current * 7919) % 100) / 100
    const strength = Math.min(1, Math.max(0.35, power)) * (0.85 + wobble * 0.15)
    const distance = 160 + strength * 330
    const loop = strength > 0.8 && wobble > 0.55
    const metres = Math.round((distance / PX_PER_M) * 10) / 10
    const finish = () => {
      setLanded(metres)
      setBest((b) => (b === null || metres > b ? metres : b))
      setStatus(`It flew ${metres} metres.`)
      onLand?.(metres)
    }
    if (reduce) {
      setFlight({ x: START[0] + distance, y: GROUND - 8, a: 8, scale: 0.42 })
      finish()
      return
    }
    setStatus("Thrown.")
    const duration = 1500 + strength * 900
    const start = clock()
    const at = (t: number): Pt => {
      const x = START[0] + distance * (1 - (1 - t) ** 2)
      let y = START[1] - 70 * strength * Math.sin(Math.PI * Math.min(1, t * 1.15)) + (GROUND - 8 - START[1]) * t ** 3
      // A loop near the top of a strong throw.
      if (loop && t > 0.25 && t < 0.5) y -= 38 * Math.sin(((t - 0.25) / 0.25) * Math.PI)
      return [x, y]
    }
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const [x, y] = at(t)
      const [px, py] = at(Math.max(0, t - 0.01))
      let a = (Math.atan2(y - py, x - px) * 180) / Math.PI
      if (loop && t > 0.25 && t < 0.5) a -= ((t - 0.25) / 0.25) * 360
      setFlight({ x, y, a: t >= 1 ? 6 : a, scale: 0.42 })
      if (t < 1) frame.current = requestAnimationFrame(step)
      else finish()
    }
    frame.current = requestAnimationFrame(step)
  }

  const reset = () => {
    cancelAnimationFrame(frame.current)
    setStage(0)
    setTween(1)
    setFlight(null)
    setLanded(null)
    setStatus("A new sheet.")
  }

  const from = STAGES[Math.max(0, stage - 1)]
  const to = STAGES[stage]
  const t = stage === 0 ? 1 : tween
  const flapShade = stage === 0 ? 0 : stage === 1 ? t : 1

  // Resting, the folded plane turns to face the throw.
  const restAngle = stage === 3 ? 90 * t : 0
  const restScale = stage === 3 ? 1 - 0.58 * t : 1
  const pose = flight ?? { x: START[0], y: START[1], a: restAngle, scale: restScale }

  return (
    <div data-slot="paper-plane" className={cn("w-full max-w-3xl", className)} {...props}>
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-b from-[#cfe6f5] to-[#eef6fb]">
        <svg
          viewBox={`0 0 ${VW} ${VH}`}
          role="img"
          aria-label={
            landed !== null
              ? `The paper plane landed ${landed} metres away`
              : stage === 3
                ? "A folded paper plane, ready to throw"
                : `A sheet of paper, ${stage} of 3 folds made`
          }
          className="block h-auto w-full touch-none"
          onPointerDown={(event) => {
            if (stage < 3 || (flight && landed === null)) return
            event.currentTarget.setPointerCapture(event.pointerId)
            flick.current = { x: event.clientX, t: clock(), v: 0 }
          }}
          onPointerMove={(event) => {
            const f = flick.current
            if (!f) return
            const now = clock()
            f.v = f.v * 0.5 + ((event.clientX - f.x) / Math.max(1, now - f.t)) * 0.5
            f.x = event.clientX
            f.t = now
          }}
          onPointerUp={() => {
            const f = flick.current
            flick.current = null
            if (f && f.v > 0.3) launch(f.v / 2.2)
          }}
        >
          <defs>
            <linearGradient id={`${id}-grass`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#9cc47a" />
              <stop offset="1" stopColor="#6f9c55" />
            </linearGradient>
          </defs>
          {/* Clouds. */}
          {[
            [470, 60, 1],
            [300, 36, 0.7],
            [580, 120, 0.6],
          ].map(([x, y, s]) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${s})`} fill="white" opacity={0.85}>
              <ellipse cx={0} cy={0} rx={34} ry={14} />
              <ellipse cx={-22} cy={4} rx={20} ry={10} />
              <ellipse cx={24} cy={4} rx={22} ry={11} />
            </g>
          ))}
          <rect x={0} y={GROUND} width={VW} height={VH - GROUND} fill={`url(#${id}-grass)`} />
          {/* Distance marks every five metres. */}
          {Array.from({ length: Math.floor((VW - 24 - START[0]) / (5 * PX_PER_M)) }, (_, k) => {
            const x = START[0] + (k + 1) * 5 * PX_PER_M
            return (
              <g key={k}>
                <line x1={x} y1={GROUND} x2={x} y2={GROUND + 8} stroke="#4d7339" strokeWidth={2} />
                <text x={x} y={GROUND + 22} textAnchor="middle" fontSize={11} fill="#2f4a22">
                  {(k + 1) * 5} m
                </text>
              </g>
            )
          })}
          {landed !== null && (
            <line x1={pose.x} y1={GROUND - 2} x2={pose.x} y2={GROUND + 10} stroke="#b3261e" strokeWidth={2.5} strokeLinecap="round" />
          )}

          <g transform={`translate(${pose.x} ${pose.y}) rotate(${pose.a}) scale(${pose.scale})`}>
            <polygon points={mix(from.body, to.body, t)} fill={color} stroke="rgb(0 0 0 / 0.18)" strokeWidth={1.2} strokeLinejoin="round" />
            {stage >= 1 && (
              <>
                <polygon
                  points={mix(from.right, to.right, t)}
                  fill={color}
                  stroke="rgb(0 0 0 / 0.2)"
                  strokeWidth={1}
                  style={{ filter: `brightness(${1 - 0.08 * flapShade})` }}
                />
                <polygon
                  points={mix(from.left, to.left, t)}
                  fill={color}
                  stroke="rgb(0 0 0 / 0.2)"
                  strokeWidth={1}
                  style={{ filter: `brightness(${1 - 0.14 * flapShade})` }}
                />
              </>
            )}
            {/* The centre crease. */}
            <line
              x1={0}
              y1={-80}
              x2={0}
              y2={stage === 3 ? 64 : 80}
              stroke="rgb(0 0 0 / 0.16)"
              strokeWidth={1}
              strokeDasharray={stage ? undefined : "4 4"}
            />
          </g>
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {stage < 3 ? (
          <button
            type="button"
            onClick={fold}
            className="inline-flex h-9 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {FOLDS[stage]}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => launch(0.82)}
            disabled={!!flight && landed === null}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
          >
            <Send aria-hidden="true" className="size-4" />
            {landed !== null ? "Throw again" : "Throw"}
          </button>
        )}
        <button
          type="button"
          onClick={reset}
          disabled={stage === 0}
          className="inline-flex h-9 items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          New sheet
        </button>
        <p className="ml-auto text-sm tabular-nums">
          {landed !== null && <span className="font-medium">{landed} m</span>}
          {best !== null && <span className="text-muted-foreground"> · Best {best} m</span>}
        </p>
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}

export { PaperPlane }
export type { PaperPlaneProps }
