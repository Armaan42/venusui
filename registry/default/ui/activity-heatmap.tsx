"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface ActivityDay {
  /** The day, as "YYYY-MM-DD". */
  date: string
  count: number
}

interface ActivityHeatmapProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  data: ActivityDay[]
  /** What the heatmap shows, e.g. "Pages read". Names it for screen readers. */
  label: string
  /** The last day shown, as "YYYY-MM-DD". Defaults to the latest day in `data`. */
  endDate?: string
  /** How many weeks to show, ending with the week of `endDate`. */
  weeks?: number
  /** First day of each column: 1 for Monday, 0 for Sunday. */
  weekStart?: 0 | 1
  /** Any CSS colour for the busiest days. Quieter days use lighter shades of it. */
  color?: string
  /** How a day's count reads, e.g. (n) => `${n} pages`. */
  formatCount?: (count: number) => string
}

const DAY = 86_400_000
const CELL = 12
const GAP = 3
const parse = (date: string) => {
  const [y, m, d] = date.split("-").map(Number)
  return Date.UTC(y, (m || 1) - 1, d || 1)
}
const iso = (time: number) => new Date(time).toISOString().slice(0, 10)
const longDate = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" })
const monthName = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "short" })
const monthYear = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" })
const weekdayName = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short" })
const defaultCount = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "activity" : "activities"}`

/**
 * A calendar heatmap of daily activity: one square per day, darker for busier
 * days, with months along the top. Hover a square, or focus the heatmap and use
 * the arrow keys, to read a day.
 */
function ActivityHeatmap({
  data,
  label,
  endDate,
  weeks = 53,
  weekStart = 1,
  color = "#16a34a",
  formatCount = defaultCount,
  className,
  ...props
}: ActivityHeatmapProps) {
  const scroller = React.useRef<HTMLDivElement>(null)
  const [active, setActive] = React.useState<number | null>(null)

  const counts = new Map(data.map((d) => [d.date, d.count]))
  const end = endDate ? parse(endDate) : data.length ? Math.max(...data.map((d) => parse(d.date))) : parse("2026-01-01")
  // Columns are weeks: go back to the start of the end date's week, then `weeks - 1` more.
  const endWeekday = (new Date(end).getUTCDay() - weekStart + 7) % 7
  const start = end - endWeekday * DAY - (weeks - 1) * 7 * DAY
  const days = Array.from({ length: weeks * 7 }, (_, i) => {
    const time = start + i * DAY
    const date = iso(time)
    return { time, date, count: counts.get(date) ?? 0, future: time > end }
  })

  // Five shades: none, then four steps split at the quartiles of the busy days.
  const busy = days
    .filter((d) => d.count > 0 && !d.future)
    .map((d) => d.count)
    .sort((a, b) => a - b)
  const quartile = (q: number) => busy[Math.min(busy.length - 1, Math.floor(q * busy.length))] ?? 1
  const cuts = [quartile(0.25), quartile(0.5), quartile(0.75)]
  const level = (count: number) => (count <= 0 ? 0 : count <= cuts[0] ? 1 : count <= cuts[1] ? 2 : count <= cuts[2] ? 3 : 4)
  const shade = (lvl: number) => (lvl === 0 ? undefined : `color-mix(in oklab, ${color} ${[0, 30, 52, 76, 100][lvl]}%, var(--muted))`)

  const total = days.reduce((sum, d) => sum + (d.future ? 0 : d.count), 0)
  const months: { col: number; name: string }[] = []
  for (let col = 0; col < weeks; col++) {
    const first = days.slice(col * 7, col * 7 + 7).find((d) => new Date(d.time).getUTCDate() === 1)
    if (first || col === 0) months.push({ col, name: monthName.format(first?.time ?? days[0].time) })
  }
  // Drop a leading partial month whose label would collide with the next one.
  if (months.length > 1 && months[1].col - months[0].col < 3) months.shift()

  const monthTotals = new Map<string, number>()
  for (const d of days) {
    if (d.future) continue
    const key = monthYear.format(d.time)
    monthTotals.set(key, (monthTotals.get(key) ?? 0) + d.count)
  }

  let lastDay = days.length - 1
  while (lastDay > 0 && days[lastDay].future) lastDay--
  const describe = (i: number) => `${longDate.format(days[i].time)}: ${formatCount(days[i].count)}`

  // Start scrolled to the most recent weeks on narrow screens.
  React.useEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [])

  const onKeyDown = (event: React.KeyboardEvent) => {
    const current = active ?? lastDay
    const moves: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }
    let next: number | null = null
    if (event.key in moves) next = active === null ? lastDay : current + moves[event.key]
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = lastDay
    else if (event.key === "Escape") return setActive(null)
    if (next === null) return
    event.preventDefault()
    if (next < 0 || next > lastDay) return
    setActive(next)
    // Keep the chosen day in view when the heatmap scrolls sideways.
    const el = scroller.current
    const x = 28 + Math.floor(next / 7) * (CELL + GAP)
    if (el && (x < el.scrollLeft || x + CELL > el.scrollLeft + el.clientWidth)) el.scrollLeft = x - el.clientWidth / 2
  }

  const dayAt = (event: React.PointerEvent) => {
    const index = Number((event.target as HTMLElement).dataset.index)
    return Number.isInteger(index) && index <= lastDay ? index : null
  }

  const gridW = weeks * (CELL + GAP) - GAP
  const weekdayNames = Array.from({ length: 7 }, (_, i) => weekdayName.format(start + i * DAY))

  return (
    <div data-slot="activity-heatmap" className={cn("w-full max-w-full text-foreground", className)} {...props}>
      <div ref={scroller} className="relative overflow-x-auto pb-1">
        <div
          role="group"
          tabIndex={0}
          aria-label={`${label}, ${formatCount(total)} in ${weeks} weeks. Use the arrow keys to read each day.`}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          onPointerMove={(event) => setActive(dayAt(event))}
          onPointerDown={(event) => setActive(dayAt(event))}
          onPointerLeave={(event) => event.pointerType === "mouse" && setActive(null)}
          className="relative inline-block rounded-md p-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <div aria-hidden="true" className="relative ml-7 h-5 text-xs text-muted-foreground" style={{ width: gridW }}>
            {months.map((m) => (
              <span key={m.col} className="absolute top-0" style={{ left: m.col * (CELL + GAP) }}>
                {m.name}
              </span>
            ))}
          </div>
          <div className="flex gap-1" aria-hidden="true">
            <div
              className="grid w-6 text-[10px] leading-none text-muted-foreground"
              style={{ gridTemplateRows: `repeat(7, ${CELL}px)`, rowGap: GAP }}
            >
              {weekdayNames.map((name, i) => (
                <span key={i} className="flex items-center">
                  {i % 2 === 0 && i < 6 ? name : ""}
                </span>
              ))}
            </div>
            <div
              className="grid grid-flow-col"
              style={{ gridTemplateRows: `repeat(7, ${CELL}px)`, gridAutoColumns: `${CELL}px`, gap: GAP }}
            >
              {days.map((d, i) => (
                <span
                  key={d.date}
                  data-index={i}
                  className={cn(
                    "rounded-[3px]",
                    d.future ? "bg-transparent" : "bg-muted",
                    active === i && "ring-2 ring-foreground ring-offset-1 ring-offset-background",
                  )}
                  style={{ background: d.future ? undefined : shade(level(d.count)) }}
                />
              ))}
            </div>
          </div>
          {active !== null && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-10 rounded-md border bg-popover px-2.5 py-1.5 text-xs whitespace-nowrap text-popover-foreground shadow-md"
              style={{
                left: Math.min(Math.max(0, 28 + Math.floor(active / 7) * (CELL + GAP) - 60), gridW - 100),
                top: 20 + (active % 7) * (CELL + GAP) + CELL + 8,
              }}
            >
              <span className="font-medium">{formatCount(days[active].count)}</span>
              <span className="text-muted-foreground"> · {longDate.format(days[active].time)}</span>
            </div>
          )}
          <p className="sr-only" aria-live="polite">
            {active !== null ? describe(active) : ""}
          </p>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {formatCount(total)} from {longDate.format(days[0].time)} to {longDate.format(days[lastDay].time)}
        </span>
        <span className="flex items-center gap-1" aria-hidden="true">
          Less
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span key={lvl} className="size-2.5 rounded-[3px] bg-muted" style={{ background: shade(lvl) }} />
          ))}
          More
        </span>
      </div>
      <div className="sr-only">
        <table>
          <caption>{label}, by month</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {[...monthTotals].map(([month, count]) => (
              <tr key={month}>
                <th scope="row">{month}</th>
                <td>{formatCount(count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export { ActivityHeatmap }
export type { ActivityHeatmapProps, ActivityDay }
