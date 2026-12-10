"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface HistogramMarker {
  value: number
  label: string
}

interface HistogramProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The raw values. The chart counts how many fall in each range. */
  values: number[]
  /** What the chart shows. Names it and its table for screen readers. */
  label: string
  /** Roughly how many bars. The ranges are rounded, so the result may differ by one or two. Defaults to Sturges' rule. */
  bins?: number
  /** Names the values, e.g. "Order value". */
  xLabel?: string
  /** Names the counts. Defaults to "Count". */
  yLabel?: string
  /** Height in pixels. The width fills the container. */
  height?: number
  /** Formats range edges, e.g. as money. */
  formatValue?: (value: number) => string
  /** Vertical lines at given values, such as a target or a limit. */
  markers?: HistogramMarker[]
  /** Draw a line at the median. */
  showMedian?: boolean
  /** Bar colour. Any CSS colour. */
  color?: string
}

const defaultFormat = (value: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value)

function niceStep(raw: number) {
  const power = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw
}

function niceTicks(max: number, count = 4) {
  const step = niceStep(Math.max(1, max) / count)
  const ticks: number[] = []
  for (let v = 0; v < max + step * 0.999; v += step) ticks.push(Number(v.toFixed(10)))
  return ticks.length > 1 ? ticks : [0, step]
}

/** Equal, rounded ranges covering every value. The last range includes its upper edge. */
function binValues(values: number[], target: number) {
  if (values.length === 0) return []
  let min = Math.min(...values)
  let max = Math.max(...values)
  if (min === max) {
    min -= 0.5
    max += 0.5
  }
  const step = niceStep((max - min) / target)
  const start = Math.floor(min / step) * step
  const count = Math.max(1, Math.ceil((max - start) / step + 1e-9))
  const bins = Array.from({ length: count }, (_, i) => ({
    from: Number((start + i * step).toFixed(10)),
    to: Number((start + (i + 1) * step).toFixed(10)),
    count: 0,
  }))
  for (const v of values) {
    const i = Math.min(count - 1, Math.floor((v - start) / step + 1e-9))
    bins[i].count++
  }
  return bins
}

function median(values: number[]) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/**
 * Shows how values are spread: bars count how many fall in each range. Focus
 * it and use the arrow keys to read each bar.
 */
