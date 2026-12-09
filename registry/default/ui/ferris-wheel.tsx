"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface FerrisWheelProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Number of cabins, 6 to 16. */
  cabins?: number
  /** Cabin colours, used in turn. */
  colors?: string[]
  /** Degrees a second when it turns by itself. */
  speed?: number
  /** Whether it starts turning. Reduced motion keeps it still until started. */
  defaultPlaying?: boolean
  /** A bell when the wheel starts. */
  sound?: boolean
}

const CX = 180
const CY = 170
const RADIUS = 130
const DEFAULT_COLORS = ["#e0473b", "#f2a600", "#00a888", "#257de0", "#8e5bd8", "#ee7fac"]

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
function bell() {
  const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextClass) return
  audio ??= new AudioContextClass()
  const ctx = audio
  ;[
    [1568, 0],
    [1319, 0.16],
  ].forEach(([freq, at]) => {
    const t = ctx.currentTime + at
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.setValueAtTime(freq, t)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.1, t + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 1.05)
  })
}

const rim = (deg: number, r = RADIUS): [number, number] => {
  const a = (deg * Math.PI) / 180
  return [CX + Math.cos(a) * r, CY + Math.sin(a) * r]
}

const topCabin = (angle: number, n: number) => {
  const step = 360 / n
  return ((Math.round(((((270 - angle) % 360) + 360) % 360) / step) % n) + n) % n
}

/**
 * A fairground wheel whose cabins hang level and swing as it speeds up and
 * slows down. It turns by itself; drag it round, or use the arrow keys.
 */
