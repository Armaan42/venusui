"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface BarChartSeries {
  /** The key in each data row that holds this series' values. */
  key: string
  /** Shown in the legend, tooltip and table. */
  label: string
  /** Any CSS colour. Defaults to the next colour in the chart palette. */
  color?: string
}

type Row = Record<string, string | number>

interface BarChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** One row per group of bars along the x-axis, e.g. one per month. */
  data: Row[]
  /** The key in each row that holds the x-axis label. */
  xKey: string
  series: BarChartSeries[]
  /** What the chart shows. Names the chart and its data table for screen readers. */
  label: string
  /** Bars side by side ("grouped") or on top of each other ("stacked"). */
  layout?: "grouped" | "stacked"
  /** Height of the plot in pixels. */
  height?: number
  /** Formats values on the y-axis, in the tooltip and in the table. */
  formatValue?: (value: number) => string
  /** Heading for the x column in the screen-reader table, e.g. "Month". */
  xLabel?: string
}

const PALETTE = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)", "var(--series-5)", "var(--series-6)"]

const defaultFormat = (value: number) =>
  new Intl.NumberFormat("en-US", { notation: Math.abs(value) >= 10_000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value)

/** Round tick values from zero to just above the largest value. */
function niceTicks(max: number, count = 4) {
  if (max <= 0) return [0, 1]
  const raw = max / count
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw
  const ticks: number[] = []
  for (let v = 0; v < max + step * 0.999; v += step) ticks.push(Number(v.toFixed(10)))
  return ticks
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

/** A bar whose top corners are rounded and bottom corners are square. */
function barPath(x: number, y: number, w: number, h: number, r: number) {
  if (h <= 0 || w <= 0) return ""
  const radius = Math.min(r, w / 2, h)
  return `M${x} ${y + h}V${y + radius}Q${x} ${y} ${x + radius} ${y}H${x + w - radius}Q${x + w} ${y} ${x + w} ${y + radius}V${y + h}Z`
}

/**
 * A bar chart for one or more series, side by side or stacked. Hover, or focus
 * it and use the arrow keys, to read every value in a group. Screen readers get
 * the full data as a table.
 */
function BarChart({
  data,
  xKey,
  series,
  label,
  layout = "grouped",
  height = 260,
  formatValue = defaultFormat,
  xLabel = xKey,
  className,
  ...props
}: BarChartProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(0)
  const [active, setActive] = React.useState<number | null>(null)
  const [revealed, setRevealed] = React.useState(false)
  const reduce = useReducedMotion()

  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(() => setWidth(el.offsetWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Grow the bars once there's room to draw them.
  React.useEffect(() => {
    if (!width || revealed) return
    // Two frames: the flat state has to be painted once for the growth to animate.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setRevealed(true))
    })
    return () => cancelAnimationFrame(frame)
  }, [width, revealed])

  const stacked = layout === "stacked"
  const colors = series.map((s, i) => s.color ?? PALETTE[i % PALETTE.length])
  const value = (row: Row, key: string) => Math.max(0, Number(row[key]) || 0)
  const totals = data.map((row) => series.reduce((sum, s) => sum + value(row, s.key), 0))
  const largest = stacked ? Math.max(0, ...totals) : Math.max(0, ...data.flatMap((row) => series.map((s) => value(row, s.key))))
  const ticks = niceTicks(largest)
  const top = ticks[ticks.length - 1]
  const tickLabels = ticks.map(formatValue)
  const left = Math.max(...tickLabels.map((t) => t.length)) * 7 + 12
  const pad = { top: 12, right: 8, bottom: 28, left }
  const plotW = Math.max(0, width - pad.left - pad.right)
  const plotH = height - pad.top - pad.bottom
  const band = data.length ? plotW / data.length : 0
  const inner = band * (stacked ? 0.56 : 0.72)
  const gap = series.length > 1 && !stacked ? Math.min(3, inner * 0.06) : 0
  const barW = stacked ? inner : (inner - gap * (series.length - 1)) / Math.max(1, series.length)
  const y = (v: number) => pad.top + plotH - (v / top) * plotH
  const groupX = (i: number) => pad.left + band * i + (band - inner) / 2

  // Label as many groups as fit, always including the first and last.
  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(plotW / 56))))
  const shown = (i: number) => i === 0 || i === data.length - 1 || (i % labelEvery === 0 && data.length - 1 - i >= labelEvery / 2)

  const indexAt = (clientX: number) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect || data.length === 0 || band === 0) return null
    return Math.max(0, Math.min(data.length - 1, Math.floor((clientX - rect.left - pad.left) / band)))
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const last = data.length - 1
    const current = active ?? -1
    const next =
      event.key === "ArrowRight"
        ? Math.min(last, current + 1)
        : event.key === "ArrowLeft"
          ? Math.max(0, current < 0 ? last : current - 1)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null
    if (next === null) {
      if (event.key === "Escape") setActive(null)
      return
    }
    event.preventDefault()
    setActive(next)
  }

  const describe = (i: number) =>
    `${data[i][xKey]}: ${series.map((s) => `${s.label} ${formatValue(value(data[i], s.key))}`).join(", ")}${
      stacked && series.length > 1 ? `, total ${formatValue(totals[i])}` : ""
    }`

  const tipLeft = active !== null ? groupX(active) + inner / 2 : 0
  const tipSide = tipLeft > width * 0.6 ? "left" : "right"

  return (
    <div
      data-slot="bar-chart"
      className={cn(
        "w-full text-foreground [--series-1:#257de0] [--series-2:#f47230] [--series-3:#00b894] [--series-4:#f2a600] [--series-5:#ee7fac] [--series-6:#008a17] dark:[--series-1:#338ced] dark:[--series-2:#e76624] dark:[--series-3:#00a888] dark:[--series-4:#d28e05] dark:[--series-5:#e24d8b] dark:[--series-6:#0aac23]",
        className,
      )}
      {...props}
    >
      {series.length > 1 && (
        <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground" aria-hidden="true">
          {series.map((s, i) => (
            <li key={s.key} className="flex items-center gap-2">
              <span className="size-2.5 rounded-[3px]" style={{ background: colors[i] }} />
              {s.label}
            </li>
          ))}
        </ul>
      )}
      <div
        ref={ref}
        role="group"
        tabIndex={0}
        aria-label={`${label}. Use the left and right arrow keys to read each group.`}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        onPointerDown={(event) => setActive(indexAt(event.clientX))}
        onPointerMove={(event) => setActive(indexAt(event.clientX))}
        onPointerLeave={(event) => event.pointerType === "mouse" && setActive(null)}
        className="relative touch-pan-y rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        style={{ height }}
      >
        {width > 0 && (
          <svg width={width} height={height} className="block overflow-visible" aria-hidden="true">
            {active !== null && (
              <rect x={pad.left + band * active} y={pad.top} width={band} height={plotH} className="fill-foreground/[0.04]" rx={4} />
            )}
            {ticks.map((tick, i) => (
              <g key={tick}>
                <line x1={pad.left} x2={pad.left + plotW} y1={y(tick)} y2={y(tick)} className="stroke-border" strokeWidth={1} />
                <text x={pad.left - 10} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-xs tabular-nums">
                  {tickLabels[i]}
                </text>
              </g>
            ))}
            {data.map((row, i) =>
              shown(i) ? (
                <text key={i} x={groupX(i) + inner / 2} y={height - 8} textAnchor="middle" className="fill-muted-foreground text-xs">
                  {String(row[xKey])}
                </text>
              ) : null,
            )}
            <g
              style={{
                transform: revealed || reduce ? "scaleY(1)" : "scaleY(0)",
                transformOrigin: `0 ${pad.top + plotH}px`,
                transition: reduce ? undefined : "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              {data.map((row, i) => {
                let base = 0
                return series.map((s, j) => {
                  const v = value(row, s.key)
                  const x = stacked ? groupX(i) : groupX(i) + j * (barW + gap)
                  const y0 = stacked ? y(base + v) : y(v)
                  const h = stacked ? y(base) - y(base + v) : y(0) - y(v)
                  // In a stack only the top segment gets rounded corners.
                  const isTop = !stacked || series.slice(j + 1).every((t) => value(row, t.key) === 0)
                  base += v
                  const dim = active !== null && active !== i
                  return (
                    <path
                      key={s.key}
                      d={barPath(x, y0, barW, stacked ? Math.max(0, h - (isTop ? 0 : 1.5)) : h, isTop ? 3 : 0)}
                      fill={colors[j]}
                      style={{ opacity: dim ? 0.45 : 1, transition: "opacity 150ms" }}
                    />
                  )
                })
              })}
            </g>
            <line x1={pad.left} x2={pad.left + plotW} y1={y(0)} y2={y(0)} className="stroke-foreground/30" strokeWidth={1} />
          </svg>
        )}
        {active !== null && (
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute top-2 z-10 min-w-36 rounded-lg border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md",
              tipSide === "left" ? "-translate-x-[calc(100%+12px)]" : "translate-x-3",
            )}
            style={{ left: tipSide === "left" ? tipLeft - inner / 2 : tipLeft + inner / 2 }}
          >
            <p className="mb-1 font-medium">{String(data[active][xKey])}</p>
            <ul className="space-y-0.5">
              {series.map((s, i) => (
                <li key={s.key} className="flex items-center gap-2">
                  <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: colors[i] }} />
                  <span className="text-muted-foreground">{s.label}</span>
                  <span className="ml-auto pl-3 font-medium tabular-nums">{formatValue(value(data[active], s.key))}</span>
                </li>
              ))}
              {stacked && series.length > 1 && (
                <li className="mt-1 flex border-t pt-1">
                  <span className="text-muted-foreground">Total</span>
                  <span className="ml-auto pl-3 font-medium tabular-nums">{formatValue(totals[active])}</span>
                </li>
              )}
            </ul>
          </div>
        )}
        <p className="sr-only" aria-live="polite">
          {active !== null ? describe(active) : ""}
        </p>
      </div>
      {/* Tables ignore the 1px sr-only width and grow to fit, so the wrapper does the hiding. */}
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{xLabel}</th>
              {series.map((s) => (
                <th key={s.key} scope="col">
                  {s.label}
                </th>
              ))}
              {stacked && series.length > 1 && <th scope="col">Total</th>}
            </tr>
          </thead>
          <tbody>
            {data.map((row, i) => (
              <tr key={i}>
                <th scope="row">{String(row[xKey])}</th>
                {series.map((s) => (
                  <td key={s.key}>{formatValue(value(row, s.key))}</td>
                ))}
                {stacked && series.length > 1 && <td>{formatValue(totals[i])}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export { BarChart }
export type { BarChartProps, BarChartSeries }
