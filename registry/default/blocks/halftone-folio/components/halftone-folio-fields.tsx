"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import {
  clamp01,
  easeInOut,
  fontOf,
  grid,
  noise1,
  paintDots,
  sampleShape,
  useDotCanvas,
  type Grid,
  type Pointer,
} from "./halftone-folio-canvas"

/** How much the pointer swells the dots around it: 1 under the pointer, fading out by `reach` pixels. */
function lensAt(pointer: Pointer, x: number, y: number, reach: number) {
  if (pointer.strength < 0.01) return 0
  const dx = x - pointer.sx
  const dy = y - pointer.sy
  return pointer.strength * Math.exp(-(dx * dx + dy * dy) / (2 * reach * reach))
}

/** Pushes a dot a little away from the pointer, as if under a magnifying glass. */
function pushed(pointer: Pointer, x: number, y: number, reach: number, by: number): [number, number] {
  const lens = lensAt(pointer, x, y, reach)
  if (lens < 0.01) return [x, y]
  const dx = x - pointer.sx
  const dy = y - pointer.sy
  const d = Math.hypot(dx, dy) || 1
  return [x + (dx / d) * lens * by, y + (dy / d) * lens * by]
}

/** Fits lines of text into a grid, as big as they'll go. Returns the font size and where each line sits. */
function fitText(ctx: CanvasRenderingContext2D, lines: string[], family: string, weight: number, cols: number, rows: number, fill = 0.9) {
  ctx.font = `${weight} 100px ${family}`
  const widest = Math.max(...lines.map((line) => ctx.measureText(line).width))
  const probe = ctx.measureText("Hdt")
  const ascent = probe.actualBoundingBoxAscent || 72
  const descent = Math.max(probe.actualBoundingBoxDescent, 2)
  const gapRatio = 0.22
  const height = lines.length * (ascent + descent) + (lines.length - 1) * gapRatio * 100
  const size = Math.min(((cols * fill) / widest) * 100, ((rows * fill) / height) * 100)
  const k = size / 100
  const top = (rows - height * k) / 2
  return {
    size,
    lineTop: (i: number) => top + i * (ascent + descent + gapRatio * 100) * k + ascent * k,
    lineLeft: (line: string) => {
      ctx.font = `${weight} ${size}px ${family}`
      return (cols - ctx.measureText(line).width) / 2
    },
    ascent: ascent * k,
  }
}

/**
 * The hero: the studio's name typed out at a prompt, in dots. Dots swell and
 * part around the pointer; a block cursor blinks at the end.
 */
