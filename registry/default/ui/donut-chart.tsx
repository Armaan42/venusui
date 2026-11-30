"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface DonutChartSegment {
  label: string
  value: number
  /** Any CSS colour. Defaults to the next colour in the chart palette. */
  color?: string
}

interface DonutChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The parts of the whole, in the order to draw them (clockwise from the top). */
  data: DonutChartSegment[]
  /** What the chart shows. Names it for screen readers. */
  label: string
  /** Small text above the total in the middle, e.g. "Total visits". */
  totalLabel?: string
  /** Width and height of the ring in pixels. */
  size?: number
  /** How thick the ring is, in pixels. */
  thickness?: number
  /** Formats values in the middle and in the legend. */
  formatValue?: (value: number) => string
  /** Put the legend beside the ring (default) or under it. */
  legend?: "side" | "bottom"
}

const PALETTE = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)", "var(--series-5)", "var(--series-6)"]
const GAP = 2

const defaultFormat = (value: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value)
// Whole numbers from 10% up, one decimal below (so 9.97% reads "10%", not "10.0%").
const percent = (share: number) => {
  const value = share * 100
  return `${value >= 9.95 || value === 0 ? Math.round(value) : value.toFixed(1)}%`
}

function polar(cx: number, r: number, angle: number) {
  return { x: cx + r * Math.sin(angle), y: cx - r * Math.cos(angle) }
}

/**
 * The path of one ring segment from angle `a` to `b` (radians, clockwise from
 * the top), trimmed so neighbours sit exactly GAP pixels apart along their
 * whole edge, not just at one radius.
 */
function segmentPath(c: number, outer: number, inner: number, a: number, b: number, gapped: boolean) {
  const trim = (r: number) => (gapped ? Math.asin(Math.min(1, GAP / 2 / r)) : 0)
  const a1 = a + trim(outer)
  const b1 = b - trim(outer)
  const a2 = a + trim(inner)
  const b2 = b - trim(inner)
  if (b1 <= a1 || b2 <= a2) return ""
  const large = (end: number, start: number) => (end - start > Math.PI ? 1 : 0)
  const p1 = polar(c, outer, a1)
  const p2 = polar(c, outer, b1)
  const p3 = polar(c, inner, b2)
  const p4 = polar(c, inner, a2)
  return [
    `M${p1.x} ${p1.y}`,
    `A${outer} ${outer} 0 ${large(b1, a1)} 1 ${p2.x} ${p2.y}`,
    `L${p3.x} ${p3.y}`,
    `A${inner} ${inner} 0 ${large(b2, a2)} 0 ${p4.x} ${p4.y}`,
    "Z",
  ].join(" ")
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
    () => false,
  )
}

/**
 * A ring split into parts of a whole, with the total in the middle. Hovering a
 * part, or its row in the legend, shows that part in the middle instead. The
 * legend lists every value and share, so nothing depends on colour alone.
 */
function DonutChart({
  data,
  label,
  totalLabel = "Total",
  size = 200,
  thickness = 26,
  formatValue = defaultFormat,
  legend = "side",
  className,
  ...props
}: DonutChartProps) {
  const [active, setActive] = React.useState<number | null>(null)
  const [drawn, setDrawn] = React.useState(false)
  const reduce = useReducedMotion()
  const maskId = `${React.useId().replace(/[^\w-]/g, "")}-sweep`

  // Sweep the ring in clockwise once it's on screen (two frames, so the empty state paints first).
  React.useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setDrawn(true))
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  const total = data.reduce((sum, d) => sum + Math.max(0, d.value), 0)
  const c = size / 2
  const outer = c - 2
  const inner = outer - thickness
  const visible = data.filter((d) => d.value > 0).length
  const shares = data.map((d) => (total ? Math.max(0, d.value) / total : 0))
  const starts = shares.map((_, i) => shares.slice(0, i).reduce((sum, share) => sum + share, 0) * Math.PI * 2)
  const segments = data.map((d, i) => {
    const share = shares[i]
    const start = starts[i]
    const end = start + share * Math.PI * 2
    return {
      ...d,
      share,
      color: d.color ?? PALETTE[i % PALETTE.length],
      // A single part fills the whole ring with no gap.
      path: share >= 1 ? "" : segmentPath(c, outer, inner, start, end, visible > 1),
    }
  })
  const shown = active !== null ? segments[active] : null
  const sweep = 2 * Math.PI * (outer - thickness / 2)

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-8 gap-y-5 text-foreground [--series-1:#257de0] [--series-2:#f47230] [--series-3:#00b894] [--series-4:#f2a600] [--series-5:#ee7fac] [--series-6:#008a17] dark:[--series-1:#338ced] dark:[--series-2:#e76624] dark:[--series-3:#00a888] dark:[--series-4:#d28e05] dark:[--series-5:#e24d8b] dark:[--series-6:#0aac23]",
        legend === "bottom" && "flex-col",
        className,
      )}
      {...props}
    >
      <div
        role="img"
        aria-label={`${label}. ${segments.map((s) => `${s.label} ${formatValue(s.value)} (${percent(s.share)})`).join(", ")}. ${totalLabel} ${formatValue(total)}.`}
        className="relative shrink-0"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="block">
          <defs>
            <mask id={maskId}>
              <circle
                cx={c}
                cy={c}
                r={outer - thickness / 2}
                fill="none"
                stroke="white"
                strokeWidth={thickness + 8}
                strokeDasharray={sweep}
                strokeDashoffset={drawn || reduce ? 0 : sweep}
                transform={`rotate(-90 ${c} ${c})`}
                style={{ transition: reduce ? undefined : "stroke-dashoffset 1000ms cubic-bezier(0.22, 1, 0.36, 1)" }}
              />
            </mask>
          </defs>
          <circle cx={c} cy={c} r={outer - thickness / 2} fill="none" className="stroke-muted" strokeWidth={thickness} />
          <g mask={`url(#${maskId})`}>
            {segments.map((s, i) =>
              s.share >= 1 ? (
                <circle key={i} cx={c} cy={c} r={outer - thickness / 2} fill="none" stroke={s.color} strokeWidth={thickness} />
              ) : (
                <path
                  key={i}
                  d={s.path}
                  fill={s.color}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  className="transition-opacity duration-200"
                  style={{ opacity: active === null || active === i ? 1 : 0.35 }}
                />
              ),
            )}
          </g>
        </svg>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="max-w-[70%] truncate text-xs text-muted-foreground">{shown ? shown.label : totalLabel}</span>
          <span className="text-2xl font-semibold tracking-tight">{formatValue(shown ? shown.value : total)}</span>
          {shown && <span className="text-xs text-muted-foreground tabular-nums">{percent(shown.share)}</span>}
        </div>
      </div>
      <ul aria-hidden="true" className={cn("min-w-44 flex-1 space-y-1 text-sm", legend === "bottom" && "w-full max-w-xs flex-none")}>
        {segments.map((s, i) => (
          <li
            key={i}
            onPointerEnter={() => setActive(i)}
            onPointerLeave={() => setActive(null)}
            className={cn("flex items-center gap-2.5 rounded-md px-2 py-1 transition-colors", active === i && "bg-muted")}
          >
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
            <span className="min-w-0 truncate">{s.label}</span>
            <span className="ml-auto pl-3 font-medium tabular-nums">{formatValue(s.value)}</span>
            <span className="w-11 text-right text-muted-foreground tabular-nums">{percent(s.share)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export { DonutChart }
export type { DonutChartProps, DonutChartSegment }
