"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface HoverCardProps {
  /** The link or button that shows the card. It must be focusable. */
  trigger: React.ReactElement<React.HTMLAttributes<HTMLElement>>
  children: React.ReactNode
  /** Milliseconds before the card appears. */
  openDelay?: number
  /** Milliseconds before the card hides once the pointer leaves. */
  closeDelay?: number
  side?: "top" | "bottom"
  align?: "start" | "center" | "end"
  className?: string
}

const GAP = 8
const MARGIN = 8

/**
 * A preview card that appears when you hover over or focus a link, such as a
 * profile or a page summary. It stays open while the pointer is over it, and it
 * sits next to the trigger in the page so Tab moves into its links. The card is a
 * span, so it can sit inside a paragraph; keep its content to inline elements there.
 */
function HoverCard({ trigger, children, openDelay = 500, closeDelay = 200, side = "bottom", align = "center", className }: HoverCardProps) {
  const [open, setOpen] = React.useState(false)
  const wrapper = React.useRef<HTMLSpanElement>(null)
  const card = React.useRef<HTMLSpanElement>(null)
  const timer = React.useRef(0)
  const id = React.useId()

  const schedule = (next: boolean) => {
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOpen(next), next ? openDelay : closeDelay)
  }
  const cancel = () => clearTimeout(timer.current)

  React.useEffect(() => () => clearTimeout(timer.current), [])

  // Place the card by writing styles directly, flipping above or below when there is no room.
  React.useLayoutEffect(() => {
    const el = card.current
    const anchor = wrapper.current?.firstElementChild
    if (!open || !el || !anchor) return
    const place = () => {
      const a = anchor.getBoundingClientRect()
      const { width, height } = el.getBoundingClientRect()
      const vw = document.documentElement.clientWidth
      const vh = window.innerHeight
      const below = a.bottom + GAP + height <= vh - MARGIN
      const above = a.top - GAP - height >= MARGIN
      const placeBelow = side === "bottom" ? below || !above : !(above || !below)
      let left = align === "start" ? a.left : align === "end" ? a.right - width : a.left + a.width / 2 - width / 2
      left = Math.min(Math.max(MARGIN, left), vw - MARGIN - width)
      el.style.left = `${left}px`
      el.style.top = `${placeBelow ? a.bottom + GAP : a.top - GAP - height}px`
      el.dataset.side = placeBelow ? "bottom" : "top"
      el.style.visibility = "visible"
    }
    place()
    window.addEventListener("scroll", place, true)
    window.addEventListener("resize", place)
    return () => {
      window.removeEventListener("scroll", place, true)
      window.removeEventListener("resize", place)
    }
  }, [open, side, align])

  React.useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      cancel()
      setOpen(false)
      // Keep focus on the trigger if it was inside the card.
      if (card.current?.contains(document.activeElement)) (wrapper.current?.firstElementChild as HTMLElement | null)?.focus()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open])

  const triggerElement = React.cloneElement(trigger, {
    "aria-describedby": open ? `${id}-card` : undefined,
    onPointerEnter: (event: React.PointerEvent<HTMLElement>) => {
      trigger.props.onPointerEnter?.(event)
      if (event.pointerType !== "touch") schedule(true)
    },
    onPointerLeave: (event: React.PointerEvent<HTMLElement>) => {
      trigger.props.onPointerLeave?.(event)
      schedule(false)
    },
  } as React.HTMLAttributes<HTMLElement>)

  return (
    <span
      ref={wrapper}
      data-slot="hover-card"
      className="inline"
      onFocus={(event) => {
        // Focus moving into the trigger opens; moving within the card keeps it open.
        if (event.target === wrapper.current?.firstElementChild) schedule(true)
        else cancel()
      }}
      onBlur={(event) => {
        if (!wrapper.current?.contains(event.relatedTarget as Node | null)) schedule(false)
      }}
    >
      {triggerElement}
      {open && (
        <span
          ref={card}
          id={`${id}-card`}
          role="group"
          aria-label="Preview"
          style={{ position: "fixed", left: 0, top: 0, visibility: "hidden" }}
          onPointerEnter={cancel}
          onPointerLeave={() => schedule(false)}
          className={cn(
            "z-50 block w-72 rounded-md border bg-popover p-4 text-left text-sm font-normal whitespace-normal text-popover-foreground shadow-md outline-none",
            "motion-safe:animate-[hover-card-in_150ms_ease-out]",
            className,
          )}
        >
          {children}
        </span>
      )}
    </span>
  )
}

export { HoverCard }
export type { HoverCardProps }
