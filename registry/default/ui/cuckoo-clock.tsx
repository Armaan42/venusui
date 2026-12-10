"use client"

import * as React from "react"
import { Bird } from "lucide-react"

import { cn } from "@/lib/utils"

interface CuckooClockProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** IANA time zone. Defaults to the visitor's own. */
  timeZone?: string
  /** The bird's call. */
  sound?: boolean
  /** Call on the hour by itself, once for each hour. */
  chimeOnHour?: boolean
}

const NUMERALS = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"]
const DIAL = { x: 120, y: 190, r: 46 }

function subscribeMinute(onChange: () => void) {
  let timer = 0
  const tick = () => {
    onChange()
    timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 20)
  }
  timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 20)
  return () => window.clearTimeout(timer)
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
function call(at: number) {
  const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextClass) return
  audio ??= new AudioContextClass()
  const ctx = audio
  // "Cu-ckoo": a falling minor third, soft like a wooden whistle.
  ;[
    [784, 0],
    [659, 0.26],
  ].forEach(([freq, delay]) => {
    const t = ctx.currentTime + at + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(freq, t)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.22, t + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.3)
  })
}

/**
 * A carved Black Forest–style cuckoo clock with a swinging pendulum. On the hour
 * the doors open and the bird calls once for each hour; you can also call it.
 */