export function HeroField({ word, typing, className }: { word: string; typing: boolean; className?: string }) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  const state = React.useRef({ g: null as Grid | null, key: "", mask: new Float32Array(0), startedAt: 0 })
  const typingNow = React.useRef(typing)
  React.useEffect(() => {
    typingNow.current = typing
    if (typing && !state.current.startedAt) state.current.startedAt = performance.now()
  }, [typing])

  useDotCanvas(ref, (ctx, { canvas, t, width, height, resized, pointer, reduce }) => {
    const s = state.current
    const gap = width >= 1024 ? 10 : width >= 640 ? 9 : 7
    if (resized || !s.g) s.g = grid(width, height, gap)
    const g = s.g
    const narrow = g.cols / g.rows < 2.2
    const half = Math.ceil(word.length / 2)
    const lines = narrow ? [`> ${word.slice(0, half)}`, word.slice(half)] : [`> ${word}`]
    const total = word.length
    const since = s.startedAt ? (performance.now() - s.startedAt) / 1000 : 0
    const typed = reduce ? total : typingNow.current || s.startedAt ? Math.min(total, Math.floor(Math.max(0, since - 0.35) / 0.14)) : 0
    const done = typed >= total
    const blink = reduce || !done || Math.floor(since / 0.53) % 2 === 0
    const key = `${g.cols}x${g.rows}:${typed}:${blink}:${narrow}`
    if (key !== s.key) {
      s.key = key
      const family = fontOf(canvas)
      s.mask = sampleShape(g.cols, g.rows, (m, cols, rows) => {
        const fit = fitText(m, lines, family, 600, cols, rows, narrow ? 0.92 : 0.94)
        m.font = `600 ${fit.size}px ${family}`
        m.textBaseline = "alphabetic"
        // What's been typed so far, line by line: the prompt sign is always there.
        let before = 0
        let cursor: [number, number] = [0, 0]
        lines.forEach((line, i) => {
          const prompt = i === 0 ? 2 : 0
          const body = line.length - prompt
          const take = Math.max(0, Math.min(body, typed - before))
          const shown = line.slice(0, prompt + take)
          const x = fit.lineLeft(line)
          const y = fit.lineTop(i)
          m.fillText(shown, x, y)
          // The cursor sits after the last letter typed; once a line is full it wraps to the next.
          if (i === 0 || typed >= before) cursor = [x + m.measureText(shown).width + fit.size * 0.06, y]
          before += body
        })
        if (blink) m.fillRect(cursor[0], cursor[1] - fit.ascent, fit.size * 0.42, fit.ascent)
        // Shade the letters: full dots at the top, smaller towards the bottom.
        m.globalCompositeOperation = "destination-in"
        const shade = m.createLinearGradient(0, 0, 0, rows)
        shade.addColorStop(0, "rgba(0,0,0,1)")
        shade.addColorStop(1, "rgba(0,0,0,0.62)")
        m.fillStyle = shade
        m.fillRect(0, 0, cols, rows)
      })
    }
    const reach = gap * 9
    const maxR = gap * 0.47
    ctx.fillStyle = getComputedStyle(canvas).color
    paintDots(
      ctx,
      g,
      (col, row) => {
        const v = s.mask[row * g.cols + col]
        const x = g.ox + col * g.gap
        const y = g.oy + row * g.gap
        // A faint grid everywhere, breathing slowly, so the letters sit on something.
        const ground = 0.05 + 0.06 * Math.max(0, Math.sin(x * 0.006 - t * 0.6) * Math.sin(y * 0.018 + t * 0.4))
        const lens = lensAt(pointer, x, y, reach)
        const value = Math.max(v, ground) + (1 - Math.max(v, ground)) * lens * (v > 0.05 ? 0.9 : 0.5)
        return maxR * clamp01(value)
      },
      (_c, _r, x, y) => pushed(pointer, x, y, reach, gap * 0.35),
    )
  })

  return <canvas ref={ref} aria-hidden className={cn("block h-full w-full touch-pan-y", className)} />
}

/** The two service icons, drawn in a box `cols` by `rows`. */
function drawIcon(icon: "brackets" | "blocks", m: CanvasRenderingContext2D, cols: number, rows: number, family: string) {
  if (icon === "brackets") {
    const fit = fitText(m, ["{ }"], family, 500, cols, rows, 0.78)
    m.font = `500 ${fit.size}px ${family}`
    m.fillText("{ }", fit.lineLeft("{ }"), fit.lineTop(0))
    return
  }
  // A page being built: a solid header, a picture and three lines of text,
  // and a dashed empty block with a plus, waiting for the next section.
  const w = Math.min(cols * 0.8, rows * 1.5)
  const h = w / 1.5
  const x = (cols - w) / 2
  const y = (rows - h) / 2
  const unit = h / 10
  m.fillRect(x, y, w, unit * 1.6)
  m.fillRect(x, y + unit * 2.6, w * 0.46, unit * 3.4)
  for (let i = 0; i < 3; i++) m.fillRect(x + w * 0.54, y + unit * (2.7 + i * 1.25), w * (i === 2 ? 0.3 : 0.46), unit * 0.6)
  m.globalAlpha = 0.7
  m.lineWidth = Math.max(1, unit * 0.45)
  m.setLineDash([unit * 0.8, unit * 0.7])
  m.strokeRect(x + m.lineWidth / 2, y + unit * 7, w - m.lineWidth, unit * 2.8)
  m.setLineDash([])
  m.globalAlpha = 1
  const cx = x + w / 2
  const cy = y + unit * 8.4
  m.fillRect(cx - unit * 0.9, cy - unit * 0.22, unit * 1.8, unit * 0.44)
  m.fillRect(cx - unit * 0.22, cy - unit * 0.9, unit * 0.44, unit * 1.8)
}

