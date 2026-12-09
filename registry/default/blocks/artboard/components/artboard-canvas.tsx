"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { sections, type SectionId } from "@/registry/default/blocks/artboard/components/artboard-data"

/**
 * The design-tool pieces the page is made of: selection handles, frame labels,
 * the headline you can resize, measurement lines, the collaborators' cursors,
 * the Layers panel, dialogs and the clock.
 */

export const ACCENT = "#3a55f0"

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/* ------------------------------------------------------------------ hooks */

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)")
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

/** Reduced motion, read the same way on the server and on first paint. */
export function useReducedMotion() {
  return React.useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  )
}

/** True while the element is on screen (or within `margin` of it). */
export function useOnScreen<T extends Element>(ref: React.RefObject<T | null>, margin = "0px") {
  const [on, setOn] = React.useState(false)
  React.useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => setOn(!!entry?.isIntersecting), { rootMargin: margin })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, margin])
  return on
}

/** The section that crosses the upper middle of the screen. */
export function useActiveSection() {
  const [active, setActive] = React.useState<SectionId>("top")
  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id as SectionId)
      },
      { rootMargin: "-35% 0px -60% 0px" },
    )
    for (const section of sections) {
      const element = document.getElementById(section.id)
      if (element) observer.observe(element)
    }
    return () => observer.disconnect()
  }, [])
  return active
}

/**
 * A status line that stays quiet until the visitor has used the control it
 * describes, so screen readers don't announce changes nobody asked for.
 */
export function useLiveStatus() {
  const [live, setLive] = React.useState(false)
  return [live ? ("polite" as const) : ("off" as const), React.useCallback(() => setLive(true), [])] as const
}

/** Scrolls to a section (its scroll-margin keeps it clear of the top bar) and moves focus to its heading. */
export function glideTo(id: string, reduced: boolean) {
  const section = document.getElementById(id)
  if (!section) return
  section.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" })
  const heading = section.querySelector<HTMLElement>("[data-heading]")
  heading?.focus({ preventScroll: true })
}

const formatters = new Map<string, Intl.DateTimeFormat>()
function timeIn(timeZone: string) {
  let format = formatters.get(timeZone)
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone })
    formatters.set(timeZone, format)
  }
  return format.format(new Date()).replace(/\s?(AM|PM)$/, (_, half: string) => ` ${half.toLowerCase()}`)
}

function subscribeClock(onChange: () => void) {
  const id = window.setInterval(onChange, 10_000)
  return () => window.clearInterval(id)
}

/** The time in `timeZone`, e.g. "9:41 am". Empty on the server, so the first paint matches. */
export function useClock(timeZone: string) {
  return React.useSyncExternalStore(
    subscribeClock,
    () => timeIn(timeZone),
    () => "",
  )
}

/* -------------------------------------------------------------- canvas bits */

/** The four small squares at the corners of a selected frame. */
export function Corners({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("pointer-events-none absolute -inset-px", className)}>
      {["-top-[4px] -left-[4px]", "-top-[4px] -right-[4px]", "-bottom-[4px] -left-[4px]", "-right-[4px] -bottom-[4px]"].map((spot) => (
        <span key={spot} className={cn("absolute size-[7px] border border-[#3a55f0] bg-white", spot)} />
      ))}
    </span>
  )
}

export function FrameIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 12 12" className={cn("size-3", className)} fill="none" stroke="currentColor" strokeWidth="1.2">
      <path d="M3.5 1v10M8.5 1v10M1 3.5h10M1 8.5h10" />
    </svg>
  )
}

