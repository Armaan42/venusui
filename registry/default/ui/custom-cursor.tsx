"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface CustomCursorProps extends React.ComponentProps<"div"> {
  /** How quickly the ring catches up with the pointer, from 0 (never) to 1 (instantly). */
  smoothing?: number
}

function subscribe(query: string) {
  return (onChange: () => void) => {
    const list = window.matchMedia(query)
    list.addEventListener("change", onChange)
    return () => list.removeEventListener("change", onChange)
  }
}

const FINE = "(pointer: fine)"
const REDUCE = "(prefers-reduced-motion: reduce)"
const subscribeFine = subscribe(FINE)
const subscribeReduce = subscribe(REDUCE)

/**
 * A custom cursor for an area of the page: a dot that follows the pointer
 * exactly and a ring that trails behind it. The ring grows over links and
 * buttons, and over anything with `data-cursor="View"` it becomes a pill
 * with that label. Touch screens keep their usual behaviour.
 */
function CustomCursor({ smoothing = 0.2, className, children, ...props }: CustomCursorProps) {
  const areaRef = React.useRef<HTMLDivElement>(null)
  const dotRef = React.useRef<HTMLSpanElement>(null)
  const ringRef = React.useRef<HTMLSpanElement>(null)
  const [label, setLabel] = React.useState<string | null>(null)
  const [hovering, setHovering] = React.useState(false)
  const [inside, setInside] = React.useState(false)
  const [pressed, setPressed] = React.useState(false)
  const fine = React.useSyncExternalStore(
    subscribeFine,
    () => window.matchMedia(FINE).matches,
    () => false,
  )
  const reduce = React.useSyncExternalStore(
    subscribeReduce,
    () => window.matchMedia(REDUCE).matches,
    () => false,
  )

  React.useEffect(() => {
    const area = areaRef.current
    if (!area || !fine) return
    const target = { x: 0, y: 0 }
    const ring = { x: 0, y: 0 }
    let frame = 0
    let started = false

    const tick = () => {
      const ease = reduce ? 1 : smoothing
      ring.x += (target.x - ring.x) * ease
      ring.y += (target.y - ring.y) * ease
      if (ringRef.current) ringRef.current.style.translate = `${ring.x}px ${ring.y}px`
      frame = Math.hypot(target.x - ring.x, target.y - ring.y) > 0.1 ? requestAnimationFrame(tick) : 0
    }

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return
      const rect = area.getBoundingClientRect()
      target.x = event.clientX - rect.left
      target.y = event.clientY - rect.top
      if (!started) {
        // Start the ring where the pointer came in, rather than sliding in from a corner.
        ring.x = target.x
        ring.y = target.y
        started = true
      }
      if (dotRef.current) dotRef.current.style.translate = `${target.x}px ${target.y}px`
      if (!frame) frame = requestAnimationFrame(tick)
      const element = event.target as HTMLElement
      const labelled = element.closest<HTMLElement>("[data-cursor]")
      setLabel(labelled?.dataset.cursor || null)
      setHovering(!!element.closest("a, button, [role=button], input[type=checkbox], input[type=radio], label, select, summary"))
    }
    const onEnter = () => setInside(true)
    const onLeave = () => {
      setInside(false)
      started = false
    }
    const onDown = () => setPressed(true)
    const onUp = () => setPressed(false)

    area.addEventListener("pointermove", onMove)
    area.addEventListener("pointerenter", onEnter)
    area.addEventListener("pointerleave", onLeave)
    area.addEventListener("pointerdown", onDown)
    window.addEventListener("pointerup", onUp)
    return () => {
      area.removeEventListener("pointermove", onMove)
      area.removeEventListener("pointerenter", onEnter)
      area.removeEventListener("pointerleave", onLeave)
      area.removeEventListener("pointerdown", onDown)
      window.removeEventListener("pointerup", onUp)
      cancelAnimationFrame(frame)
    }
  }, [fine, reduce, smoothing])

  return (
    <div
      ref={areaRef}
      data-slot="custom-cursor"
      // Hide the system cursor only where the custom one takes over: on mouse and trackpad, and not over text fields.
      className={cn(
        "relative",
        fine && "cursor-none [&_input:not([type=checkbox]):not([type=radio])]:cursor-text [&_textarea]:cursor-text [&_*]:cursor-none",
        className,
      )}
      {...props}
    >
      {children}
      {fine ? (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 z-[60] overflow-clip transition-opacity duration-200",
            inside ? "opacity-100" : "opacity-0",
          )}
        >
          <span ref={dotRef} className="absolute top-0 left-0 block">
            <span
              className={cn(
                "block size-1.5 -translate-1/2 rounded-full bg-foreground transition-[scale,opacity] duration-200",
                (label || hovering) && "scale-0",
              )}
            />
          </span>
          <span ref={ringRef} className="absolute top-0 left-0 block">
            <span
              className={cn(
                "flex -translate-1/2 items-center justify-center rounded-full border border-foreground/60 text-xs font-medium whitespace-nowrap transition-[width,height,background-color,color,border-color,scale] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                label
                  ? "h-10 w-auto border-transparent bg-foreground px-4 text-background"
                  : hovering
                    ? "size-14 border-foreground/40 bg-foreground/10"
                    : "size-9",
                pressed && "scale-90",
              )}
            >
              {label}
            </span>
          </span>
        </span>
      ) : null}
    </div>
  )
}

export { CustomCursor }
