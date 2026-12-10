"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface SankeyNode {
  id: string
  label: string
  /** Any CSS colour. Defaults to the next colour in the chart palette. */
  color?: string
}

interface SankeyLink {
  source: string
  target: string
  value: number
}

interface SankeyDiagramProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  nodes: SankeyNode[]
  /** Flows between nodes. Loops aren't supported. */
  links: SankeyLink[]
  /** What the diagram shows. Names it and its table for screen readers. */
  label: string
  /** Height in pixels. The width fills the container. */
  height?: number
  /** Formats flow values. */
  formatValue?: (value: number) => string
}

const PALETTE = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)", "var(--series-5)", "var(--series-6)"]
const NODE_W = 12
const NODE_GAP = 14

const defaultFormat = (value: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value)

interface Placed extends SankeyNode {
  index: number
  layer: number
  value: number
  x: number
  y: number
  h: number
}

interface Ribbon extends SankeyLink {
  index: number
  width: number
  sy: number
  ty: number
}

/** Columns from left to right: each node sits one column after the furthest node that flows into it; ends sit in the last column. */
function layout(nodes: SankeyNode[], links: SankeyLink[], width: number, height: number) {
  const ids = new Map(nodes.map((n, i) => [n.id, i]))
  const valid = links.filter((l) => ids.has(l.source) && ids.has(l.target) && l.value > 0 && l.source !== l.target)
  const layer = nodes.map(() => 0)
  for (let pass = 0; pass < nodes.length; pass++)
    for (const l of valid) layer[ids.get(l.target)!] = Math.max(layer[ids.get(l.target)!], layer[ids.get(l.source)!] + 1)
  const last = Math.max(0, ...layer)
  nodes.forEach((n, i) => {
    if (!valid.some((l) => l.source === n.id)) layer[i] = last
  })
  const value = nodes.map((n) =>
    Math.max(
      valid.filter((l) => l.target === n.id).reduce((s, l) => s + l.value, 0),
      valid.filter((l) => l.source === n.id).reduce((s, l) => s + l.value, 0),
    ),
  )
  const columns = Array.from({ length: last + 1 }, (_, c) => nodes.map((_, i) => i).filter((i) => layer[i] === c && value[i] > 0))
  const scale = Math.min(
    ...columns.filter((col) => col.length).map((col) => (height - NODE_GAP * (col.length - 1)) / col.reduce((s, i) => s + value[i], 0)),
  )
  const k = Number.isFinite(scale) ? scale : 0
  const placed: Placed[] = nodes.map((n, i) => ({ ...n, index: i, layer: layer[i], value: value[i], x: 0, y: 0, h: 0 }))
  columns.forEach((col, c) => {
    const used = col.reduce((s, i) => s + value[i] * k, 0) + NODE_GAP * (col.length - 1)
    let y = (height - used) / 2
    for (const i of col) {
      placed[i].x = last ? (c / last) * (width - NODE_W) : 0
      placed[i].y = y
      placed[i].h = Math.max(1, value[i] * k)
      y += placed[i].h + NODE_GAP
    }
  })
  // Stack each node's links in the order of the nodes at their other end, so ribbons don't cross needlessly.
  const ribbons: Ribbon[] = valid.map((l, index) => ({ ...l, index, width: l.value * k, sy: 0, ty: 0 }))
  for (const node of placed) {
    let out = node.y
    for (const r of ribbons
      .filter((r) => r.source === node.id)
      .sort((a, b) => placed[ids.get(a.target)!].y - placed[ids.get(b.target)!].y)) {
      r.sy = out + r.width / 2
      out += r.width
    }
    let inn = node.y
    for (const r of ribbons
      .filter((r) => r.target === node.id)
      .sort((a, b) => placed[ids.get(a.source)!].y - placed[ids.get(b.source)!].y)) {
      r.ty = inn + r.width / 2
      inn += r.width
    }
  }
  return { placed: placed.filter((n) => n.value > 0), ribbons, ids, last }
}

/**
 * Shows how amounts flow from one stage to the next, such as visitors through a
 * signup or money through a budget. Ribbon widths are to scale.
 */
