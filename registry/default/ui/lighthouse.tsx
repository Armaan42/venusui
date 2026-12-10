"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface LighthouseProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The foghorn. */
  sound?: boolean
  /** Whether the lamp starts lit. */
  defaultOn?: boolean
  /** Seconds for one full turn of the lamp. */
  period?: number
}

const LAMP = { x: 170, y: 100 }

// A fixed, seeded sky so the server and the browser draw the same stars.
const STARS = (() => {
  let seed = 7
  const next = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  return Array.from({ length: 46 }, () => ({ x: next() * 640, y: next() * 220, r: 0.5 + next() * 1.1, delay: next() * 4 }))
})()

const WAVES = (y: number, amp: number) => {
  let d = `M0 ${y}`
  for (let x = 0; x < 1440; x += 80) d += ` Q${x + 40} ${y - amp} ${x + 80} ${y}`
  return d
}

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
function foghorn() {
  const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextClass) return
  audio ??= new AudioContextClass()
  const ctx = audio
  const t = ctx.currentTime
  const filter = ctx.createBiquadFilter()
  filter.type = "lowpass"
  filter.frequency.setValueAtTime(380, t)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.22, t + 0.35)
  gain.gain.setValueAtTime(0.22, t + 1.5)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.4)
  filter.connect(gain).connect(ctx.destination)
  // Two reeds a fourth apart, slightly out of tune with each other.
  ;[92, 69, 92.6].forEach((freq) => {
    const osc = ctx.createOscillator()
    osc.type = "sawtooth"
    osc.frequency.setValueAtTime(freq * 0.96, t)
    osc.frequency.linearRampToValueAtTime(freq, t + 0.3)
    osc.connect(filter)
    osc.start(t)
    osc.stop(t + 2.5)
  })
}

/**
 * A lighthouse on a rock at night, its beam sweeping the sea. Turn the lamp on
 * and off or sound the foghorn. Anything you pass as children sits over the scene.
 */
