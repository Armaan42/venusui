"use client"

import * as React from "react"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

interface ProductTourStep {
  /** What to highlight: a CSS selector or a ref. Leave it out for a step in the middle of the screen. */
  target?: string | React.RefObject<HTMLElement | null>
  title: string
  content: React.ReactNode
  /** Where the card sits. "auto" (default) picks the side with the most room. */
  side?: "auto" | "top" | "bottom" | "left" | "right"
}

interface ProductTourProps {
  steps: ProductTourStep[]
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Called when someone reaches the end and presses Done (not when they skip). */
  onFinish?: () => void
  /** Called with the step index each time the step changes. */
  onStepChange?: (step: number) => void
  /** Space between the highlight and the element, in pixels. */
  padding?: number
  /** Label on the last step's button. */
  doneLabel?: string
  className?: string
}

type Rect = { top: number; left: number; width: number; height: number }

const GAP = 14
const MARGIN = 12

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

function resolve(target: ProductTourStep["target"]) {
  if (!target) return null
  if (typeof target === "string") return document.querySelector<HTMLElement>(target)
  return target.current
}

function sameRect(a: Rect | null, b: Rect | null) {
  if (!a || !b) return a === b
  return (
    Math.abs(a.top - b.top) < 0.5 &&
    Math.abs(a.left - b.left) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5
  )
}

/** Where the card goes for a highlighted rect, kept on screen. */
function placeCard(rect: Rect | null, card: { width: number; height: number }, side: ProductTourStep["side"], vw: number, vh: number) {
  if (!rect) return { top: (vh - card.height) / 2, left: (vw - card.width) / 2 }
  const room = {
    bottom: vh - (rect.top + rect.height) - GAP,
    top: rect.top - GAP,
    right: vw - (rect.left + rect.width) - GAP,
    left: rect.left - GAP,
  }
  const fits = (s: keyof typeof room) => room[s] >= (s === "top" || s === "bottom" ? card.height : card.width) + MARGIN
  let chosen: keyof typeof room =
    side && side !== "auto" && fits(side) ? side : ((["bottom", "top", "right", "left"] as const).find(fits) ?? "bottom")
  if (!fits(chosen) && !side) chosen = room.bottom >= room.top ? "bottom" : "top"
  const clampX = (x: number) => Math.min(Math.max(MARGIN, x), vw - card.width - MARGIN)
  const clampY = (y: number) => Math.min(Math.max(MARGIN, y), vh - card.height - MARGIN)
  const centreX = rect.left + rect.width / 2 - card.width / 2
  const centreY = rect.top + rect.height / 2 - card.height / 2
  if (chosen === "bottom") return { top: clampY(rect.top + rect.height + GAP), left: clampX(centreX) }
  if (chosen === "top") return { top: clampY(rect.top - GAP - card.height), left: clampX(centreX) }
  if (chosen === "right") return { top: clampY(centreY), left: clampX(rect.left + rect.width + GAP) }
  return { top: clampY(centreY), left: clampX(rect.left - GAP - card.width) }
}

/**
 * A guided tour that walks someone through a page one step at a time. Each
 * step dims the page, cuts a highlight around one element and explains it in
 * a card beside it. It's a modal dialog: focus stays in the card, the arrow
 * keys move between steps and Escape ends the tour.
 */
