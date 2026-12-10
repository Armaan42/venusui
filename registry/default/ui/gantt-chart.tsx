"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface GanttTask {
  id: string
  name: string
  /** First day, as "YYYY-MM-DD". */
  start: string
  /** Last day, as "YYYY-MM-DD" (inclusive). */
  end: string
  /** Share done, from 0 to 1. */
  progress?: number
  /** Any CSS colour for the bar. */
  color?: string
}

interface GanttChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  defaultTasks: GanttTask[]
  /** Called with every task once a move or resize is finished. */
  onTasksChange?: (tasks: GanttTask[]) => void
  /** What the plan is. Names the chart for screen readers. */
  label: string
  /** Draws a line on this day, as "YYYY-MM-DD". */
  today?: string
  /** Width of one day in pixels. */
  dayWidth?: number
}

const DAY = 86_400_000
const ROW = 44
const toDay = (iso: string) => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / DAY)
const toIso = (day: number) => new Date(day * DAY).toISOString().slice(0, 10)
const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
const monthName = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })
const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "narrow", timeZone: "UTC" })
const fmt = (day: number) => short.format(day * DAY)
const span = (t: { start: number; end: number }) =>
  `${fmt(t.start)} to ${fmt(t.end)}, ${t.end - t.start + 1} ${t.end === t.start ? "day" : "days"}`

/**
 * Tasks as bars on a day-by-day timeline. Drag a bar to move it and its right
 * edge to change its length; with the keyboard, arrows move a day and Shift +
 * arrows change the end date.
 */
