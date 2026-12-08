"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface ResizablePanelsProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** One child per panel. */
  children: React.ReactNode
  direction?: "horizontal" | "vertical"
  /** Starting sizes in percent, one per panel. They should add up to 100. */
  defaultSizes?: number[]
  /** Smallest size of each panel in percent (one number for all, or one per panel). */
  minSizes?: number | number[]
  /** Names each divider for screen readers, e.g. ["Resize sidebar"]. */
  handleLabels?: string[]
  /** Remember the sizes in this browser under this key. */
  storageKey?: string
  onSizesChange?: (sizes: number[]) => void
}

const round = (n: number) => Math.round(n * 100) / 100

function readSaved(key: string | undefined, count: number): number[] | null {
  if (!key) return null
  try {
    const saved = JSON.parse(window.localStorage.getItem(key) ?? "null")
    return Array.isArray(saved) && saved.length === count && saved.every((n) => typeof n === "number") ? saved : null
  } catch {
    return null
  }
}

/**
 * Side-by-side (or stacked) panels with dividers you drag to resize. Each
 * divider is also a keyboard control: arrow keys move it, Home and End jump
 * to the limits, and Enter (or a double-click) puts the sizes back. Sizes can
 * be remembered between visits.
 */
function ResizablePanels({
  children,
  direction = "horizontal",
  defaultSizes,
  minSizes = 10,
  handleLabels,
  storageKey,
  onSizesChange,
  className,
  ...props
}: ResizablePanelsProps) {
  const panels = React.Children.toArray(children)
  const count = panels.length
  const initial = React.useMemo(
    () => (defaultSizes?.length === count ? defaultSizes : Array.from({ length: count }, () => 100 / count)),
    [defaultSizes, count],
  )
  const [sizes, setSizes] = React.useState(initial)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const drag = React.useRef<{ index: number; start: number; startSizes: number[]; total: number } | null>(null)
  const [dragging, setDragging] = React.useState<number | null>(null)
  const id = React.useId()
  const horizontal = direction === "horizontal"
  const mins = Array.from({ length: count }, (_, i) => (Array.isArray(minSizes) ? (minSizes[i] ?? 10) : minSizes))

  // Saved sizes are only known in the browser, so apply them after the first paint.
  React.useEffect(() => {
    const saved = readSaved(storageKey, count)
    if (!saved) return
    const frame = requestAnimationFrame(() => setSizes(saved))
    return () => cancelAnimationFrame(frame)
  }, [storageKey, count])

  const commit = (next: number[]) => {
    const fixed = next.map(round)
    setSizes(fixed)
    onSizesChange?.(fixed)
    if (storageKey)
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(fixed))
      } catch {
        // Storage can be blocked; the sizes still work for this visit.
      }
  }

  /** Moves divider `i` (between panel i and i + 1) by `delta` percent, within both panels' limits. */
  const resize = (from: number[], i: number, delta: number) => {
    const pair = from[i] + from[i + 1]
    const a = Math.min(Math.max(from[i] + delta, mins[i]), pair - mins[i + 1])
    const next = [...from]
    next[i] = a
    next[i + 1] = pair - a
    return next
  }

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>, i: number) => {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const box = rootRef.current!.getBoundingClientRect()
    drag.current = {
      index: i,
      start: horizontal ? event.clientX : event.clientY,
      startSizes: sizes,
      total: horizontal ? box.width : box.height,
    }
    setDragging(i)
  }
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const moved = ((horizontal ? event.clientX : event.clientY) - d.start) / d.total
    commit(resize(d.startSizes, d.index, moved * 100))
  }
  const endDrag = () => {
    drag.current = null
    setDragging(null)
  }

  return (
    <div
      ref={rootRef}
      data-slot="resizable-panels"
      className={cn("flex size-full min-h-0 min-w-0", horizontal ? "flex-row" : "flex-col", dragging !== null && "select-none", className)}
      {...props}
    >
      {panels.map((panel, i) => (
        <React.Fragment key={i}>
          <div id={`${id}-panel-${i}`} className="min-h-0 min-w-0 overflow-auto" style={{ flex: `${sizes[i]} 1 0px` }}>
            {panel}
          </div>
          {i < count - 1 ? (
            <div
              role="separator"
              tabIndex={0}
              aria-orientation={horizontal ? "vertical" : "horizontal"}
              aria-controls={`${id}-panel-${i}`}
              aria-label={handleLabels?.[i] ?? `Resize panel ${i + 1}`}
              aria-valuemin={mins[i]}
              aria-valuemax={round(sizes[i] + sizes[i + 1] - mins[i + 1])}
              aria-valuenow={Math.round(sizes[i])}
              data-dragging={dragging === i || undefined}
              onPointerDown={(event) => onPointerDown(event, i)}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onDoubleClick={() => commit(initial)}
              onKeyDown={(event) => {
                const step = event.shiftKey ? 10 : 2
                const back = horizontal ? "ArrowLeft" : "ArrowUp"
                const forward = horizontal ? "ArrowRight" : "ArrowDown"
                const moves: Record<string, () => number[]> = {
                  [back]: () => resize(sizes, i, -step),
                  [forward]: () => resize(sizes, i, step),
                  Home: () => resize(sizes, i, -100),
                  End: () => resize(sizes, i, 100),
                  Enter: () => initial,
                }
                if (event.key in moves) {
                  event.preventDefault()
                  commit(moves[event.key]())
                }
              }}
              className={cn(
                "group relative z-10 flex shrink-0 items-center justify-center outline-none",
                horizontal ? "w-px cursor-col-resize bg-border" : "h-px cursor-row-resize bg-border",
              )}
            >
              {/* A wider invisible hit area, and a grip that lights up on hover, focus and drag. */}
              <span aria-hidden="true" className={cn("absolute", horizontal ? "inset-y-0 -inset-x-2" : "inset-x-0 -inset-y-2")} />
              <span
                aria-hidden="true"
                className={cn(
                  "rounded-full bg-border transition-colors group-hover:bg-foreground/40 group-focus-visible:bg-ring group-focus-visible:ring-3 group-focus-visible:ring-ring/40 group-data-dragging:bg-foreground/60",
                  horizontal ? "h-8 w-1.5" : "h-1.5 w-8",
                )}
              />
            </div>
          ) : null}
        </React.Fragment>
      ))}
    </div>
  )
}

export { ResizablePanels }
export type { ResizablePanelsProps }