function CuckooClock({ timeZone, sound = true, chimeOnHour = true, className, ...props }: CuckooClockProps) {
  const reduce = useReducedMotion()
  const formatter = React.useMemo(
    () => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }),
    [timeZone],
  )
  const time = React.useSyncExternalStore(
    subscribeMinute,
    () => formatter.format(Date.now()),
    () => null,
  )
  const [calls, setCalls] = React.useState(0)
  const [out, setOut] = React.useState(false)
  const [status, setStatus] = React.useState("")
  const timers = React.useRef<number[]>([])
  const lastHour = React.useRef<string | null>(null)
  const id = `cc${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`

  const hours = time ? +time.slice(0, 2) : 10
  const minutes = time ? +time.slice(3, 5) : 10
  const count = hours % 12 || 12

  const cuckoo = React.useCallback(
    (times: number) => {
      timers.current.forEach(clearTimeout)
      timers.current = []
      setOut(true)
      setCalls(0)
      setStatus(`Cuckoo, ${times} ${times === 1 ? "time" : "times"}.`)
      for (let k = 0; k < times; k++) {
        timers.current.push(window.setTimeout(() => setCalls(k + 1), 500 + k * 900))
        if (sound) call(0.5 + k * 0.9)
      }
      timers.current.push(window.setTimeout(() => setOut(false), 700 + times * 900))
    },
    [sound],
  )

  // Call on the hour, but not just because the page opened at ten past.
  React.useEffect(() => {
    if (!time) return
    const hourMark = time.endsWith(":00") ? time : null
    if (chimeOnHour && hourMark && lastHour.current !== null && lastHour.current !== hourMark) cuckoo(count)
    lastHour.current = hourMark ?? ""
  }, [time, chimeOnHour, count, cuckoo])

  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const hourAngle = (hours % 12) * 30 + minutes * 0.5
  const minuteAngle = minutes * 6
  const spoken = time ? `${count}:${String(minutes).padStart(2, "0")}` : "the time"

  return (
    <div data-slot="cuckoo-clock" className={cn("flex w-full max-w-60 flex-col items-center gap-3", className)} {...props}>
      <svg viewBox="0 0 240 420" role="img" aria-label={`Cuckoo clock showing ${spoken}`} className="block h-auto w-full overflow-visible">
        <defs>
          <linearGradient id={`${id}-wood`} x1="0" x2="1">
            <stop offset="0" stopColor="#4a2a16" />
            <stop offset="0.5" stopColor="#6b3e21" />
            <stop offset="1" stopColor="#3f2312" />
          </linearGradient>
          <linearGradient id={`${id}-roof`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3a200f" />
            <stop offset="1" stopColor="#24130a" />
          </linearGradient>
          <radialGradient id={`${id}-face`} cx="0.4" cy="0.35" r="0.75">
            <stop offset="0" stopColor="#fbf3df" />
            <stop offset="1" stopColor="#e5d6b4" />
          </radialGradient>
          <linearGradient id={`${id}-brass`} x1="0" x2="1">
            <stop offset="0" stopColor="#8a6424" />
            <stop offset="0.5" stopColor="#e2c071" />
            <stop offset="1" stopColor="#7a5718" />
          </linearGradient>
          <clipPath id={`${id}-door`}>
            <rect x={104} y={104} width={32} height={34} rx={2} />
          </clipPath>
        </defs>

        {/* Chains and pine-cone weights. */}
        {[72, 168].map((x, k) => (
          <g key={x}>
            <line x1={x} y1={250} x2={x} y2={k ? 330 : 360} stroke="#b8975a" strokeWidth={2} strokeDasharray="3 2" />
            <g transform={`translate(${x} ${k ? 330 : 360})`}>
              <path d="M-9 0 Q-11 26 0 40 Q11 26 9 0 Z" fill="#3e2a14" />
              {[6, 14, 22, 30].map((y) => (
                <path key={y} d={`M-8 ${y} Q0 ${y + 5} 8 ${y}`} fill="none" stroke="#6b4a26" strokeWidth={2} />
              ))}
              <rect x={-6} y={-3} width={12} height={4} rx={1} fill="#c9a24a" />
            </g>
          </g>
        ))}

        {/* Pendulum. */}
        <g
          style={{ transformOrigin: "120px 246px", animation: reduce ? undefined : "cuckoo-swing 1s ease-in-out infinite alternate" }}
          transform={reduce ? undefined : "rotate(-9 120 246)"}
        >
          <rect x={118.5} y={246} width={3} height={104} fill={`url(#${id}-brass)`} />
          <path d="M120 344 C104 352 104 376 120 388 C136 376 136 352 120 344 Z" fill="#4a2a16" />
          <path d="M120 350 C110 356 110 374 120 382 C130 374 130 356 120 350 Z" fill={`url(#${id}-brass)`} opacity={0.9} />
        </g>

        {/* House. */}
        <rect x={48} y={88} width={144} height={166} rx={4} fill={`url(#${id}-wood)`} />
        <path d="M48 254 h144 l-10 14 h-124 Z" fill="#2c180b" />
        {/* Carved vines down the sides. */}
        {[58, 182].map((x) => (
          <g key={x} fill="none" stroke="#2f1a0c" strokeWidth={2.2} strokeLinecap="round">
            <path d={`M${x} 100 q8 14 0 28 q-8 14 0 28 q8 14 0 28 q-8 14 0 28 q8 14 0 28`} />
            {[114, 142, 170, 198, 226].map((y, k) => (
              <ellipse
                key={y}
                cx={x + (k % 2 ? -7 : 7)}
                cy={y}
                rx={4}
                ry={2.4}
                transform={`rotate(${k % 2 ? 30 : -30} ${x + (k % 2 ? -7 : 7)} ${y})`}
                fill="#2f1a0c"
              />
            ))}
          </g>
        ))}

        {/* Roof with carved leaves along the eaves. */}
        <path d="M24 98 L120 22 L216 98 L200 104 L120 42 L40 104 Z" fill={`url(#${id}-roof)`} />
        {Array.from({ length: 9 }, (_, k) => {
          const t = (k + 0.5) / 9
          return (
            <g key={k}>
              <path
                d={`M${32 + t * 88} ${101 - t * 69} q-6 10 -1 18 q5 -8 1 -18 Z`}
                fill="#2a160a"
                transform={`rotate(-38 ${32 + t * 88} ${101 - t * 69})`}
              />
              <path
                d={`M${208 - t * 88} ${101 - t * 69} q6 10 1 18 q-5 -8 -1 -18 Z`}
                fill="#2a160a"
                transform={`rotate(38 ${208 - t * 88} ${101 - t * 69})`}
              />
            </g>
          )
        })}
        {/* A carved bird on the ridge. */}
        <path d="M112 22 q8 -14 20 -6 q-4 2 -6 6 l10 2 l-10 3 q-4 6 -14 -5 Z" fill="#2a160a" />

        {/* Door, bird and doorway. */}
        <rect x={102} y={102} width={36} height={38} rx={3} fill="#1e1009" />
        <g clipPath={out ? undefined : `url(#${id}-door)`}>
          <g
            style={{
              transformOrigin: "120px 126px",
              transform: out ? `scale(1.15) translateY(${calls % 2 ? -3 : 0}px)` : "scale(0.55)",
              transition: reduce ? undefined : "transform 320ms cubic-bezier(0.34, 1.56, 0.64, 1)",
            }}
          >
            <ellipse cx={120} cy={130} rx={13} ry={9} fill="#8c5a2b" />
            <path d="M108 128 q8 -2 14 6 q-9 4 -14 -6 Z" fill="#5e3a19" />
            <circle cx={128} cy={119} r={7} fill="#8c5a2b" />
            <circle cx={130} cy={117.5} r={1.4} fill="#120a05" />
            <path d={calls % 2 ? "M134 118 l8 -3 l-7 4 l7 3 Z" : "M134 118 l8 1.5 l-8 1.5 Z"} fill="#e3a32b" />
            <path d="M107 130 l-7 -4 l2 7 Z" fill="#5e3a19" />
          </g>
        </g>
        {[0, 1].map((side) => (
          <rect
            key={side}
            x={side ? 120 : 104}
            y={104}
            width={16}
            height={34}
            rx={1.5}
            fill="#5a321a"
            stroke="#2b170a"
            strokeWidth={1}
            style={{
              transformOrigin: side ? "136px 121px" : "104px 121px",
              transform: out ? "scaleX(0.12)" : "scaleX(1)",
              transition: reduce ? undefined : "transform 260ms ease-out",
            }}
          />
        ))}

        {/* Dial. */}
        <circle cx={DIAL.x} cy={DIAL.y} r={DIAL.r + 5} fill="#2a160a" />
        <circle cx={DIAL.x} cy={DIAL.y} r={DIAL.r} fill={`url(#${id}-face)`} />
        {NUMERALS.map((numeral, k) => {
          const a = (k * 30 * Math.PI) / 180
          return (
            <text
              key={numeral}
              x={DIAL.x + Math.sin(a) * 36}
              y={DIAL.y - Math.cos(a) * 36}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={k % 3 ? 7.5 : 9}
              fill="#2b1a0c"
              className="font-serif"
            >
              {numeral}
            </text>
          )
        })}
        {/* Hands in carved bone, as on old clocks. */}
        <g transform={`rotate(${hourAngle} ${DIAL.x} ${DIAL.y})`}>
          <path
            d={`M${DIAL.x - 2} ${DIAL.y + 6} L${DIAL.x - 2.5} ${DIAL.y - 16} Q${DIAL.x - 7} ${DIAL.y - 22} ${DIAL.x} ${DIAL.y - 28} Q${DIAL.x + 7} ${DIAL.y - 22} ${DIAL.x + 2.5} ${DIAL.y - 16} L${DIAL.x + 2} ${DIAL.y + 6} Z`}
            fill="#efe4cc"
            stroke="#2b1a0c"
            strokeWidth={0.8}
          />
        </g>
        <g transform={`rotate(${minuteAngle} ${DIAL.x} ${DIAL.y})`}>
          <path
            d={`M${DIAL.x - 1.5} ${DIAL.y + 8} L${DIAL.x - 1.8} ${DIAL.y - 30} Q${DIAL.x - 5} ${DIAL.y - 34} ${DIAL.x} ${DIAL.y - 40} Q${DIAL.x + 5} ${DIAL.y - 34} ${DIAL.x + 1.8} ${DIAL.y - 30} L${DIAL.x + 1.5} ${DIAL.y + 8} Z`}
            fill="#efe4cc"
            stroke="#2b1a0c"
            strokeWidth={0.8}
          />
        </g>
        <circle cx={DIAL.x} cy={DIAL.y} r={3.2} fill={`url(#${id}-brass)`} />
      </svg>

      <button
        type="button"
        onClick={() => cuckoo(count)}
        disabled={out}
        className="inline-flex h-9 items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
      >
        <Bird aria-hidden="true" className="size-4" />
        Call the bird
      </button>
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}

export { CuckooClock }
export type { CuckooClockProps }
