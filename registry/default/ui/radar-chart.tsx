"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface RadarChartSeries {
  /** Shown in the legend, the readout and the table. */
  label: string
  /** One value per axis, in the same order as `axes`. */
  values: number[]
  /** Any CSS colour. Defaults to the next colour in the chart palette. */
  color?: string
}

interface RadarChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The measures around the circle, clockwise from the top. Three or more. */
  axes: string[]
  series: RadarChartSeries[]
  /** What the chart shows. Names it and its table for screen readers. */
  label: string
  /** The value at the outer ring. Defaults to the largest value, rounded up. */
  max?: number
  /** Rings drawn between the centre and the edge. */
  rings?: number
  /** Width and height of the chart in pixels. */
  size?: number
  /** Formats values in the readout and the table. */
  formatValue?: (value: number) => string
}

const PALETTE = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)", "var(--series-5)", "var(--series-6)"]
const defaultFormat = (value: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value)

function niceMax(value: number) {
  if (value <= 0) return 1
  const step = 10 ** Math.floor(Math.log10(value))
  for (const m of [1, 2, 2.5, 5, 10]) if (m * step >= value) return m * step
  return 10 * step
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
 * Compares a few things across several measures at once. Arrow keys step round
 * the axes and read every series' value; hover the legend to pick one out.
 */
function RadarChart({
  axes,
  series,
  label,
  max,
  rings = 4,
  size = 320,
  formatValue = defaultFormat,
  className,
  ...props
}: RadarChartProps) {
  const reduce = useReducedMotion()
  const [drawn, setDrawn] = React.useState(false)
  const [axis, setAxis] = React.useState<number | null>(null)
  const [focusSeries, setFocusSeries] = React.useState<number | null>(null)

  React.useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setDrawn(true))
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  const n = axes.length
  const top = max ?? niceMax(Math.max(0, ...series.flatMap((s) => s.values)))
  // Room around the web for the axis names.
  const pad = 58
  const c = size / 2
  const r = c - pad
  const angle = (i: number) => (i / n) * Math.PI * 2
  const at = (i: number, radius: number) => [c + radius * Math.sin(angle(i)), c - radius * Math.cos(angle(i))] as const
  const ring = (radius: number) =>
    axes
      .map((_, i) => at(i, radius))
      .map(([x, y]) => `${x},${y}`)
      .join(" ")
  const colors = series.map((s, i) => s.color ?? PALETTE[i % PALETTE.length])

  const readout = axis !== null ? `${axes[axis]}: ${series.map((s) => `${s.label} ${formatValue(s.values[axis] ?? 0)}`).join(", ")}` : ""

  const onKeyDown = (event: React.KeyboardEvent) => {
    let next: number | null = null
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = axis === null ? 0 : (axis + 1) % n
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = axis === null ? n - 1 : (axis - 1 + n) % n
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = n - 1
    else if (event.key === "Escape") return setAxis(null)
    if (next === null) return
    event.preventDefault()
    setAxis(next)
  }

  return (
    <div
      data-slot="radar-chart"
      className={cn(
        "flex w-full flex-col items-center gap-4 text-foreground [--series-1:#257de0] [--series-2:#f47230] [--series-3:#00b894] [--series-4:#f2a600] [--series-5:#ee7fac] [--series-6:#008a17] dark:[--series-1:#338ced] dark:[--series-2:#e76624] dark:[--series-3:#00a888] dark:[--series-4:#d28e05] dark:[--series-5:#e24d8b] dark:[--series-6:#0aac23]",
        className,
      )}
      {...props}
    >
      <div
        role="group"
        tabIndex={0}
        aria-label={`${label}. Use the arrow keys to read each measure.`}
        onKeyDown={onKeyDown}
        onBlur={() => setAxis(null)}
        className="w-full max-w-(--size) rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        style={{ "--size": `${size}px` } as React.CSSProperties}
      >
        <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="block h-auto w-full overflow-visible">
          {Array.from({ length: rings }, (_, k) => (
            <polygon key={k} points={ring((r * (k + 1)) / rings)} fill="none" className="stroke-border" strokeWidth={1} />
          ))}
          {axes.map((name, i) => {
            const [x, y] = at(i, r)
            const [lx, ly] = at(i, r + 14)
            const sin = Math.sin(angle(i))
            const anchor = Math.abs(sin) < 0.2 ? "middle" : sin > 0 ? "start" : "end"
            const cos = Math.cos(angle(i))
            return (
              <g key={name} onPointerEnter={() => setAxis(i)} onPointerLeave={() => setAxis(null)}>
                <line
                  x1={c}
                  y1={c}
                  x2={x}
                  y2={y}
                  strokeWidth={axis === i ? 1.5 : 1}
                  className={axis === i ? "stroke-foreground/60" : "stroke-border"}
                />
                <text
                  x={lx}
                  y={ly}
                  textAnchor={anchor}
                  dominantBaseline={cos > 0.5 ? "auto" : cos < -0.5 ? "hanging" : "central"}
                  className={cn("fill-muted-foreground text-[11px]", axis === i && "fill-foreground font-medium")}
                >
                  {name}
                </text>
                {/* A wide invisible spoke, so hovering near an axis picks it. */}
                <line x1={c} y1={c} x2={x} y2={y} stroke="transparent" strokeWidth={18} />
              </g>
            )
          })}
          {Array.from({ length: rings }, (_, k) => {
            const value = (top * (k + 1)) / rings
            return (
              <text key={k} x={c + 3} y={c - (r * (k + 1)) / rings - 2} className="fill-muted-foreground text-[9px] tabular-nums">
                {formatValue(value)}
              </text>
            )
          })}
          <g
            style={{
              transform: drawn || reduce ? "scale(1)" : "scale(0)",
              transformOrigin: `${c}px ${c}px`,
              transition: reduce ? undefined : "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {series.map((s, si) => {
              const points = axes
                .map((_, i) => at(i, (Math.min(top, Math.max(0, s.values[i] ?? 0)) / top) * r))
                .map(([x, y]) => `${x},${y}`)
                .join(" ")
              const dim = focusSeries !== null && focusSeries !== si
              return (
                <g key={s.label} className="transition-opacity duration-200" style={{ opacity: dim ? 0.15 : 1 }}>
                  <polygon
                    points={points}
                    fill={colors[si]}
                    fillOpacity={0.16}
                    stroke={colors[si]}
                    strokeWidth={2}
                    strokeLinejoin="round"
                  />
                  {axes.map((_, i) => {
                    const [x, y] = at(i, (Math.min(top, Math.max(0, s.values[i] ?? 0)) / top) * r)
                    return (
                      <circle
                        key={i}
                        cx={x}
                        cy={y}
                        r={axis === i ? 4.5 : 3}
                        fill={colors[si]}
                        className="stroke-background"
                        strokeWidth={1.5}
                      />
                    )
                  })}
                </g>
              )
            })}
          </g>
        </svg>
        <p className="sr-only" aria-live="polite">
          {readout}
        </p>
      </div>

      <ul aria-hidden="true" className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
        {series.map((s, i) => (
          <li
            key={s.label}
            onPointerEnter={() => setFocusSeries(i)}
            onPointerLeave={() => setFocusSeries(null)}
            className="flex items-center gap-2"
          >
            <span className="size-2.5 rounded-full" style={{ background: colors[i] }} />
            <span>{s.label}</span>
            {axis !== null && <span className="font-medium tabular-nums">{formatValue(s.values[axis] ?? 0)}</span>}
          </li>
        ))}
      </ul>

      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Measure</th>
              {series.map((s) => (
                <th key={s.label} scope="col">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {axes.map((name, i) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                {series.map((s) => (
                  <td key={s.label}>{formatValue(s.values[i] ?? 0)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export { RadarChart }
export type { RadarChartProps, RadarChartSeries }
