"use client"

import * as React from "react"
import { Shuffle } from "lucide-react"

import { cn } from "@/lib/utils"

interface JigsawPuzzleProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The picture to cut up. */
  src: string
  /** What the picture shows. */
  alt: string
  rows?: number
  cols?: number
  /** Width divided by height of the finished picture. */
  aspectRatio?: number
  /** Called once every piece is in place, with the time taken in seconds. */
  onSolve?: (seconds: number) => void
}

type Point = { x: number; y: number }

const W = 600
// The knob, along an edge of length 1, bulging outwards by up to 0.26 of the piece's short side.
const KNOB: [number, number][][] = [
  [
    [0.42, 0],
    [0.44, 0.05],
    [0.4, 0.1],
  ],
  [
    [0.34, 0.18],
    [0.4, 0.26],
    [0.5, 0.26],
  ],
  [
    [0.6, 0.26],
    [0.66, 0.18],
    [0.6, 0.1],
  ],
  [
    [0.56, 0.05],
    [0.58, 0],
    [0.62, 0],
  ],
]

/** Read only from event handlers and effects. */
const clock = () => performance.now()

function rng(seed: number) {
  let s = seed % 2147483647 || 1
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

/** One side of a piece, from A to B, with a knob out (+1), a hole (−1) or flat (0). */
function edge(a: Point, b: Point, sign: number, depth: number) {
  if (!sign) return `L${b.x} ${b.y}`
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  const dx = (b.x - a.x) / len
  const dy = (b.y - a.y) / len
  // Outward normal for a clockwise outline.
  const nx = dy
  const ny = -dx
  const at = ([u, v]: [number, number]) => `${a.x + dx * u * len + nx * v * depth * sign} ${a.y + dy * u * len + ny * v * depth * sign}`
  return [`L${at([0.38, 0])}`, ...KNOB.map((c) => `C${c.map(at).join(" ")}`), `L${b.x} ${b.y}`].join(" ")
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

function layout(seed: number, rows: number, cols: number, pw: number, ph: number, H: number) {
  const random = rng(seed)
  const across = Array.from({ length: rows - 1 }, () => Array.from({ length: cols }, () => (random() < 0.5 ? 1 : -1)))
  const down = Array.from({ length: rows }, () => Array.from({ length: cols - 1 }, () => (random() < 0.5 ? 1 : -1)))
  const count = rows * cols
  // Scatter every piece somewhere other than its own spot.
  const pos = Array.from({ length: count }, (_, i) => {
    const home = { x: (i % cols) * pw, y: Math.floor(i / cols) * ph }
    let p = home
    for (let tries = 0; tries < 20 && Math.hypot(p.x - home.x, p.y - home.y) < Math.min(pw, ph); tries++)
      p = { x: random() * (W - pw), y: random() * (H - ph) }
    return p
  })
  // Fisher–Yates with the seeded generator: a random comparator in sort() gives a
  // different order on the server and in the browser, which breaks hydration.
  const order = Array.from({ length: count }, (_, i) => i)
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return { across, down, pos, order }
}

/**
 * A photo cut into interlocking pieces and tipped onto the board. Drag pieces
 * home and they snap in. With the keyboard, Tab to a piece and use the arrow
 * keys to move it a cell at a time; it locks when it reaches its own cell.
 */
function JigsawPuzzle({ src, alt, rows = 3, cols = 4, aspectRatio = 4 / 3, onSolve, className, ...props }: JigsawPuzzleProps) {
  const reduce = useReducedMotion()
  const H = W / aspectRatio
  const pw = W / cols
  const ph = H / rows
  const depth = Math.min(pw, ph)
  const count = rows * cols
  const [seed, setSeed] = React.useState(7)
  const [state, setState] = React.useState(() => ({ ...layout(7, rows, cols, pw, ph, H), placed: new Set<number>() }))
  const [dragging, setDragging] = React.useState<number | null>(null)
  const [focused, setFocused] = React.useState<number | null>(null)
  const [status, setStatus] = React.useState("")
  const [solvedIn, setSolvedIn] = React.useState<number | null>(null)
  const svg = React.useRef<SVGSVGElement>(null)
  const grab = React.useRef<{ i: number; dx: number; dy: number } | null>(null)
  const startedAt = React.useRef<number | null>(null)
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "")

  const outline = (i: number) => {
    const r = Math.floor(i / cols)
    const c = i % cols
    const top = r === 0 ? 0 : -state.across[r - 1][c]
    const right = c === cols - 1 ? 0 : state.down[r][c]
    const bottom = r === rows - 1 ? 0 : state.across[r][c]
    const left = c === 0 ? 0 : -state.down[r][c - 1]
    const p = [
      { x: 0, y: 0 },
      { x: pw, y: 0 },
      { x: pw, y: ph },
      { x: 0, y: ph },
    ]
    return `M0 0 ${edge(p[0], p[1], top, depth)} ${edge(p[1], p[2], right, depth)} ${edge(p[2], p[3], bottom, depth)} ${edge(p[3], p[0], left, depth)} Z`
  }

  const home = (i: number) => ({ x: (i % cols) * pw, y: Math.floor(i / cols) * ph })

  const toSvg = (event: React.PointerEvent) => {
    const matrix = svg.current?.getScreenCTM()
    if (!matrix) return { x: 0, y: 0 }
    const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    return { x: pt.x, y: pt.y }
  }

  const place = (i: number, p: Point, snapDistance: number) => {
    const target = home(i)
    const snapped = Math.hypot(p.x - target.x, p.y - target.y) <= snapDistance
    const placed = new Set(state.placed)
    if (snapped) placed.add(i)
    const pos = state.pos.map((q, k) => (k === i ? (snapped ? target : p) : q))
    setState({ ...state, pos, placed, order: [...state.order.filter((k) => k !== i), i] })
    if (snapped) {
      if (placed.size === count) {
        const seconds = Math.round((clock() - (startedAt.current ?? clock())) / 1000)
        setSolvedIn(seconds)
        setStatus(`Solved in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}.`)
        onSolve?.(seconds)
      } else setStatus(`Piece ${i + 1} is in place. ${placed.size} of ${count} done.`)
    }
    return snapped
  }

  const shuffle = () => {
    const next = seed + 1
    setSeed(next)
    setState({ ...layout(next, rows, cols, pw, ph, H), placed: new Set() })
    setSolvedIn(null)
    startedAt.current = null
    setStatus("Pieces shuffled.")
  }

  const clamp = (p: Point) => ({ x: Math.min(W - pw * 0.5, Math.max(-pw * 0.5, p.x)), y: Math.min(H - ph * 0.5, Math.max(-ph * 0.5, p.y)) })

  // Placed pieces sit underneath the loose ones.
  const drawOrder = [...state.order.filter((i) => state.placed.has(i)), ...state.order.filter((i) => !state.placed.has(i))]

  return (
    <div data-slot="jigsaw-puzzle" className={cn("w-full max-w-2xl", className)} {...props}>
      <div className="rounded-xl bg-[radial-gradient(ellipse_at_center,#3b5a46,#24382b)] p-[4%] shadow-[inset_0_2px_10px_rgb(0_0_0/0.45)]">
        <svg
          ref={svg}
          viewBox={`0 0 ${W} ${H}`}
          role="group"
          aria-label={`Jigsaw puzzle of ${alt}, ${count} pieces`}
          className="block h-auto w-full touch-none overflow-visible select-none"
        >
          <defs>
            {Array.from({ length: count }, (_, i) => (
              <clipPath key={i} id={`${id}-clip-${i}`}>
                <path d={outline(i)} />
              </clipPath>
            ))}
            <filter id={`${id}-lift`} x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="6" stdDeviation="6" floodOpacity="0.45" />
            </filter>
            <filter id={`${id}-rest`} x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodOpacity="0.4" />
            </filter>
          </defs>

          {/* The board: a faint copy of the picture and its outline. */}
          <rect width={W} height={H} rx={4} fill="rgb(0 0 0 / 0.18)" />
          <image href={src} width={W} height={H} preserveAspectRatio="xMidYMid slice" opacity={0.14} aria-hidden="true" />
          <rect width={W} height={H} rx={4} fill="none" stroke="rgb(255 255 255 / 0.25)" strokeDasharray="6 6" />

          {drawOrder.map((i) => {
            const p = state.pos[i]
            const isPlaced = state.placed.has(i)
            const lifted = dragging === i
            const r = Math.floor(i / cols)
            const c = i % cols
            return (
              <g
                key={`${seed}-${i}`}
                role="button"
                tabIndex={isPlaced ? -1 : 0}
                aria-disabled={isPlaced || undefined}
                aria-label={isPlaced ? `Piece ${i + 1}, in place` : `Piece ${i + 1} of ${count}`}
                transform={`translate(${p.x} ${p.y})`}
                filter={isPlaced ? undefined : `url(#${id}-${lifted ? "lift" : "rest"})`}
                style={{
                  transition: lifted || reduce ? undefined : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
                  cursor: isPlaced ? "default" : lifted ? "grabbing" : "grab",
                  outline: "none",
                }}
                onFocus={() => setFocused(i)}
                onBlur={() => setFocused(null)}
                onPointerDown={(event) => {
                  if (isPlaced || event.button !== 0) return
                  event.currentTarget.setPointerCapture(event.pointerId)
                  const at = toSvg(event)
                  grab.current = { i, dx: at.x - p.x, dy: at.y - p.y }
                  startedAt.current ??= clock()
                  setDragging(i)
                  setState((s) => ({ ...s, order: [...s.order.filter((k) => k !== i), i] }))
                }}
                onPointerMove={(event) => {
                  const g = grab.current
                  if (!g || g.i !== i) return
                  const at = toSvg(event)
                  const next = clamp({ x: at.x - g.dx, y: at.y - g.dy })
                  setState((s) => ({ ...s, pos: s.pos.map((q, k) => (k === i ? next : q)) }))
                }}
                onPointerUp={() => {
                  if (grab.current?.i !== i) return
                  grab.current = null
                  setDragging(null)
                  place(i, state.pos[i], Math.min(pw, ph) * 0.22)
                }}
                onPointerCancel={() => {
                  grab.current = null
                  setDragging(null)
                }}
                onKeyDown={(event) => {
                  if (isPlaced) return
                  const moves: Record<string, [number, number]> = {
                    ArrowLeft: [-1, 0],
                    ArrowRight: [1, 0],
                    ArrowUp: [0, -1],
                    ArrowDown: [0, 1],
                  }
                  const move = moves[event.key]
                  if (!move) return
                  event.preventDefault()
                  startedAt.current ??= clock()
                  // Snap to the nearest cell first, then step a cell at a time.
                  const col = Math.min(cols - 1, Math.max(0, Math.round(p.x / pw) + move[0]))
                  const row = Math.min(rows - 1, Math.max(0, Math.round(p.y / ph) + move[1]))
                  const target = { x: col * pw, y: row * ph }
                  if (!place(i, target, 0.5)) setStatus(`Piece ${i + 1} is over row ${row + 1}, column ${col + 1}.`)
                  if (col === c && row === r) {
                    // Move focus on to the next loose piece.
                    requestAnimationFrame(() => {
                      const next = svg.current?.querySelector<SVGGElement>('g[role="button"][tabindex="0"]')
                      next?.focus()
                    })
                  }
                }}
              >
                <image
                  href={src}
                  x={-c * pw}
                  y={-r * ph}
                  width={W}
                  height={H}
                  preserveAspectRatio="xMidYMid slice"
                  clipPath={`url(#${id}-clip-${i})`}
                />
                <path
                  d={outline(i)}
                  fill="none"
                  stroke={focused === i ? "#fff" : isPlaced ? "rgb(0 0 0 / 0.18)" : "rgb(255 255 255 / 0.55)"}
                  strokeWidth={focused === i ? 3 : 1}
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )
          })}
        </svg>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <p className="flex-1 text-sm tabular-nums">
          {solvedIn !== null ? (
            <span className="font-medium">
              Solved in {Math.floor(solvedIn / 60)}:{String(solvedIn % 60).padStart(2, "0")}
            </span>
          ) : (
            <span className="text-muted-foreground">
              {state.placed.size} of {count} placed
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={shuffle}
          className="inline-flex h-9 items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Shuffle aria-hidden="true" className="size-4" />
          Shuffle
        </button>
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}

export { JigsawPuzzle }
export type { JigsawPuzzleProps }
