"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface LineChartSeries {
  /** The key in each data row that holds this series' values. Missing values leave a gap. */
  key: string
  /** Shown in the legend, tooltip and table. */
  label: string
  /** Any CSS colour. Defaults to the next colour in the chart palette. */
  color?: string
  /** Draw a dashed line, e.g. for a forecast or last year. */
  dashed?: boolean
}

interface LineChartReference {
  value: number
  /** Shown at the right end of the line, e.g. "Target". */
  label: string
}

type Row = Record<string, string | number | null | undefined>

interface LineChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** One row per point along the x-axis. */
  data: Row[]
  /** The key in each row that holds the x-axis label. */
  xKey: string
  series: LineChartSeries[]
  /** What the chart shows. Names it and its data table for screen readers. */
  label: string
  /** Height of the plot in pixels. */
  height?: number
  /** Formats values on the y-axis, in the tooltip and in the table. */
  formatValue?: (value: number) => string
  /** Horizontal lines for targets or limits. */
  referenceLines?: LineChartReference[]
  /** Start the y-axis at zero. Turn off to fit the axis to the data. */
  includeZero?: boolean
  /** Smooth curves or straight lines between points. */
  curve?: "smooth" | "linear"
  /** Heading for the x column in the screen-reader table. */
  xLabel?: string
}

const PALETTE = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)", "var(--series-5)", "var(--series-6)"]