function SankeyDiagram({ nodes, links, label, height = 360, formatValue = defaultFormat, className, ...props }: SankeyDiagramProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(0)
  const [active, setActive] = React.useState<{ node: string } | { link: number } | null>(null)

  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(() => setWidth(el.offsetWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const pad = { top: 8, bottom: 8 }
  const { placed, ribbons, last } = layout(nodes, links, Math.max(0, width), height - pad.top - pad.bottom)
  const byId = new Map(placed.map((n) => [n.id, n]))
  const colorOf = (n: Placed) => n.color ?? PALETTE[n.index % PALETTE.length]
  const activeNode = active && "node" in active ? active.node : null
  const activeLink = active && "link" in active ? active.link : null
  const lit = (r: Ribbon) =>
    active === null ? null : activeLink !== null ? r.index === activeLink : r.source === activeNode || r.target === activeNode

  const describeNode = (id: string) => {
    const n = byId.get(id)
    if (!n) return ""
    const ins = ribbons.filter((r) => r.target === id)
    const outs = ribbons.filter((r) => r.source === id)
    const list = (rs: Ribbon[], key: "source" | "target") => rs.map((r) => `${byId.get(r[key])?.label} ${formatValue(r.value)}`).join(", ")
    return [
      `${n.label}, ${formatValue(n.value)}.`,
      ins.length ? `In from ${list(ins, "source")}.` : "",
      outs.length ? `Out to ${list(outs, "target")}.` : "",
    ]
      .filter(Boolean)
      .join(" ")
  }

  // Keyboard: Up and Down move within a column, Left and Right to the nearest node in the next column.
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!placed.length) return
    const order = [...placed].sort((a, b) => a.layer - b.layer || a.y - b.y)
    const current = activeNode ? byId.get(activeNode) : undefined
    let next: Placed | undefined
    if (event.key === "Escape") return setActive(null)
    if (event.key === "Home") next = order[0]
    else if (event.key === "End") next = order[order.length - 1]
    else if (!current) next = ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(event.key) ? order[0] : undefined
    else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const col = order.filter((n) => n.layer === current.layer)
      const at = col.indexOf(current) + (event.key === "ArrowDown" ? 1 : -1)
      next = col[(at + col.length) % col.length]
    } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      const want = current.layer + (event.key === "ArrowRight" ? 1 : -1)
      const col = order.filter((n) => n.layer === want)
      const mid = current.y + current.h / 2
      next = col.sort((a, b) => Math.abs(a.y + a.h / 2 - mid) - Math.abs(b.y + b.h / 2 - mid))[0] ?? current
    }
    if (!next) return
    event.preventDefault()
    setActive({ node: next.id })
  }

  const ribbonPath = (r: Ribbon) => {
    const s = byId.get(r.source)!
    const t = byId.get(r.target)!
    const x0 = s.x + NODE_W
    const x1 = t.x
    const xm = (x0 + x1) / 2
    const h = r.width / 2
    return `M${x0},${r.sy - h} C${xm},${r.sy - h} ${xm},${r.ty - h} ${x1},${r.ty - h} L${x1},${r.ty + h} C${xm},${r.ty + h} ${xm},${r.sy + h} ${x0},${r.sy + h} Z`
  }

  const readout =
    activeNode !== null
      ? describeNode(activeNode)
      : activeLink !== null
        ? (() => {
            const r = ribbons[activeLink]
            return `${byId.get(r.source)?.label} to ${byId.get(r.target)?.label}: ${formatValue(r.value)}`
          })()
        : ""

  return (
    <div
      data-slot="sankey-diagram"
      className={cn(
        "w-full text-foreground [--series-1:#257de0] [--series-2:#f47230] [--series-3:#00b894] [--series-4:#f2a600] [--series-5:#ee7fac] [--series-6:#008a17] dark:[--series-1:#338ced] dark:[--series-2:#e76624] dark:[--series-3:#00a888] dark:[--series-4:#d28e05] dark:[--series-5:#e24d8b] dark:[--series-6:#0aac23]",
        className,
      )}
      {...props}
    >
      <div
        ref={ref}
        role="group"
        tabIndex={0}
        aria-label={`${label}. Use the arrow keys to move between stages.`}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        onPointerLeave={(event) => event.pointerType === "mouse" && setActive(null)}
        className="relative rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        style={{ height }}
      >
        {width > 0 && (
          <svg width={width} height={height} className="block overflow-visible" aria-hidden="true">
            <g transform={`translate(0 ${pad.top})`}>
              {ribbons.map((r) => {
                const on = lit(r)
                return (
                  <path
                    key={r.index}
                    d={ribbonPath(r)}
                    fill={colorOf(byId.get(r.source)!)}
                    opacity={on === null ? 0.32 : on ? 0.6 : 0.1}
                    onPointerEnter={() => setActive({ link: r.index })}
                    className="transition-opacity duration-150"
                  />
                )
              })}
              {placed.map((n) => {
                const right = n.layer < last
                const dim =
                  activeNode !== null && activeNode !== n.id && !ribbons.some((r) => lit(r) && (r.source === n.id || r.target === n.id))
                return (
                  <g key={n.id} onPointerEnter={() => setActive({ node: n.id })} opacity={dim ? 0.45 : 1}>
                    <rect x={n.x} y={n.y} width={NODE_W} height={n.h} rx={2} fill={colorOf(n)} />
                    {activeNode === n.id && (
                      <rect
                        x={n.x - 3}
                        y={n.y - 3}
                        width={NODE_W + 6}
                        height={n.h + 6}
                        rx={4}
                        fill="none"
                        className="stroke-foreground"
                        strokeWidth={1.5}
                      />
                    )}
                    <text
                      x={right ? n.x + NODE_W + 8 : n.x - 8}
                      y={n.y + n.h / 2}
                      dy="0.32em"
                      textAnchor={right ? "start" : "end"}
                      className="fill-foreground text-xs font-medium"
                      paintOrder="stroke"
                      stroke="var(--background)"
                      strokeWidth={3}
                    >
                      {n.label}
                      <tspan className="fill-muted-foreground font-normal tabular-nums"> {formatValue(n.value)}</tspan>
                    </text>
                  </g>
                )
              })}
            </g>
          </svg>
        )}
        {readout && (
          <p
            aria-hidden="true"
            className="pointer-events-none absolute right-2 bottom-2 left-2 rounded-md border bg-popover/95 px-3 py-1.5 text-sm text-popover-foreground shadow-sm"
          >
            {readout}
          </p>
        )}
        <p className="sr-only" aria-live="polite">
          {readout}
        </p>
      </div>
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">From</th>
              <th scope="col">To</th>
              <th scope="col">Amount</th>
            </tr>
          </thead>
          <tbody>
            {ribbons.map((r) => (
              <tr key={r.index}>
                <td>{byId.get(r.source)?.label}</td>
                <td>{byId.get(r.target)?.label}</td>
                <td>{formatValue(r.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export { SankeyDiagram }
export type { SankeyDiagramProps, SankeyNode, SankeyLink }