/** The small name a design tool shows above a frame. */
export function FrameLabel({ children, end, className }: { children: React.ReactNode; end?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-2 flex items-center justify-between gap-3 text-xs text-[#5d5b55]", className)}>
      <span className="flex min-w-0 items-center gap-1.5">
        <FrameIcon className="shrink-0" />
        <span className="truncate">{children}</span>
      </span>
      {end ? <span className="shrink-0 font-[family-name:var(--font-artboard-mono)] tabular-nums">{end}</span> : null}
    </div>
  )
}

/* ---------------------------------------------------- the resizable headline */

export interface HeadlineHandle {
  /** Shows the headline at `scale` without changing its state; null puts it back. */
  preview: (scale: number | null) => void
  /** Whether the visitor has resized it themselves. */
  touched: () => boolean
  /** The bottom-right handle, for the cursor that shows it off. */
  corner: () => HTMLElement | null
}

type HandleSpot = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w"

const SPOTS: Record<HandleSpot, string> = {
  nw: "-top-[5px] -left-[5px] cursor-nwse-resize",
  n: "-top-[5px] left-1/2 -translate-x-1/2 cursor-ns-resize",
  ne: "-top-[5px] -right-[5px] cursor-nesw-resize",
  e: "top-1/2 -right-[5px] -translate-y-1/2 cursor-ew-resize",
  se: "-right-[5px] -bottom-[5px] cursor-nwse-resize",
  s: "-bottom-[5px] left-1/2 -translate-x-1/2 cursor-ns-resize",
  sw: "-bottom-[5px] -left-[5px] cursor-nesw-resize",
  w: "top-1/2 -left-[5px] -translate-y-1/2 cursor-ew-resize",
}

const MIN_SCALE = 0.6
const MAX_SCALE = 1.5
const MIN_WIDTH = 220

/**
 * The page's h1 inside a selection box. Drag a corner, top or bottom handle to
 * scale the type, or a side handle to change how wide it wraps; the size shows
 * underneath like a design tool's. By keyboard, the bottom-right handle is a
 * size slider and the right handle a width slider.
 */
export function ResizableHeadline({
  text,
  ref,
  boxRef,
}: {
  text: string
  ref?: React.Ref<HeadlineHandle>
  boxRef?: React.RefObject<HTMLDivElement | null>
}) {
  const [scale, setScale] = React.useState(1)
  const [width, setWidth] = React.useState<number | null>(null)
  const [size, setSize] = React.useState<{ w: number; h: number } | null>(null)
  const [roomWidth, setRoomWidth] = React.useState(1200)
  const ownBox = React.useRef<HTMLDivElement>(null)
  const box = boxRef ?? ownBox
  const corner = React.useRef<HTMLSpanElement>(null)
  const touched = React.useRef(false)
  const changed = scale !== 1 || width !== null

  React.useImperativeHandle(
    ref,
    () => ({
      preview: (next) => box.current?.style.setProperty("--ab-scale", String(next ?? scale)),
      touched: () => touched.current,
      corner: () => corner.current,
    }),
    [box, scale],
  )

  React.useEffect(() => {
    const element = box.current
    if (!element) return
    const parent = element.parentElement
    const observer = new ResizeObserver(() => {
      const rect = element.getBoundingClientRect()
      setSize({ w: Math.round(rect.width), h: Math.round(rect.height) })
      if (parent) setRoomWidth(Math.round(parent.getBoundingClientRect().width))
    })
    observer.observe(element)
    if (parent) observer.observe(parent)
    return () => observer.disconnect()
  }, [box])

  const startDrag = (spot: HandleSpot) => (event: React.PointerEvent<HTMLSpanElement>) => {
    const element = box.current
    if (!element || event.button !== 0) return
    event.preventDefault()
    touched.current = true
    const handle = event.currentTarget
    handle.setPointerCapture(event.pointerId)
    const start = { x: event.clientX, y: event.clientY, scale, width: element.getBoundingClientRect().width }
    const max = roomWidth
    const sx = spot.includes("e") ? 1 : spot.includes("w") ? -1 : 0
    const sy = spot.includes("s") ? 1 : spot.includes("n") ? -1 : 0
    const move = (e: PointerEvent) => {
      const dx = e.clientX - start.x
      const dy = e.clientY - start.y
      if (sy === 0) {
        setWidth(clamp(start.width + sx * dx, MIN_WIDTH, max))
      } else {
        const pull = sx === 0 ? sy * dy * 2 : (sx * dx + sy * dy) / 2
        setScale(clamp(start.scale * (1 + pull / Math.max(start.width, 200)), MIN_SCALE, MAX_SCALE))
      }
    }
    const end = () => {
      handle.removeEventListener("pointermove", move)
      handle.removeEventListener("pointerup", end)
      handle.removeEventListener("pointercancel", end)
    }
    handle.addEventListener("pointermove", move)
    handle.addEventListener("pointerup", end)
    handle.addEventListener("pointercancel", end)
  }

  const sizeKeys = (event: React.KeyboardEvent) => {
    const step = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05, PageUp: 0.2, PageDown: -0.2 }[event.key]
    if (step === undefined && event.key !== "Home" && event.key !== "End") return
    event.preventDefault()
    touched.current = true
    setScale((current) =>
      event.key === "Home"
        ? MIN_SCALE
        : event.key === "End"
          ? MAX_SCALE
          : clamp(Math.round((current + step!) * 100) / 100, MIN_SCALE, MAX_SCALE),
    )
  }

  const currentWidth = width ?? size?.w ?? 600
  const widthKeys = (event: React.KeyboardEvent) => {
    const step = { ArrowUp: 16, ArrowRight: 16, ArrowDown: -16, ArrowLeft: -16, PageUp: 64, PageDown: -64 }[event.key]
    if (step === undefined && event.key !== "Home" && event.key !== "End") return
    event.preventDefault()
    touched.current = true
    const max = roomWidth
    setWidth(event.key === "Home" ? MIN_WIDTH : event.key === "End" ? max : clamp(currentWidth + step!, MIN_WIDTH, max))
  }

  const reset = () => {
    setScale(1)
    setWidth(null)
  }

  return (
    <div className="relative">
      <div
        ref={box}
        data-headline-box
        className="relative w-fit outline outline-[#3a55f0]"
        style={
          {
            "--ab-scale": scale,
            width: width ?? undefined,
            maxWidth: width ? "100%" : "min(100%, 14ch)",
            fontSize: "calc(clamp(2.1rem, 1.2rem + 4.4vw, 4.9rem) * var(--ab-scale))",
          } as React.CSSProperties
        }
      >
        <h1
          data-heading
          tabIndex={-1}
          className="text-[1em] leading-[1.02] font-semibold tracking-[-0.035em] text-balance wrap-break-word outline-none"
        >
          {text}
        </h1>
        {(Object.keys(SPOTS) as HandleSpot[]).map((spot) => {
          const slider =
            spot === "se"
              ? {
                  role: "slider",
                  tabIndex: 0,
                  "aria-label": "Headline size",
                  "aria-valuemin": MIN_SCALE * 100,
                  "aria-valuemax": MAX_SCALE * 100,
                  "aria-valuenow": Math.round(scale * 100),
                  "aria-valuetext": `${Math.round(scale * 100)} percent`,
                  onKeyDown: sizeKeys,
                }
              : spot === "e"
                ? {
                    role: "slider",
                    tabIndex: 0,
                    "aria-label": "Headline width",
                    "aria-valuemin": MIN_WIDTH,
                    "aria-valuemax": Math.max(roomWidth, MIN_WIDTH),
                    "aria-valuenow": Math.round(currentWidth),
                    "aria-valuetext": `${Math.round(currentWidth)} pixels`,
                    onKeyDown: widthKeys,
                  }
                : { "aria-hidden": true }
          return (
            <span
              key={spot}
              ref={spot === "se" ? corner : undefined}
              data-handle={spot}
              onPointerDown={startDrag(spot)}
              className={cn(
                "absolute z-10 size-[9px] touch-none border border-[#3a55f0] bg-white outline-offset-2 after:absolute after:-inset-2.5 focus-visible:outline-2 focus-visible:outline-[#3a55f0]",
                SPOTS[spot],
              )}
              {...slider}
            />
          )
        })}
      </div>
      <div aria-hidden={!changed} className="mt-3 flex h-6 items-center gap-2">
        <span
          data-size-badge
          className="rounded-[3px] bg-[#3a55f0] px-1.5 py-0.5 font-[family-name:var(--font-artboard-mono)] text-[11px] leading-none text-white tabular-nums"
        >
          {size ? `${size.w} × ${size.h}` : " "}
        </span>
        {changed ? (
          <button
            type="button"
            onClick={reset}
            className="rounded-[3px] px-1.5 py-0.5 text-xs text-[#3a55f0] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-[#3a55f0]"
          >
            Reset size
          </button>
        ) : null}
      </div>
    </div>
  )
}