function Lighthouse({ sound = true, defaultOn = true, period = 8, children, className, ...props }: LighthouseProps) {
  const reduce = useReducedMotion()
  const [lit, setLit] = React.useState(defaultOn)
  const [horn, setHorn] = React.useState(0)
  const [status, setStatus] = React.useState("")
  const id = `lh${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`
  const moving = !reduce

  const sweep = moving ? `lighthouse-sweep ${period}s linear infinite` : undefined

  return (
    <div data-slot="lighthouse" className={cn("flex w-full flex-col gap-3", className)} {...props}>
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#0b1430] sm:aspect-[16/9]">
        <svg
          viewBox="0 0 640 360"
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label={
            lit ? "A lighthouse on a rock at night, its beam sweeping across the sea" : "A lighthouse on a rock at night, its lamp dark"
          }
          className="absolute inset-0 block size-full"
        >
          <defs>
            <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#070d22" />
              <stop offset="0.6" stopColor="#16244b" />
              <stop offset="1" stopColor="#33467a" />
            </linearGradient>
            <linearGradient id={`${id}-sea`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#13254a" />
              <stop offset="1" stopColor="#060c1c" />
            </linearGradient>
            <linearGradient id={`${id}-beam`} x1="0" x2="1">
              <stop offset="0" stopColor="#fff1bf" stopOpacity="0.7" />
              <stop offset="1" stopColor="#fff1bf" stopOpacity="0" />
            </linearGradient>
            <radialGradient id={`${id}-glow`}>
              <stop offset="0" stopColor="#fff6d6" stopOpacity="1" />
              <stop offset="0.3" stopColor="#ffe08a" stopOpacity="0.6" />
              <stop offset="1" stopColor="#ffe08a" stopOpacity="0" />
            </radialGradient>
            <clipPath id={`${id}-tower`}>
              <polygon points="150,244 190,244 182,120 158,120" />
            </clipPath>
          </defs>

          <rect width={640} height={252} fill={`url(#${id}-sky)`} />
          {STARS.map((s, i) => (
            <circle
              key={i}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill="#ffffff"
              opacity={0.85}
              style={moving ? { animation: `lighthouse-twinkle 4s ease-in-out ${s.delay.toFixed(2)}s infinite` } : undefined}
            />
          ))}
          <circle cx={540} cy={68} r={44} fill="#f4efd9" opacity={0.08} />
          <circle cx={540} cy={68} r={22} fill="#f4efd9" />
          <circle cx={548} cy={62} r={20} fill="#16244b" opacity={0.18} />

          {/* Sea, with the moon's path on it. */}
          <rect y={250} width={640} height={110} fill={`url(#${id}-sea)`} />
          {[262, 276, 292, 310].map((y, i) => (
            <line
              key={y}
              x1={540 - 26 + i * 4}
              y1={y}
              x2={540 + 26 - i * 4}
              y2={y}
              stroke="#f4efd9"
              strokeOpacity={0.35 - i * 0.07}
              strokeWidth={2}
              strokeLinecap="round"
            />
          ))}

          {/* A small boat far out. */}
          <g style={moving ? { animation: "lighthouse-drift 40s ease-in-out infinite alternate" } : undefined}>
            <path d="M390 256 H422 L416 263 H396 Z" fill="#0a1226" />
            <line x1={405} y1={256} x2={405} y2={232} stroke="#0a1226" strokeWidth={1.5} />
            <path d="M406 234 L420 254 H406 Z" fill="#c9cfdc" opacity={0.8} />
            <circle cx={405} cy={231} r={1.4} fill="#ff6b5a" />
          </g>

          {/* Beam, then the flash as it points at you. */}
          {lit && (
            <>
              <g style={{ transformOrigin: `${LAMP.x}px ${LAMP.y}px`, animation: sweep }}>
                <polygon
                  points={`${LAMP.x},${LAMP.y - 5} 700,${LAMP.y - 70} 700,${LAMP.y + 70} ${LAMP.x},${LAMP.y + 5}`}
                  fill={`url(#${id}-beam)`}
                />
              </g>
              <circle
                cx={LAMP.x}
                cy={LAMP.y}
                r={46}
                fill={`url(#${id}-glow)`}
                opacity={moving ? 0 : 0.35}
                style={moving ? { animation: `lighthouse-flash ${period}s linear infinite` } : undefined}
              />
            </>
          )}

          {/* Rock. */}
          <path d="M40 264 Q76 230 128 236 Q160 222 206 234 Q258 238 292 264 Z" fill="#0e1528" />
          <path d="M96 246 Q120 236 146 240" stroke="#26314d" strokeWidth={2} fill="none" />

          {/* Tower: white with red bands. */}
          <g clipPath={`url(#${id}-tower)`}>
            <rect x={140} y={118} width={60} height={130} fill="#e9e6df" />
            {[136, 176, 216].map((y) => (
              <rect key={y} x={140} y={y} width={60} height={20} fill="#b8322c" />
            ))}
            <rect x={170} y={118} width={30} height={130} fill="#000000" opacity={0.22} />
          </g>
          <rect x={164} y={220} width={12} height={24} rx={6} fill="#1d2338" />
          <rect x={152} y={112} width={36} height={8} fill="#1d2338" />
          <rect x={160} y={88} width={20} height={24} fill={lit ? "#ffe9a8" : "#3b4256"} />
          <line x1={170} y1={88} x2={170} y2={112} stroke="#1d2338" strokeWidth={1.5} />
          <polygon points="156,88 184,88 170,72" fill="#b8322c" />
          <circle cx={170} cy={71} r={2} fill="#1d2338" />

          {/* Waves, in front of everything. */}
          <path
            d={WAVES(268, 4)}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.1}
            strokeWidth={1.5}
            style={moving ? { animation: "lighthouse-waves 9s linear infinite" } : undefined}
          />
          <path
            d={WAVES(300, 6)}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.08}
            strokeWidth={2}
            style={moving ? { animation: "lighthouse-waves 6s linear infinite reverse" } : undefined}
          />
          <path
            d={WAVES(336, 8)}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.06}
            strokeWidth={2.5}
            style={moving ? { animation: "lighthouse-waves 7.5s linear infinite" } : undefined}
          />

          {horn > 0 && moving && (
            <circle
              key={horn}
              cx={LAMP.x}
              cy={160}
              r={30}
              fill="none"
              stroke="#ffffff"
              strokeWidth={2}
              style={{ transformOrigin: `${LAMP.x}px 160px`, animation: "lighthouse-horn 1.8s ease-out forwards" }}
            />
          )}
        </svg>
        {children && (
          <div className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-black/60 via-black/15 to-transparent p-5 text-white sm:p-8">
            {children}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            const next = !lit
            setLit(next)
            setStatus(next ? "The lamp is lit." : "The lamp is dark.")
          }}
          className="inline-flex h-9 items-center rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {lit ? "Turn the lamp off" : "Light the lamp"}
        </button>
        <button
          type="button"
          onClick={() => {
            if (sound) foghorn()
            setHorn((h) => h + 1)
            setStatus("The foghorn sounds.")
          }}
          className="inline-flex h-9 items-center rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Sound the foghorn
        </button>
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}

export { Lighthouse }
export type { LighthouseProps }