/** The services icon: dots that rearrange from one picture into the other, left to right, when the tab changes. */
export function ServiceIcon({ icon, className }: { icon: "brackets" | "blocks"; className?: string }) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  const state = React.useRef({
    g: null as Grid | null,
    masks: null as Record<"brackets" | "blocks", Float32Array> | null,
    from: icon,
    to: icon,
    changedAt: 0,
  })
  React.useEffect(() => {
    const s = state.current
    if (s.to === icon) return
    s.from = s.to
    s.to = icon
    s.changedAt = performance.now()
  }, [icon])

  useDotCanvas(ref, (ctx, { canvas, width, height, resized, pointer, reduce }) => {
    const s = state.current
    const gap = width >= 768 ? 9 : 7
    if (resized || !s.g || !s.masks) {
      s.g = grid(width, height, gap)
      const family = fontOf(canvas)
      const { cols, rows } = s.g
      s.masks = {
        brackets: sampleShape(cols, rows, (m) => drawIcon("brackets", m, cols, rows, family)),
        blocks: sampleShape(cols, rows, (m) => drawIcon("blocks", m, cols, rows, family)),
      }
    }
    const g = s.g
    const masks = s.masks
    const since = (performance.now() - s.changedAt) / 1000
    const reach = gap * 8
    const maxR = gap * 0.46
    ctx.fillStyle = getComputedStyle(canvas).color
    paintDots(
      ctx,
      g,
      (col, row) => {
        const i = row * g.cols + col
        // Each column changes a moment after the one to its left.
        const p = reduce ? 1 : easeInOut(clamp01((since - (col / g.cols) * 0.45) / 0.5))
        const v = masks[s.from][i] * (1 - p) + masks[s.to][i] * p
        const x = g.ox + col * g.gap
        const y = g.oy + row * g.gap
        const lens = lensAt(pointer, x, y, reach)
        const value = Math.max(v, 0.07) + (1 - Math.max(v, 0.07)) * lens * (v > 0.05 ? 0.7 : 0.3)
        return maxR * clamp01(value)
      },
      (_c, _r, x, y) => pushed(pointer, x, y, reach, gap * 0.7),
    )
  })

  return <canvas ref={ref} aria-hidden className={cn("block h-full w-full touch-pan-y", className)} />
}

/**
 * The contact section's wave: a ribbon of dots that rolls slowly across and
 * bends towards the pointer.
 */
export function ContactWave({ className }: { className?: string }) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  const columns = React.useRef({ centre: new Float32Array(0), echo: new Float32Array(0), thick: new Float32Array(0) })

  useDotCanvas(ref, (ctx, { canvas, t, width, height, pointer }) => {
    const gap = width >= 1024 ? 12 : 9
    const g = grid(width, height, gap)
    const c = columns.current
    if (c.centre.length !== g.cols) {
      c.centre = new Float32Array(g.cols)
      c.echo = new Float32Array(g.cols)
      c.thick = new Float32Array(g.cols)
    }
    const mid = height * 0.55
    for (let col = 0; col < g.cols; col++) {
      const x = g.ox + col * gap
      const amp = height * (0.17 + 0.07 * Math.sin(x * 0.0021 + t * 0.25))
      let y = mid + amp * (Math.sin(x * 0.0085 + t * 0.8) * 0.75 + Math.sin(x * 0.019 - t * 0.55) * 0.35)
      const pull = pointer.strength * Math.exp(-((x - pointer.sx) ** 2) / (2 * 140 * 140))
      y += (pointer.sy - y) * pull * 0.55
      c.centre[col] = y
      c.echo[col] = mid + amp * 0.8 * Math.sin(x * 0.0085 + t * 0.8 + 1.9)
      c.thick[col] = gap * (1.3 + 1.1 * (0.5 + 0.5 * Math.sin(x * 0.006 - t * 0.5)) + pull * 1.4)
    }
    const maxR = gap * 0.42
    ctx.fillStyle = getComputedStyle(canvas).color
    paintDots(ctx, g, (col, row) => {
      const y = g.oy + row * gap
      const main = clamp01(1 - Math.abs(y - c.centre[col]) / c.thick[col])
      const echo = clamp01(1 - Math.abs(y - c.echo[col]) / (gap * 0.9)) * 0.38
      const v = Math.max(main ** 0.7, echo)
      return v > 0.08 ? maxR * v : 0
    })
  })

  return <canvas ref={ref} aria-hidden className={cn("block h-full w-full", className)} />
}

