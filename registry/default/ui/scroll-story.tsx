"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface ScrollStoryFrame {
  /** How far through the story the reader is, 0 to 1, eased towards the scroll position. */
  progress: number
  /** Size of the stage in CSS pixels. */
  width: number
  height: number
  /** True when the reader asked for reduced motion: progress follows the scroll exactly. */
  reducedMotion: boolean
  /** The stage's computed style, for reading colours such as `--foreground` and the font. */
  style: CSSStyleDeclaration
}

export interface ScrollStoryBeat {
  /** Where the beat appears and leaves, as fractions of the story (0 to 1). A `to` of 1 keeps it up at the end. */
  from: number
  to: number
  content: React.ReactNode
}

interface ScrollStoryProps extends Omit<React.ComponentProps<"section">, "children" | "onProgress"> {
  /** Accessible name of the story section. */
  label: string
  /** Paints one frame on the 2D canvas. Called whenever the progress or the size changes. */
  draw?: (ctx: CanvasRenderingContext2D, frame: ScrollStoryFrame) => void
  /**
   * Your own scene behind the 2D canvas, filling the stage: for example a WebGL canvas. Drive it from
   * `onProgress`.
   */
  scene?: React.ReactNode
  /** Text that appears over the scene while the reader is between `from` and `to`. */
  beats?: ScrollStoryBeat[]
  /** Shown over the scene before the reader starts scrolling; fades out over the first 4%. It can't be clicked. */
  intro?: React.ReactNode
  /** Length of the story in screen heights. */
  length?: number
  /** Show how far through the story the reader is, as a percentage. */
  showProgress?: boolean
  /** Text for the progress counter, e.g. a clock. Defaults to a percentage. */
  formatProgress?: (progress: number) => string
  /** Classes for the progress counter, to move or restyle it. It sits top right by default. */
  progressClassName?: string
  /** Scrolling element the story lives in. Defaults to the page. */
  container?: React.RefObject<HTMLElement | null>
  /** Id of the element after the story; adds a "Skip the story" link for keyboard users. */
  skipTo?: string
  /** Called with the eased progress whenever it changes. */
  onProgress?: (progress: number) => void
  /** Classes for the box that holds the beats, to place them over the scene. */
  beatsClassName?: string
  /** Classes for the sticky stage, e.g. its background and text colour. */
  stageClassName?: string
}

const FADE = 0.02

/** 0 before `from`, 1 after `to`, and a straight line between. */
export function span(progress: number, from: number, to: number) {
  if (to <= from) return progress >= to ? 1 : 0
  return Math.min(1, Math.max(0, (progress - from) / (to - from)))
}

