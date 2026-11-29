"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface HorizontalScrollGalleryProps extends React.ComponentProps<"section"> {
  /** Accessible name for the gallery, e.g. "Selected work". */
  label: string
  /** Shown above the row while it's pinned, e.g. a heading. */
  header?: React.ReactNode
  /** Shows a thin bar that fills as the row moves across. */
  progress?: boolean
  /** The items in the row. Give each a width, e.g. `w-[70vw] sm:w-[28rem]`. */
  children: React.ReactNode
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
    () => false,
  )
}

/**
 * A row of cards that moves sideways as you scroll down. The section pins to
 * the screen and the vertical scroll drives the row across; once the last
 * card is in view, the page carries on. With reduced motion it becomes a
 * plain row you swipe or scroll sideways.
 */
function HorizontalScrollGallery({ label, header, progress = true, className, children, ...props }: HorizontalScrollGalleryProps) {
  const sectionRef = React.useRef<HTMLElement>(null)
  const trackRef = React.useRef<HTMLDivElement>(null)
  const barRef = React.useRef<HTMLSpanElement>(null)
  const [height, setHeight] = React.useState<number | null>(null)
  const reduce = useReducedMotion()

  // The section is as tall as the sideways distance, so one pixel down moves the row one pixel across.
  React.useEffect(() => {
    if (reduce) return
    const track = trackRef.current
    if (!track) return
    const measure = () => setHeight(Math.max(0, track.scrollWidth - window.innerWidth) + window.innerHeight)
    const observer = new ResizeObserver(measure)
    observer.observe(track)
    window.addEventListener("resize", measure)
    measure()
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [reduce])

  React.useEffect(() => {
    const section = sectionRef.current
    const track = trackRef.current
    if (reduce || !section || !track) return
    let frame = 0
    const update = () => {
      frame = 0
      const rect = section.getBoundingClientRect()
      const distance = Math.max(0, track.scrollWidth - window.innerWidth)
      const travelled = Math.min(distance, Math.max(0, -rect.top))
      track.style.transform = `translate3d(${-travelled}px, 0, 0)`
      if (barRef.current) barRef.current.style.transform = `scaleX(${distance ? travelled / distance : 0})`
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    update()
    return () => {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      cancelAnimationFrame(frame)
    }
  }, [reduce, height])

  if (reduce) {
    return (
      <section data-slot="horizontal-scroll-gallery" aria-label={label} className={cn("py-12", className)} {...props}>
        {header ? <div className="px-4 sm:px-8">{header}</div> : null}
        <div className="mt-8 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-4 sm:px-8 [&>*]:shrink-0 [&>*]:snap-start">
          {children}
        </div>
      </section>
    )
  }

  return (
    <section
      ref={sectionRef}
      data-slot="horizontal-scroll-gallery"
      aria-label={label}
      className={cn("relative", className)}
      style={{ height: height ?? undefined }}
      {...props}
      // A card reached with Tab: scroll the page so the row brings it into view.
      onFocus={(event) => {
        props.onFocus?.(event)
        const section = sectionRef.current
        const track = trackRef.current
        if (!section || !track) return
        let item = event.target as HTMLElement | null
        while (item && item.parentElement !== track) item = item.parentElement
        if (!item) return
        const sectionTop = section.getBoundingClientRect().top + window.scrollY
        const target = Math.max(0, item.offsetLeft - (window.innerWidth - item.offsetWidth) / 2)
        window.scrollTo({ top: sectionTop + Math.min(target, track.scrollWidth - window.innerWidth) })
      }}
    >
      <div className="sticky top-0 flex h-svh flex-col justify-center overflow-clip">
        {header ? <div className="px-4 sm:px-8">{header}</div> : null}
        <div ref={trackRef} className="mt-8 flex w-max gap-6 px-4 will-change-transform sm:px-8 [&>*]:shrink-0">
          {children}
        </div>
        {progress ? (
          <div aria-hidden="true" className="mx-4 mt-10 h-0.5 overflow-hidden rounded-full bg-border sm:mx-8">
            <span ref={barRef} className="block h-full origin-left scale-x-0 bg-foreground" />
          </div>
        ) : null}
      </div>
    </section>
  )
}

export { HorizontalScrollGallery }
