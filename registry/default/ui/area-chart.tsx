"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface AreaChartSeries {
  /** The key in each data row that holds this series' values. */
  key: string
  /** Shown in the legend, tooltip and table. */
  label: string
  /** Any CSS colour. Defaults to the next colour in the chart palette. */
  color?: string
}

type Row = Record<string, string | number>

interface AreaChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** One row per point along the x-axis, e.g. one per day. */
  data: Row[]
  /** The key in each row that holds the x-axis label. */
  xKey: string
  series: AreaChartSeries[]
  /** What the chart shows. Names the chart and its data table for screen readers. */
  label: string
  /** Height of the plot in pixels. */
  height?: number
  /** Formats values on the y-axis, in the tooltip and in the table. */
  formatValue?: (value: number) => string
  /** Smooth curves (default) or straight lines between points. */
  curve?: "smooth" | "linear"
  /** Heading for the x column in the screen-reader table, e.g. "Week". */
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

/** A smooth path that never overshoots the points (monotone cubic interpolation). */
function smoothPath(points: { x: number; y: number }[]) {
  if (points.length < 3) return points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ")
  const n = points.length
  const slopes: number[] = []
  for (let i = 0; i < n - 1; i++) slopes.push((points[i + 1].y - points[i].y) / (points[i + 1].x - points[i].x))
  const tangents = [slopes[0]]
  for (let i = 1; i < n - 1; i++) tangents.push(slopes[i - 1] * slopes[i] <= 0 ? 0 : (slopes[i - 1] + slopes[i]) / 2)
  tangents.push(slopes[n - 2])
  for (let i = 0; i < n - 1; i++) {
    if (slopes[i] === 0) {
      tangents[i] = 0
      tangents[i + 1] = 0
      continue
    }
    const a = tangents[i] / slopes[i]
    const b = tangents[i + 1] / slopes[i]
    const h = a * a + b * b
    if (h > 9) {
      const t = 3 / Math.sqrt(h)
      tangents[i] = t * a * slopes[i]
      tangents[i + 1] = t * b * slopes[i]
    }
  }
  let d = `M${points[0].x} ${points[0].y}`
  for (let i = 0; i < n - 1; i++) {
    const p = points[i]
    const q = points[i + 1]
    const dx = (q.x - p.x) / 3
    d += ` C${p.x + dx} ${p.y + tangents[i] * dx} ${q.x - dx} ${q.y - tangents[i + 1] * dx} ${q.x} ${q.y}`
  }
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

/**
 * An area chart for one or more series over time. Hover, or focus it and use
 * the arrow keys, to read every value at a point. With two or more series it
 * shows a legend. Screen readers get the full data as a table.
 */
function AreaChart({
  data,
  xKey,
  series,
  label,
  height = 260,
  formatValue = defaultFormat,
  curve = "smooth",
  xLabel = xKey,
  className,
  ...props
}: AreaChartProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(0)
  const [active, setActive] = React.useState<number | null>(null)
  const [revealed, setRevealed] = React.useState(false)
  const reduce = useReducedMotion()
  const id = React.useId().replace(/[^\w-]/g, "")

  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(() => setWidth(el.offsetWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Sweep the areas in from the left once there's room to draw them.
  React.useEffect(() => {
    if (!width || revealed) return
    // Two frames: the hidden state has to be painted once for the sweep to animate.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setRevealed(true))
    })
    return () => cancelAnimationFrame(frame)
  }, [width, revealed])

  const colors = series.map((s, i) => s.color ?? PALETTE[i % PALETTE.length])
  const values = data.flatMap((row) => series.map((s) => Number(row[s.key]) || 0))
  const ticks = niceTicks(Math.max(0, ...values))
  const top = ticks[ticks.length - 1]
  const tickLabels = ticks.map(formatValue)
  const left = Math.max(...tickLabels.map((t) => t.length)) * 7 + 12
  const pad = { top: 12, right: 12, bottom: 28, left }
  const plotW = Math.max(0, width - pad.left - pad.right)
  const plotH = height - pad.top - pad.bottom
  const x = (i: number) => pad.left + (data.length > 1 ? (i / (data.length - 1)) * plotW : plotW / 2)
  const y = (v: number) => pad.top + plotH - (v / top) * plotH

  // Label as many x positions as fit, always including the first and last.
  const xLabelEvery = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(plotW / 72))))
  const xLabels = data
    .map((_, i) => i)
    .filter((i) => i === 0 || i === data.length - 1 || (i % xLabelEvery === 0 && data.length - 1 - i >= xLabelEvery / 2))

  const pointsFor = (key: string) => data.map((row, i) => ({ x: x(i), y: y(Number(row[key]) || 0) }))
  const lineFor = (key: string) => {
    const points = pointsFor(key)
    return curve === "smooth" ? smoothPath(points) : points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ")
  }

  const indexAt = (clientX: number) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect || data.length === 0) return null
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

  const describe = (i: number) =>
    `${data[i][xKey]}: ${series.map((s) => `${s.label} ${formatValue(Number(data[i][s.key]) || 0)}`).join(", ")}`

  const tipLeft = active !== null ? x(active) : 0
  const tipSide = tipLeft > width * 0.6 ? "left" : "right"

  return (
    <div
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
              <span className="h-0.5 w-3.5 rounded-full" style={{ background: colors[i] }} />
              {s.label}
            </li>
          ))}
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
            <defs>
              <clipPath id={`${id}-reveal`}>
                <rect
                  x={pad.left}
                  y={0}
                  width={plotW + 8}
                  height={height}
                  style={{
                    transform: revealed || reduce ? "scaleX(1)" : "scaleX(0)",
                    transformOrigin: `${pad.left}px 0`,
                    transition: reduce ? undefined : "transform 900ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                />
              </clipPath>
            </defs>
            {ticks.map((tick, i) => (
              <g key={tick}>
                <line x1={pad.left} x2={pad.left + plotW} y1={y(tick)} y2={y(tick)} className="stroke-border" strokeWidth={1} />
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
            <g clipPath={`url(#${id}-reveal)`}>
              {series.map((s, i) => {
                const line = lineFor(s.key)
                return (
                  <g key={s.key}>
                    <path
                      d={`${line} L${x(data.length - 1)} ${y(0)} L${x(0)} ${y(0)} Z`}
                      fill={colors[i]}
                      fillOpacity={series.length > 1 ? 0.08 : 0.12}
                    />
                    <path d={line} fill="none" stroke={colors[i]} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                )
              })}
            </g>
            {active !== null && (
              <g className="pointer-events-none">
                <line x1={x(active)} x2={x(active)} y1={pad.top} y2={pad.top + plotH} className="stroke-foreground/25" strokeWidth={1} />
                {series.map((s, i) => (
                  <circle
                    key={s.key}
                    cx={x(active)}
                    cy={y(Number(data[active][s.key]) || 0)}
                    r={4.5}
                    fill={colors[i]}
                    className="stroke-background"
                    strokeWidth={2}
                  />
                ))}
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
              {series.map((s, i) => (
                <li key={s.key} className="flex items-center gap-2">
                  <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: colors[i] }} />
                  <span className="text-muted-foreground">{s.label}</span>
                  <span className="ml-auto pl-3 font-medium tabular-nums">{formatValue(Number(data[active][s.key]) || 0)}</span>
                </li>
              ))}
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
            </tr>
          </thead>
          <tbody>
            {data.map((row, i) => (
              <tr key={i}>
                <th scope="row">{String(row[xKey])}</th>
                {series.map((s) => (
                  <td key={s.key}>{formatValue(Number(row[s.key]) || 0)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export { AreaChart }
export type { AreaChartProps, AreaChartSeries }
