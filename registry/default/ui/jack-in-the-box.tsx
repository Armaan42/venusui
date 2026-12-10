"use client"

import * as React from "react"
import { RotateCw } from "lucide-react"

import { cn } from "@/lib/utils"

interface JackInTheBoxProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The music-box tune as the crank turns. */
  sound?: boolean
  /** Called when the jester springs out. */
  onPop?: () => void
}

// "Pop! Goes the Weasel", a traditional tune, one note for every eighth of a turn.
// The jester springs out on the "Pop".
const TUNE = [262, 262, 294, 294, 330, 392, 330, 262, 196, 262, 262, 294, 294, 330, 262, 196, 262, 262, 294, 294, 330, 392, 330, 262]
const POP = 440
const AFTER = [294, 349, 330, 262]
const STEP = 45 // degrees of crank per note
const CRANK = { x: 238, y: 236, arm: 24 }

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

let audio: AudioContext | null = null
function pluck(freq: number, at = 0) {
  const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextClass) return
  audio ??= new AudioContextClass()
  const ctx = audio
  const t = ctx.currentTime + at
  // A music-box tine: a bright fundamental and a faint high partial that dies first.
  ;[
    [freq * 2, 0.16, 1.2],
    [freq * 8.2, 0.03, 0.25],
  ].forEach(([f, level, length]) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(f, t)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(level, t + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + length + 0.05)
  })
}

/**
 * A painted tin box with a crank. Turn it (drag round the handle, or press the
 * button) and it plays its tune note by note until the jester springs out.
 */
