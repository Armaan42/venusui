"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface ConfettiOptions {
  /** Where it bursts from: a point on the screen, or an element (its centre). Defaults to the middle of the screen. */
  origin?: { x: number; y: number } | Element | null
  /** How many pieces. */
  count?: number
  /** Colours to pick from. */
  colors?: string[]
  /** Spread in degrees around straight up. */
  spread?: number
  /** Starting speed, in pixels per frame. */
  power?: number
}

const COLORS = ["#f43f5e", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899", "#facc15"]

/**
 * Bursts confetti from a point or an element. It draws on a temporary canvas
 * over the page that removes itself when the last piece has fallen, and does
 * nothing for people who prefer reduced motion. Returns a promise that
 * resolves when it's done.
 */
function confetti({ origin, count = 90, colors = COLORS, spread = 70, power = 13 }: ConfettiOptions = {}) {
  if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve()
  let x = window.innerWidth / 2
  let y = window.innerHeight / 2
  if (origin instanceof Element) {
    const rect = origin.getBoundingClientRect()
    x = rect.left + rect.width / 2
    y = rect.top + rect.height / 2
  } else if (origin) {
    x = origin.x
    y = origin.y
  }

  const canvas = document.createElement("canvas")
  canvas.setAttribute("aria-hidden", "true")
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100vw", height: "100vh", pointerEvents: "none", zIndex: "9999" })
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = window.innerWidth * dpr
  canvas.height = window.innerHeight * dpr
  document.body.appendChild(canvas)
  const ctx = canvas.getContext("2d")
  if (!ctx) {
    canvas.remove()
    return Promise.resolve()
  }
  ctx.scale(dpr, dpr)

  const pieces = Array.from({ length: count }, () => {
    const angle = ((-90 + (Math.random() - 0.5) * spread) * Math.PI) / 180
    const speed = power * (0.55 + Math.random() * 0.6)
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 6 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      spin: Math.random() * Math.PI,
      spinSpeed: (Math.random() - 0.5) * 0.35,
      flip: Math.random() * Math.PI,
      // Ribbons are long and thin; the rest are round.
      shape: Math.random() < 0.65 ? "ribbon" : "circle",
      life: 0,
    }
  })

  return new Promise<void>((resolve) => {
    const step = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
      let alive = 0
      for (const p of pieces) {
        p.life++
        p.vy += 0.32 // gravity
        p.vx *= 0.985 // air
        p.vy *= 0.985
        p.x += p.vx + Math.sin(p.life / 9 + p.flip) * 0.6 // a little flutter
        p.y += p.vy
        p.spin += p.spinSpeed
        const fade = Math.max(0, 1 - Math.max(0, p.life - 90) / 40)
        if (p.y > window.innerHeight + 40 || fade <= 0) continue
        alive++
        ctx.save()
        ctx.globalAlpha = fade
        ctx.translate(p.x, p.y)
        ctx.rotate(p.spin)
        ctx.fillStyle = p.color
        if (p.shape === "ribbon") {
          // Squash the width as it turns over, like paper catching the light.
          ctx.scale(Math.cos(p.life / 6 + p.flip), 1)
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
        } else {
          ctx.beginPath()
          ctx.arc(0, 0, p.size / 3, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }
      if (alive) requestAnimationFrame(step)
      else {
        canvas.remove()
        resolve()
      }
    }
    requestAnimationFrame(step)
  })
}

interface ConfettiButtonProps extends React.ComponentProps<"button"> {
  /** Options for the burst; it comes from the button by default. */
  options?: Omit<ConfettiOptions, "origin">
}

/** A button that bursts confetti from itself when pressed, then runs your `onClick`. */
function ConfettiButton({ options, onClick, className, ...props }: ConfettiButtonProps) {
  return (
    <button
      type="button"
      data-slot="confetti-button"
      onClick={(event) => {
        confetti({ ...options, origin: event.currentTarget })
        onClick?.(event)
      }}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-[scale,opacity] outline-none hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95",
        className,
      )}
      {...props}
    />
  )
}

export { confetti, ConfettiButton }
