"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface RainOnGlassProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The scene behind the window. */
  src: string
  alt: string
  /** How rainy: 0.5 is a light shower, 1.5 a downpour. */
  density?: number
  /** Let people wipe the glass clear by dragging across it. */
  wipe?: boolean
  /** Laid over the window, e.g. a heading. */
  children?: React.ReactNode
}

type Drop = { x: number; y: number; r: number; vy: number; wobble: number; trail: number }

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
 * A rainy window over a photo. The scene is blurred by condensation; each drop
 * is a tiny lens showing it sharp and upside down. Bigger drops run down and
 * clear a trail, and dragging across the glass wipes a patch clear for a while.
 */
function RainOnGlass({ src, alt, density = 1, wipe = true, children, className, ...props }: RainOnGlassProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const wipeAt = React.useRef<((x: number, y: number) => void) | null>(null)
  const reduce = useReducedMotion()

  React.useEffect(() => {
    const el = canvas.current
    const box = root.current
    const ctx = el?.getContext("2d")
    if (!el || !box || !ctx) return
    const img = new Image()
    img.decoding = "async"
    img.src = src

    const sharp = document.createElement("canvas")
    const drops = document.createElement("canvas")
    const clear = document.createElement("canvas")
    const sctx = sharp.getContext("2d")!
    const dctx = drops.getContext("2d")!
    const cctx = clear.getContext("2d")!
    let w = 0
    let h = 0
    let dpr = 1
    let frame = 0
    let visible = true
    let last = performance.now()
    let wiped = false
    const runners: Drop[] = []

    /** Draws one drop onto `target`: the scene around it, flipped and shrunk, with a rim and a glint. */
    const lens = (target: CanvasRenderingContext2D, x: number, y: number, r: number) => {
      target.save()
      target.beginPath()
      target.ellipse(x, y, r, r * 1.12, 0, 0, Math.PI * 2)
      target.clip()
      target.translate(x, y)
      target.scale(0.3, -0.3)
      // The transform already scales by dpr, so the scene is placed in CSS pixels.
      target.drawImage(sharp, -x, -y, w, h)
      target.restore()
      const shade = target.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r * 1.15)
      shade.addColorStop(0, "rgba(255,255,255,0)")
      shade.addColorStop(0.75, "rgba(0,0,0,0.05)")
      shade.addColorStop(1, "rgba(0,0,0,0.38)")
      target.fillStyle = shade
      target.beginPath()
      target.ellipse(x, y, r, r * 1.12, 0, 0, Math.PI * 2)
      target.fill()
      if (r > 2) {
        target.fillStyle = "rgba(255,255,255,0.55)"
        target.beginPath()
        target.arc(x - r * 0.35, y - r * 0.45, Math.max(0.6, r * 0.18), 0, Math.PI * 2)
        target.fill()
      }
    }

    const sprinkle = (count: number) => {
      dctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      for (let i = 0; i < count; i++) {
        const r = Math.random() < 0.85 ? 0.8 + Math.random() * 2.2 : 3 + Math.random() * 2.5
        lens(dctx, Math.random() * w, Math.random() * h, r)
      }
    }

    const erase = (target: CanvasRenderingContext2D, x: number, y: number, r: number) => {
      target.save()
      target.setTransform(dpr, 0, 0, dpr, 0, 0)
      target.globalCompositeOperation = "destination-out"
      target.beginPath()
      target.arc(x, y, r, 0, Math.PI * 2)
      target.fill()
      target.restore()
    }

    const layout = () => {
      w = box.clientWidth
      h = box.clientHeight
      dpr = Math.min(1.5, window.devicePixelRatio || 1)
      for (const c of [el, sharp, drops, clear]) {
        c.width = Math.max(1, Math.round(w * dpr))
        c.height = Math.max(1, Math.round(h * dpr))
      }
      if (!img.naturalWidth) return
      // The scene, cropped to cover the window like object-fit: cover.
      const cover = Math.max((w * dpr) / img.naturalWidth, (h * dpr) / img.naturalHeight)
      const iw = img.naturalWidth * cover
      const ih = img.naturalHeight * cover
      sctx.drawImage(img, (w * dpr - iw) / 2, (h * dpr - ih) / 2, iw, ih)
      sprinkle(Math.round(((w * h) / 2200) * density))
    }

    wipeAt.current = (x, y) => {
      wiped = true
      const g = cctx.createRadialGradient(x * dpr, y * dpr, 0, x * dpr, y * dpr, 42 * dpr)
      g.addColorStop(0, "rgba(0,0,0,1)")
      g.addColorStop(0.6, "rgba(0,0,0,0.85)")
      g.addColorStop(1, "rgba(0,0,0,0)")
      cctx.fillStyle = g
      cctx.fillRect((x - 42) * dpr, (y - 42) * dpr, 84 * dpr, 84 * dpr)
      erase(dctx, x, y, 34)
    }

    const render = (dt: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, el.width, el.height)
      if (wiped) {
        // Wiped patches show the sharp scene, and fog over again slowly.
        ctx.drawImage(sharp, 0, 0)
        ctx.globalCompositeOperation = "destination-in"
        ctx.drawImage(clear, 0, 0)
        ctx.globalCompositeOperation = "source-over"
        cctx.globalCompositeOperation = "destination-out"
        cctx.fillStyle = `rgba(0,0,0,${Math.min(1, 0.22 * dt)})`
        cctx.fillRect(0, 0, clear.width, clear.height)
        cctx.globalCompositeOperation = "source-over"
      }
      ctx.drawImage(drops, 0, 0)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      for (const d of runners) lens(ctx, d.x, d.y, d.r)
    }

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      frame = requestAnimationFrame(loop)
      if (!visible || !img.naturalWidth || !w) return
      if (!reduce) {
        // New drops land, and now and then a big one starts to run.
        if (Math.random() < dt * 30 * density) sprinkle(1)
        if (runners.length < 8 * density && Math.random() < dt * 1.2 * density)
          runners.push({ x: Math.random() * w, y: -10, r: 4 + Math.random() * 4, vy: 10, wobble: Math.random() * 10, trail: 0 })
        for (let i = runners.length - 1; i >= 0; i--) {
          const d = runners[i]
          d.vy = Math.min(260, d.vy + 160 * dt * (0.6 + Math.random()))
          d.y += d.vy * dt
          d.x += Math.sin(d.y * 0.04 + d.wobble) * 0.35
          // It sweeps up the small drops in its path, leaving a trail of tiny ones behind.
          erase(dctx, d.x, d.y, d.r * 1.25)
          d.trail += d.vy * dt
          if (d.trail > 9) {
            d.trail = 0
            dctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            lens(dctx, d.x + (Math.random() - 0.5) * 2, d.y - d.r * 2.2, 0.8 + Math.random() * 1.4)
          }
          if (d.y - d.r > h) runners.splice(i, 1)
        }
      }
      render(dt)
    }

    const ro = new ResizeObserver(() => {
      layout()
      render(0)
    })
    ro.observe(box)
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting))
    io.observe(box)
    img.onload = () => {
      layout()
      render(0)
    }
    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      io.disconnect()
      wipeAt.current = null
    }
  }, [src, density, reduce])

  const onPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!wipe || (event.pointerType === "mouse" && event.buttons !== 1)) return
    const rect = event.currentTarget.getBoundingClientRect()
    wipeAt.current?.(event.clientX - rect.left, event.clientY - rect.top)
  }

  return (
    <div
      ref={root}
      data-slot="rain-on-glass"
      onPointerDown={onPointer}
      onPointerMove={onPointer}
      className={cn(
        "relative isolate aspect-[16/10] w-full overflow-hidden rounded-xl bg-neutral-800",
        wipe && "cursor-crosshair touch-pan-y",
        className,
      )}
      {...props}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="absolute inset-0 -z-10 size-full scale-110 object-cover blur-[9px] brightness-90 saturate-[0.85]"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(255_255_255/0.14),rgb(255_255_255/0.06))]" />
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
      {children ? <div className="relative z-10 size-full">{children}</div> : null}
    </div>
  )
}

export { RainOnGlass }
export type { RainOnGlassProps }
