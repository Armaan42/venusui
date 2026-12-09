"use client"

import * as React from "react"
import { RotateCcw } from "lucide-react"

import { cn } from "@/lib/utils"

interface DominoRunProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** How many dominoes stand in the row. */
  count?: number
  /** A soft click as each domino hits the next. */
  sound?: boolean
  /** Called once the last domino is down. */
  onComplete?: () => void
}

// Sizes in SVG units: a domino is twice as tall as it is wide.
const W = 22
const H = 44
const D = 34
const PAD = 14
const STAGGER = 105
const FALL = 300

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
 * Where each domino comes to rest: the last lies flat, and every other one
 * leans until its top corner meets the domino in front of it. Angles are in
 * degrees, clockwise, about the bottom-right corner.
 */
function restingAngles(count: number) {
  const angles = Array<number>(count).fill(90)
  // Rotate (x, y) clockwise by `deg`, with y pointing up.
  const rotate = (x: number, y: number, deg: number) => {
    const r = (deg * Math.PI) / 180
    return [x * Math.cos(r) + y * Math.sin(r), -x * Math.sin(r) + y * Math.cos(r)]
  }
  const inside = (px: number, py: number, quad: number[][]) =>
    quad.every((a, i) => {
      const b = quad[(i + 1) % quad.length]
      return (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]) <= 0
    })
  for (let k = count - 2; k >= 0; k--) {
    // The next domino's outline, relative to this one's pivot.
    const next = [
      [0, 0],
      [0, H],
      [-W, H],
      [-W, 0],
    ].map(([x, y]) => {
      const [rx, ry] = rotate(x, y, angles[k + 1])
      return [rx + D, ry]
    })
    for (let deg = 0; deg <= 90; deg += 0.25) {
      const [tx, ty] = rotate(0, H, deg)
      if (inside(tx, ty, next)) {
        angles[k] = deg
        break
      }
    }
  }
  return angles
}

// Pips for each half, a fixed sequence so the row looks like a real set.
const PIPS: Record<number, [number, number][]> = {
  0: [],
  1: [[0.5, 0.5]],
  2: [
    [0.27, 0.27],
    [0.73, 0.73],
  ],
  3: [
    [0.27, 0.27],
    [0.5, 0.5],
    [0.73, 0.73],
  ],
  4: [
    [0.27, 0.27],
    [0.73, 0.27],
    [0.27, 0.73],
    [0.73, 0.73],
  ],
  5: [
    [0.27, 0.27],
    [0.73, 0.27],
    [0.5, 0.5],
    [0.27, 0.73],
    [0.73, 0.73],
  ],
  6: [
    [0.27, 0.22],
    [0.73, 0.22],
    [0.27, 0.5],
    [0.73, 0.5],
    [0.27, 0.78],
    [0.73, 0.78],
  ],
}
const faces = (k: number): [number, number] => [(k * 5 + 3) % 7, (k * 3 + 1) % 7]

/**
 * A row of dominoes on a table. Push the first one (or click any standing
 * domino) and the chain falls in turn; "Set them up" stands them back up.
 */
