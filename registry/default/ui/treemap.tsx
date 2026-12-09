"use client"

import * as React from "react"
import { ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

interface TreemapNode {
  label: string
  /** Ignored when the node has children: their values are added up instead. */
  value?: number
  /** Any CSS colour, for a top-level group. Defaults to the chart palette. */
  color?: string
  children?: TreemapNode[]
}

interface TreemapProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  data: TreemapNode[]
  /** What the treemap shows. Names it for screen readers and is the first breadcrumb. */
  label: string
  /** Height in pixels. The width fills the container. */
  height?: number
  /** Formats values in the tiles and the table. */
  formatValue?: (value: number) => string
}

type Rect = { x: number; y: number; w: number; h: number }
type Tile = Rect & { node: TreemapNode; value: number; color: string; index: number }

const PALETTE = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)", "var(--series-5)", "var(--series-6)"]
const defaultFormat = (value: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value)

const total = (node: TreemapNode): number =>
  node.children?.length ? node.children.reduce((sum, child) => sum + total(child), 0) : Math.max(0, node.value ?? 0)

/** Squarified treemap: lays out rows along the short side, keeping tiles as square as it can. */
function squarify(values: number[], box: Rect): Rect[] {
  const sum = values.reduce((a, b) => a + b, 0)
  const out: Rect[] = new Array(values.length)
  if (!sum || box.w <= 0 || box.h <= 0) return values.map(() => ({ x: box.x, y: box.y, w: 0, h: 0 }))
  const scale = (box.w * box.h) / sum
  const order = values.map((v, i) => ({ area: v * scale, i })).sort((a, b) => b.area - a.area)
  let { x, y, w, h } = box
  let k = 0
  const worst = (row: number[], side: number) => {
    const s = row.reduce((a, b) => a + b, 0)
    const max = Math.max(...row)
    const min = Math.min(...row)
    return Math.max((side * side * max) / (s * s), (s * s) / (side * side * min))
  }
  while (k < order.length) {
    const side = Math.min(w, h)
    const row = [order[k].area]
    let j = k + 1
    while (j < order.length && worst([...row, order[j].area], side) <= worst(row, side)) row.push(order[j++].area)
    const s = row.reduce((a, b) => a + b, 0)
    const thick = side ? s / side : 0
    let offset = 0
    for (let m = k; m < j; m++) {
      const len = thick ? order[m].area / thick : 0
      out[order[m].i] = w >= h ? { x, y: y + offset, w: thick, h: len } : { x: x + offset, y, w: len, h: thick }
      offset += len
    }
    if (w >= h) {
      x += thick
      w -= thick
    } else {
      y += thick
      h -= thick
    }
    k = j
  }
  return out
}

/**
 * Nested rectangles sized by value. Groups open to show what's inside, and the
 * breadcrumb climbs back out. A hidden table lists every value.
 */
