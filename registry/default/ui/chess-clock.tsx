"use client"

import * as React from "react"
import { Pause, Play, RotateCcw } from "lucide-react"

import { cn } from "@/lib/utils"

interface ChessClockProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Starting time for each side, in minutes. */
  minutes?: number
  /** Seconds added after each move. */
  increment?: number
  /** Names for the two sides. */
  players?: [string, string]
  /** A click as each plunger goes down, and a tone when time runs out. */
  sound?: boolean
  /** Called with 0 or 1 when that side runs out of time. */
  onTimeUp?: (player: 0 | 1) => void
}

let audio: AudioContext | null = null
function tone(kind: "click" | "flag") {
  const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextClass) return
  audio ??= new AudioContextClass()
  const ctx = audio
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  if (kind === "click") {
    osc.type = "square"
    osc.frequency.setValueAtTime(1900, now)
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.03)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.002)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05)
  } else {
    osc.type = "sine"
    osc.frequency.setValueAtTime(440, now)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.2, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9)
  }
  osc.connect(gain).connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 1)
}

/** Read only from event handlers and effects. */
const clock = () => performance.now()

function show(ms: number) {
  const total = Math.max(0, ms)
  if (total < 20_000) return `0:${String(Math.floor(total / 1000)).padStart(2, "0")}.${Math.floor((total % 1000) / 100)}`
  const s = Math.ceil(total / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, "0")
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`
}

function spoken(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(s / 60)
  return `${m ? `${m} ${m === 1 ? "minute" : "minutes"} ` : ""}${s % 60} ${s % 60 === 1 ? "second" : "seconds"}`
}

/**
 * A two-sided game clock in a walnut case. Press your plunger to end your turn
 * and start your opponent's. Space presses the plunger of whoever is moving.
 */
function ChessClock({
  minutes = 5,
  increment = 3,
  players = ["White", "Black"],
  sound = true,
  onTimeUp,
  className,
  ...props
}: ChessClockProps) {
  const start = minutes * 60_000
  const [times, setTimes] = React.useState<[number, number]>([start, start])
  const [turn, setTurn] = React.useState<0 | 1 | null>(null)
  const [paused, setPaused] = React.useState(false)
  const [flag, setFlag] = React.useState<0 | 1 | null>(null)
  const [moves, setMoves] = React.useState<[number, number]>([0, 0])
  const [status, setStatus] = React.useState("")
  // Time left at the start of the current turn, and when that turn started.
  const bank = React.useRef<[number, number]>([start, start])
  const since = React.useRef(0)
  const timeUp = React.useRef(onTimeUp)
  const [nameA, nameB] = players

  React.useEffect(() => {
    timeUp.current = onTimeUp
  }, [onTimeUp])

  React.useEffect(() => {
    if (turn === null || paused) return
    let frame = 0
    const loop = () => {
      const left = bank.current[turn] - (clock() - since.current)
      if (left <= 0) {
        bank.current[turn] = 0
        setTimes([...bank.current])
        setTurn(null)
        setFlag(turn)
        setStatus(`${turn === 0 ? nameA : nameB}'s time is up.`)
        if (sound) tone("flag")
        timeUp.current?.(turn)
        return
      }
      setTimes((t) => (turn === 0 ? [left, t[1]] : [t[0], left]))
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [turn, paused, nameA, nameB, sound])

  const press = (side: 0 | 1) => {
    if (flag !== null || paused) return
    if (turn !== null && turn !== side) return
    if (sound) tone("click")
    const now = clock()
    if (turn === side) {
      bank.current[side] = Math.max(0, bank.current[side] - (now - since.current)) + increment * 1000
      setMoves((m) => (side === 0 ? [m[0] + 1, m[1]] : [m[0], m[1] + 1]))
    }
    const other = side === 0 ? 1 : 0
    since.current = now
    setTimes([...bank.current])
    setTurn(other)
    setStatus(`${players[other]} to move. ${players[side]} has ${spoken(bank.current[side])} left.`)
  }

  const togglePause = () => {
    if (turn === null) return
    if (!paused) {
      bank.current[turn] = Math.max(0, bank.current[turn] - (clock() - since.current))
      setTimes([...bank.current])
      setStatus(`Paused. ${players[0]} ${spoken(bank.current[0])}, ${players[1]} ${spoken(bank.current[1])}.`)
    } else {
      since.current = clock()
      setStatus(`${players[turn]} to move.`)
    }
    setPaused(!paused)
  }

  const reset = () => {
    bank.current = [start, start]
    setTimes([start, start])
    setTurn(null)
    setPaused(false)
    setFlag(null)
    setMoves([0, 0])
    setStatus("Clock reset.")
  }

  const started = turn !== null || flag !== null || moves[0] + moves[1] > 0

  return (
    <div
      data-slot="chess-clock"
      role="group"
      tabIndex={0}
      aria-label={`Chess clock, ${minutes} minutes plus ${increment} seconds. Space ends the current turn.`}
      onKeyDown={(event) => {
        if ((event.target as HTMLElement).tagName === "BUTTON" || event.key !== " ") return
        event.preventDefault()
        if (turn !== null) press(turn)
        else if (!started) press(1)
      }}
      className={cn("w-full max-w-md rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-ring/50", className)}
      {...props}
    >
      {/* Plungers. */}
      <div className="flex justify-around px-[18%]">
        {([0, 1] as const).map((side) => {
          // A side's plunger is down while the other side's clock runs.
          const down = turn !== null ? turn !== side : false
          return (
            <button
              key={side}
              type="button"
              aria-label={`${players[side]}: end turn`}
              disabled={flag !== null || paused || (turn !== null && turn !== side)}
              onClick={() => press(side)}
              className="group relative h-10 w-16 outline-none disabled:cursor-default"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-x-5 bottom-0 rounded-t-sm bg-gradient-to-r from-zinc-500 via-zinc-200 to-zinc-500 transition-[height] duration-100",
                  down ? "h-1.5" : "h-4",
                )}
              />
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-x-0 h-5 rounded-full bg-gradient-to-b from-zinc-100 via-zinc-300 to-zinc-500 shadow-[0_2px_3px_rgb(0_0_0/0.4)] transition-[bottom] duration-100 group-focus-visible:ring-3 group-focus-visible:ring-ring",
                  down ? "bottom-0.5" : "bottom-3",
                )}
              />
            </button>
          )
        })}
      </div>

      {/* Case. */}
      <div className="relative rounded-2xl bg-[linear-gradient(170deg,#7a4a2a,#5a331b_45%,#3e2212)] p-3 shadow-[0_18px_30px_-14px_rgb(0_0_0/0.6),inset_0_1px_0_rgb(255_255_255/0.18)] sm:p-4">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl bg-[repeating-linear-gradient(95deg,transparent_0_7px,rgb(0_0_0/0.06)_7px_9px)]"
        />
        <div className="relative grid grid-cols-2 gap-3">
          {([0, 1] as const).map((side) => {
            const running = turn === side && !paused
            const low = times[side] < 20_000
            return (
              <div
                key={side}
                className={cn(
                  "rounded-lg bg-[#efe8d6] px-2 py-3 text-center shadow-[inset_0_2px_6px_rgb(0_0_0/0.35)] transition-colors",
                  running && "bg-[#fbf6e8]",
                )}
              >
                <p className="flex items-center justify-center gap-1.5 text-[11px] font-semibold tracking-[0.18em] text-stone-600 uppercase">
                  <span aria-hidden="true" className={cn("size-1.5 rounded-full", running ? "bg-emerald-600" : "bg-stone-400")} />
                  {players[side]}
                </p>
                <p
                  className={cn(
                    "mt-1 font-mono text-[clamp(1.75rem,8vw,2.75rem)] leading-none font-semibold tracking-tight text-stone-900 tabular-nums",
                    low && "text-red-700",
                  )}
                >
                  {show(times[side])}
                </p>
                <p className="mt-2 text-xs text-stone-600 tabular-nums">
                  {flag === side ? (
                    <span className="font-semibold text-red-700">Flag fell</span>
                  ) : (
                    `${moves[side]} ${moves[side] === 1 ? "move" : "moves"}`
                  )}
                </p>
              </div>
            )
          })}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={togglePause}
          disabled={turn === null}
          className="inline-flex h-9 items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
        >
          {paused ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}
          {paused ? "Resume" : "Pause"}
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={!started}
          className="inline-flex h-9 items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          Reset
        </button>
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">
          {minutes} + {increment}
        </span>
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}

export { ChessClock }
export type { ChessClockProps }
