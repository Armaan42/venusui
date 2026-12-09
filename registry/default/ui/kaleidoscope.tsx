"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface KaleidoscopeProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The image seen through the tube. Busy, colourful photos work best. */
  src: string
  /** What the photo shows. */
  alt: string
  /** Mirror pairs around the circle. 6 makes 12 wedges. */
  segments?: number
  /** Drift slowly on its own when nobody is turning it. Off when reduced motion is on. */
  autoTurn?: boolean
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

const mod = (value: number, by: number) => ((value % by) + by) % by

/**
 * A kaleidoscope in a brass tube: a photo mirrored into wedges. Drag around the
 * circle or use the arrow keys to turn it.
 */
function Kaleidoscope({ src, alt, segments = 6, autoTurn = true, className, ...props }: KaleidoscopeProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const [turn, setTurn] = React.useState(0)
  const reduce = useReducedMotion()
  const turnRef = React.useRef(0)
  const drag = React.useRef<{ angle: number } | null>(null)
  const pausedUntil = React.useRef(0)

  React.useEffect(() => {
    turnRef.current = turn
  }, [turn])

  React.useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext("2d")
    if (!el || !ctx) return
    const img = new Image()
    img.decoding = "async"
    img.src = src
    let size = 0
    let frame = 0
    let visible = true
    let drift = 0
    let last = performance.now()
    let stale = true
    let seen = Number.NaN

    const draw = () => {
      if (!img.naturalWidth || !size) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const r = size / 2
      const wedges = Math.max(2, Math.round(segments)) * 2
      const a = (Math.PI * 2) / wedges
      // Sample a region about the size of the tube from the photo, wandering slowly with the drift.
      const cover = Math.max((size * 1.4) / img.naturalWidth, (size * 1.4) / img.naturalHeight)
      const w = img.naturalWidth * cover
      const h = img.naturalHeight * cover
      const ox = Math.cos(drift * 0.7) * r * 0.25
      const oy = Math.sin(drift * 0.5) * r * 0.25
      const spin = ((turnRef.current + drift * 12) * Math.PI) / 180

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, size, size)
      ctx.translate(r, r)
      for (let k = 0; k < wedges; k++) {
        ctx.save()
        if (k % 2) {
          ctx.rotate((k + 1) * a)
          ctx.scale(1, -1)
        } else ctx.rotate(k * a)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        // A hair wider than the wedge, so no seams show between neighbours.
        ctx.arc(0, 0, r + 1, -0.01, a + 0.01)
        ctx.closePath()
        ctx.clip()
        ctx.rotate(spin)
        ctx.drawImage(img, -w / 2 + ox, -h / 2 + oy, w, h)
        ctx.restore()
      }
    }

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      size = el.clientWidth
      el.width = Math.round(size * dpr)
      el.height = Math.round(size * dpr)
      stale = true
    }

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (autoTurn && !reduce && visible && now > pausedUntil.current) {
        drift += dt * 0.35
        stale = true
      }
      if (stale || turnRef.current !== seen) {
        seen = turnRef.current
        draw()
        stale = false
      }
      frame = requestAnimationFrame(loop)
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(el)
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting))
    io.observe(el)
    img.onload = () => {
      stale = true
    }
    resize()
    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      io.disconnect()
    }
  }, [src, segments, autoTurn, reduce])

  const angleAt = (event: React.PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    return (Math.atan2(event.clientY - (box.top + box.height / 2), event.clientX - (box.left + box.width / 2)) * 180) / Math.PI
  }

  const nudge = (by: number) => {
    pausedUntil.current = performance.now() + 2500
    setTurn((t) => t + by)
  }

  const value = Math.round(mod(turn, 360))

  return (
    <div
      data-slot="kaleidoscope"
      className={cn(
        "relative aspect-square w-full max-w-80 rounded-full bg-[conic-gradient(from_200deg,#7a5a24,#d9b26a,#8c6a2e,#f0d28e,#6e4f1d,#c79b4b,#7a5a24)] p-[5%] shadow-[0_18px_34px_-16px_rgb(0_0_0/0.55),inset_0_1px_1px_rgb(255_255_255/0.35)]",
        className,
      )}
      {...props}
    >
      <div className="relative size-full rounded-full bg-neutral-950 p-[2.5%] shadow-[inset_0_3px_8px_rgb(0_0_0/0.8)]">
        <div
          role="slider"
          tabIndex={0}
          aria-label={`Kaleidoscope view of ${alt}`}
          aria-valuemin={0}
          aria-valuemax={359}
          aria-valuenow={value}
          aria-valuetext={`Turned ${value} degrees`}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            drag.current = { angle: angleAt(event) }
            pausedUntil.current = Infinity
          }}
          onPointerMove={(event) => {
            if (!drag.current) return
            const now = angleAt(event)
            const delta = mod(now - drag.current.angle + 180, 360) - 180
            drag.current.angle = now
            setTurn((t) => t + delta)
          }}
          onPointerUp={() => {
            drag.current = null
            pausedUntil.current = performance.now() + 2500
          }}
          onPointerCancel={() => {
            drag.current = null
            pausedUntil.current = performance.now() + 2500
          }}
          onKeyDown={(event) => {
            const moves: Record<string, number> = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 30, PageDown: -30 }
            if (!(event.key in moves)) return
            event.preventDefault()
            nudge(moves[event.key])
          }}
          className="relative size-full cursor-grab touch-none overflow-hidden rounded-full outline-none focus-visible:ring-4 focus-visible:ring-ring/60 active:cursor-grabbing"
        >
          <canvas ref={canvas} aria-hidden="true" className="size-full rounded-full" />
          {/* Glass: a soft highlight and a darker rim. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_32%_26%,rgb(255_255_255/0.28),transparent_34%),radial-gradient(circle,transparent_62%,rgb(0_0_0/0.45))]"
          />
        </div>
      </div>
    </div>
  )
}

export { Kaleidoscope }
export type { KaleidoscopeProps }
