"use client"

import * as React from "react"

/**
 * The dot engine every picture on the page is drawn with. A shape is drawn
 * once onto a tiny canvas, one pixel per dot, and each pixel's coverage
 * becomes a dot's size. The canvases only run while they're on screen.
 */

const TAU = Math.PI * 2

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)")
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

/** Reduced motion, read the same way on the server and on first paint. */
export function useReducedMotion() {
  return React.useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  )
}

let software: boolean | undefined

/**
 * True when the browser has no graphics card to draw with (a virtual machine,
 * a blocked driver, or WebGL turned off). Asked once, then remembered.
 *
 * Canvases are normally drawn by the graphics card. When it's emulated in
 * software, a few canvases redrawing thousands of dots every frame swamp it,
 * and every tab in the browser waits behind them. So those machines draw the
 * dots on the CPU instead, at a lower frame rate.
 */
export function softwareRendering() {
  if (software !== undefined) return software
  try {
    const gl = document.createElement("canvas").getContext("webgl")
    if (!gl) return (software = true)
    const info = gl.getExtension("WEBGL_debug_renderer_info")
    const chip = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    gl.getExtension("WEBGL_lose_context")?.loseContext()
    return (software = /swiftshader|llvmpipe|software|basic render/i.test(chip))
  } catch {
    return (software = true)
  }
}

export type Pointer = {
  /** Where the pointer is, in the canvas's CSS pixels. */
  x: number
  y: number
  /** The same, eased, so the effect trails a little behind. */
  sx: number
  sy: number
  /** 0 when the pointer is away, easing to 1 while it's over the canvas's section. */
  strength: number
  inside: boolean
}

export type FrameInfo = {
  /** The canvas being drawn, for reading its colour and font. */
  canvas: HTMLCanvasElement
  /** Seconds since the canvas started. */
  t: number
  /** Seconds since the last frame, capped so a stalled tab doesn't jump. */
  dt: number
  width: number
  height: number
  /** True on the first frame after the canvas changed size. */
  resized: boolean
  pointer: Pointer
  reduce: boolean
}

type Frame = (ctx: CanvasRenderingContext2D, info: FrameInfo) => void

/**
 * Runs `frame` on every animation frame while the canvas is on screen, with
 * the context scaled for the screen's pixel density. Pointer movement over
 * the canvas's parent element is tracked and eased. With reduced motion the
 * time stands still (`t` stays 0), but the pointer still works. Without a
 * graphics card it draws on the CPU, at 30 frames a second and 1x density.
 *
 * The canvas is cleared before each frame, unless `manual` is set: then the
 * frame paints over everything itself, and can skip a frame that would look
 * the same by drawing nothing.
 */
export function useDotCanvas(
  ref: React.RefObject<HTMLCanvasElement | null>,
  frame: Frame,
  { pointerOn = "parent", manual = false }: { pointerOn?: "parent" | "self"; manual?: boolean } = {},
) {
  const reduce = useReducedMotion()
  const latest = React.useRef(frame)
  React.useEffect(() => {
    latest.current = frame
  })

  React.useEffect(() => {
    const canvas = ref.current
    const slow = softwareRendering()
    const ctx = canvas?.getContext("2d", slow ? { willReadFrequently: true } : undefined)
    if (!canvas || !ctx) return
    // A little under 30fps' gap, so a frame that lands early isn't skipped.
    const gap = slow ? 1000 / 30 - 4 : 0
    const area = pointerOn === "parent" ? (canvas.parentElement ?? canvas) : canvas
    const pointer: Pointer = { x: -9999, y: -9999, sx: -9999, sy: -9999, strength: 0, inside: false }
    let width = 0
    let height = 0
    let resized = true
    let visible = false
    let raf = 0
    let last = 0
    let clock = 0

    const fit = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = slow ? 1 : Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(1, Math.round(rect.width))
      height = Math.max(1, Math.round(rect.height))
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      resized = true
    }

    const tick = (now: number) => {
      raf = 0
      if (last && now - last < gap) {
        if (visible && !document.hidden) raf = requestAnimationFrame(tick)
        return
      }
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0
      last = now
      if (!reduce) clock += dt
      const ease = 1 - Math.exp(-dt * 9)
      if (pointer.sx < -999) {
        pointer.sx = pointer.x
        pointer.sy = pointer.y
      } else {
        pointer.sx += (pointer.x - pointer.sx) * ease
        pointer.sy += (pointer.y - pointer.sy) * ease
      }
      pointer.strength += ((pointer.inside ? 1 : 0) - pointer.strength) * (1 - Math.exp(-dt * 5))
      if (!manual) ctx.clearRect(0, 0, width, height)
      latest.current(ctx, { canvas, t: clock, dt, width, height, resized, pointer, reduce })
      resized = false
      if (visible && !document.hidden) raf = requestAnimationFrame(tick)
    }
    const start = () => {
      if (!raf && visible && !document.hidden) {
        last = 0
        raf = requestAnimationFrame(tick)
      }
    }

    const move = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
      pointer.inside = true
      if (pointer.sx < -999) {
        pointer.sx = pointer.x
        pointer.sy = pointer.y
      }
    }
    const leave = () => {
      pointer.inside = false
    }

    fit()
    const resize = new ResizeObserver(() => {
      fit()
      start()
    })
    resize.observe(canvas)
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      start()
    })
    seen.observe(canvas)
    const wake = () => start()
    document.addEventListener("visibilitychange", wake)
    area.addEventListener("pointermove", move)
    area.addEventListener("pointerdown", move)
    area.addEventListener("pointerleave", leave)
    area.addEventListener("pointercancel", leave)
    return () => {
      cancelAnimationFrame(raf)
      resize.disconnect()
      seen.disconnect()
      document.removeEventListener("visibilitychange", wake)
      area.removeEventListener("pointermove", move)
      area.removeEventListener("pointerdown", move)
      area.removeEventListener("pointerleave", leave)
      area.removeEventListener("pointercancel", leave)
    }
  }, [ref, reduce, pointerOn, manual])
}

