"use client"

import * as React from "react"
import { Mic, MicOff, Wind } from "lucide-react"

import { cn } from "@/lib/utils"

interface PinwheelProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Paper colours for the four blades. */
  colors?: [string, string, string, string]
  /** A soft whirr that rises with the speed. */
  sound?: boolean
}

const R = 78
const CX = 100
const CY = 96
const MAX_SPEED = 1600 // degrees per second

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

/**
 * A paper pinwheel on a stick. Flick it, press the puff button, or blow into the
 * microphone to spin it; it slows down on its own.
 */
function Pinwheel({ colors = ["#e4572e", "#f3a712", "#29a19c", "#3d5a98"], sound = true, className, ...props }: PinwheelProps) {
  const reduce = useReducedMotion()
  const head = React.useRef<SVGGElement>(null)
  const blur = React.useRef<HTMLDivElement>(null)
  const angle = React.useRef(0)
  const speed = React.useRef(0)
  const frame = React.useRef(0)
  const last = React.useRef(0)
  const drag = React.useRef<{ a: number; t: number; v: number } | null>(null)
  const mic = React.useRef<{ stream: MediaStream; ctx: AudioContext; analyser: AnalyserNode; data: Float32Array<ArrayBuffer> } | null>(null)
  const whirr = React.useRef<{ ctx: AudioContext; gain: GainNode; filter: BiquadFilterNode } | null>(null)
  const [listening, setListening] = React.useState(false)
  const [status, setStatus] = React.useState("")
  const [stepAngle, setStepAngle] = React.useState(0)
  const stickId = `pw${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`

  const paint = () => {
    head.current?.setAttribute("transform", `rotate(${angle.current} ${CX} ${CY})`)
    if (blur.current) blur.current.style.opacity = String(Math.min(0.55, Math.abs(speed.current) / MAX_SPEED))
    const w = whirr.current
    if (w) {
      const level = Math.min(1, Math.abs(speed.current) / MAX_SPEED)
      w.gain.gain.setTargetAtTime(level * 0.06, w.ctx.currentTime, 0.05)
      w.filter.frequency.setTargetAtTime(300 + level * 1500, w.ctx.currentTime, 0.05)
    }
  }

  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last.current) / 1000)
    last.current = now
    const m = mic.current
    if (m) {
      m.analyser.getFloatTimeDomainData(m.data)
      let sum = 0
      for (const v of m.data) sum += v * v
      const rms = Math.sqrt(sum / m.data.length)
      // Breath on a microphone is loud and low; ignore room noise.
      if (rms > 0.04) speed.current = Math.min(MAX_SPEED, speed.current + rms * 9000 * dt)
    }
    if (!drag.current) speed.current *= Math.exp(-dt * 0.7)
    angle.current += speed.current * dt
    paint()
    if (Math.abs(speed.current) > 2 || m || drag.current) frame.current = requestAnimationFrame(loop)
    else {
      frame.current = 0
      speed.current = 0
      paint()
    }
  }

  const wake = () => {
    if (frame.current) return
    last.current = performance.now()
    frame.current = requestAnimationFrame(loop)
  }

  const startWhirr = () => {
    if (!sound || whirr.current) return
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioContextClass) return
    const ctx = new AudioContextClass()
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const channel = buffer.getChannelData(0)
    for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1
    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    noise.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = "bandpass"
    filter.Q.value = 1.4
    const gain = ctx.createGain()
    gain.gain.value = 0
    noise.connect(filter).connect(gain).connect(ctx.destination)
    noise.start()
    whirr.current = { ctx, gain, filter }
  }

  React.useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      mic.current?.stream.getTracks().forEach((t) => t.stop())
      void mic.current?.ctx.close()
      void whirr.current?.ctx.close()
    },
    [],
  )

  const puff = () => {
    startWhirr()
    if (reduce) {
      setStepAngle((a) => a + 90)
      return
    }
    speed.current = Math.min(MAX_SPEED, speed.current + 620)
    wake()
  }

  const toggleMic = async () => {
    if (mic.current) {
      mic.current.stream.getTracks().forEach((t) => t.stop())
      void mic.current.ctx.close()
      mic.current = null
      setListening(false)
      setStatus("Stopped listening.")
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } })
      const ctx = new AudioContext()
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 1024
      ctx.createMediaStreamSource(stream).connect(analyser)
      mic.current = { stream, ctx, analyser, data: new Float32Array(analyser.fftSize) }
      startWhirr()
      setListening(true)
      setStatus("Listening. Blow towards your microphone.")
      wake()
    } catch (error) {
      const name = error instanceof DOMException ? error.name : ""
      setStatus(
        name === "NotAllowedError"
          ? "The microphone is blocked. Allow it in your browser to blow on the pinwheel."
          : "No microphone was found.",
      )
    }
  }

  const angleAt = (event: React.PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - (box.left + (box.width * CX) / 200)
    const y = event.clientY - (box.top + (box.height * CY) / 300)
    return (Math.atan2(y, x) * 180) / Math.PI
  }

  return (
    <div data-slot="pinwheel" className={cn("flex w-full max-w-56 flex-col items-center gap-4", className)} {...props}>
      <div
        className="relative w-full cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          startWhirr()
          drag.current = { a: angleAt(event), t: performance.now(), v: 0 }
          speed.current = 0
          wake()
        }}
        onPointerMove={(event) => {
          const d = drag.current
          if (!d) return
          const a = angleAt(event)
          const now = performance.now()
          const delta = ((a - d.a + 540) % 360) - 180
          const dt = Math.max(1, now - d.t) / 1000
          angle.current += delta
          d.v = d.v * 0.6 + (delta / dt) * 0.4
          d.a = a
          d.t = now
          if (reduce) paint()
        }}
        onPointerUp={() => {
          const d = drag.current
          drag.current = null
          if (d && !reduce) {
            speed.current = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, d.v))
            wake()
          }
        }}
        onPointerCancel={() => (drag.current = null)}
      >
        <svg viewBox="0 0 200 300" aria-hidden="true" className="block h-auto w-full overflow-visible">
          <defs>
            <linearGradient id={stickId} x1="0" x2="1">
              <stop offset="0" stopColor="#a8784a" />
              <stop offset="0.5" stopColor="#d9b07c" />
              <stop offset="1" stopColor="#8a5c33" />
            </linearGradient>
          </defs>
          <rect x={CX - 4} y={CY} width={8} height={300 - CY} rx={3} fill={`url(#${stickId})`} />
          <g
            ref={head}
            transform={`rotate(${reduce ? stepAngle : 0} ${CX} ${CY})`}
            style={reduce ? { transition: "transform 400ms ease-out" } : undefined}
          >
            {colors.map((color, k) => (
              <g key={k} transform={`rotate(${k * 90} ${CX} ${CY})`}>
                {/* The face of the blade, curling back towards the middle. */}
                <path
                  d={`M${CX} ${CY} L${CX - 5} ${CY - R} C${CX + R * 0.32} ${CY - R * 0.98} ${CX + R * 0.66} ${CY - R * 0.58} ${CX + R * 0.56} ${CY - R * 0.06} Z`}
                  fill={color}
                />
                {/* The folded-over flap, in shadow. */}
                <path
                  d={`M${CX} ${CY} L${CX + R * 0.56} ${CY - R * 0.06} Q${CX + R * 0.3} ${CY - R * 0.2} ${CX + R * 0.08} ${CY - R * 0.42} Z`}
                  fill={color}
                  style={{ filter: "brightness(0.72)" }}
                />
                <path d={`M${CX} ${CY} L${CX - 5} ${CY - R}`} stroke="rgb(255 255 255 / 0.35)" strokeWidth={0.8} />
              </g>
            ))}
          </g>
          <circle cx={CX} cy={CY} r={7} fill="#c9a24a" stroke="#7a5a1d" strokeWidth={1} />
          <circle cx={CX - 2} cy={CY - 2} r={2.2} fill="rgb(255 255 255 / 0.6)" />
        </svg>
        {/* A soft colour wash for speed blur. */}
        <div
          ref={blur}
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full opacity-0"
          style={{
            left: `${((CX - R) / 200) * 100}%`,
            top: `${((CY - R) / 300) * 100}%`,
            width: `${((2 * R) / 200) * 100}%`,
            aspectRatio: "1",
            background: `conic-gradient(${colors[0]}, ${colors[1]}, ${colors[2]}, ${colors[3]}, ${colors[0]})`,
            filter: "blur(6px)",
          }}
        />
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={puff}
          className="inline-flex h-9 items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Wind aria-hidden="true" className="size-4" />
          Puff
        </button>
        <button
          type="button"
          aria-pressed={listening}
          onClick={() => void toggleMic()}
          className="inline-flex h-9 items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-muted"
        >
          {listening ? <MicOff aria-hidden="true" className="size-4" /> : <Mic aria-hidden="true" className="size-4" />}
          {listening ? "Stop listening" : "Blow on it"}
        </button>
      </div>
      <p role="status" className="min-h-5 text-center text-sm text-muted-foreground">
        {status}
      </p>
    </div>
  )
}

export { Pinwheel }
export type { PinwheelProps }
