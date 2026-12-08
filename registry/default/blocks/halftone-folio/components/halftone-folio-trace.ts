/**
 * Turns a word, in whatever font is loaded, into outlines that three.js can
 * extrude. Browsers don't hand out glyph outlines, so the word is drawn on a
 * canvas and its edge is traced (marching squares), then simplified.
 */

export type Loop = [number, number][]
export type Outline = { outer: Loop; holes: Loop[] }

// Edge midpoints of a cell whose top-left corner is (x, y): T, R, B, L.
const T = 0
const R = 1
const B = 2
const L = 3
// For each corner pattern (top-left 8, top-right 4, bottom-right 2, bottom-left 1),
// the edges to join, oriented so the inside is always on the same side.
const CASES: [number, number][][] = [
  [],
  [[L, B]],
  [[B, R]],
  [[L, R]],
  [[R, T]],
  [
    [R, T],
    [L, B],
  ],
  [[B, T]],
  [[L, T]],
  [[T, L]],
  [[T, B]],
  [
    [T, L],
    [B, R],
  ],
  [[T, R]],
  [[R, L]],
  [[R, B]],
  [[B, L]],
  [],
]

function edgePoint(edge: number, x: number, y: number): [number, number] {
  // Doubled coordinates, so every midpoint is a whole number.
  if (edge === T) return [x * 2 + 1, y * 2]
  if (edge === R) return [x * 2 + 2, y * 2 + 1]
  if (edge === B) return [x * 2 + 1, y * 2 + 2]
  return [x * 2, y * 2 + 1]
}

function area(loop: Loop) {
  let sum = 0
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) sum += (loop[j][0] - loop[i][0]) * (loop[j][1] + loop[i][1])
  return sum / 2
}

function inside(point: [number, number], loop: Loop) {
  let hit = false
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [xi, yi] = loop[i]
    const [xj, yj] = loop[j]
    if (yi > point[1] !== yj > point[1] && point[0] < ((xj - xi) * (point[1] - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

/** Ramer–Douglas–Peucker on an open run of points. */
function simplifyRun(points: Loop, tolerance: number): Loop {
  if (points.length < 3) return points
  const [ax, ay] = points[0]
  const [bx, by] = points[points.length - 1]
  const dx = bx - ax
  const dy = by - ay
  const length = Math.hypot(dx, dy) || 1
  let far = 0
  let at = 0
  for (let i = 1; i < points.length - 1; i++) {
    const d = Math.abs(dy * points[i][0] - dx * points[i][1] + bx * ay - by * ax) / length
    if (d > far) {
      far = d
      at = i
    }
  }
  if (far <= tolerance) return [points[0], points[points.length - 1]]
  const left = simplifyRun(points.slice(0, at + 1), tolerance)
  const right = simplifyRun(points.slice(at), tolerance)
  return [...left.slice(0, -1), ...right]
}

function simplifyLoop(loop: Loop, tolerance: number): Loop {
  if (loop.length < 8) return loop
  // Split the ring at its two most distant points and simplify each half.
  let far = 0
  let at = 0
  for (let i = 1; i < loop.length; i++) {
    const d = (loop[i][0] - loop[0][0]) ** 2 + (loop[i][1] - loop[0][1]) ** 2
    if (d > far) {
      far = d
      at = i
    }
  }
  const first = simplifyRun(loop.slice(0, at + 1), tolerance)
  const second = simplifyRun([...loop.slice(at), loop[0]], tolerance)
  return [...first.slice(0, -1), ...second.slice(0, -1)]
}

/**
 * Traces everything drawn on `mask` (alpha above half) and returns outlines
 * with their holes, in the canvas's pixels, y pointing down.
 */
export function traceMask(mask: ImageData, tolerance = 0.7): Outline[] {
  const { width, height, data } = mask
  // One empty pixel all round, so every edge closes.
  const w = width + 2
  const h = height + 2
  const solid = new Uint8Array(w * h)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) solid[(y + 1) * w + x + 1] = data[(y * width + x) * 4 + 3] > 127 ? 1 : 0

  const next = new Map<number, number>()
  const points = new Map<number, [number, number]>()
  const key = (p: [number, number]) => p[1] * (w * 2 + 3) + p[0]
  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w - 1; x++) {
      const index = (solid[y * w + x] << 3) | (solid[y * w + x + 1] << 2) | (solid[(y + 1) * w + x + 1] << 1) | solid[(y + 1) * w + x]
      for (const [from, to] of CASES[index]) {
        const a = edgePoint(from, x, y)
        const b = edgePoint(to, x, y)
        next.set(key(a), key(b))
        points.set(key(a), a)
        points.set(key(b), b)
      }
    }
  }

  const loops: Loop[] = []
  const seen = new Set<number>()
  for (const start of next.keys()) {
    if (seen.has(start)) continue
    const loop: Loop = []
    let at: number | undefined = start
    while (at !== undefined && !seen.has(at)) {
      seen.add(at)
      const [px, py] = points.get(at)!
      // Back to single pixels, without the padding.
      loop.push([px / 2 - 1, py / 2 - 1])
      at = next.get(at)
    }
    if (loop.length >= 4) loops.push(simplifyLoop(loop, tolerance))
  }

  // The biggest loop is certainly an outside edge; loops wound the same way
  // are outsides too, and the rest are holes.
  const biggest = loops.reduce((best, loop) => (Math.abs(area(loop)) > Math.abs(area(best)) ? loop : best), loops[0] ?? [])
  const sign = Math.sign(area(biggest))
  const outers = loops.filter((loop) => Math.sign(area(loop)) === sign).map((outer) => ({ outer, holes: [] as Loop[] }))
  for (const hole of loops.filter((loop) => Math.sign(area(loop)) !== sign)) {
    const owner = outers.filter((o) => inside(hole[0], o.outer)).sort((a, b) => Math.abs(area(a.outer)) - Math.abs(area(b.outer)))[0]
    owner?.holes.push(hole)
  }
  return outers
}

/**
 * Draws `word` in `font` on a canvas `height` pixels tall and traces it.
 * Returns the outlines and the drawing's size.
 */
export function traceWord(word: string, family: string, weight = 800, height = 220) {
  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  const size = height * 0.9
  ctx.font = `${weight} ${size}px ${family}`
  const box = ctx.measureText(word)
  const ascent = box.actualBoundingBoxAscent
  const descent = box.actualBoundingBoxDescent
  const pad = Math.ceil(size * 0.04)
  canvas.width = Math.ceil(box.actualBoundingBoxRight + box.actualBoundingBoxLeft) + pad * 2
  canvas.height = Math.ceil(ascent + descent) + pad * 2
  ctx.font = `${weight} ${size}px ${family}`
  ctx.fillStyle = "#000"
  ctx.textBaseline = "alphabetic"
  ctx.fillText(word, pad + box.actualBoundingBoxLeft, pad + ascent)
  const outlines = traceMask(ctx.getImageData(0, 0, canvas.width, canvas.height))
  return { outlines, width: canvas.width, height: canvas.height }
}
