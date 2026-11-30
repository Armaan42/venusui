"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface SparklineProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The values, oldest first. */
  data: number[]
  /** What the line shows, e.g. "Revenue, last 12 weeks". Read out with a short summary. */
  label: string
  /** A label per value, shown when hovering, e.g. week names. */
  labels?: string[]
  /** Line colour. Any CSS colour or variable. */
  color?: string
  /** Shade the area under the line. */
  fill?: boolean
  /** Formats values in the hover readout and the summary. */
  formatValue?: (value: number) => string
}

const defaultFormat = (value: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value)

/**
 * A small line chart with no axes, for a trend beside a number. It fills the
 * width of its container (give it a height with className), marks the latest
 * value with a dot and shows each value on hover. Screen readers hear the
 * label with a summary: first, latest, lowest and highest.
 */
function Sparkline({
  data,
  label,
  labels,
  color = "var(--spark-color)",
  fill = true,
  formatValue = defaultFormat,
  className,
  style,
  ...props
}: SparklineProps) {
  const [active, setActive] = React.useState<number | null>(null)
  const gradientId = `${React.useId().replace(/[^\w-]/g, "")}-fill`

  const min = Math.min(...data)
  const max = Math.max(...data)
  const span = max - min
  // Points in a 100 × 100 box with a little headroom, so the line never touches the edge.
  const points = data.map((value, i) => ({
    x: data.length > 1 ? (i / (data.length - 1)) * 100 : 50,
    // With nothing to compare, the line runs through the middle.
    y: span ? 8 + (1 - (value - min) / span) * 84 : 50,
  }))
  const line = points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ")
  const area = `${line} L100 100 L0 100 Z`
  const last = points[points.length - 1]
  const shown = active
  const dot = shown === null ? last : points[shown]

  const summary =
    data.length > 0
      ? `${label}: from ${formatValue(data[0])} to ${formatValue(data[data.length - 1])}, low ${formatValue(min)}, high ${formatValue(max)}.`
      : `${label}: no data.`

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || data.length === 0) return
    const rect = event.currentTarget.getBoundingClientRect()
    const share = (event.clientX - rect.left) / rect.width
    setActive(Math.max(0, Math.min(data.length - 1, Math.round(share * (data.length - 1)))))
  }

  return (
    <div
      role="img"
      aria-label={summary}
      onPointerMove={onPointerMove}
      onPointerLeave={() => setActive(null)}
      className={cn("relative h-10 w-full [--spark-color:#257de0] dark:[--spark-color:#338ced]", className)}
      style={style}
      {...props}
    >
      {data.length > 0 && (
        <>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            {fill && (
              <>
                <defs>
                  <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor={color} stopOpacity="0.16" />
                    <stop offset="1" stopColor={color} stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={area} fill={`url(#${gradientId})`} />
              </>
            )}
            <path
              d={line}
              fill="none"
              stroke={color}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {shown !== null && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-px bg-foreground/15"
              style={{ left: `${dot.x}%` }}
            />
          )}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full ring-2 ring-background"
            style={{ left: `${dot.x}%`, top: `${dot.y}%`, background: color }}
          />
          {shown !== null && (
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute bottom-full mb-2 rounded-md border bg-popover px-2 py-1 text-xs whitespace-nowrap text-popover-foreground shadow-sm",
                dot.x > 70 ? "-translate-x-full" : dot.x < 30 ? "" : "-translate-x-1/2",
              )}
              style={{ left: `${dot.x}%` }}
            >
              {labels?.[shown] && <span className="mr-1.5 text-muted-foreground">{labels[shown]}</span>}
              <span className="font-medium tabular-nums">{formatValue(data[shown])}</span>
            </span>
          )}
        </>
      )}
    </div>
  )
}

export { Sparkline }
export type { SparklineProps }