/* ------------------------------------------------------- measurement lines */

/** A red-line measurement between two edges, with its distance in the middle. */
export function Redline({ axis, from, to, at }: { axis: "x" | "y"; from: number; to: number; at: number }) {
  const length = Math.round(to - from)
  if (length <= 0) return null
  const style: React.CSSProperties =
    axis === "y" ? { left: at, top: from, height: to - from, width: 1 } : { top: at, left: from, width: to - from, height: 1 }
  return (
    <span aria-hidden data-redline={axis} className="pointer-events-none absolute z-20 bg-[#3a55f0]" style={style}>
      <span className={cn("absolute bg-[#3a55f0]", axis === "y" ? "-left-1 top-0 h-px w-[9px]" : "top-[-4px] left-0 h-[9px] w-px")} />
      <span className={cn("absolute bg-[#3a55f0]", axis === "y" ? "bottom-0 -left-1 h-px w-[9px]" : "top-[-4px] right-0 h-[9px] w-px")} />
      <span
        className={cn(
          "absolute rounded-[3px] bg-[#3a55f0] px-1 py-px font-[family-name:var(--font-artboard-mono)] text-[10px] leading-none whitespace-nowrap text-white tabular-nums",
          axis === "y" ? "top-1/2 left-2 -translate-y-1/2" : "top-2 left-1/2 -translate-x-1/2",
        )}
      >
        {length}
      </span>
    </span>
  )
}

