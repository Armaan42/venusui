"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface StopwatchProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Called with every lap, in milliseconds, whenever a lap is added or the laps are reset. */
  onLapsChange?: (laps: number[]) => void
}

/** 83:07.42 style: minutes, seconds and hundredths, with hours once needed. */
function format(ms: number) {
  const total = Math.max(0, Math.floor(ms / 10))
  const cs = total % 100
  const s = Math.floor(total / 100) % 60
  const m = Math.floor(total / 6000) % 60
  const h = Math.floor(total / 360000)
  const mm = h ? String(m).padStart(2, "0") : String(m)
  return `${h ? `${h}:` : ""}${mm}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`
}

/** "1 minute 4.25 seconds", for screen readers. */
function spoken(ms: number) {
  const s = ms / 1000
  const m = Math.floor(s / 60)
  const rest = (s % 60).toFixed(2)
  return m ? `${m} ${m === 1 ? "minute" : "minutes"} ${rest} seconds` : `${rest} seconds`
}

/**
 * A stopwatch with laps. Start, stop, lap and reset with the buttons or with
 * Space, L and R while it has focus. The fastest and slowest laps are marked.
 */
function Stopwatch({ onLapsChange, className, ...props }: StopwatchProps) {
  const [elapsed, setElapsed] = React.useState(0)
  const [running, setRunning] = React.useState(false)
  const [laps, setLaps] = React.useState<number[]>([])
  const [status, setStatus] = React.useState("")
  // Time banked before the current run, and when the current run started.
  const banked = React.useRef(0)
  const startedAt = React.useRef(0)
  const frame = React.useRef(0)

  React.useEffect(() => {
    if (!running) return
    const loop = () => {
      setElapsed(banked.current + performance.now() - startedAt.current)
      frame.current = requestAnimationFrame(loop)
    }
    frame.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame.current)
  }, [running])

  const now = () => banked.current + (running ? performance.now() - startedAt.current : 0)

  const toggle = () => {
    if (running) {
      banked.current += performance.now() - startedAt.current
      setElapsed(banked.current)
      setRunning(false)
      setStatus(`Stopped at ${spoken(banked.current)}.`)
    } else {
      startedAt.current = performance.now()
      setRunning(true)
      setStatus(banked.current ? "Running again." : "Started.")
    }
  }

  const lap = () => {
    if (!running) return
    const total = now()
    const done = laps.reduce((sum, l) => sum + l, 0)
    const next = [...laps, total - done]
    setLaps(next)
    setStatus(`Lap ${next.length}: ${spoken(total - done)}.`)
    onLapsChange?.(next)
  }

  const reset = () => {
    if (running) return
    banked.current = 0
    setElapsed(0)
    setLaps([])
    setStatus("Reset.")
    onLapsChange?.([])
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    // Leave keys alone when a button has focus, so Space still presses it.
    if ((event.target as HTMLElement).tagName === "BUTTON") return
    const key = event.key.toLowerCase()
    if (key === " ") {
      event.preventDefault()
      toggle()
    } else if (key === "l") lap()
    else if (key === "r") reset()
  }

  const done = laps.reduce((sum, l) => sum + l, 0)
  const current = elapsed - done
  const fastest = laps.length >= 2 ? laps.indexOf(Math.min(...laps)) : -1
  const slowest = laps.length >= 2 ? laps.indexOf(Math.max(...laps)) : -1

  const button =
    "h-10 flex-1 rounded-md text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"

  return (
    <div
      data-slot="stopwatch"
      role="group"
      aria-label="Stopwatch. Space starts and stops, L adds a lap, R resets."
      tabIndex={0}
      onKeyDown={onKeyDown}
      className={cn(
        "w-full max-w-sm rounded-xl border bg-card p-5 text-card-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
      {...props}
    >
      <p aria-hidden="true" className="text-center font-mono text-5xl font-medium tracking-tight tabular-nums sm:text-6xl">
        {format(elapsed)}
      </p>
      <p className="mt-1 h-5 text-center font-mono text-sm text-muted-foreground tabular-nums" aria-hidden="true">
        {laps.length > 0 && `Lap ${laps.length + 1} · ${format(current)}`}
      </p>
      <div className="mt-4 flex gap-2">
        {running ? (
          <button type="button" onClick={lap} className={cn(button, "border bg-background hover:bg-muted")}>
            Lap
          </button>
        ) : (
          <button type="button" onClick={reset} disabled={elapsed === 0} className={cn(button, "border bg-background hover:bg-muted")}>
            Reset
          </button>
        )}
        <button
          type="button"
          onClick={toggle}
          className={cn(
            button,
            running ? "bg-red-600 text-white hover:bg-red-700" : "bg-primary text-primary-foreground hover:bg-primary/90",
          )}
        >
          {running ? "Stop" : elapsed ? "Resume" : "Start"}
        </button>
      </div>
      {laps.length > 0 && (
        <ol
          className="mt-4 max-h-56 divide-y overflow-y-auto rounded-sm border-t text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          aria-label="Laps"
          tabIndex={0}
        >
          {laps
            .map((l, i) => ({ l, i }))
            .reverse()
            .map(({ l, i }) => (
              <li key={i} className="flex items-center gap-3 py-2 tabular-nums">
                <span className="w-14 text-muted-foreground">Lap {i + 1}</span>
                {i === fastest && (
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                    Fastest
                  </span>
                )}
                {i === slowest && (
                  <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-800 dark:text-red-300">Slowest</span>
                )}
                <span className="ml-auto font-mono">{format(l)}</span>
              </li>
            ))}
        </ol>
      )}
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}

export { Stopwatch }
export type { StopwatchProps }
