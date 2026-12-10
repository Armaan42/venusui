"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface ScatterPoint {
  /** Names the point in the tooltip, the readout and the table. */
  label: string
  x: number
  y: number
  /** Optional third value, drawn as the point's size. */
  size?: number
  /** Key of the group the point belongs to. */
  group?: string
}

interface ScatterGroup {
  key: string
  label: string
  /** Any CSS colour. Defaults to the chart palette. */
  color?: string
}

interface ScatterPlotProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  data: ScatterPoint[]
  /** What the plot shows. Names it and its table for screen readers. */
  label: string
  /** Names the x-axis, e.g. "Price". */
  xLabel: string
  /** Names the y-axis, e.g. "Rating". */
  yLabel: string
  /** Names the size value, e.g. "Reviews". */
  sizeLabel?: string
  groups?: ScatterGroup[]
  /** Height in pixels. */
  height?: number
  formatX?: (value: number) => string
  formatY?: (value: number) => string
  formatSize?: (value: number) => string
  /** Draw a least-squares trend line through all the points. */
  trend?: boolean
}

const PALETTE = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)", "var(--series-5)", "var(--series-6)"]
const plain = (value: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value)

function niceTicks(min: number, max: number, count = 5) {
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

function fit(points: ScatterPoint[]) {
  const n = points.length
  if (n < 2) return null
  const mx = points.reduce((s, p) => s + p.x, 0) / n
  const my = points.reduce((s, p) => s + p.y, 0) / n
  let sxy = 0
  let sxx = 0
  let syy = 0
  for (const p of points) {
    sxy += (p.x - mx) * (p.y - my)
    sxx += (p.x - mx) ** 2
    syy += (p.y - my) ** 2
  }
  if (!sxx) return null
  const slope = sxy / sxx
  return { slope, intercept: my - slope * mx, r: syy ? sxy / Math.sqrt(sxx * syy) : 0 }
}

/**
 * Points plotted by two values, optionally sized by a third and coloured by
 * group, with a trend line. Hover a point, or focus the plot and use the arrow
 * keys to step through points from left to right.
 */
function ScatterPlot({
  data,
  label,
  xLabel,
  yLabel,
  sizeLabel = "Size",
  groups = [],
  height = 320,
  formatX = plain,
  formatY = plain,
  formatSize = plain,
  trend = false,
  className,
  ...props
}: ScatterPlotProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(0)
  const [active, setActive] = React.useState<number | null>(null)
  const [focusGroup, setFocusGroup] = React.useState<string | null>(null)
  const id = `sp${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`

  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(() => setWidth(el.offsetWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Points in reading order, left to right, so the arrow keys move sensibly.
  const order = data.map((_, i) => i).sort((a, b) => data[a].x - data[b].x || data[a].y - data[b].y)
  const colorOf = (p: ScatterPoint) => {
    const g = groups.findIndex((group) => group.key === p.group)
    return g < 0 ? PALETTE[0] : (groups[g].color ?? PALETTE[g % PALETTE.length])
  }
  const groupLabel = (p: ScatterPoint) => groups.find((g) => g.key === p.group)?.label

  const xs = data.map((p) => p.x)
  const ys = data.map((p) => p.y)
  const xTicks = xs.length ? niceTicks(Math.min(...xs), Math.max(...xs)) : [0, 1]
  const yTicks = ys.length ? niceTicks(Math.min(...ys), Math.max(...ys), 4) : [0, 1]
  const yTickLabels = yTicks.map(formatY)
  const pad = { top: 16, right: 16, bottom: 46, left: Math.max(...yTickLabels.map((t) => t.length)) * 7 + 30 }
  const plotW = Math.max(0, width - pad.left - pad.right)
  const plotH = height - pad.top - pad.bottom
  const x0 = xTicks[0]
  const x1 = xTicks[xTicks.length - 1]
  const y0 = yTicks[0]
  const y1 = yTicks[yTicks.length - 1]
  const sx = (v: number) => pad.left + ((v - x0) / (x1 - x0 || 1)) * plotW
  const sy = (v: number) => pad.top + plotH - ((v - y0) / (y1 - y0 || 1)) * plotH
  const maxSize = Math.max(0, ...data.map((p) => p.size ?? 0))
  const radius = (p: ScatterPoint) => (p.size !== undefined && maxSize > 0 ? 4 + Math.sqrt(Math.max(0, p.size) / maxSize) * 14 : 5)
  const xEvery = Math.max(1, Math.ceil(xTicks.length / Math.max(2, Math.floor(plotW / 64))))
  const line = trend ? fit(data) : null

  const nearest = (clientX: number, clientY: number) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return null
    const px = clientX - rect.left
    const py = clientY - rect.top
    let best: number | null = null
    let bestD = Infinity
    data.forEach((p, i) => {
      const d = Math.hypot(sx(p.x) - px, sy(p.y) - py) - radius(p)
      if (d < bestD) {
        bestD = d
        best = i
      }
    })
    return bestD <= 24 ? best : null
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!order.length) return
    const pos = active === null ? -1 : order.indexOf(active)
    const next =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? order[Math.min(order.length - 1, pos + 1)]
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? order[pos < 0 ? order.length - 1 : Math.max(0, pos - 1)]
          : event.key === "Home"
            ? order[0]
            : event.key === "End"
              ? order[order.length - 1]
              : null
    if (next === null) {
      if (event.key === "Escape") setActive(null)
      return
    }
    event.preventDefault()
    setActive(next)
  }

  const describe = (p: ScatterPoint) =>
    [
      p.label,
      groupLabel(p),
      `${xLabel} ${formatX(p.x)}`,
      `${yLabel} ${formatY(p.y)}`,
      p.size !== undefined ? `${sizeLabel} ${formatSize(p.size)}` : null,
    ]
      .filter(Boolean)
      .join(", ")

  const activePoint = active !== null ? data[active] : null
  const tipX = activePoint ? sx(activePoint.x) : 0
  const tipY = activePoint ? sy(activePoint.y) : 0

  return (
    <div
      data-slot="scatter-plot"
      className={cn(
        "w-full text-foreground [--series-1:#257de0] [--series-2:#f47230] [--series-3:#00b894] [--series-4:#f2a600] [--series-5:#ee7fac] [--series-6:#008a17] dark:[--series-1:#338ced] dark:[--series-2:#e76624] dark:[--series-3:#00a888] dark:[--series-4:#d28e05] dark:[--series-5:#e24d8b] dark:[--series-6:#0aac23]",
        className,
      )}
      {...props}
    >
      {groups.length > 1 && (
        <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground" aria-hidden="true">
          {groups.map((g, i) => (
            <li
              key={g.key}
              className="flex cursor-default items-center gap-2"
              onPointerEnter={() => setFocusGroup(g.key)}
              onPointerLeave={() => setFocusGroup(null)}
            >
              <span className="size-2.5 rounded-full" style={{ background: g.color ?? PALETTE[i % PALETTE.length] }} />
              {g.label}
            </li>
          ))}
        </ul>
      )}
      <div
        ref={ref}
        role="group"
        tabIndex={0}
        aria-label={`${label}. ${data.length} points. Use the arrow keys to read each point from left to right.`}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        onPointerMove={(event) => setActive(nearest(event.clientX, event.clientY))}
        onPointerDown={(event) => setActive(nearest(event.clientX, event.clientY))}
        onPointerLeave={(event) => event.pointerType === "mouse" && setActive(null)}
        className="relative rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        style={{ height }}
      >
        {width > 0 && (
          <svg width={width} height={height} className="block overflow-visible" aria-hidden="true">
            <defs>
              <clipPath id={`${id}-plot`}>
                <rect x={pad.left} y={pad.top} width={plotW} height={plotH} />
              </clipPath>
            </defs>
            {yTicks.map((t, i) => (
              <g key={t}>
                <line x1={pad.left} x2={pad.left + plotW} y1={sy(t)} y2={sy(t)} className="stroke-border" />
                <text x={pad.left - 8} y={sy(t)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-xs tabular-nums">
                  {yTickLabels[i]}
                </text>
              </g>
            ))}
            {xTicks.map((t, i) => (
              <g key={t}>
                <line x1={sx(t)} x2={sx(t)} y1={pad.top} y2={pad.top + plotH} className="stroke-border/60" />
                {i % xEvery === 0 && (
                  <text x={sx(t)} y={pad.top + plotH + 16} textAnchor="middle" className="fill-muted-foreground text-xs tabular-nums">
                    {formatX(t)}
                  </text>
                )}
              </g>
            ))}
            <text x={pad.left + plotW / 2} y={height - 6} textAnchor="middle" className="fill-muted-foreground text-xs font-medium">
              {xLabel}
            </text>
            <text
              transform={`translate(12 ${pad.top + plotH / 2}) rotate(-90)`}
              textAnchor="middle"
              className="fill-muted-foreground text-xs font-medium"
            >
              {yLabel}
            </text>
            {line && (
              <line
                x1={sx(x0)}
                x2={sx(x1)}
                y1={sy(line.intercept + line.slope * x0)}
                y2={sy(line.intercept + line.slope * x1)}
                className="stroke-foreground/45"
                strokeWidth={1.5}
                strokeDasharray="6 5"
                clipPath={`url(#${id}-plot)`}
              />
            )}
            {/* Largest first, so small points stay on top and reachable. */}
            {[...data.keys()]
              .sort((a, b) => radius(data[b]) - radius(data[a]))
              .map((i) => {
                const p = data[i]
                const dim = (focusGroup && p.group !== focusGroup) || (active !== null && active !== i)
                return (
                  <circle
                    key={i}
                    cx={sx(p.x)}
                    cy={sy(p.y)}
                    r={radius(p)}
                    fill={colorOf(p)}
                    fillOpacity={dim ? 0.18 : 0.7}
                    stroke={colorOf(p)}
                    strokeWidth={active === i ? 2.5 : 1}
                    className="transition-[fill-opacity] duration-150"
                  />
                )
              })}
            {activePoint && (
              <circle
                cx={tipX}
                cy={tipY}
                r={radius(activePoint) + 4}
                fill="none"
                className="stroke-foreground/60 pointer-events-none"
                strokeWidth={1.5}
              />
            )}
          </svg>
        )}
        {activePoint && (
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute z-10 min-w-40 rounded-lg border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md",
              tipX > width * 0.6 ? "-translate-x-[calc(100%+16px)]" : "translate-x-4",
              tipY > height * 0.55 ? "-translate-y-full" : "",
            )}
            style={{ left: tipX, top: tipY }}
          >
            <p className="font-medium">{activePoint.label}</p>
            {groupLabel(activePoint) && <p className="text-xs text-muted-foreground">{groupLabel(activePoint)}</p>}
            <dl className="mt-1 grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5">
              <dt className="text-muted-foreground">{xLabel}</dt>
              <dd className="text-right font-medium tabular-nums">{formatX(activePoint.x)}</dd>
              <dt className="text-muted-foreground">{yLabel}</dt>
              <dd className="text-right font-medium tabular-nums">{formatY(activePoint.y)}</dd>
              {activePoint.size !== undefined && (
                <>
                  <dt className="text-muted-foreground">{sizeLabel}</dt>
                  <dd className="text-right font-medium tabular-nums">{formatSize(activePoint.size)}</dd>
                </>
              )}
            </dl>
          </div>
        )}
        <p className="sr-only" aria-live="polite">
          {activePoint ? describe(activePoint) : ""}
        </p>
      </div>
      {line && (
        <p className="mt-2 text-xs text-muted-foreground">
          Trend line: {Math.abs(line.r) >= 0.7 ? "strong" : Math.abs(line.r) >= 0.4 ? "moderate" : "weak"}{" "}
          {line.slope >= 0 ? "positive" : "negative"} link (r = {line.r.toFixed(2)}).
        </p>
      )}
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Name</th>
              {groups.length > 0 && <th scope="col">Group</th>}
              <th scope="col">{xLabel}</th>
              <th scope="col">{yLabel}</th>
              {maxSize > 0 && <th scope="col">{sizeLabel}</th>}
            </tr>
          </thead>
          <tbody>
            {order.map((i) => {
              const p = data[i]
              return (
                <tr key={i}>
                  <th scope="row">{p.label}</th>
                  {groups.length > 0 && <td>{groupLabel(p) ?? ""}</td>}
                  <td>{formatX(p.x)}</td>
                  <td>{formatY(p.y)}</td>
                  {maxSize > 0 && <td>{p.size !== undefined ? formatSize(p.size) : ""}</td>}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export { ScatterPlot }
export type { ScatterPlotProps, ScatterPoint, ScatterGroup }