const defaultFormat = (value: number) =>
  new Intl.NumberFormat("en-US", { notation: Math.abs(value) >= 10_000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value)

const read = (row: Row, key: string) => {
  const v = row[key]
  if (v === null || v === undefined || v === "") return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/** Round ticks covering min to max, with about `count` steps. */
function niceTicks(min: number, max: number, count = 4) {
  if (min === max) {
    min -= 1
    max += 1
  }
  const raw = (max - min) / count
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw
  const start = Math.floor(min / step) * step
  const ticks: number[] = []
  for (let v = start; v < max + step * 0.999; v += step) ticks.push(Number(v.toFixed(10)))
  return ticks
}

/** Monotone cubic path through the points, so the curve never overshoots them. */
function smooth(points: { x: number; y: number }[]) {
  if (points.length < 3) return points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ")
  const n = points.length
  const slopes: number[] = []
  for (let i = 0; i < n - 1; i++) slopes.push((points[i + 1].y - points[i].y) / (points[i + 1].x - points[i].x || 1))
  const t = [slopes[0]]
  for (let i = 1; i < n - 1; i++) t.push(slopes[i - 1] * slopes[i] <= 0 ? 0 : (slopes[i - 1] + slopes[i]) / 2)
  t.push(slopes[n - 2])
  let d = `M${points[0].x} ${points[0].y}`
  for (let i = 0; i < n - 1; i++) {
    const p = points[i]
    const q = points[i + 1]
    const dx = (q.x - p.x) / 3
    d += ` C${p.x + dx} ${p.y + t[i] * dx} ${q.x - dx} ${q.y - t[i + 1] * dx} ${q.x} ${q.y}`
  }
  return d
}

/**
 * Lines for one or more series, with gaps for missing values, dashed series,
 * reference lines and a legend that hides and shows series. Hover, or focus it
 * and use the arrow keys, to read every value at a point.
 */
function LineChart({
  data,
  xKey,
  series,
  label,
  height = 260,
  formatValue = defaultFormat,
  referenceLines = [],
  includeZero = true,
  curve = "smooth",
  xLabel = xKey,
  className,
  ...props
}: LineChartProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(0)
  const [active, setActive] = React.useState<number | null>(null)
  const [hidden, setHidden] = React.useState<string[]>([])

  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(() => setWidth(el.offsetWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const colors = series.map((s, i) => s.color ?? PALETTE[i % PALETTE.length])
  const shown = series.filter((s) => !hidden.includes(s.key))
  const values = [
    ...data.flatMap((row) => shown.map((s) => read(row, s.key)).filter((v): v is number => v !== null)),
    ...referenceLines.map((r) => r.value),
  ]
  const lo = values.length ? Math.min(...values) : 0
  const hi = values.length ? Math.max(...values) : 1
  const ticks = niceTicks(includeZero ? Math.min(0, lo) : lo, includeZero ? Math.max(0, hi) : hi)
  const bottom = ticks[0]
  const top = ticks[ticks.length - 1]
  const tickLabels = ticks.map(formatValue)
  const pad = { top: 12, right: referenceLines.length ? 64 : 12, bottom: 28, left: Math.max(...tickLabels.map((t) => t.length)) * 7 + 12 }
  const plotW = Math.max(0, width - pad.left - pad.right)
  const plotH = height - pad.top - pad.bottom
  const x = (i: number) => pad.left + (data.length > 1 ? (i / (data.length - 1)) * plotW : plotW / 2)
  const y = (v: number) => pad.top + plotH - ((v - bottom) / (top - bottom || 1)) * plotH

  const every = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(plotW / 72))))
  const xLabels = data
    .map((_, i) => i)
    .filter((i) => i === 0 || i === data.length - 1 || (i % every === 0 && data.length - 1 - i >= every / 2))

  // Split each series into runs of consecutive values, so missing data leaves a gap.
  const pathFor = (key: string) => {
    const runs: { x: number; y: number }[][] = []
    let run: { x: number; y: number }[] = []
    data.forEach((row, i) => {
      const v = read(row, key)
      if (v === null) {
        if (run.length) runs.push(run)
        run = []
      } else run.push({ x: x(i), y: y(v) })
    })
    if (run.length) runs.push(run)
    return runs.map((r) => (curve === "smooth" ? smooth(r) : r.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" "))).join(" ")
  }
  // Lone points between gaps would be invisible as lines, so they get a dot.
  const lonePoints = (key: string) =>
    data
      .map((row, i) => ({ i, v: read(row, key) }))
      .filter(({ i, v }) => v !== null && read(data[i - 1] ?? {}, key) === null && read(data[i + 1] ?? {}, key) === null)

  const indexAt = (clientX: number) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect || !data.length) return null
    const share = (clientX - rect.left - pad.left) / (plotW || 1)
    return Math.max(0, Math.min(data.length - 1, Math.round(share * (data.length - 1))))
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

  const valueText = (row: Row, key: string) => {
    const v = read(row, key)
    return v === null ? "no data" : formatValue(v)
  }
  const describe = (i: number) => `${data[i][xKey]}: ${shown.map((s) => `${s.label} ${valueText(data[i], s.key)}`).join(", ")}`

  const tipLeft = active !== null ? x(active) : 0
  const tipSide = tipLeft > width * 0.6 ? "left" : "right"

  return (
    <div
      data-slot="line-chart"
      className={cn(
        "w-full text-foreground [--series-1:#257de0] [--series-2:#f47230] [--series-3:#00b894] [--series-4:#f2a600] [--series-5:#ee7fac] [--series-6:#008a17] dark:[--series-1:#338ced] dark:[--series-2:#e76624] dark:[--series-3:#00a888] dark:[--series-4:#d28e05] dark:[--series-5:#e24d8b] dark:[--series-6:#0aac23]",
        className,
      )}
      {...props}
    >
      {series.length > 1 && (
        <ul className="mb-3 flex flex-wrap gap-1" aria-label="Series">
          {series.map((s, i) => {
            const on = !hidden.includes(s.key)
            return (
              <li key={s.key}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setHidden((h) => (on ? (shown.length > 1 ? [...h, s.key] : h) : h.filter((k) => k !== s.key)))}
                  className={cn(
                    "inline-flex h-7 items-center gap-2 rounded-md px-2 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                    on ? "text-foreground" : "text-muted-foreground line-through",
                  )}
                >
                  <svg width="14" height="4" aria-hidden="true" className="shrink-0">
                    <line
                      x1="1"
                      x2="13"
                      y1="2"
                      y2="2"
                      stroke={colors[i]}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeDasharray={s.dashed ? "3 3" : undefined}
                      opacity={on ? 1 : 0.4}
                    />
                  </svg>
                  {s.label}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <div
        ref={ref}
        role="group"
        tabIndex={0}
        aria-label={`${label}. Use the left and right arrow keys to read each point.`}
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
            {ticks.map((tick, i) => (
              <g key={tick}>
                <line
                  x1={pad.left}
                  x2={pad.left + plotW}
                  y1={y(tick)}
                  y2={y(tick)}
                  className={tick === 0 && bottom < 0 ? "stroke-foreground/40" : "stroke-border"}
                  strokeWidth={1}
                />
                <text x={pad.left - 10} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-xs tabular-nums">
                  {tickLabels[i]}
                </text>
              </g>
            ))}
            {xLabels.map((i) => (
              <text
                key={i}
                x={x(i)}
                y={height - 8}
                textAnchor={i === 0 && data.length > 1 ? "start" : i === data.length - 1 && data.length > 1 ? "end" : "middle"}
                className="fill-muted-foreground text-xs"
              >
                {String(data[i][xKey])}
              </text>
            ))}
            {referenceLines.map((r) => (
              <g key={r.label}>
                <line
                  x1={pad.left}
                  x2={pad.left + plotW}
                  y1={y(r.value)}
                  y2={y(r.value)}
                  className="stroke-foreground/50"
                  strokeDasharray="2 4"
                  strokeWidth={1.5}
                />
                <text x={pad.left + plotW + 8} y={y(r.value)} dy="0.32em" className="fill-muted-foreground text-xs">
                  {r.label}
                </text>
              </g>
            ))}
            {series.map((s, i) =>
              hidden.includes(s.key) ? null : (
                <g key={s.key}>
                  <path
                    d={pathFor(s.key)}
                    fill="none"
                    stroke={colors[i]}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={s.dashed ? "6 5" : undefined}
                  />
                  {lonePoints(s.key).map(({ i: k, v }) => (
                    <circle key={k} cx={x(k)} cy={y(v as number)} r={2.5} fill={colors[i]} />
                  ))}
                </g>
              ),
            )}
            {active !== null && (
              <g className="pointer-events-none">
                <line x1={x(active)} x2={x(active)} y1={pad.top} y2={pad.top + plotH} className="stroke-foreground/25" strokeWidth={1} />
                {series.map((s, i) => {
                  const v = read(data[active], s.key)
                  if (hidden.includes(s.key) || v === null) return null
                  return (
                    <circle key={s.key} cx={x(active)} cy={y(v)} r={4.5} fill={colors[i]} className="stroke-background" strokeWidth={2} />
                  )
                })}
              </g>
            )}
          </svg>
        )}
        {active !== null && (
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute top-2 z-10 min-w-36 rounded-lg border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md",
              tipSide === "left" ? "-translate-x-[calc(100%+12px)]" : "translate-x-3",
            )}
            style={{ left: tipLeft }}
          >
            <p className="mb-1 font-medium">{String(data[active][xKey])}</p>
            <ul className="space-y-0.5">
              {series.map((s, i) =>
                hidden.includes(s.key) ? null : (
                  <li key={s.key} className="flex items-center gap-2">
                    <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: colors[i] }} />
                    <span className="text-muted-foreground">{s.label}</span>
                    <span className="ml-auto pl-3 font-medium tabular-nums">{valueText(data[active], s.key)}</span>
                  </li>
                ),
              )}
            </ul>
          </div>
        )}
        <p className="sr-only" aria-live="polite">
          {active !== null ? describe(active) : ""}
        </p>
      </div>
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
            </tr>
          </thead>
          <tbody>
            {data.map((row, i) => (
              <tr key={i}>
                <th scope="row">{String(row[xKey])}</th>
                {series.map((s) => (
                  <td key={s.key}>{valueText(row, s.key)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export { LineChart }
export type { LineChartProps, LineChartSeries, LineChartReference }