/** Smooth start and end, for 0 to 1 values from `span`. */
export function easeInOut(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

/** Mixes two numbers: `a` at 0, `b` at 1. */
export function mix(a: number, b: number, t: number) {
  return a + (b - a) * t
}

/** Scale and offset that fit a `sceneWidth` × `sceneHeight` drawing inside a box, centred. */
export function fitScene(box: { x: number; y: number; width: number; height: number }, sceneWidth: number, sceneHeight: number) {
  const scale = Math.min(box.width / sceneWidth, box.height / sceneHeight)
  return {
    scale,
    x: box.x + (box.width - sceneWidth * scale) / 2,
    y: box.y + (box.height - sceneHeight * scale) / 2,
  }
}

function ScrollStory({
  label,
  draw,
  scene,
  beats = [],
  intro,
  length = 6,
  showProgress = true,
  formatProgress,
  progressClassName,
  container,
  skipTo,
  onProgress,
  beatsClassName,
  stageClassName,
  className,
  style,
  ...props
}: ScrollStoryProps) {
  const sectionRef = React.useRef<HTMLElement>(null)
  const stageRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const drawRef = React.useRef(draw)
  const progressRef = React.useRef(onProgress)
  const formatRef = React.useRef(formatProgress)

  React.useEffect(() => {
    drawRef.current = draw
    progressRef.current = onProgress
    formatRef.current = formatProgress
  })

  React.useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!section || !stage || !canvas || !ctx) return
    const scroller = container?.current ?? null
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const computed = getComputedStyle(stage)
    const counter = stage.querySelector<HTMLElement>("[data-story-progress]")
    const introBox = stage.querySelector<HTMLElement>("[data-story-intro]")
    const beatNodes = Array.from(stage.querySelectorAll<HTMLElement>("[data-story-beat]")).map((node) => ({
      node,
      from: Number(node.dataset.from),
      to: Number(node.dataset.to),
    }))

    let width = 0
    let height = 0
    let shown = -1
    let painted = -1
    let dirty = true
    let visible = true
    let frame = 0

    const target = () => {
      const rect = section.getBoundingClientRect()
      const top = scroller ? scroller.getBoundingClientRect().top : 0
      const room = section.offsetHeight - stage.offsetHeight
      return room > 0 ? span(top - rect.top, 0, room) : 0
    }

    const resize = () => {
      if (scroller) section.style.setProperty("--story-vh", `${scroller.clientHeight}px`)
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = stage.clientWidth
      height = stage.clientHeight
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      dirty = true
    }

    const tick = () => {
      frame = visible ? requestAnimationFrame(tick) : 0
      const goal = target()
      const reduced = motion.matches
      if (shown < 0 || reduced) shown = goal
      else {
        shown += (goal - shown) * 0.14
        if (Math.abs(goal - shown) < 0.0004) shown = goal
      }
      if (!dirty && shown === painted) return
      dirty = false
      painted = shown

      ctx.clearRect(0, 0, width, height)
      drawRef.current?.(ctx, { progress: shown, width, height, reducedMotion: reduced, style: computed })

      if (counter) counter.textContent = formatRef.current ? formatRef.current(shown) : `${Math.round(shown * 100)}%`
      if (introBox) {
        const out = span(shown, 0, 0.04)
        introBox.style.opacity = String(1 - out)
      }
      for (const beat of beatNodes) {
        // A beat that lasts to the end (`to` of 1 or more) stays up once the story is over.
        const gone = beat.to >= 1 ? 0 : span(shown, beat.to - FADE, beat.to)
        const show = Math.min(span(shown, beat.from, beat.from + FADE), 1 - gone)
        beat.node.style.opacity = String(show)
        beat.node.style.translate = reduced ? "" : `0 ${(1 - show) * 12}px`
        beat.node.style.visibility = show <= 0 ? "hidden" : ""
      }
      progressRef.current?.(shown)
    }

    const sizes = new ResizeObserver(resize)
    sizes.observe(stage)
    const seen = new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? true
        if (visible && !frame) frame = requestAnimationFrame(tick)
      },
      { root: scroller },
    )
    seen.observe(section)
    const repaint = () => {
      dirty = true
    }
    motion.addEventListener("change", repaint)
    resize()
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      seen.disconnect()
      motion.removeEventListener("change", repaint)
    }
  }, [container])

  return (
    <section
      ref={sectionRef}
      aria-label={label}
      data-slot="scroll-story"
      className={cn("relative", className)}
      style={{ height: `calc(${length} * var(--story-vh, 100svh))`, ...style }}
      {...props}
    >
      <div ref={stageRef} className={cn("sticky top-0 overflow-hidden", stageClassName)} style={{ height: "var(--story-vh, 100svh)" }}>
        {scene ? (
          <div aria-hidden="true" className="absolute inset-0">
            {scene}
          </div>
        ) : null}
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
        {skipTo ? (
          <a
            href={`#${skipTo}`}
            className="absolute top-3 left-3 z-20 -translate-y-16 rounded-md bg-background px-3 py-2 text-sm font-medium text-foreground shadow-sm outline-none focus-visible:translate-y-0 focus-visible:ring-2 focus-visible:ring-ring"
          >
            Skip the story
          </a>
        ) : null}
        {intro ? (
          <div data-story-intro className="pointer-events-none absolute inset-0 z-10">
            {intro}
          </div>
        ) : null}
        {beats.length ? (
          <div aria-hidden="true" className={cn("pointer-events-none absolute inset-x-0 bottom-0 z-10 grid p-6 sm:p-10", beatsClassName)}>
            {beats.map((beat, index) => (
              <div
                key={index}
                data-story-beat
                data-from={beat.from}
                data-to={beat.to}
                className="col-start-1 row-start-1 self-end"
                style={{ opacity: 0, visibility: "hidden" }}
              >
                {beat.content}
              </div>
            ))}
          </div>
        ) : null}
        {showProgress ? (
          <span
            aria-hidden="true"
            data-story-progress
            className={cn("absolute top-3 right-4 z-10 text-xs tabular-nums", progressClassName)}
          >
            {formatProgress ? formatProgress(0) : "0%"}
          </span>
        ) : null}
      </div>
      {beats.length ? (
        <ol className="sr-only">
          {beats.map((beat, index) => (
            <li key={index}>{beat.content}</li>
          ))}
        </ol>
      ) : null}
    </section>
  )
}

export { ScrollStory }
