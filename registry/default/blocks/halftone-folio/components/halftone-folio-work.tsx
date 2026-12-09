"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp01, fontOf, grid, paintDots, sampleShape, useDotCanvas, type Grid } from "./halftone-folio-canvas"
import type { Project } from "./halftone-folio-data"

/**
 * Small, live versions of each project, built in HTML so there are no
 * screenshots to keep up to date. They scale with the card (container query
 * units), and everything in them is made up.
 */

function RadioPreview() {
  const schedule = [
    ["06:00", "Early Shift"],
    ["09:00", "The Long Table"],
    ["12:00", "Lunch Records"],
    ["15:00", "Field Notes"],
  ]
  return (
    <div className="flex h-full flex-col bg-[#13301f] p-[5cqw] text-[#efe9d8]">
      <div className="flex items-center justify-between text-[2.6cqw] font-semibold tracking-wide">
        <span>FIELD RADIO 94.7</span>
        <span className="opacity-70">Schedule · Archive · Support</span>
      </div>
      <div className="mt-[7cqw] flex items-center gap-[1.6cqw] text-[2.4cqw] tracking-widest uppercase">
        <span className="size-[1.6cqw] rounded-full bg-[#ff6b4a] motion-safe:animate-pulse" />
        On air now
      </div>
      <div className="mt-[1.5cqw] text-[8.4cqw] leading-[0.95] font-semibold tracking-[-0.04em]">
        The Long Table,
        <br />
        <span className="italic opacity-80">with Rosa Imre</span>
      </div>
      <div className="mt-[4cqw] flex h-[9cqw] items-end gap-[0.9cqw]" aria-hidden>
        {Array.from({ length: 34 }, (_, i) => (
          <span
            key={i}
            className="w-[1.4cqw] origin-bottom rounded-full bg-[#efe9d8]/80 motion-safe:animate-[hf-bars_1.1s_ease-in-out_infinite_alternate]"
            style={{ height: `${30 + ((i * 37) % 70)}%`, animationDelay: `${-((i * 0.13) % 1.1)}s` }}
          />
        ))}
      </div>
      <div className="mt-auto grid grid-cols-4 gap-[2cqw] border-t border-[#efe9d8]/20 pt-[2.4cqw] text-[2.3cqw]">
        {schedule.map(([time, show]) => (
          <div key={time}>
            <div className="opacity-60">{time}</div>
            <div className="font-medium">{show}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Ink Trap: letters that soak up the pointer like wet ink, then dry back into shape. */
function InkPreview() {
  const ref = React.useRef<HTMLCanvasElement>(null)
  const state = React.useRef({ g: null as Grid | null, mask: new Float32Array(0), wet: new Float32Array(0), idle: 0 })
  useDotCanvas(
    ref,
    (ctx, { canvas, t, dt, width, height, resized, pointer, reduce }) => {
      const s = state.current
      if (resized || !s.g) {
        s.g = grid(width, height, Math.max(5, Math.round(width / 70)))
        const family = fontOf(canvas)
        const { cols, rows } = s.g
        s.mask = sampleShape(cols, rows, (m) => {
          const size = rows * 0.62
          m.font = `700 ${size}px ${family}`
          m.textAlign = "center"
          m.textBaseline = "middle"
          m.fillText("ink", cols / 2, rows * 0.52, cols * 0.86)
        })
        s.wet = new Float32Array(cols * rows)
      }
      const g = s.g
      // With nobody touching it, a drop wanders across on its own.
      s.idle = pointer.strength > 0.2 ? 0 : s.idle + dt
      const auto = !reduce && s.idle > 1.5
      const px = auto ? width * (0.5 + 0.36 * Math.sin(t * 0.7)) : pointer.sx
      const py = auto ? height * (0.5 + 0.22 * Math.sin(t * 1.3)) : pointer.sy
      const power = auto ? 0.8 : pointer.strength
      const reach = g.gap * 4
      const dry = Math.exp(-dt * 1.2)
      ctx.fillStyle = "#1d2c8f"
      paintDots(ctx, g, (col, row) => {
        const i = row * g.cols + col
        const x = g.ox + col * g.gap
        const y = g.oy + row * g.gap
        const d2 = (x - px) ** 2 + (y - py) ** 2
        const soak = power * Math.exp(-d2 / (2 * reach * reach))
        s.wet[i] = Math.max(s.wet[i] * dry, soak)
        const v = s.mask[i]
        return g.gap * (0.5 * v + s.wet[i] * (v > 0.2 ? 0.55 : 0.32))
      })
    },
    { pointerOn: "self" },
  )
  return (
    <div className="relative h-full bg-[#f1ead9]">
      <canvas
        ref={ref}
        aria-hidden
        className="absolute inset-0 block h-full w-full touch-pan-y font-[family-name:var(--font-display,inherit)]"
      />
      <span className="absolute bottom-[3.5cqw] left-[4cqw] text-[2.4cqw] font-medium text-[#1d2c8f]/70">Move over the letters</span>
    </div>
  )
}

function GreenhousePreview() {
  const classes = [
    ["Sat 14", "Terrarium building", "4 seats left"],
    ["Sun 15", "Repotting clinic", "Full"],
    ["Wed 18", "Cuttings & jars", "7 seats left"],
  ]
  return (
    <div className="flex h-full flex-col bg-[#e4eadf] p-[5cqw] text-[#1e3326]">
      <div className="flex justify-between text-[2.6cqw] font-semibold">
        <span>Glasshouse</span>
        <span className="font-normal opacity-70">Workshops · Visit · Shop</span>
      </div>
      <div className="relative mt-[6cqw]">
        <div className="max-w-[60cqw] text-[7.4cqw] leading-[0.98] font-semibold tracking-[-0.035em]">Workshops in the glasshouse</div>
        <span
          aria-hidden
          className="absolute top-[-2cqw] right-[2cqw] size-[20cqw] rounded-[60%_8%_60%_8%] bg-[radial-gradient(circle_at_30%_30%,#7fa36b,#3f6b3f)] shadow-[inset_-1cqw_-1cqw_0_rgba(0,0,0,0.12)] motion-safe:animate-[hf-sway_5s_ease-in-out_infinite_alternate]"
        />
      </div>
      <div className="mt-auto grid grid-cols-3 gap-[2cqw]">
        {classes.map(([day, name, seats]) => (
          <div key={name} className="rounded-[1.6cqw] bg-white/70 p-[2.2cqw] text-[2.3cqw]">
            <div className="opacity-80">{day}</div>
            <div className="mt-[0.6cqw] leading-tight font-semibold">{name}</div>
            <div className={cn("mt-[1.6cqw] font-medium", seats === "Full" ? "text-[#8a3b2a]" : "text-[#2f6a3c]")}>{seats}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function TidePreview() {
  return (
    <div className="grid h-full grid-cols-[1fr_auto] items-center gap-[5cqw] bg-[#0c1a2e] p-[6cqw] text-[#dfe9f5]">
      <div>
        <div className="text-[2.6cqw] font-semibold tracking-wide">TIDEWELL</div>
        <div className="mt-[6cqw] text-[2.4cqw] opacity-60">Next high water</div>
        <div className="text-[11cqw] leading-none font-semibold tracking-[-0.05em]">14:32</div>
        <div className="mt-[4cqw] grid grid-cols-2 gap-[3cqw] text-[2.4cqw]">
          <div>
            <div className="opacity-60">Water</div>
            <div className="text-[4.4cqw] font-semibold">11°C</div>
          </div>
          <div>
            <div className="opacity-60">Best swim</div>
            <div className="text-[4.4cqw] font-semibold">13–15h</div>
          </div>
        </div>
      </div>
      <svg viewBox="0 0 100 100" className="w-[34cqw]" aria-hidden>
        <circle cx="50" cy="50" r="46" fill="none" stroke="#dfe9f5" strokeOpacity="0.18" strokeWidth="2" />
        <path d="M8 58 C 22 30, 36 30, 50 50 S 78 72, 92 44" fill="none" stroke="#6fb6ff" strokeWidth="3.5" strokeLinecap="round" />
        <g className="origin-center motion-safe:animate-[hf-turn_24s_linear_infinite]" style={{ transformBox: "view-box" }}>
          <line x1="50" y1="50" x2="50" y2="12" stroke="#dfe9f5" strokeWidth="2.5" strokeLinecap="round" />
        </g>
        <circle cx="50" cy="50" r="3.5" fill="#dfe9f5" />
      </svg>
    </div>
  )
}

function TypePreview() {
  const letters = ["K", "E", "R", "N"]
  const offsets = [0, 1.8, -1.2, 2.6]
  return (
    <div className="flex h-full flex-col bg-[#f4f1ea] p-[5cqw] text-[#161514]">
      <div className="flex justify-between text-[2.6cqw] font-semibold">
        <span>Kerning Club</span>
        <span className="font-normal opacity-60">Round 3 of 10</span>
      </div>
      <div className="relative my-auto flex items-end justify-center gap-[1cqw] text-[19cqw] leading-none font-semibold tracking-[-0.02em]">
        {letters.map((letter, i) => (
          <span
            key={letter}
            className="relative motion-safe:animate-[hf-nudge_3s_ease-in-out_infinite_alternate]"
            style={{ translate: `${offsets[i]}cqw 0`, animationDelay: `${i * -0.7}s` }}
          >
            {letter}
            <span aria-hidden className="absolute -right-[0.5cqw] bottom-[-2cqw] h-[2cqw] w-px bg-[#e0442b]" />
          </span>
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-black/15 pt-[2.4cqw] text-[2.5cqw]">
        <span>Your spacing</span>
        <span className="font-semibold">82 / 100</span>
      </div>
    </div>
  )
}

function BakeryPreview() {
  const shelf = [true, true, false, true, false, false, true, false]
  return (
    <div className="flex h-full flex-col bg-[#f6d679] p-[5cqw] text-[#3a2410]">
      <div className="flex justify-between text-[2.6cqw] font-semibold">
        <span>Morning Loaf</span>
        <span className="font-normal opacity-70">Open 7–13</span>
      </div>
      <div className="mt-[5cqw] text-[8cqw] leading-[0.95] font-semibold tracking-[-0.04em]">
        Four left on
        <br />
        the shelf.
      </div>
      <div className="mt-auto grid grid-cols-8 gap-[1.4cqw] border-b-[1.4cqw] border-[#7a4c20] pb-[1cqw]">
        {shelf.map((left, i) => (
          <span
            key={i}
            aria-hidden
            className={cn(
              "h-[8cqw] rounded-t-[50%] rounded-b-[1cqw]",
              left
                ? "bg-[linear-gradient(#c8812f,#9a5a1d)] shadow-[inset_0_1cqw_0_rgba(255,255,255,0.25)]"
                : "border border-dashed border-[#7a4c20]/40",
            )}
          />
        ))}
      </div>
      <div className="mt-[1.6cqw] text-[2.3cqw] opacity-70">Usually sold out by 11:20</div>
    </div>
  )
}

const previews: Record<Project["preview"], () => React.ReactElement> = {
  radio: RadioPreview,
  ink: InkPreview,
  greenhouse: GreenhousePreview,
  tide: TidePreview,
  type: TypePreview,
  bakery: BakeryPreview,
}

/** A project's live preview, filling its box. */
export function ProjectPreview({ project, className }: { project: Project; className?: string }) {
  const Preview = previews[project.preview]
  return (
    <div className={cn("@container relative overflow-hidden", className)}>
      <div className="absolute inset-0">
        <Preview />
      </div>
    </div>
  )
}

/** How far through the screen an element is: 0 entering at the bottom, 1 leaving at the top. */
export function useScrollProgress(ref: React.RefObject<HTMLElement | null>, onChange: (progress: number) => void) {
  const latest = React.useRef(onChange)
  React.useEffect(() => {
    latest.current = onChange
  })
  React.useEffect(() => {
    const element = ref.current
    if (!element) return
    let raf = 0
    const update = () => {
      raf = 0
      const rect = element.getBoundingClientRect()
      const vh = window.innerHeight || 1
      latest.current(clamp01((vh - rect.top) / (vh + rect.height)))
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", queue, { passive: true })
    window.addEventListener("resize", queue)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", queue)
      window.removeEventListener("resize", queue)
    }
  }, [ref])
}
