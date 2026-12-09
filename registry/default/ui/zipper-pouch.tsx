"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface ZipperPouchProps extends React.HTMLAttributes<HTMLDivElement> {
  /** What's inside. It slides out, and can be used, once the pouch is fully open. */
  children: React.ReactNode
  /** Names the pouch for screen readers, e.g. "Gift pouch". */
  label?: string
  /** Called when the pouch opens fully or starts to close. */
  onOpenChange?: (open: boolean) => void
}

// Geometry in SVG units.
const VW = 360
const VH = 240
const ZIP_Y = 64
const START = 34
const END = 326
const GAP = 30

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

/** Half the opening's height at x, for a pull at `pull`. Zero at both ends. */
function gapAt(x: number, pull: number) {
  const span = pull - START
  if (span <= 1 || x <= START || x >= pull) return 0
  return GAP * Math.min(1, span / 140) * Math.sin((Math.PI * (x - START)) / span) ** 0.9
}

/**
 * A canvas pouch with a brass zip. Drag the pull, or use the arrow keys, to
 * unzip it; once it's fully open, what's inside slides out.
 */
function ZipperPouch({ children, label = "Pouch", onOpenChange, className, ...props }: ZipperPouchProps) {
  const [progress, setProgress] = React.useState(0)
  const [dragging, setDragging] = React.useState(false)
  const svg = React.useRef<SVGSVGElement>(null)
  const reduce = useReducedMotion()
  const id = React.useId().replace(/[^\w-]/g, "")

  const open = progress >= 0.999
  const pull = START + progress * (END - START)

  const set = (next: number) => {
    const value = Math.min(1, Math.max(0, next))
    const wasOpen = progress >= 0.999
    const isOpen = value >= 0.999
    setProgress(value)
    if (wasOpen !== isOpen) onOpenChange?.(isOpen)
  }

  const fromPointer = (clientX: number) => {
    const box = svg.current?.getBoundingClientRect()
    if (!box) return
    const x = ((clientX - box.left) / box.width) * VW
    set((x - START) / (END - START))
  }

  // The opening: along the top edge to the pull, then back along the bottom edge.
  const steps = 48
  const top: [number, number][] = []
  const bottom: [number, number][] = []
  for (let i = 0; i <= steps; i++) {
    const x = START + ((pull - START) * i) / steps
    const g = gapAt(x, pull)
    top.push([x, ZIP_Y - g])
    bottom.push([x, ZIP_Y + g])
  }
  const opening = `M${top.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(" L")} L${[...bottom]
    .reverse()
    .map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`)
    .join(" L")} Z`
  const body = "M30 22 H330 Q350 22 350 42 V212 Q350 232 330 232 H30 Q10 232 10 212 V42 Q10 22 30 22 Z"

  // Teeth: apart along the opening, interlocked from the pull to the end stop.
  const teeth: React.ReactNode[] = []
  for (let x = START + 3; x < END - 2; x += 6.5) {
    const g = gapAt(x, pull)
    if (x < pull - 4 && g > 1.2) {
      teeth.push(<rect key={`t${x}`} x={x - 2} y={ZIP_Y - g - 5} width={4} height={5} rx={1} />)
      teeth.push(<rect key={`b${x}`} x={x - 2} y={ZIP_Y + g} width={4} height={5} rx={1} />)
    } else if (x > pull + 6 || g <= 1.2) {
      const up = Math.round((x - START) / 6.5) % 2 === 0
      teeth.push(<rect key={`c${x}`} x={x - 2} y={up ? ZIP_Y - 4.5 : ZIP_Y - 1.5} width={4} height={6} rx={1} />)
    }
  }

  return (
    <div data-slot="zipper-pouch" className={cn("relative w-full max-w-md pt-[17%] select-none", className)} {...props}>
      {/* The top padding leaves room for the contents to rise out of the pouch. */}
      <div className="relative" style={{ aspectRatio: `${VW} / ${VH}` }}>
        {/* What's inside sits behind the fabric and shows through the opening. */}
        <div
          inert={!open}
          aria-hidden={!open}
          className={cn(
            "absolute rounded-t-md bg-[#1f1d1b] px-[3%] pt-[3%] transition-transform duration-500 ease-out motion-reduce:transition-none",
            open ? "z-20 -translate-y-[58%]" : "z-0 translate-y-0",
          )}
          style={{
            left: `${(START / VW) * 100}%`,
            right: `${((VW - END) / VW) * 100}%`,
            top: `${((ZIP_Y - GAP) / VH) * 100}%`,
            height: "62%",
          }}
        >
          {children}
        </div>

        <svg ref={svg} viewBox={`0 0 ${VW} ${VH}`} className="absolute inset-0 z-10 size-full overflow-visible" aria-hidden="true">
          <defs>
            <pattern id={`${id}-weave`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <rect width="6" height="6" fill="#3b3a36" />
              <rect width="6" height="2.2" fill="#45443f" />
              <rect width="1.2" height="6" fill="#34332f" />
            </pattern>
            <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.1" />
              <stop offset="0.5" stopColor="#000" stopOpacity="0" />
              <stop offset="1" stopColor="#000" stopOpacity="0.3" />
            </linearGradient>
            <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f1d595" />
              <stop offset="0.45" stopColor="#c49a4c" />
              <stop offset="1" stopColor="#7d5c25" />
            </linearGradient>
          </defs>
          <path d={`${body} ${progress > 0 ? opening : ""}`} fillRule="evenodd" fill={`url(#${id}-weave)`} />
          <path d={`${body} ${progress > 0 ? opening : ""}`} fillRule="evenodd" fill={`url(#${id}-shade)`} />
          {/* Stitching */}
          <path
            d="M34 34 H326 Q338 34 338 46 V208 Q338 220 326 220 H34 Q22 220 22 208 V46 Q22 34 34 34 Z"
            fill="none"
            stroke="#d8cfb8"
            strokeOpacity="0.55"
            strokeWidth="1.2"
            strokeDasharray="4 3"
          />
          {/* Zip tape along both edges of the opening, and a stop at each end. */}
          <polyline
            points={top.map(([x, y]) => `${x},${y - 2.5}`).join(" ") + ` ${END},${ZIP_Y - 2.5}`}
            fill="none"
            stroke="#24231f"
            strokeWidth="7"
            strokeLinejoin="round"
          />
          <polyline
            points={bottom.map(([x, y]) => `${x},${y + 2.5}`).join(" ") + ` ${END},${ZIP_Y + 2.5}`}
            fill="none"
            stroke="#24231f"
            strokeWidth="7"
            strokeLinejoin="round"
          />
          <g fill={`url(#${id}-brass)`} stroke="#6b4f1f" strokeWidth="0.5">
            {teeth}
            <rect x={START - 7} y={ZIP_Y - 6} width={6} height={12} rx={1.5} />
            <rect x={END + 1} y={ZIP_Y - 6} width={6} height={12} rx={1.5} />
          </g>
          {/* The pull */}
          <g
            style={{
              transform: `translateX(${pull}px)`,
              transition: dragging || reduce ? undefined : "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <rect x={-10} y={ZIP_Y - 8} width={20} height={16} rx={4} fill={`url(#${id}-brass)`} stroke="#6b4f1f" strokeWidth="0.8" />
            <g
              style={{
                transform: `rotate(${dragging ? -8 : 0}deg)`,
                transformOrigin: `0px ${ZIP_Y + 4}px`,
                transformBox: "view-box",
                transition: "transform 200ms",
              }}
            >
              <rect x={-6} y={ZIP_Y + 4} width={12} height={30} rx={5} fill={`url(#${id}-brass)`} stroke="#6b4f1f" strokeWidth="0.8" />
              <rect x={-2.5} y={ZIP_Y + 22} width={5} height={8} rx={2.5} fill="#2b2a26" />
            </g>
          </g>
        </svg>

        <div
          role="slider"
          tabIndex={0}
          aria-label={`${label} zip`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          aria-valuetext={open ? "Open" : progress === 0 ? "Closed" : `${Math.round(progress * 100)}% open`}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            setDragging(true)
          }}
          onPointerMove={(event) => dragging && fromPointer(event.clientX)}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          onKeyDown={(event) => {
            const moves: Record<string, number> = { ArrowRight: 0.1, ArrowUp: 0.1, ArrowLeft: -0.1, ArrowDown: -0.1 }
            if (event.key in moves) set(Math.round((progress + moves[event.key]) * 10) / 10)
            else if (event.key === "Home") set(0)
            else if (event.key === "End") set(1)
            else return
            event.preventDefault()
          }}
          className={cn(
            "absolute z-30 size-12 -translate-x-1/2 touch-none rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/60",
            dragging ? "cursor-grabbing" : "cursor-grab",
          )}
          style={{
            left: `${(pull / VW) * 100}%`,
            top: `${((ZIP_Y - 12) / VH) * 100}%`,
            transition: dragging || reduce ? undefined : "left 260ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
      </div>
      <p role="status" className="sr-only">
        {open ? `${label} is open.` : ""}
      </p>
    </div>
  )
}

export { ZipperPouch }
export type { ZipperPouchProps }
