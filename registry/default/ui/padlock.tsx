"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface PadlockProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** What the lock protects, e.g. "Archive". Used in labels and messages. */
  label?: string
  /** A click as the key goes in and a clunk as the shackle springs open. */
  sound?: boolean
  onOpen?: () => void
  onLock?: () => void
}

type Stage = "out" | "in" | "open"

// Geometry in SVG units.
const VW = 340
const VH = 280
const HOLE_X = 110
const HOLE_Y = 186
const KEY_OUT = 204
const KEY_IN = 103
const BLADE = 82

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

/**
 * A brass padlock and its key. Drag the key into the keyhole, then turn it
 * (drag it up or down, or press it) and the shackle springs open. The key is
 * also a button that does each step from the keyboard.
 */
function Padlock({ label = "Lock", sound = true, onOpen, onLock, className, ...props }: PadlockProps) {
  const [stage, setStage] = React.useState<Stage>("out")
  const [offset, setOffset] = React.useState(0)
  const [dragging, setDragging] = React.useState(false)
  const reduce = useReducedMotion()
  const drag = React.useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const svg = React.useRef<SVGSVGElement>(null)
  const keyButton = React.useRef<HTMLButtonElement>(null)
  const lockButton = React.useRef<HTMLButtonElement>(null)
  const audio = React.useRef<AudioContext | null>(null)
  const id = React.useId().replace(/[^\w-]/g, "")

  React.useEffect(() => () => void audio.current?.close().catch(() => {}), [])

  const play = (kind: "click" | "clunk") => {
    if (!sound) return
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = (audio.current ??= new Ctx())
    void ctx.resume()
    const at = ctx.currentTime + 0.01
    const hits =
      kind === "click"
        ? [[2400, 0.03, 0.1]]
        : [
            [180, 0.09, 0.28],
            [1300, 0.05, 0.08],
          ]
    hits.forEach(([freq, length, volume], i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = i === 0 && kind === "clunk" ? "sine" : "square"
      osc.frequency.setValueAtTime(freq, at + i * 0.06)
      gain.gain.setValueAtTime(0.0001, at + i * 0.06)
      gain.gain.exponentialRampToValueAtTime(volume, at + i * 0.06 + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + i * 0.06 + length)
      osc.connect(gain).connect(ctx.destination)
      osc.start(at + i * 0.06)
      osc.stop(at + i * 0.06 + length + 0.02)
    })
  }

  const insert = () => {
    setStage("in")
    setOffset(0)
    play("click")
  }
  const turn = () => {
    // The key button is disabled once open, so keep keyboard focus on the next thing to do.
    const hadFocus = document.activeElement === keyButton.current
    setStage("open")
    play("clunk")
    onOpen?.()
    if (hadFocus) requestAnimationFrame(() => lockButton.current?.focus())
  }
  const lock = () => {
    setStage("out")
    setOffset(0)
    play("click")
    onLock?.()
    requestAnimationFrame(() => keyButton.current?.focus())
  }

  const units = (clientDelta: number) => {
    const box = svg.current?.getBoundingClientRect()
    return box ? (clientDelta / box.width) * VW : clientDelta
  }

  const keyX = (stage === "out" ? KEY_OUT : KEY_IN) + offset
  const turned = stage === "open"
  const ease = dragging || reduce ? undefined : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)"

  return (
    <div data-slot="padlock" className={cn("w-full max-w-sm", className)} {...props}>
      <div className="relative" style={{ aspectRatio: `${VW} / ${VH}` }}>
        <svg ref={svg} viewBox={`0 0 ${VW} ${VH}`} className="absolute inset-0 size-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-steel`} x1="0" x2="1">
              <stop offset="0" stopColor="#6b7280" />
              <stop offset="0.35" stopColor="#e5e7eb" />
              <stop offset="0.6" stopColor="#9ca3af" />
              <stop offset="1" stopColor="#4b5563" />
            </linearGradient>
            <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f6dc9c" />
              <stop offset="0.4" stopColor="#d1a554" />
              <stop offset="1" stopColor="#87622a" />
            </linearGradient>
            <linearGradient id={`${id}-key`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f3f4f6" />
              <stop offset="0.5" stopColor="#c4c8ce" />
              <stop offset="1" stopColor="#8b9099" />
            </linearGradient>
            {/* The key disappears into the keyhole. */}
            <clipPath id={`${id}-hole`}>
              <rect x={HOLE_X - 3} y={0} width={VW} height={VH} />
            </clipPath>
          </defs>

          <ellipse cx={110} cy={268} rx={92} ry={7} fill="rgb(0 0 0 / 0.18)" />
          {/* Shackle: rises and swings a little when open. */}
          <g
            style={{
              transform: turned ? "translateY(-34px) rotate(-7deg)" : "none",
              transformOrigin: "62px 150px",
              transformBox: "view-box",
              transition: reduce
                ? undefined
                : turned
                  ? "transform 380ms cubic-bezier(0.34, 1.56, 0.64, 1) 120ms"
                  : "transform 260ms ease-in",
            }}
          >
            <path
              d="M62 152 V96 A48 48 0 0 1 158 96 V152"
              fill="none"
              stroke={`url(#${id}-steel)`}
              strokeWidth="20"
              strokeLinecap="round"
            />
          </g>
          {/* Body */}
          <rect x={30} y={118} width={160} height={142} rx={20} fill={`url(#${id}-brass)`} />
          <rect x={30} y={118} width={160} height={142} rx={20} fill="none" stroke="#6b4c1e" strokeWidth="1.5" />
          <rect x={40} y={127} width={140} height={124} rx={14} fill="none" stroke="#fff3cf" strokeOpacity="0.35" strokeWidth="1.5" />
          <circle cx={HOLE_X} cy={HOLE_Y} r={13} fill="#5c4217" opacity="0.35" />
          <circle cx={HOLE_X} cy={HOLE_Y - 4} r={8} fill="#1c1408" />
          <path d={`M${HOLE_X - 4.5} ${HOLE_Y} L${HOLE_X - 7} ${HOLE_Y + 20} H${HOLE_X + 7} L${HOLE_X + 4.5} ${HOLE_Y} Z`} fill="#1c1408" />

          {/* Key: blade to the left, bow to the right. Turning squashes the bow as it rotates edge-on. */}
          <g clipPath={`url(#${id}-hole)`}>
            <g style={{ transform: `translateX(${keyX}px)`, transition: ease }}>
              <g
                style={{
                  transform: turned ? "scaleY(0.22)" : "scaleY(1)",
                  transformOrigin: `0px ${HOLE_Y}px`,
                  transformBox: "view-box",
                  transition: reduce ? undefined : "transform 260ms ease-in-out",
                }}
              >
                <path
                  d={`M0 ${HOLE_Y - 6} H${BLADE} V${HOLE_Y + 6} H${BLADE - 10} l-4 6 h-8 l-4 -6 h-10 l-4 8 h-8 l-4 -8 H12 l-4 5 H0 Z`}
                  fill={`url(#${id}-key)`}
                  stroke="#6b7280"
                  strokeWidth="0.8"
                />
                <rect
                  x={BLADE - 2}
                  y={HOLE_Y - 9}
                  width={10}
                  height={18}
                  rx={3}
                  fill={`url(#${id}-key)`}
                  stroke="#6b7280"
                  strokeWidth="0.8"
                />
                <circle cx={BLADE + 28} cy={HOLE_Y} r={22} fill={`url(#${id}-key)`} stroke="#6b7280" strokeWidth="0.8" />
                <circle cx={BLADE + 34} cy={HOLE_Y} r={7} fill="var(--background, #fff)" stroke="#6b7280" strokeWidth="0.8" />
              </g>
            </g>
          </g>
        </svg>

        <button
          ref={keyButton}
          type="button"
          aria-label={stage === "out" ? `Put the key in the ${label.toLowerCase()}` : stage === "in" ? "Turn the key" : "The key is turned"}
          disabled={stage === "open"}
          onClick={() => {
            // A drag already did its step; a plain click or key press does the next one.
            if (drag.current?.moved) return
            if (stage === "out") insert()
            else if (stage === "in") turn()
          }}
          onPointerDown={(event) => {
            if (event.button !== 0 || stage === "open") return
            event.currentTarget.setPointerCapture(event.pointerId)
            drag.current = { x: event.clientX, y: event.clientY, moved: false }
            setDragging(true)
          }}
          onPointerMove={(event) => {
            const d = drag.current
            if (!d) return
            const dx = units(event.clientX - d.x)
            const dy = units(event.clientY - d.y)
            if (Math.abs(dx) > 4 || Math.abs(dy) > 4) d.moved = true
            if (stage === "out") setOffset(Math.max(KEY_IN - KEY_OUT, Math.min(24, dx)))
            else if (stage === "in" && Math.abs(dy) > 22) {
              drag.current = { ...d, moved: true }
              setDragging(false)
              turn()
            }
          }}
          onPointerUp={() => {
            setDragging(false)
            if (stage === "out" && drag.current?.moved) {
              // Close enough to the keyhole: it goes in. Otherwise it slides back.
              if (KEY_OUT + offset - KEY_IN < 30) insert()
              else setOffset(0)
            }
            // Let the click that follows see whether this was a drag, then forget it.
            setTimeout(() => (drag.current = null))
          }}
          onPointerCancel={() => {
            drag.current = null
            setDragging(false)
            setOffset(0)
          }}
          className={cn(
            "absolute touch-none rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/60 disabled:pointer-events-none",
            dragging ? "cursor-grabbing" : "cursor-grab",
          )}
          style={{
            left: `${((keyX + BLADE) / VW) * 100}%`,
            top: `${((HOLE_Y - 27) / VH) * 100}%`,
            width: `${(58 / VW) * 100}%`,
            height: `${(54 / VH) * 100}%`,
            transition: dragging || reduce ? undefined : "left 420ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
      </div>
      <div className="mt-2 flex min-h-9 items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted-foreground">
          {stage === "out" ? `${label}: locked.` : stage === "in" ? "The key is in. Turn it." : `${label}: open.`}
        </p>
        {stage === "open" && (
          <button
            ref={lockButton}
            type="button"
            onClick={lock}
            className="inline-flex h-9 items-center rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Lock it
          </button>
        )}
      </div>
    </div>
  )
}

export { Padlock }
export type { PadlockProps }
