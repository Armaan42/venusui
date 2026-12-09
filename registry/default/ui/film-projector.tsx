"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react"

import { cn } from "@/lib/utils"

interface FilmProjectorSlide {
  src: string
  /** What the photo shows. */
  alt: string
  caption?: string
}

interface FilmProjectorProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  slides: FilmProjectorSlide[]
  /** Milliseconds each slide stays on the screen while playing. */
  interval?: number
  /** Start playing on load. Starts paused when reduced motion is on. */
  autoPlay?: boolean
  /** Names the slideshow for screen readers. */
  label?: string
  onSlideChange?: (index: number) => void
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

// Film grain: fractal noise, tiled and nudged around a few times a second.
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"

function Reel({ x, spinning }: { x: number; spinning: boolean }) {
  return (
    <g transform={`translate(${x} 34)`}>
      <g
        className={cn(
          "origin-center [transform-box:fill-box]",
          spinning && "animate-spin [animation-duration:2.4s] motion-reduce:animate-none",
        )}
      >
        <circle r="30" fill="#2b2b2e" stroke="#4a4a4f" strokeWidth="2" />
        <circle r="22" fill="#3a2a1c" />
        {[0, 120, 240].map((angle) => (
          <path key={angle} d="M0 -6 L-9 -25 A27 27 0 0 1 9 -25 Z" fill="#17171a" transform={`rotate(${angle})`} />
        ))}
        <circle r="7" fill="#8d8d93" />
        <circle r="2.5" fill="#1d1d20" />
      </g>
    </g>
  )
}

/**
 * A slide projector in a dark room. The beam lights a screen with flicker and grain;
 * the reels turn while it plays.
 */
