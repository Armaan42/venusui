"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

type Row = Record<string, string | number | null>

interface StackedBarSeries {
  key: string
  label: string
  /** Any CSS colour. Defaults to the next colour in the chart palette. */
  color?: string
}

interface StackedBarChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** One row per bar. */
  data: Row[]
  /** The field used for the bar labels. */
  xKey: string
  /** The parts of each bar, bottom first. */
  series: StackedBarSeries[]
  /** What the chart shows. Names it and its table for screen readers. */
  label: string
  /** Show amounts, or each part's share of its bar. */
  mode?: "stacked" | "percent"
  /** Height in pixels. The width fills the container. */
  height?: number
  /** Formats amounts in the axis, tooltip and table. */
  formatValue?: (value: number) => string
  /** Write each bar's total above it (amounts only). */
  showTotals?: boolean
  /** Names the bars in the readout and the table. */
  xLabel?: string
}

const PALETTE = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)", "var(--series-5)", "var(--series-6)"]

const defaultFormat = (value: number) =>
  new Intl.NumberFormat("en-US", { notation: Math.abs(value) >= 10_000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value)

const read = (row: Row, key: string) => {
  const n = Number(row[key])
  return Number.isFinite(n) && n > 0 ? n : 0
}

function niceTicks(max: number, count = 4) {
  const raw = Math.max(max, 1) / count
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw
  const ticks: number[] = []
  for (let v = 0; v < max + step * 0.999; v += step) ticks.push(Number(v.toFixed(10)))
  return ticks.length > 1 ? ticks : [0, step]
}

/**
 * Bars split into parts, to compare totals and what they're made of. Switch to
 * percent to compare the mix. Focus it and use the arrow keys to read each bar.
 */
function StackedBarChart({
  data,
  xKey,
  series,
  label,
  mode = "stacked",
  height = 280,
  formatValue = defaultFormat,
  showTotals = true,
  xLabel = xKey,
  className,
  ...props
}: StackedBarChartProps) {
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

  const percent = mode === "percent"
  const colors = series.map((s, i) => s.color ?? PALETTE[i % PALETTE.length])
  const shown = series.filter((s) => !hidden.includes(s.key))
  const totals = data.map((row) => shown.reduce((sum, s) => sum + read(row, s.key), 0))
  const ticks = percent ? [0, 25, 50, 75, 100] : niceTicks(Math.max(0, ...totals))
  const top = ticks[ticks.length - 1]
  const totalsOn = showTotals && !percent
  const pad = { top: totalsOn ? 22 : 10, right: 8, bottom: 28, left: percent ? 44 : 48 }
  const plotW = Math.max(0, width - pad.left - pad.right)
  const plotH = height - pad.top - pad.bottom
  const band = data.length ? plotW / data.length : 0
  const barW = Math.min(56, band * 0.62)
  const y = (v: number) => pad.top + plotH - (v / top) * plotH
  const tickText = (t: number) => (percent ? `${t}%` : formatValue(t))
  const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0)
  const partText = (row: number, key: string) => {
    const v = read(data[row], key)
    return percent ? `${pct(v, totals[row])}% (${formatValue(v)})` : formatValue(v)
  }
  const describe = (i: number) =>
    `${String(data[i][xKey])}: ${shown.map((s) => `${s.label} ${partText(i, s.key)}`).join(", ")}. Total ${formatValue(totals[i])}.`

  const indexAt = (clientX: number) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect || !data.length) return null
    const i = Math.floor((clientX - rect.left - pad.left) / (band || 1))
    return i >= 0 && i < data.length ? i : null
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!data.length) return
    const last = data.length - 1
    const now = active ?? -1
    const next: Record<string, number> = { ArrowRight: Math.min(last, now + 1), ArrowLeft: Math.max(0, now - 1), Home: 0, End: last }
    if (event.key === "Escape") return setActive(null)
    if (!(event.key in next)) return
    event.preventDefault()
    setActive(next[event.key])
  }

  const tipLeft = active === null ? 0 : pad.left + band * active + band / 2

  return (
    <div
      data-slot="stacked-bar-chart"
      className={cn(
        "w-full text-foreground [--series-1:#257de0] [--series-2:#f47230] [--series-3:#00b894] [--series-4:#f2a600] [--series-5:#ee7fac] [--series-6:#008a17] dark:[--series-1:#338ced] dark:[--series-2:#e76624] dark:[--series-3:#00a888] dark:[--series-4:#d28e05] dark:[--series-5:#e24d8b] dark:[--series-6:#0aac23]",
        className,
      )}
      {...props}
    >
      {series.length > 1 && (
        <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="Series">
          {series.map((s, i) => {
            const on = !hidden.includes(s.key)
            return (
              <li key={s.key}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    if (on && hidden.length === series.length - 1) return
                    setHidden(on ? [...hidden, s.key] : hidden.filter((k) => k !== s.key))
                  }}
                  className="flex items-center gap-2 rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:text-foreground"
                >
                  <span className="size-2.5 rounded-[3px]" style={{ background: colors[i], opacity: on ? 1 : 0.35 }} />
                  <span className={on ? "" : "line-through"}>{s.label}</span>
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
                  {tickText(tick)}
                </text>
              </g>
            ))}
            {data.map((row, i) => {
              const cx = pad.left + band * i + band / 2
              let base = 0
              return (
                <g key={i} opacity={active === null || active === i ? 1 : 0.5}>
                  {series.map((s, si) => {
                    if (hidden.includes(s.key)) return null
                    const raw = read(row, s.key)
                    const v = percent ? (totals[i] ? (raw / totals[i]) * 100 : 0) : raw
                    const y0 = y(base)
                    base += v
                    const y1 = y(base)
                    return v > 0 ? (
                      <rect
                        key={s.key}
                        x={cx - barW / 2}
                        y={y1}
                        width={barW}
                        height={Math.max(0, y0 - y1 - 1)}
                        fill={colors[si]}
                        rx={1.5}
                      />
                    ) : null
                  })}
                  {totalsOn && totals[i] > 0 && (
                    <text x={cx} y={y(totals[i]) - 6} textAnchor="middle" className="fill-foreground text-xs font-medium tabular-nums">
                      {formatValue(totals[i])}
                    </text>
                  )}
                  <text x={cx} y={height - 8} textAnchor="middle" className="fill-muted-foreground text-xs">
                    {String(row[xKey])}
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
              "pointer-events-none absolute top-2 z-10 min-w-40 rounded-lg border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md",
              tipLeft > width / 2 ? "-translate-x-[calc(100%+16px)]" : "translate-x-4",
            )}
            style={{ left: tipLeft }}
          >
            <p className="mb-1 font-medium">{String(data[active][xKey])}</p>
            <ul className="space-y-0.5">
              {[...series.map((s, i) => ({ s, i }))].reverse().map(({ s, i }) =>
                hidden.includes(s.key) ? null : (
                  <li key={s.key} className="flex items-center gap-2">
                    <span className="size-2 shrink-0 rounded-[2px]" style={{ background: colors[i] }} />
                    <span className="text-muted-foreground">{s.label}</span>
                    <span className="ml-auto pl-3 font-medium tabular-nums">{partText(active, s.key)}</span>
                  </li>
                ),
              )}
            </ul>
            <p className="mt-1 flex justify-between border-t pt-1">
              <span className="text-muted-foreground">Total</span>
              <span className="font-medium tabular-nums">{formatValue(totals[active])}</span>
            </p>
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
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row, i) => (
              <tr key={i}>
                <th scope="row">{String(row[xKey])}</th>
                {series.map((s) => (
                  <td key={s.key}>{formatValue(read(row, s.key))}</td>
                ))}
                <td>{formatValue(series.reduce((sum, s) => sum + read(row, s.key), 0))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export { StackedBarChart }
export type { StackedBarChartProps, StackedBarSeries }
