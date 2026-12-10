"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface FunnelStep {
  label: string
  value: number
}

interface FunnelChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The steps in order, from the widest to the narrowest. */
  steps: FunnelStep[]
  /** What the funnel shows. Names the list for screen readers. */
  label: string
  /** Any CSS colour for the bars. */
  color?: string
  /** Formats the counts. */
  formatValue?: (value: number) => string
}

const defaultFormat = (value: number) => new Intl.NumberFormat("en-US").format(value)
const pct = (share: number) => {
  const value = share * 100
  return `${value >= 9.95 || value === 0 ? Math.round(value) : value.toFixed(1)}%`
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
 * Steps of a journey as bars that narrow as people drop out, with the share that
 * carries on and the number lost between each step. Everything is plain text.
 */
function FunnelChart({ steps, label, color = "#257de0", formatValue = defaultFormat, className, ...props }: FunnelChartProps) {
  const reduce = useReducedMotion()
  const [drawn, setDrawn] = React.useState(false)

  React.useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setDrawn(true))
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  const first = Math.max(1, steps[0]?.value ?? 1)
  const last = steps[steps.length - 1]?.value ?? 0

  return (
    <div data-slot="funnel-chart" className={cn("w-full text-foreground", className)} {...props}>
      <ol aria-label={label} className="space-y-0">
        {steps.map((step, i) => {
          const share = step.value / first
          const prev = steps[i - 1]
          const kept = prev ? step.value / Math.max(1, prev.value) : 1
          const lost = prev ? prev.value - step.value : 0
          const width = drawn || reduce ? Math.max(share * 100, 1.5) : 0
          return (
            <li key={step.label}>
              {prev && (
                <p className="flex items-center gap-2 py-1.5 pl-[calc(9rem+0.75rem)] text-xs text-muted-foreground max-sm:pl-0">
                  <svg aria-hidden="true" viewBox="0 0 10 10" className="size-2.5 shrink-0 fill-current">
                    <path d="M1 3h8L5 8z" />
                  </svg>
                  <span>
                    <span className="font-medium text-foreground tabular-nums">{pct(kept)}</span> carry on ·{" "}
                    <span className="tabular-nums">{formatValue(lost)}</span> drop off
                  </span>
                </p>
              )}
              <div className="grid grid-cols-[9rem_minmax(0,1fr)] items-center gap-3 max-sm:grid-cols-1 max-sm:gap-1">
                <span className="truncate text-sm font-medium">{step.label}</span>
                <div className="flex items-center gap-3">
                  <div className="relative h-9 flex-1 overflow-hidden rounded-md bg-muted">
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 left-1/2 -translate-x-1/2 rounded-md transition-[width] duration-700 ease-out motion-reduce:transition-none"
                      style={{ width: `${width}%`, background: color, transitionDelay: reduce ? undefined : `${i * 90}ms` }}
                    />
                  </div>
                  <span className="w-28 shrink-0 text-right text-sm tabular-nums">
                    <span className="font-medium">{formatValue(step.value)}</span>{" "}
                    <span className="text-muted-foreground">{pct(share)}</span>
                  </span>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      {steps.length > 1 && (
        <p className="mt-4 text-sm text-muted-foreground">
          <span className="font-medium text-foreground tabular-nums">{pct(last / first)}</span> make it all the way from “{steps[0].label}”
          to “{steps[steps.length - 1].label}”.
        </p>
      )}
    </div>
  )
}

export { FunnelChart }
export type { FunnelChartProps, FunnelStep }