function JackInTheBox({ sound = true, onPop, className, ...props }: JackInTheBoxProps) {
  const reduce = useReducedMotion()
  const [turned, setTurned] = React.useState(0)
  const [popped, setPopped] = React.useState(false)
  const [status, setStatus] = React.useState("")
  const drag = React.useRef<number | null>(null)
  const played = React.useRef(0)
  const total = React.useRef(0)
  const out = React.useRef(false)
  const id = `jb${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`

  const turn = (by: number) => {
    if (out.current || by <= 0) return
    const next = total.current + by
    total.current = next
    const notes = Math.min(TUNE.length + 1, Math.floor(next / STEP))
    for (let k = played.current; k < notes; k++) {
      if (k < TUNE.length) {
        if (sound) pluck(TUNE[k])
      } else {
        // Pop!
        if (sound) {
          pluck(POP)
          AFTER.forEach((f, i) => pluck(f, 0.22 + i * 0.2))
        }
        out.current = true
        setPopped(true)
        setStatus("Pop! Out he comes.")
        onPop?.()
      }
    }
    played.current = notes
    setTurned(next)
  }

  const reset = () => {
    setPopped(false)
    setTurned(0)
    played.current = 0
    total.current = 0
    out.current = false
    setStatus("Pushed back in. The lid is shut.")
  }

  const angleAt = (event: React.PointerEvent<SVGElement>) => {
    const svg = event.currentTarget.ownerSVGElement ?? (event.currentTarget as SVGSVGElement)
    const matrix = svg.getScreenCTM()
    if (!matrix) return 0
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    return (Math.atan2(p.y - CRANK.y, p.x - CRANK.x) * 180) / Math.PI
  }

  const progress = Math.min(1, turned / (STEP * (TUNE.length + 1)))
  const crankAngle = (turned % 360) * (Math.PI / 180)
  const knob = { x: CRANK.x + Math.cos(crankAngle) * CRANK.arm, y: CRANK.y + Math.sin(crankAngle) * CRANK.arm }
  const springy = reduce ? undefined : "transform 520ms cubic-bezier(0.3, 1.8, 0.5, 1)"

  return (
    <div data-slot="jack-in-the-box" className={cn("flex w-full max-w-72 flex-col items-center gap-3", className)} {...props}>
      <svg
        viewBox="0 0 300 340"
        role="img"
        aria-label={popped ? "The jester has sprung out of the box" : "A closed jack-in-the-box with a crank"}
        className="block h-auto w-full overflow-visible"
      >
        <defs>
          <pattern id={`${id}-paint`} width="30" height="30" patternUnits="userSpaceOnUse">
            <rect width="30" height="30" fill="#c8102e" />
            <path d="M15 4 L18 12 L26 12 L19.5 17 L22 25 L15 20 L8 25 L10.5 17 L4 12 L12 12 Z" fill="#f6c445" />
          </pattern>
          <linearGradient id={`${id}-side`} x1="0" x2="1">
            <stop offset="0" stopColor="#1d4f91" />
            <stop offset="1" stopColor="#13386a" />
          </linearGradient>
          <linearGradient id={`${id}-metal`} x1="0" x2="1">
            <stop offset="0" stopColor="#8d8d93" />
            <stop offset="0.5" stopColor="#e6e6ea" />
            <stop offset="1" stopColor="#77777d" />
          </linearGradient>
        </defs>

        <ellipse cx={160} cy={326} rx={110} ry={8} fill="rgb(0 0 0 / 0.18)" />

        {/* Right side of the box, with the crank. */}
        <polygon points="220,170 245,150 245,300 220,320" fill={`url(#${id}-side)`} />

        {/* The jester, behind the front of the box until he springs out. */}
        <g style={{ transform: popped ? "translateY(0)" : "translateY(118px)", transition: springy }}>
          <path
            d="M157 168 l-14 -8 l28 -8 l-28 -8 l28 -8 l-28 -8 l28 -8 l-28 -8 l14 -6"
            fill="none"
            stroke={`url(#${id}-metal)`}
            strokeWidth={4}
            strokeLinejoin="round"
          />
          <g style={{ transformOrigin: "157px 104px", animation: popped && !reduce ? "jack-wobble 1.6s ease-out 0.35s" : undefined }}>
            {/* Ruff collar. */}
            {[-18, -9, 0, 9, 18].map((dx) => (
              <circle key={dx} cx={157 + dx} cy={104} r={8} fill={dx % 18 ? "#f6c445" : "#ffffff"} stroke="#d9a520" strokeWidth={0.8} />
            ))}
            {/* Face. */}
            <circle cx={157} cy={80} r={22} fill="#f4d3b5" />
            <circle cx={146} cy={86} r={4.5} fill="#ef8f8f" opacity={0.7} />
            <circle cx={168} cy={86} r={4.5} fill="#ef8f8f" opacity={0.7} />
            <circle cx={149} cy={76} r={2.4} fill="#2a1a10" />
            <circle cx={165} cy={76} r={2.4} fill="#2a1a10" />
            <path d="M147 88 Q157 98 167 88" fill="none" stroke="#a3312d" strokeWidth={2.5} strokeLinecap="round" />
            <circle cx={157} cy={83} r={3.4} fill="#e0473b" />
            {/* Two-pointed hat with bells. */}
            <path d="M135 66 Q140 40 118 36 Q140 30 157 56 Q174 30 196 36 Q174 40 179 66 Z" fill="#1d4f91" />
            <path d="M157 56 Q166 42 196 36 Q174 40 179 66 Z" fill="#c8102e" />
            <circle cx={118} cy={36} r={4.5} fill="#f6c445" stroke="#b8860b" strokeWidth={0.8} />
            <circle cx={196} cy={36} r={4.5} fill="#f6c445" stroke="#b8860b" strokeWidth={0.8} />
            <rect x={134} y={62} width={46} height={7} rx={3.5} fill="#f6c445" />
          </g>
        </g>

        {/* Front of the box. */}
        <rect x={70} y={170} width={150} height={150} fill={`url(#${id}-paint)`} />
        <rect x={70} y={170} width={150} height={150} fill="none" stroke="#7a0a1c" strokeWidth={3} />
        <rect x={82} y={182} width={126} height={126} fill="none" stroke="#f6c445" strokeWidth={2} strokeDasharray="2 5" />

        {/* Lid, hinged at the back. */}
        <g
          style={{
            transformOrigin: "157px 150px",
            transform: popped ? "scaleY(-2.4) skewX(-8deg)" : "scaleY(1)",
            transition: reduce ? undefined : "transform 260ms ease-out",
          }}
        >
          <polygon points="70,170 220,170 245,150 95,150" fill="#1d4f91" stroke="#123461" strokeWidth={2} strokeLinejoin="round" />
          <circle cx={157} cy={160} r={4} fill="#f6c445" />
        </g>

        {/* Crank. */}
        <circle cx={CRANK.x} cy={CRANK.y} r={6} fill={`url(#${id}-metal)`} />
        <line x1={CRANK.x} y1={CRANK.y} x2={knob.x} y2={knob.y} stroke={`url(#${id}-metal)`} strokeWidth={5} strokeLinecap="round" />
        <circle cx={knob.x} cy={knob.y} r={7} fill="#c8102e" stroke="#7a0a1c" strokeWidth={1.5} />
        {/* A generous invisible handle for dragging round. */}
        <circle
          cx={CRANK.x}
          cy={CRANK.y}
          r={44}
          fill="transparent"
          className={cn("touch-none", popped ? "cursor-default" : "cursor-grab active:cursor-grabbing")}
          onPointerDown={(event) => {
            if (popped) return
            event.currentTarget.setPointerCapture(event.pointerId)
            drag.current = angleAt(event)
          }}
          onPointerMove={(event) => {
            if (drag.current === null) return
            const a = angleAt(event)
            const delta = ((a - drag.current + 540) % 360) - 180
            drag.current = a
            // The crank only winds one way.
            if (delta > 0) turn(delta)
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        />
      </svg>

      <div className="h-1 w-40 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="h-full rounded-full bg-[#c8102e] transition-[width] duration-150" style={{ width: `${progress * 100}%` }} />
      </div>
      {popped ? (
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-9 items-center rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Push him back in
        </button>
      ) : (
        <button
          type="button"
          onClick={() => turn(90)}
          className="inline-flex h-9 items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <RotateCw aria-hidden="true" className="size-4" />
          Turn the crank
        </button>
      )}
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}

export { JackInTheBox }
export type { JackInTheBoxProps }