/**
 * Draws a shape onto a canvas `cols` by `rows` pixels, one pixel per dot, and
 * returns each pixel's coverage from 0 to 1. Draw in black; lighter alpha
 * makes smaller dots.
 */
export function sampleShape(cols: number, rows: number, draw: (ctx: CanvasRenderingContext2D, cols: number, rows: number) => void) {
  const out = new Float32Array(cols * rows)
  if (cols < 1 || rows < 1) return out
  const canvas = document.createElement("canvas")
  canvas.width = cols
  canvas.height = rows
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return out
  ctx.fillStyle = "#000"
  ctx.strokeStyle = "#000"
  draw(ctx, cols, rows)
  const data = ctx.getImageData(0, 0, cols, rows).data
  for (let i = 0; i < out.length; i++) out[i] = data[i * 4 + 3] / 255
  return out
}

/** A grid of dots laid out to fill `width` by `height`, centred, `gap` apart. */
export function grid(width: number, height: number, gap: number) {
  const cols = Math.max(1, Math.floor(width / gap))
  const rows = Math.max(1, Math.floor(height / gap))
  return {
    cols,
    rows,
    gap,
    ox: (width - cols * gap) / 2 + gap / 2,
    oy: (height - rows * gap) / 2 + gap / 2,
  }
}

export type Grid = ReturnType<typeof grid>

/**
 * Paints the grid as one path of dots. `size(col, row)` returns a dot's
 * radius in pixels; anything under a quarter pixel is skipped. `shift` can
 * nudge a dot away from its place, for lenses and ripples.
 */
export function paintDots(
  ctx: CanvasRenderingContext2D,
  g: Grid,
  size: (col: number, row: number) => number,
  shift?: (col: number, row: number, x: number, y: number) => [number, number],
) {
  ctx.beginPath()
  for (let row = 0; row < g.rows; row++) {
    for (let col = 0; col < g.cols; col++) {
      const r = size(col, row)
      if (r < 0.25) continue
      let x = g.ox + col * g.gap
      let y = g.oy + row * g.gap
      if (shift) [x, y] = shift(col, row, x, y)
      ctx.moveTo(x + r, y)
      ctx.arc(x, y, r, 0, TAU)
    }
  }
  ctx.fill()
}

/** Cheap smooth noise along one axis, from -1 to 1. */
export function noise1(x: number, seed = 0) {
  const i = Math.floor(x)
  const f = x - i
  const hash = (n: number) => {
    const s = Math.sin((n + seed * 101.3) * 127.1) * 43758.5453
    return (s - Math.floor(s)) * 2 - 1
  }
  const u = f * f * (3 - 2 * f)
  return hash(i) * (1 - u) + hash(i + 1) * u
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
export const easeInOut = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2)

/** The font family a canvas should draw with: the one its element is styled with. */
export function fontOf(element: Element | null, fallback = "system-ui, sans-serif") {
  if (!element) return fallback
  return getComputedStyle(element).fontFamily || fallback
}