function DominoRun({ count = 12, sound = true, onComplete, className, ...props }: DominoRunProps) {
  const n = Math.max(2, Math.round(count))
  const rest = React.useMemo(() => restingAngles(n), [n])
  const [from, setFrom] = React.useState<number | null>(null)
  const [standingUp, setStandingUp] = React.useState(false)
  const [status, setStatus] = React.useState("")
  const reduce = useReducedMotion()
  const audio = React.useRef<AudioContext | null>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)

  React.useEffect(
    () => () => {
      clearTimeout(timer.current)
      void audio.current?.close().catch(() => {})
    },
    [],
  )

  const clicks = (start: number) => {
    if (!sound) return
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = (audio.current ??= new Ctx())
    void ctx.resume()
    const t0 = ctx.currentTime + 0.02
    for (let k = start; k < n; k++) {
      // Each domino clicks as it meets the next; the last one thuds on the table.
      const at = t0 + (reduce ? 0 : ((k - start) * STAGGER + FALL * (k === n - 1 ? 1 : 0.55)) / 1000)
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "triangle"
      osc.frequency.setValueAtTime(k === n - 1 ? 420 : 1500 + (k % 3) * 120, at)
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(k === n - 1 ? 0.22 : 0.12, at + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + (k === n - 1 ? 0.12 : 0.045))
      osc.connect(gain).connect(ctx.destination)
      osc.start(at)
      osc.stop(at + 0.15)
      if (reduce) break
    }
  }

  const push = (start: number) => {
    // Only standing dominoes can be pushed; the rest of the row in front of it falls too.
    if (from !== null && start >= from) return
    const begin = start
    setStandingUp(false)
    setFrom(begin)
    clicks(begin)
    const total = reduce ? 0 : (n - 1 - begin) * STAGGER + FALL
    setStatus(`Pushed domino ${begin + 1}.`)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setStatus(begin === 0 ? `All ${n} dominoes are down.` : `${n - begin} dominoes are down.`)
      onComplete?.()
    }, total + 50)
  }

  const reset = () => {
    clearTimeout(timer.current)
    setStandingUp(true)
    setFrom(null)
    setStatus(`All ${n} dominoes are standing.`)
  }

  const groundY = PAD + H
  const width = PAD * 2 + D * (n - 1) + W + H
  const firstStanding = from === null ? 0 : from > 0 ? 0 : null

  return (
    <div data-slot="domino-run" className={cn("w-full max-w-2xl", className)} {...props}>
      <div className="relative overflow-hidden rounded-xl bg-linear-to-b from-[#9b6b43] to-[#6f4a2c] px-2 pt-6 pb-3 shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_14px_24px_-16px_rgb(0_0_0/0.6)]">
        {/* Wood grain */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25 [background:repeating-linear-gradient(178deg,transparent_0_7px,rgb(0_0_0/0.18)_7px_8px,transparent_8px_19px)]"
        />
        <svg viewBox={`0 0 ${width} ${groundY + 8}`} className="relative block w-full" aria-hidden="true">
          <defs>
            <linearGradient id="domino-face" x1="0" x2="1">
              <stop offset="0" stopColor="#fbf7ec" />
              <stop offset="1" stopColor="#e6dcc3" />
            </linearGradient>
          </defs>
          <ellipse cx={width / 2} cy={groundY + 2} rx={width / 2 - PAD / 2} ry={3} fill="rgb(0 0 0 / 0.22)" />
          {Array.from({ length: n }, (_, k) => {
            const px = PAD + W + k * D
            const fallen = from !== null && k >= from
            const delay = fallen ? (k - (from ?? 0)) * STAGGER : standingUp ? (n - 1 - k) * 35 : 0
            const [top, bottom] = faces(k)
            return (
              <g
                key={k}
                onPointerDown={() => (fallen ? undefined : push(k))}
                className={cn(!fallen && "cursor-pointer")}
                style={{
                  transform: `rotate(${fallen ? rest[k] : 0}deg)`,
                  transformOrigin: `${px}px ${groundY}px`,
                  transformBox: "view-box",
                  transition: reduce
                    ? undefined
                    : `transform ${fallen ? FALL : 260}ms ${fallen ? "cubic-bezier(0.55, 0, 0.9, 0.45)" : "cubic-bezier(0.2, 0.8, 0.3, 1)"} ${delay}ms`,
                }}
              >
                <rect
                  x={px - W}
                  y={groundY - H}
                  width={W}
                  height={H}
                  rx={3.5}
                  fill="url(#domino-face)"
                  stroke="#b9ab8a"
                  strokeWidth={0.8}
                />
                <line x1={px - W + 4} x2={px - 4} y1={groundY - H / 2} y2={groundY - H / 2} stroke="#8d8068" strokeWidth={1} />
                {[top, bottom].map((pips, half) =>
                  PIPS[pips].map(([u, v], i) => (
                    <circle key={`${half}-${i}`} cx={px - W + u * W} cy={groundY - H + half * (H / 2) + v * (H / 2)} r={2} fill="#1c1917" />
                  )),
                )}
              </g>
            )
          })}
        </svg>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => firstStanding !== null && push(firstStanding)}
          disabled={firstStanding === null}
          className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
        >
          Push the first domino
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={from === null}
          className="inline-flex h-9 items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          Set them up
        </button>
        <p role="status" className="ml-auto text-sm text-muted-foreground">
          {status}
        </p>
      </div>
    </div>
  )
}

export { DominoRun }
export type { DominoRunProps }