function ProductTour({ steps, open, onOpenChange, onFinish, onStepChange, padding = 6, doneLabel = "Done", className }: ProductTourProps) {
  const dialogRef = React.useRef<HTMLDialogElement>(null)
  const cardRef = React.useRef<HTMLDivElement>(null)
  const titleRef = React.useRef<HTMLHeadingElement>(null)
  const [step, setStep] = React.useState(0)
  const [rect, setRect] = React.useState<Rect | null>(null)
  const [card, setCard] = React.useState({ width: 320, height: 180 })
  const [viewport, setViewport] = React.useState({ width: 1024, height: 768 })
  const [visible, setVisible] = React.useState(false)
  const [prevOpen, setPrevOpen] = React.useState(open)
  const reduce = useReducedMotion()
  const titleId = React.useId()
  const bodyId = React.useId()

  // Every time the tour opens, start from the first step.
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) setStep(0)
  }

  const current = steps[Math.min(step, steps.length - 1)]
  const last = step >= steps.length - 1
  // Effects read the steps from here, so a new `steps` array on every render doesn't restart them.
  const stepsRef = React.useRef(steps)
  React.useEffect(() => {
    stepsRef.current = steps
  })

  // Open and close the dialog, fading it in and out around it.
  React.useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    let frame = 0
    let timer = 0
    if (open && !dialog.open) {
      dialog.showModal()
      // showModal focuses the first button (End tour); start on the title instead, so it's read first.
      titleRef.current?.focus({ preventScroll: true })
      frame = requestAnimationFrame(() => setVisible(true))
    } else if (!open && dialog.open) {
      frame = requestAnimationFrame(() => setVisible(false))
      timer = window.setTimeout(() => dialog.close(), reduce ? 0 : 200)
    }
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
    }
  }, [open, reduce])

  // Bring each step's element into view. Focus starts on the title; after that it stays on
  // the button that was pressed, unless that button went away (Back on the first step).
  React.useEffect(() => {
    if (!open) return
    const el = resolve(stepsRef.current[step]?.target)
    el?.scrollIntoView({ block: "center", inline: "nearest", behavior: reduce ? "auto" : "smooth" })
    if (!cardRef.current?.contains(document.activeElement)) titleRef.current?.focus({ preventScroll: true })
  }, [open, step, reduce])

  // Follow the element while the tour is open: it may move as the page scrolls or resizes.
  React.useEffect(() => {
    if (!open) return
    let frame = 0
    // undefined until the first frame, so a step with no element still clears the last step's highlight.
    let previous: Rect | null | undefined = undefined
    const tick = () => {
      const el = resolve(stepsRef.current[step]?.target)
      // An element that isn't rendered (display: none, e.g. a sidebar on phones) gets the centred card.
      const box = el && el.getClientRects().length > 0 ? el.getBoundingClientRect() : undefined
      const next = box
        ? { top: box.top - padding, left: box.left - padding, width: box.width + padding * 2, height: box.height + padding * 2 }
        : null
      if (previous === undefined || !sameRect(previous, next)) {
        previous = next
        setRect(next)
      }
      setViewport((v) =>
        v.width === window.innerWidth && v.height === window.innerHeight ? v : { width: window.innerWidth, height: window.innerHeight },
      )
      const cardEl = cardRef.current
      if (cardEl) {
        setCard((c) =>
          c.width === cardEl.offsetWidth && c.height === cardEl.offsetHeight
            ? c
            : { width: cardEl.offsetWidth, height: cardEl.offsetHeight },
        )
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [open, step, padding])

  const go = (next: number) => {
    const clamped = Math.max(0, Math.min(steps.length - 1, next))
    setStep(clamped)
    onStepChange?.(clamped)
  }

  const close = () => {
    onOpenChange(false)
  }

  const finish = () => {
    onOpenChange(false)
    onFinish?.()
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const typing = (event.target as HTMLElement).closest("input, textarea, select, [contenteditable]")
    if (typing) return
    if (event.key === "ArrowRight" && !last) {
      event.preventDefault()
      go(step + 1)
    } else if (event.key === "ArrowLeft" && step > 0) {
      event.preventDefault()
      go(step - 1)
    }
  }

  const position = placeCard(rect, card, current?.side, viewport.width, viewport.height)
  const motion = reduce ? "" : "transition-[top,left,width,height,opacity] duration-300 ease-out"

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onKeyDown={onKeyDown}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-clip bg-transparent p-0 text-foreground backdrop:bg-transparent"
    >
      {/* The dimmed page with a hole cut around the element. */}
      <div
        aria-hidden="true"
        className={cn("fixed rounded-lg", motion, visible ? "opacity-100" : "opacity-0")}
        style={
          rect
            ? { ...rect, boxShadow: "0 0 0 9999px rgb(0 0 0 / 0.55)" }
            : { top: "50%", left: "50%", width: 0, height: 0, boxShadow: "0 0 0 9999px rgb(0 0 0 / 0.55)" }
        }
      />
      {rect && (
        <div
          aria-hidden="true"
          className={cn("pointer-events-none fixed rounded-lg ring-2 ring-white/70", motion, visible ? "opacity-100" : "opacity-0")}
          style={rect}
        />
      )}
      <div
        ref={cardRef}
        className={cn(
          "fixed w-[min(22rem,calc(100vw-1.5rem))] rounded-xl border bg-popover p-5 text-start text-popover-foreground shadow-xl",
          motion,
          visible ? "opacity-100" : "opacity-0",
          className,
        )}
        style={position}
      >
        <div className="flex items-start justify-between gap-4">
          <p className="text-xs font-medium text-muted-foreground tabular-nums">
            Step {step + 1} of {steps.length}
          </p>
          <button
            type="button"
            onClick={close}
            aria-label="End tour"
            className="-mt-1.5 -mr-1.5 grid size-7 place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <X className="size-4" />
          </button>
        </div>
        {/* Read out again whenever the step changes. */}
        <div aria-live="polite" aria-atomic="true">
          <h2 ref={titleRef} id={titleId} tabIndex={-1} className="mt-1 text-base font-semibold tracking-tight outline-none">
            {current?.title}
          </h2>
          <div id={bodyId} className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {current?.content}
          </div>
        </div>
        <div className="mt-5 flex items-center gap-3">
          <div aria-hidden="true" className="flex gap-1">
            {steps.map((_, i) => (
              <span
                key={i}
                className={cn("h-1.5 rounded-full transition-all", i === step ? "w-4 bg-foreground" : "w-1.5 bg-foreground/20")}
              />
            ))}
          </div>
          <div className="ml-auto flex gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => go(step - 1)}
                className="h-8 rounded-md px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => (last ? finish() : go(step + 1))}
              className="h-8 rounded-md bg-primary px-3.5 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {last ? doneLabel : "Next"}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  )
}

export { ProductTour }
export type { ProductTourProps, ProductTourStep }