function FilmProjector({
  slides,
  interval = 4000,
  autoPlay = true,
  label = "Slideshow",
  onSlideChange,
  className,
  ...props
}: FilmProjectorProps) {
  const reduce = useReducedMotion()
  const id = `fp${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`
  const [index, setIndex] = React.useState(0)
  const [chosen, setChosen] = React.useState<boolean | null>(null)
  const [announce, setAnnounce] = React.useState("")
  const [held, setHeld] = React.useState(false)
  const count = slides.length
  const playing = (chosen ?? (autoPlay && !reduce)) && count > 1
  const current = count ? index % count : 0

  const go = React.useCallback(
    (next: number, manual: boolean) => {
      if (!count) return
      const wrapped = ((next % count) + count) % count
      setIndex(wrapped)
      onSlideChange?.(wrapped)
      const slide = slides[wrapped]
      if (manual) setAnnounce(`Slide ${wrapped + 1} of ${count}${slide.caption ? `: ${slide.caption}` : ""}`)
    },
    [count, slides, onSlideChange],
  )

  React.useEffect(() => {
    if (!playing || held) return
    const timer = window.setTimeout(() => go(current + 1, false), interval)
    return () => window.clearTimeout(timer)
  }, [playing, held, current, interval, go])

  const slide = slides[current]
  const motion = playing && !reduce

  return (
    <div
      data-slot="film-projector"
      role="region"
      aria-roledescription="slideshow"
      aria-label={label}
      className={cn("w-full max-w-2xl", className)}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") go(current + 1, true)
        else if (event.key === "ArrowLeft") go(current - 1, true)
        else return
        event.preventDefault()
      }}
      {...props}
    >
      <div className="relative overflow-hidden rounded-xl bg-[radial-gradient(ellipse_at_50%_35%,#2a2622,#121110_70%)] px-[7%] pt-[6%] pb-0 shadow-[inset_0_0_60px_rgb(0_0_0/0.6)]">
        {/* The beam: from the lens up to the screen, clipped as a cone. */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(255_236_200/0.22),rgb(255_236_200/0.05))] transition-opacity duration-500 [clip-path:polygon(50%_86%,7%_6%,93%_6%)]",
            playing ? "opacity-100" : "opacity-60",
          )}
        />
        {/* The screen. */}
        <div
          className="relative aspect-[16/10] overflow-hidden rounded-[3px] bg-[#e9e4d8] shadow-[0_0_0_3px_#d9d3c4,0_12px_30px_-10px_rgb(0_0_0/0.8)]"
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
        >
          <div className={cn("absolute inset-[3%]", motion && "animate-[projector-jitter_0.18s_steps(2)_infinite]")}>
            {slides.map((s, i) => (
              <img
                key={s.src + i}
                src={s.src}
                alt={i === current ? s.alt : ""}
                aria-hidden={i === current ? undefined : true}
                loading={i === 0 ? "eager" : "lazy"}
                decoding="async"
                draggable={false}
                className={cn(
                  "absolute inset-0 size-full object-cover sepia-[0.18] saturate-[0.9] transition-opacity duration-700 ease-out",
                  i === current ? "opacity-100" : "opacity-0",
                )}
              />
            ))}
          </div>
          {/* Hot spot, vignette, flicker and grain. */}
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgb(255_244_220/0.18),transparent_55%),radial-gradient(ellipse_at_center,transparent_55%,rgb(20_14_8/0.55))]",
              motion && "animate-[projector-flicker_0.24s_steps(3)_infinite]",
            )}
          />
          <span
            aria-hidden="true"
            style={{ backgroundImage: GRAIN }}
            className={cn(
              "pointer-events-none absolute -inset-8 opacity-[0.14] mix-blend-multiply",
              motion && "animate-[projector-grain_0.5s_steps(4)_infinite]",
            )}
          />
        </div>

        {/* The projector. */}
        <svg viewBox="0 0 240 150" aria-hidden="true" className="relative mx-auto mt-[5%] block w-[42%] max-w-60 min-w-36">
          <defs>
            <linearGradient id={`${id}-body`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#6b6f75" />
              <stop offset="1" stopColor="#3b3e43" />
            </linearGradient>
            <radialGradient id={`${id}-lens`} cx="0.4" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#fff6df" />
              <stop offset="0.35" stopColor="#d9b56c" />
              <stop offset="1" stopColor="#3b2a14" />
            </radialGradient>
          </defs>
          {/* Arms holding the reels. */}
          <path d="M70 60 L58 34 M170 60 L182 34" stroke="#2e3035" strokeWidth="6" strokeLinecap="round" />
          <Reel x={58} spinning={motion} />
          <Reel x={182} spinning={motion} />
          {/* Body. */}
          <rect x="44" y="58" width="152" height="70" rx="10" fill={`url(#${id}-body)`} />
          <rect x="44" y="58" width="152" height="6" rx="3" fill="rgb(255 255 255 / 0.16)" />
          {[0, 1, 2, 3, 4].map((k) => (
            <rect key={k} x={62 + k * 9} y="82" width="4" height="30" rx="2" fill="#2a2c30" />
          ))}
          {/* Lens barrel, facing the screen. */}
          <rect x="104" y="36" width="32" height="26" rx="4" fill="#26282c" />
          <ellipse cx="120" cy="38" rx="17" ry="7" fill="#1b1c1f" />
          <ellipse
            cx="120"
            cy="38"
            rx="12"
            ry="4.6"
            fill={`url(#${id}-lens)`}
            className={cn("transition-opacity duration-500", playing ? "opacity-100" : "opacity-70")}
          />
          <circle cx="172" cy="96" r="8" fill="#26282c" />
          <circle cx="172" cy="96" r="3" fill={playing ? "#f59e0b" : "#55585e"} />
          <rect x="56" y="128" width="14" height="10" rx="2" fill="#1d1e21" />
          <rect x="170" y="128" width="14" height="10" rx="2" fill="#1d1e21" />
        </svg>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous slide"
            disabled={count < 2}
            onClick={() => go(current - 1, true)}
            className="inline-flex size-9 items-center justify-center rounded-md border bg-background outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            aria-label={playing ? "Pause slideshow" : "Play slideshow"}
            disabled={count < 2}
            onClick={() => setChosen(!playing)}
            className="inline-flex size-9 items-center justify-center rounded-md border bg-background outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
          >
            {playing ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
          </button>
          <button
            type="button"
            aria-label="Next slide"
            disabled={count < 2}
            onClick={() => go(current + 1, true)}
            className="inline-flex size-9 items-center justify-center rounded-md border bg-background outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
          >
            <ChevronRight aria-hidden="true" className="size-4" />
          </button>
        </div>
        <p className="min-w-0 flex-1 truncate text-sm">{slide?.caption}</p>
        <p className="shrink-0 text-sm text-muted-foreground tabular-nums">
          {count ? current + 1 : 0} / {count}
        </p>
      </div>
      <p role="status" className="sr-only">
        {announce}
      </p>
    </div>
  )
}

export { FilmProjector }
export type { FilmProjectorProps, FilmProjectorSlide }