function Treemap({ data, label, height = 360, formatValue = defaultFormat, className, ...props }: TreemapProps) {
  const box = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(0)
  const [path, setPath] = React.useState<number[]>([])
  const [hover, setHover] = React.useState<number | null>(null)
  const firstTile = React.useRef<HTMLButtonElement | HTMLDivElement | null>(null)
  const moved = React.useRef(false)

  React.useEffect(() => {
    const el = box.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Follow the path down, remembering each group's colour from the top level.
  let level = data
  let baseColor: string | null = null
  const trail: { label: string; depth: number }[] = [{ label, depth: 0 }]
  for (const [d, i] of path.entries()) {
    const node = level[i]
    if (!node?.children) break
    if (d === 0) baseColor = node.color ?? PALETTE[i % PALETTE.length]
    trail.push({ label: node.label, depth: d + 1 })
    level = node.children
  }
  const values = level.map(total)
  const sum = values.reduce((a, b) => a + b, 0)
  const rects = squarify(values, { x: 0, y: 0, w: width, h: height })
  const tiles: Tile[] = level.map((node, i) => {
    const own = baseColor ?? node.color ?? PALETTE[i % PALETTE.length]
    // Inside a group, tiles share its colour and step lighter with size order.
    const color = baseColor ? `color-mix(in oklab, ${own} ${Math.max(35, 100 - i * 12)}%, white)` : own
    return { ...rects[i], node, value: values[i], color, index: i }
  })

  React.useEffect(() => {
    if (moved.current) firstTile.current?.focus()
    moved.current = false
  }, [path])

  const go = (next: number[]) => {
    moved.current = true
    setHover(null)
    setPath(next)
  }

  const share = (v: number) => (sum ? `${Math.round((v / sum) * 1000) / 10}%` : "0%")

  return (
    <div data-slot="treemap" className={cn("w-full text-foreground", className)} {...props}>
      <nav aria-label="Treemap level" className="mb-2 flex min-h-6 flex-wrap items-center gap-1 text-sm">
        {trail.map((crumb, i) => {
          const last = i === trail.length - 1
          return (
            <React.Fragment key={crumb.depth}>
              {i > 0 && <ChevronRight aria-hidden="true" className="size-3.5 text-muted-foreground" />}
              {last ? (
                <span aria-current="location" className="font-medium">
                  {crumb.label}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => go(path.slice(0, crumb.depth))}
                  className="rounded-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {crumb.label}
                </button>
              )}
            </React.Fragment>
          )
        })}
      </nav>

      <div
        ref={box}
        role="list"
        aria-label={`${trail[trail.length - 1].label}, ${formatValue(sum)}`}
        className="relative w-full overflow-hidden rounded-lg [--series-1:#257de0] [--series-2:#f47230] [--series-3:#00b894] [--series-4:#f2a600] [--series-5:#ee7fac] [--series-6:#008a17] dark:[--series-1:#338ced] dark:[--series-2:#e76624] dark:[--series-3:#00a888] dark:[--series-4:#d28e05] dark:[--series-5:#e24d8b] dark:[--series-6:#0aac23]"
        style={{ height }}
        onPointerLeave={() => setHover(null)}
      >
        {width > 0 &&
          tiles.map((t) => {
            const roomy = t.w > 72 && t.h > 44
            const tiny = t.w < 36 || t.h < 22
            const text = `${t.node.label}, ${formatValue(t.value)}, ${share(t.value)}`
            const content = (
              <>
                {roomy ? (
                  <span aria-hidden="true" className="flex min-w-0 flex-col items-start gap-0.5 text-left">
                    <span className="max-w-full truncate text-sm font-medium">{t.node.label}</span>
                    <span className="text-xs tabular-nums">
                      {formatValue(t.value)} · {share(t.value)}
                    </span>
                  </span>
                ) : (
                  !tiny && (
                    <span aria-hidden="true" className="max-w-full truncate text-[11px] font-medium">
                      {t.node.label}
                    </span>
                  )
                )}
                <span className="sr-only">{text}</span>
              </>
            )
            const style: React.CSSProperties = {
              left: t.x,
              top: t.y,
              width: Math.max(0, t.w - 2),
              height: Math.max(0, t.h - 2),
              background: t.color,
            }
            const tileClass = cn(
              "absolute flex items-start overflow-hidden rounded-[5px] p-2 text-neutral-950 transition-[opacity,left,top,width,height] duration-300 motion-reduce:transition-none",
              hover !== null && hover !== t.index && "opacity-55",
            )
            const ref = t.index === 0 ? (el: HTMLButtonElement | HTMLDivElement | null) => void (firstTile.current = el) : undefined
            return (
              <div key={`${path.join("-")}-${t.index}`} role="listitem" className="contents">
                {t.node.children?.length ? (
                  <button
                    ref={ref}
                    type="button"
                    title={text}
                    aria-label={`${text}. Open`}
                    onClick={() => go([...path, t.index])}
                    onPointerEnter={() => setHover(t.index)}
                    className={cn(
                      tileClass,
                      "cursor-pointer outline-none hover:brightness-105 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-foreground",
                    )}
                    style={style}
                  >
                    {content}
                  </button>
                ) : (
                  <div
                    ref={ref}
                    tabIndex={-1}
                    title={text}
                    onPointerEnter={() => setHover(t.index)}
                    className={cn(tileClass, "outline-none")}
                    style={style}
                  >
                    {content}
                  </div>
                )}
              </div>
            )
          })}
      </div>

      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            {data.flatMap((node) => [
              <tr key={node.label}>
                <th scope="row">{node.label}</th>
                <td>{formatValue(total(node))}</td>
              </tr>,
              ...(node.children ?? []).map((child) => (
                <tr key={`${node.label}/${child.label}`}>
                  <th scope="row">
                    {node.label} / {child.label}
                  </th>
                  <td>{formatValue(total(child))}</td>
                </tr>
              )),
            ])}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export { Treemap }
export type { TreemapNode, TreemapProps }
