"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

type Side = "top" | "bottom" | "left" | "right"

interface TooltipProps {
  /** A short description of the trigger. Plain text reads best. */
  content: React.ReactNode
  /** One focusable element, such as an icon button. */
  children: React.ReactElement<React.HTMLAttributes<HTMLElement>>
  /** Preferred side. It flips when there's no room. */
  side?: Side
  /** Milliseconds of hovering before it shows. Focus shows it at once. */
  delay?: number
  className?: string
}

const GAP = 6
const MARGIN = 8
const OPPOSITE: Record<Side, Side> = { top: "bottom", bottom: "top", left: "right", right: "left" }

// While one tooltip is open, or has just closed, the next opens at once, so moving along a toolbar feels quick.
let openCount = 0
let lastClosed = 0
/** Read only from event handlers. */
const now = () => performance.now()

/**
 * A short label that appears when you hover over or focus a control, such as
 * the name of an icon button. It stays while the pointer is over it, and Escape
 * hides it.
 */
function Tooltip({ content, children, side = "top", delay = 500, className }: TooltipProps) {
  const [open, setOpen] = React.useState(false)
  const wrapper = React.useRef<HTMLSpanElement>(null)
  const tip = React.useRef<HTMLSpanElement>(null)
  const timer = React.useRef(0)
  const id = React.useId()

  const show = (wait: number) => {
    clearTimeout(timer.current)
    if (wait <= 0) setOpen(true)
    else timer.current = window.setTimeout(() => setOpen(true), wait)
  }
  const hide = (wait = 0) => {
    clearTimeout(timer.current)
    const close = () => setOpen(false)
    if (wait <= 0) close()
    else timer.current = window.setTimeout(close, wait)
  }

  React.useEffect(() => () => clearTimeout(timer.current), [])

  React.useEffect(() => {
    if (!open) return
    openCount++
    return () => {
      openCount--
      lastClosed = now()
    }
  }, [open])

  // Place it beside the trigger, flipping to the other side when it would leave the screen.
  React.useLayoutEffect(() => {
    const el = tip.current
    const anchor = wrapper.current?.firstElementChild
    if (!open || !el || !anchor) return
    const place = () => {
      const a = anchor.getBoundingClientRect()
      const { width, height } = el.getBoundingClientRect()
      const vw = document.documentElement.clientWidth
      const vh = window.innerHeight
      const fits = (s: Side) =>
        s === "top"
          ? a.top - GAP - height >= MARGIN
          : s === "bottom"
            ? a.bottom + GAP + height <= vh - MARGIN
            : s === "left"
              ? a.left - GAP - width >= MARGIN
              : a.right + GAP + width <= vw - MARGIN
      const chosen = fits(side) || !fits(OPPOSITE[side]) ? side : OPPOSITE[side]
      let left = chosen === "left" ? a.left - GAP - width : chosen === "right" ? a.right + GAP : a.left + a.width / 2 - width / 2
      let top = chosen === "top" ? a.top - GAP - height : chosen === "bottom" ? a.bottom + GAP : a.top + a.height / 2 - height / 2
      left = Math.min(Math.max(MARGIN, left), vw - MARGIN - width)
      top = Math.min(Math.max(MARGIN, top), vh - MARGIN - height)
      el.style.left = `${left}px`
      el.style.top = `${top}px`
      el.dataset.side = chosen
      el.style.visibility = "visible"
    }
    place()
    window.addEventListener("scroll", place, true)
    window.addEventListener("resize", place)
    return () => {
      window.removeEventListener("scroll", place, true)
      window.removeEventListener("resize", place)
    }
  }, [open, side])

  React.useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      clearTimeout(timer.current)
      setOpen(false)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open])

  const own = children.props
  const trigger = React.cloneElement(children, {
    "aria-describedby": [own["aria-describedby"], `${id}-tip`].filter(Boolean).join(" "),
    onPointerEnter: (event: React.PointerEvent<HTMLElement>) => {
      own.onPointerEnter?.(event)
      if (event.pointerType === "mouse") show(openCount > 0 || now() - lastClosed < 300 ? 0 : delay)
    },
    onPointerLeave: (event: React.PointerEvent<HTMLElement>) => {
      own.onPointerLeave?.(event)
      hide(100)
    },
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      own.onPointerDown?.(event)
      hide()
    },
    onFocus: (event: React.FocusEvent<HTMLElement>) => {
      own.onFocus?.(event)
      if (event.currentTarget.matches(":focus-visible")) show(0)
    },
    onBlur: (event: React.FocusEvent<HTMLElement>) => {
      own.onBlur?.(event)
      hide()
    },
  } as React.HTMLAttributes<HTMLElement>)

  return (
    <span ref={wrapper} data-slot="tooltip" className="inline-flex">
      {trigger}
      <span
        ref={tip}
        id={`${id}-tip`}
        role="tooltip"
        hidden={!open}
        onPointerEnter={() => clearTimeout(timer.current)}
        onPointerLeave={() => hide(100)}
        style={{ position: "fixed", left: 0, top: 0, visibility: "hidden" }}
        className={cn(
          "z-50 max-w-64 rounded-md bg-foreground px-2.5 py-1.5 text-xs leading-snug text-background shadow-md",
          "motion-safe:animate-[tooltip-in_120ms_ease-out]",
          className,
        )}
      >
        {content}
      </span>
    </span>
  )
}

export { Tooltip }
export type { TooltipProps }