function GanttChart({ defaultTasks, onTasksChange, label, today, dayWidth = 36, className, ...props }: GanttChartProps) {
  const [tasks, setTasks] = React.useState(() =>
    defaultTasks.map((t) => ({ ...t, s: toDay(t.start), e: Math.max(toDay(t.start), toDay(t.end)) })),
  )
  // The visible range is fixed from the starting plan, padded to whole weeks, so dragging never shifts the grid.
  const [range] = React.useState(() => {
    const starts = defaultTasks.map((t) => toDay(t.start))
    const ends = defaultTasks.map((t) => toDay(t.end))
    const min = Math.min(...starts) - 7
    const max = Math.max(...ends) + 7
    // Day 0 (1 Jan 1970) was a Thursday; step back to the Monday on or before `min`.
    const from = min - ((min + 3) % 7)
    const to = max + (6 - ((max + 3) % 7))
    return { from, to }
  })
  const [status, setStatus] = React.useState("")
  const drag = React.useRef<{ id: string; mode: "move" | "resize"; x: number; s: number; e: number } | null>(null)
  const scroller = React.useRef<HTMLDivElement>(null)
  const hintId = React.useId()

  const days = range.to - range.from + 1
  const todayDay = today ? toDay(today) : null

  const publish = (next: typeof tasks) => onTasksChange?.(next.map(({ s, e, ...t }) => ({ ...t, start: toIso(s), end: toIso(e) })))

  const update = (id: string, s: number, e: number, commit: boolean) => {
    const length = e - s
    const start = Math.min(Math.max(range.from, s), range.to - Math.max(0, length))
    const end = Math.min(range.to, Math.max(start, start + length))
    const next = tasks.map((t) => (t.id === id ? { ...t, s: start, e: end } : t))
    setTasks(next)
    if (commit) {
      publish(next)
      const task = next.find((t) => t.id === id)
      if (task) setStatus(`${task.name}: ${span({ start: task.s, end: task.e })}.`)
    }
  }

  // Scroll so the first task starts near the left edge.
  React.useEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = Math.max(0, (Math.min(...tasks.map((t) => t.s)) - range.from - 2) * dayWidth)
    // Only on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const months: { day: number; name: string }[] = []
  for (let d = range.from; d <= range.to; d++) {
    const date = new Date(d * DAY)
    if (d === range.from || date.getUTCDate() === 1) months.push({ day: d, name: monthName.format(date) })
  }

  return (
    <div
      data-slot="gantt-chart"
      role="group"
      aria-label={label}
      className={cn("flex w-full overflow-hidden rounded-xl border bg-card text-card-foreground", className)}
      {...props}
    >
      <p id={hintId} className="sr-only">
        Arrow keys move the task by a day. Shift and arrow keys change its end date.
      </p>
      {/* Task names. */}
      <div className="w-36 shrink-0 border-r sm:w-44">
        <div className="flex h-14 items-end border-b px-3 pb-2 text-xs font-medium text-muted-foreground">Task</div>
        <ul>
          {tasks.map((t) => (
            <li key={t.id} className="flex items-center border-b px-3 text-sm last:border-b-0" style={{ height: ROW }}>
              <span className="truncate">{t.name}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Timeline. */}
      <div ref={scroller} className="min-w-0 flex-1 overflow-x-auto">
        <div className="relative" style={{ width: days * dayWidth }}>
          <div aria-hidden="true" className="relative h-14 border-b">
            {months.map((m) => (
              <span
                key={m.day}
                className="absolute top-2 border-l pl-2 text-xs font-medium whitespace-nowrap"
                style={{ left: (m.day - range.from) * dayWidth }}
              >
                {m.name}
              </span>
            ))}
            <div className="absolute inset-x-0 bottom-0 flex">
              {Array.from({ length: days }, (_, i) => {
                const date = new Date((range.from + i) * DAY)
                return (
                  <span
                    key={i}
                    className={cn(
                      "flex shrink-0 flex-col items-center pb-1.5 text-[10px] leading-tight text-muted-foreground tabular-nums",
                      range.from + i === todayDay && "font-semibold text-foreground",
                    )}
                    style={{ width: dayWidth }}
                  >
                    <span>{weekday.format(date)}</span>
                    <span>{date.getUTCDate()}</span>
                  </span>
                )
              })}
            </div>
          </div>

          {/* Weekend shading and the today line. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-14 bottom-0 flex">
            {Array.from({ length: days }, (_, i) => {
              const dow = (range.from + i + 3) % 7 // 0 = Monday
              return (
                <span key={i} className={cn("shrink-0 border-r border-border/40", dow >= 5 && "bg-muted/60")} style={{ width: dayWidth }} />
              )
            })}
          </div>
          {todayDay !== null && todayDay >= range.from && todayDay <= range.to && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-14 bottom-0 z-10 w-0.5 bg-red-500"
              style={{ left: (todayDay - range.from) * dayWidth + dayWidth / 2 - 1 }}
            />
          )}

          <ul className="relative">
            {tasks.map((t) => {
              const left = (t.s - range.from) * dayWidth + 3
              const width = (t.e - t.s + 1) * dayWidth - 6
              const color = t.color ?? "#257de0"
              return (
                <li key={t.id} className="relative border-b last:border-b-0" style={{ height: ROW }}>
                  <button
                    type="button"
                    aria-label={`${t.name}, ${span({ start: t.s, end: t.e })}${t.progress !== undefined ? `, ${Math.round(t.progress * 100)}% done` : ""}`}
                    aria-describedby={hintId}
                    onKeyDown={(event) => {
                      const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0
                      if (!step) return
                      event.preventDefault()
                      if (event.shiftKey) update(t.id, t.s, Math.max(t.s, t.e + step), true)
                      else update(t.id, t.s + step, t.e + step, true)
                    }}
                    onPointerDown={(event) => {
                      if (event.button !== 0) return
                      event.currentTarget.setPointerCapture(event.pointerId)
                      const resize = (event.target as HTMLElement).dataset.handle === "end"
                      drag.current = { id: t.id, mode: resize ? "resize" : "move", x: event.clientX, s: t.s, e: t.e }
                    }}
                    onPointerMove={(event) => {
                      const d = drag.current
                      if (!d || d.id !== t.id) return
                      const shift = Math.round((event.clientX - d.x) / dayWidth)
                      if (d.mode === "move") update(t.id, d.s + shift, d.e + shift, false)
                      else update(t.id, d.s, Math.max(d.s, d.e + shift), false)
                    }}
                    onPointerUp={() => {
                      const d = drag.current
                      drag.current = null
                      if (d && (d.s !== t.s || d.e !== t.e)) update(t.id, t.s, t.e, true)
                    }}
                    onPointerCancel={() => {
                      const d = drag.current
                      drag.current = null
                      if (d) update(t.id, d.s, d.e, false)
                    }}
                    className="group absolute top-2 flex h-7 cursor-grab touch-none items-center overflow-hidden rounded-md text-left text-xs font-medium text-white outline-none select-none focus-visible:ring-3 focus-visible:ring-ring active:cursor-grabbing"
                    style={{ left, width, background: `color-mix(in oklab, ${color} 32%, #0b1220)` }}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0"
                      style={{ width: `${Math.round((t.progress ?? 0) * 100)}%`, background: `color-mix(in oklab, ${color} 60%, #0b1220)` }}
                    />
                    <span aria-hidden="true" className="relative truncate px-2">
                      {t.name}
                    </span>
                    <span
                      data-handle="end"
                      aria-hidden="true"
                      className="absolute inset-y-0 right-0 w-2.5 cursor-ew-resize bg-white/0 group-hover:bg-white/25"
                    />
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}

export { GanttChart }
export type { GanttChartProps, GanttTask }