/* ------------------------------------------------------ collaborators' cursors */

type Point = { x: number; y: number }

interface Mover {
  node: HTMLElement
  pos: Point
  from: Point
  to: Point
  t0: number
  duration: number
  follow: (() => Point | null) | null
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

function Cursor({ name, color, ref }: { name: string; color: string; ref: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="absolute top-0 left-0 will-change-transform" style={{ transform: "translate(-200px, -200px)" }}>
      <svg viewBox="0 0 16 16" className="size-4 drop-shadow-sm" fill={color} stroke="white" strokeWidth="1.2">
        <path d="M2 1.5 13.5 7 8 8.4 5.8 14z" />
      </svg>
      <span
        className="ml-3 inline-block rounded-[4px] px-1.5 py-0.5 text-[11px] leading-tight font-medium text-white"
        style={{ background: color }}
      >
        {name}
      </span>
    </div>
  )
}

/**
 * Two teammates "in the file". Ama shows off the resize handle once (unless
 * you got there first), then both drift around the hero. Decoration only:
 * hidden from screen readers, still with reduced motion, gone on phones.
 */
export function Collaborators({
  stage,
  headline,
  reduced,
}: {
  stage: React.RefObject<HTMLElement | null>
  headline: React.RefObject<HeadlineHandle | null>
  reduced: boolean
}) {
  const ama = React.useRef<HTMLDivElement>(null)
  const theo = React.useRef<HTMLDivElement>(null)
  const shown = React.useRef(false)
  const onScreen = useOnScreen(stage)

  React.useEffect(() => {
    const element = stage.current
    if (!element || !ama.current || !theo.current) return
    const W = () => element.clientWidth
    const H = () => element.clientHeight
    const place = (node: HTMLElement, p: Point) => (node.style.transform = `translate(${p.x}px, ${p.y}px)`)
    const amaRest = () => ({ x: W() * 0.5, y: H() * 0.78 })
    const theoRest = () => ({ x: W() * 0.88, y: H() * 0.7 })
    if (reduced || !onScreen) {
      place(ama.current, amaRest())
      place(theo.current, theoRest())
      return
    }

    let stopped = false
    let raf = 0
    const current = () => headline.current
    const timers: number[] = []
    const sleep = (ms: number) => new Promise<void>((resolve) => timers.push(window.setTimeout(resolve, ms)))
    const relative = (rect: DOMRect): Point => {
      const base = element.getBoundingClientRect()
      return { x: rect.left - base.left + rect.width / 2 - 2, y: rect.top - base.top + rect.height / 2 - 2 }
    }
    const mover = (node: HTMLElement, start: Point): Mover => ({
      node,
      pos: start,
      from: start,
      to: start,
      t0: 0,
      duration: 1,
      follow: null,
    })
    const a = mover(ama.current, amaRest())
    const t = mover(theo.current, theoRest())
    const go = (m: Mover, to: Point, duration: number) =>
      Object.assign(m, { from: { ...m.pos }, to, t0: performance.now(), duration, follow: null })
    const tween = (from: number, to: number, duration: number, apply: (v: number) => void) =>
      new Promise<void>((resolve) => {
        const t0 = performance.now()
        const step = (now: number) => {
          if (stopped || headline.current?.touched()) return resolve()
          const k = Math.min(1, (now - t0) / duration)
          apply(from + (to - from) * ease(k))
          if (k < 1) requestAnimationFrame(step)
          else resolve()
        }
        requestAnimationFrame(step)
      })
    const somewhere = (x0: number, x1: number, y0: number, y1: number) => ({
      x: W() * (x0 + Math.random() * (x1 - x0)),
      y: H() * (y0 + Math.random() * (y1 - y0)),
    })

    const frame = (now: number) => {
      for (const m of [a, t]) {
        const followed = m.follow?.()
        if (followed) m.pos = followed
        else {
          const k = ease(Math.min(1, (now - m.t0) / m.duration))
          m.pos = { x: m.from.x + (m.to.x - m.from.x) * k, y: m.from.y + (m.to.y - m.from.y) * k }
        }
        place(m.node, m.pos)
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    void (async () => {
      await sleep(1200)
      const corner = headline.current?.corner()
      if (!stopped && !shown.current && corner && !headline.current?.touched()) {
        shown.current = true
        go(a, relative(corner.getBoundingClientRect()), 1000)
        await sleep(1150)
        const follow = () => {
          const handle = headline.current?.corner()
          return handle ? relative(handle.getBoundingClientRect()) : null
        }
        a.follow = follow
        await tween(1, 1.12, 750, (v) => headline.current?.preview(v))
        await sleep(450)
        await tween(1.12, 1, 650, (v) => headline.current?.preview(v))
        headline.current?.preview(null)
        a.pos = follow() ?? a.pos
        a.follow = null
        go(a, amaRest(), 1400)
        await sleep(1600)
      }
      while (!stopped) {
        go(a, somewhere(0.2, 0.6, 0.55, 0.92), 2000)
        await sleep(900)
        go(t, somewhere(0.7, 0.95, 0.3, 0.9), 2400)
        await sleep(3000 + Math.random() * 2000)
      }
    })()

    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      for (const id of timers) window.clearTimeout(id)
      current()?.preview(null)
    }
  }, [stage, headline, reduced, onScreen])

  return (
    <div aria-hidden data-collaborators className="pointer-events-none absolute inset-0 z-30 overflow-hidden max-md:hidden">
      <Cursor ref={ama} name="Ama" color={ACCENT} />
      <Cursor ref={theo} name="Theo" color="#1c1b19" />
    </div>
  )
}

/* ---------------------------------------------------------- the Layers panel */

/** The left-hand Layers panel on wide screens: the page's sections, with the one you're in highlighted. */
export function LayersPanel({
  active,
  children,
  onGo,
}: {
  active: SectionId
  /** Extra rows under Work, one per project. */
  children?: React.ReactNode
  onGo: (id: SectionId) => void
}) {
  return (
    <nav aria-label="Layers" className="fixed top-14 bottom-0 left-0 z-30 hidden w-60 flex-col border-r border-[#d8d6cf] bg-white xl:flex">
      <p className="border-b border-[#d8d6cf] px-4 py-3 text-xs font-medium text-[#1c1b19]">Layers</p>
      <ul className="flex-1 overflow-y-auto p-2 text-[13px]">
        {sections.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              aria-current={active === section.id ? "true" : undefined}
              onClick={(event) => {
                event.preventDefault()
                onGo(section.id)
              }}
              className={cn(
                "flex items-center gap-2 rounded-[4px] px-2 py-1.5 text-[#3f3d39] hover:bg-[#f1f0eb] focus-visible:outline-2 focus-visible:outline-[#3a55f0]",
                active === section.id && "bg-[#e8ecfe] text-[#1c1b19] hover:bg-[#e8ecfe]",
              )}
            >
              <FrameIcon className={active === section.id ? "text-[#3a55f0]" : "text-[#5d5b55]"} />
              {section.label}
            </a>
            {section.id === "work" ? children : null}
          </li>
        ))}
      </ul>
    </nav>
  )
}

/* ------------------------------------------------------------------ dialogs */

/** A native modal dialog: Escape and the backdrop close it, and focus goes back where it was. */
export function Sheet({
  open,
  onClose,
  title,
  children,
  className,
}: {
  open: boolean
  onClose: () => void
  title: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  const ref = React.useRef<HTMLDialogElement>(null)
  const id = React.useId()
  React.useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
      className={cn(
        "m-auto max-h-[min(88vh,52rem)] w-[min(100%-2rem,40rem)] rounded-lg border border-[#d8d6cf] bg-white p-0 text-[#1c1b19] shadow-2xl backdrop:bg-[#1c1b19]/40",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#d8d6cf] px-6 py-4">
        <h2 id={id} className="text-lg font-semibold tracking-tight">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="-mr-2 grid size-9 shrink-0 place-items-center rounded-md text-[#5d5b55] hover:bg-[#f1f0eb] hover:text-[#1c1b19] focus-visible:outline-2 focus-visible:outline-[#3a55f0]"
        >
          <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="m4 4 8 8M12 4l-8 8" />
          </svg>
          <span className="sr-only">Close</span>
        </button>
      </div>
      <div className="px-6 py-5">{children}</div>
    </dialog>
  )
}