/** The loading screen's line: three rows of dots with a pulse running along them. */
export function LoaderWave({ className }: { className?: string }) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  useDotCanvas(ref, (ctx, { canvas, t, width, height }) => {
    const gap = width >= 768 ? 14 : 10
    const g = grid(width, height, gap)
    const maxR = gap * 0.36
    const centre = Math.floor(g.rows / 2)
    ctx.fillStyle = getComputedStyle(canvas).color
    paintDots(ctx, g, (col, row) => {
      const x = col / g.cols
      // A swell that runs along the line and back, over a steady ripple.
      const head = 0.5 + 0.42 * Math.sin(t * 1.3)
      const swell = Math.exp(-((x - head) ** 2) / 0.012)
      const ripple = 0.5 + 0.5 * Math.sin(x * 40 - t * 5)
      const v = 0.32 + 0.22 * ripple + 0.46 * swell
      const off = Math.abs(row - centre)
      if (off < 0.5) return maxR * v
      return maxR * Math.max(0, swell * (1 - off * 0.3) - 0.15 + 0.12 * ripple)
    })
  })
  return <canvas ref={ref} aria-hidden className={cn("block h-full w-full", className)} />
}

const GLYPHS = "STDERRIDAVARGABUDAPEST2019BUILDSHIPTEST{}<>/#*+"

/**
 * Where a light section meets a dark one: a ragged edge of square cells and
 * stray letters that rises as you scroll past.
 */
export function Band({ top, bottom, className }: { top: string; bottom: string; className?: string }) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  const seed = React.useId().length + top.length * 7 + bottom.length * 3
  const drawn = React.useRef("")

  useDotCanvas(
    ref,
    (ctx, { canvas, t, width, height, resized, reduce }) => {
      const rect = canvas.getBoundingClientRect()
      const vh = window.innerHeight || 1
      // 0 as the band comes up from the bottom of the screen, 1 as it leaves the top.
      const p = clamp01((vh - rect.top) / (vh + rect.height))
      const cell = width >= 768 ? 12 : 9
      const cols = Math.ceil(width / cell)
      const rows = Math.ceil(height / cell)
      const level = 0.92 - 0.84 * p
      const flicker = reduce ? 0 : Math.floor(t * 4)
      const step = Math.floor(p * 40) + flicker
      // Nothing moves between steps, so only paint when the picture would change.
      const key = `${Math.round(p * 400)}:${flicker}:${width}:${height}`
      if (key === drawn.current && !resized) return
      drawn.current = key
      const hash = (a: number, b: number) => {
        const s = Math.sin(a * 12.9898 + b * 78.233 + seed * 3.7 + step * 0.618) * 43758.5453
        return s - Math.floor(s)
      }
      ctx.fillStyle = top
      ctx.fillRect(0, 0, width, height)
      const edges = new Int16Array(cols)
      ctx.fillStyle = bottom
      for (let col = 0; col < cols; col++) {
        const n = noise1(col * 0.14 + p * 4, seed) * 0.34 + noise1(col * 0.55 - p * 7, seed + 1) * 0.12
        const edge = Math.round(rows * clamp01(level + n))
        edges[col] = edge
        ctx.fillRect(col * cell, edge * cell, cell, height - edge * cell)
      }
      ctx.font = `600 ${Math.round(cell * 0.82)}px ${fontOf(canvas, "ui-monospace, monospace")}`
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      for (let col = 0; col < cols; col++) {
        const edge = edges[col]
        for (let row = Math.max(0, edge - 6); row < Math.min(rows, edge + 5); row++) {
          const above = row < edge
          const distance = above ? edge - row : row - edge + 1
          const h = hash(col, row)
          if (h > 0.62 / distance) continue
          ctx.fillStyle = above ? bottom : top
          if (h < 0.16 / distance) ctx.fillRect(col * cell, row * cell, cell, cell)
          else ctx.fillText(GLYPHS[Math.floor(hash(row, col) * GLYPHS.length)], col * cell + cell / 2, row * cell + cell / 2 + 0.5)
        }
      }
    },
    { manual: true },
  )

  return <canvas ref={ref} aria-hidden className={cn("block h-[200px] w-full font-mono max-md:h-[130px]", className)} />
}