function Histogram({
  values,
  label,
  bins: target,
  xLabel = "Value",
  yLabel = "Count",
  height = 260,
  formatValue = defaultFormat,
  markers = [],
  showMedian = false,
  color = "var(--series-1)",
  className,
  ...props
}: HistogramProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(0)
  const [active, setActive] = React.useState<number | null>(null)

  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(() => setWidth(el.offsetWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const bins = binValues(values, target ?? Math.ceil(Math.log2(Math.max(1, values.length)) + 1))
  const ticks = niceTicks(Math.max(0, ...bins.map((b) => b.count)))
  const top = ticks[ticks.length - 1]
  const lines = [...markers, ...(showMedian && values.length ? [{ value: median(values), label: "Median" }] : [])]
  const pad = { top: lines.length ? 22 : 10, right: 12, bottom: 28, left: 40 }
  const plotW = Math.max(0, width - pad.left - pad.right)
  const plotH = height - pad.top - pad.bottom
  const lo = bins[0]?.from ?? 0
  const hi = bins[bins.length - 1]?.to ?? 1
  const x = (v: number) => pad.left + ((v - lo) / (hi - lo || 1)) * plotW
  const y = (v: number) => pad.top + plotH - (v / top) * plotH
  const total = values.length
  const share = (n: number) => (total ? Math.round((n / total) * 100) : 0)
  // Label every edge if they fit, otherwise every second or third.
  const every = Math.max(1, Math.ceil((bins.length + 1) / Math.max(1, Math.floor(plotW / 56))))

  const describe = (i: number) => {
    const bin = bins[i]
    return `${formatValue(bin.from)} to ${formatValue(bin.to)}: ${bin.count} (${share(bin.count)}%)`
  }

  const indexAt = (clientX: number) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect || !bins.length) return null
    const v = lo + ((clientX - rect.left - pad.left) / (plotW || 1)) * (hi - lo)
    if (v < lo || v > hi) return null
    return Math.min(bins.length - 1, Math.floor(((v - lo) / (hi - lo)) * bins.length))
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!bins.length) return
    const last = bins.length - 1
    const now = active ?? -1
    const next: Record<string, number> = {
      ArrowRight: Math.min(last, now + 1),
      ArrowLeft: Math.max(0, now < 0 ? 0 : now - 1),
      Home: 0,
      End: last,
    }
    if (event.key === "Escape") return setActive(null)
    if (!(event.key in next)) return
    event.preventDefault()
    setActive(next[event.key])
  }

  const barW = bins.length ? plotW / bins.length : 0
  const tipLeft = active === null ? 0 : x(bins[active].from) + barW / 2

  return (
    <div
      data-slot="histogram"
      className={cn("w-full text-foreground [--series-1:#257de0] dark:[--series-1:#338ced]", className)}
      {...props}
    >
      <div
        ref={ref}
        role="group"
        tabIndex={0}
        aria-label={`${label}. Use the left and right arrow keys to read each bar.`}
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
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={pad.left} x2={pad.left + plotW} y1={y(tick)} y2={y(tick)} className="stroke-border" strokeWidth={1} />
                <text x={pad.left - 10} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-xs tabular-nums">
                  {tick}
                </text>
              </g>
            ))}
            {bins.map((bin, i) => {
              const h = plotH - (y(bin.count) - pad.top)
              return (
                <rect
                  key={bin.from}
                  x={x(bin.from) + 1}
                  y={y(bin.count)}
                  width={Math.max(0, barW - 2)}
                  height={Math.max(0, h)}
                  rx={2}
                  fill={color}
                  opacity={active === null || active === i ? 1 : 0.45}
                />
              )
            })}
            {[...bins.map((b) => b.from), hi].map((edge, i) =>
              i % every === 0 || i === bins.length ? (
                <text
                  key={edge}
                  x={x(edge)}
                  y={height - 8}
                  textAnchor={i === 0 ? "start" : i === bins.length ? "end" : "middle"}
                  className="fill-muted-foreground text-xs tabular-nums"
                >
                  {formatValue(edge)}
                </text>
              ) : null,
            )}
            {lines.map((line) => {
              const lx = Math.min(pad.left + plotW, Math.max(pad.left, x(line.value)))
              return (
                <g key={line.label}>
                  <line
                    x1={lx}
                    x2={lx}
                    y1={pad.top - 4}
                    y2={pad.top + plotH}
                    className="stroke-foreground/70"
                    strokeDasharray="3 3"
                    strokeWidth={1.5}
                  />
                  <text x={lx} y={pad.top - 8} textAnchor="middle" className="fill-foreground text-xs font-medium">
                    {line.label}
                  </text>
                </g>
              )
            })}
          </svg>
        )}
        {active !== null && (
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute top-2 z-10 rounded-lg border bg-popover px-3 py-2 text-sm whitespace-nowrap text-popover-foreground shadow-md",
              tipLeft > width / 2 ? "-translate-x-[calc(100%+12px)]" : "translate-x-3",
            )}
            style={{ left: tipLeft }}
          >
            <p className="font-medium tabular-nums">
              {formatValue(bins[active].from)} – {formatValue(bins[active].to)}
            </p>
            <p className="text-muted-foreground tabular-nums">
              {bins[active].count} {yLabel.toLowerCase()} · {share(bins[active].count)}%
            </p>
          </div>
        )}
        <p className="sr-only" aria-live="polite">
          {active !== null ? describe(active) : ""}
        </p>
      </div>
      {lines.length > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">{lines.map((line) => `${line.label}: ${formatValue(line.value)}`).join(" · ")}</p>
      )}
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{xLabel}</th>
              <th scope="col">{yLabel}</th>
            </tr>
          </thead>
          <tbody>
            {bins.map((bin) => (
              <tr key={bin.from}>
                <th scope="row">
                  {formatValue(bin.from)} to {formatValue(bin.to)}
                </th>
                <td>{bin.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export { Histogram }
export type { HistogramProps, HistogramMarker }