function FerrisWheel({
  cabins = 12,
  colors = DEFAULT_COLORS,
  speed = 9,
  defaultPlaying = true,
  sound = true,
  className,
  ...props
}: FerrisWheelProps) {
  const n = Math.min(16, Math.max(6, Math.round(cabins)))
  const reduce = useReducedMotion()
  const [choice, setChoice] = React.useState<boolean | null>(null)
  const playing = choice ?? (defaultPlaying && !reduce)
  const wheel = React.useRef<SVGGElement>(null)
  const slider = React.useRef<SVGSVGElement>(null)
  const nodes = React.useRef<(SVGGElement | null)[]>([])
  const physics = React.useRef({ angle: 0, vel: 0, smooth: 0, sway: 0, swayVel: 0, nudge: 0, top: -1 })
  const drag = React.useRef<{ angle: number; at: number } | null>(null)
  const id = `fw${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`
  const step = 360 / n

  React.useEffect(() => {
    let frame = 0
    let last = clock()
    const tick = () => {
      const now = clock()
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const p = physics.current
      if (dt > 0) {
        const prev = p.smooth
        if (!drag.current) {
          const target = playing ? speed : 0
          p.vel += (target - p.vel) * Math.min(1, dt * 0.7)
          const take = p.nudge * Math.min(1, dt * 7)
          p.nudge -= take
          p.angle += p.vel * dt + take
          p.smooth += (p.vel + take / dt - p.smooth) * Math.min(1, dt * 10)
        } else {
          p.smooth += (p.vel - p.smooth) * Math.min(1, dt * 10)
        }
        const accel = (p.smooth - prev) / dt
        // The cabins lag behind changes of speed, then settle on a damped spring.
        const target = reduce ? 0 : Math.max(-22, Math.min(22, -accel * 0.05))
        p.swayVel += ((target - p.sway) * 38 - p.swayVel * 2.6) * dt
        p.sway += p.swayVel * dt
        if (reduce) p.sway = 0
      }
      wheel.current?.setAttribute("transform", `rotate(${p.angle.toFixed(2)} ${CX} ${CY})`)
      nodes.current.forEach((node, i) => {
        if (!node) return
        const [x, y] = rim(p.angle + i * step)
        node.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${p.sway.toFixed(2)})`)
      })
      const top = topCabin(p.angle, n)
      if (top !== p.top && slider.current) {
        p.top = top
        const deg = Math.round(((p.angle % 360) + 360) % 360)
        slider.current.setAttribute("aria-valuenow", String(deg))
        slider.current.setAttribute("aria-valuetext", `Cabin ${top + 1} of ${n} at the top`)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, speed, reduce, n, step])

  const pointerAngle = (event: React.PointerEvent<SVGSVGElement>) => {
    const matrix = event.currentTarget.getScreenCTM()
    if (!matrix) return 0
    const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    return (Math.atan2(pt.y - CY, pt.x - CX) * 180) / Math.PI
  }

  const toggle = () => {
    const next = !playing
    if (next && sound) bell()
    setChoice(next)
  }

  const initialTop = topCabin(0, n)

  return (
    <div data-slot="ferris-wheel" className={cn("flex w-full max-w-96 flex-col items-center gap-3", className)} {...props}>
      <svg
        ref={slider}
        viewBox="0 0 360 372"
        role="slider"
        tabIndex={0}
        aria-label="Ferris wheel"
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={0}
        aria-valuetext={`Cabin ${initialTop + 1} of ${n} at the top`}
        className="block h-auto w-full touch-none rounded-xl outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50"
        onKeyDown={(event) => {
          const p = physics.current
          if (event.key === "ArrowRight" || event.key === "ArrowUp") p.nudge += step
          else if (event.key === "ArrowLeft" || event.key === "ArrowDown") p.nudge -= step
          else if (event.key === "PageUp") p.nudge += step * 3
          else if (event.key === "PageDown") p.nudge -= step * 3
          else if (event.key === "Home") p.nudge = -(((p.angle % 360) + 360) % 360)
          else return
          event.preventDefault()
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = { angle: pointerAngle(event), at: clock() }
          physics.current.nudge = 0
        }}
        onPointerMove={(event) => {
          const d = drag.current
          if (!d) return
          const a = pointerAngle(event)
          const now = clock()
          const delta = ((a - d.angle + 540) % 360) - 180
          const p = physics.current
          p.angle += delta
          if (now > d.at) p.vel = (delta / (now - d.at)) * 1000
          drag.current = { angle: a, at: now }
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <defs>
          <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="1" stopColor="#cfe6f5" stopOpacity="0.85" />
          </linearGradient>
        </defs>

        {/* Back legs. */}
        <g className="stroke-neutral-400 dark:stroke-neutral-600" strokeWidth={6} strokeLinecap="round">
          <line x1={CX} y1={CY} x2={112} y2={352} />
          <line x1={CX} y1={CY} x2={248} y2={352} />
        </g>

        {/* The wheel itself. */}
        <g ref={wheel} transform={`rotate(0 ${CX} ${CY})`}>
          <g className="stroke-neutral-400 dark:stroke-neutral-500" fill="none">
            <circle cx={CX} cy={CY} r={RADIUS} strokeWidth={4} />
            <circle cx={CX} cy={CY} r={RADIUS - 16} strokeWidth={2} />
            {Array.from({ length: n * 2 }, (_, i) => {
              const [x, y] = rim(i * (step / 2))
              return <line key={i} x1={CX} y1={CY} x2={x} y2={y} strokeWidth={1.4} />
            })}
            <polyline
              strokeWidth={1.2}
              points={Array.from({ length: n * 2 + 1 }, (_, i) => rim(i * (step / 2), i % 2 ? RADIUS : RADIUS - 16).join(",")).join(" ")}
            />
          </g>
          {Array.from({ length: n * 2 }, (_, i) => {
            const [x, y] = rim(i * (step / 2) + step / 4, RADIUS)
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={2.6}
                fill="#ffd66b"
                style={reduce ? undefined : { animation: `ferris-twinkle 1.6s ease-in-out ${i % 2 ? 0.8 : 0}s infinite` }}
              />
            )
          })}
        </g>

        {/* Front legs and the hub. */}
        <g className="stroke-neutral-500 dark:stroke-neutral-400" strokeWidth={6} strokeLinecap="round">
          <line x1={CX} y1={CY} x2={100} y2={356} />
          <line x1={CX} y1={CY} x2={260} y2={356} />
          <line x1={124} y1={300} x2={236} y2={300} strokeWidth={3} />
        </g>
        <circle cx={CX} cy={CY} r={11} className="fill-neutral-500 dark:fill-neutral-400" />
        <circle cx={CX} cy={CY} r={4} fill="#ffd66b" />

        {/* Cabins hang from the rim and stay level. */}
        {Array.from({ length: n }, (_, i) => {
          const [x, y] = rim(i * step)
          const color = colors[i % colors.length]
          return (
            <g
              key={i}
              ref={(node) => {
                nodes.current[i] = node
              }}
              transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
            >
              <line x1={0} y1={0} x2={0} y2={10} className="stroke-neutral-500 dark:stroke-neutral-400" strokeWidth={1.6} />
              <circle r={2.4} className="fill-neutral-500 dark:fill-neutral-400" />
              <path d="M-13 14 Q0 6 13 14 Z" fill={color} />
              <rect x={-12} y={14} width={24} height={20} rx={4} fill={color} />
              <rect x={-8} y={17} width={16} height={8} rx={2} fill={`url(#${id}-glass)`} />
            </g>
          )
        })}

        {/* Boarding platform. */}
        <rect x={136} y={352} width={88} height={8} rx={2} className="fill-neutral-400 dark:fill-neutral-600" />
        <line
          x1={40}
          y1={362}
          x2={320}
          y2={362}
          className="stroke-neutral-300 dark:stroke-neutral-700"
          strokeWidth={2}
          strokeLinecap="round"
        />
      </svg>

      <button
        type="button"
        onClick={toggle}
        className="inline-flex h-9 items-center rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {playing ? "Stop the wheel" : "Start the wheel"}
      </button>
    </div>
  )
}

export { FerrisWheel }
export type { FerrisWheelProps }
