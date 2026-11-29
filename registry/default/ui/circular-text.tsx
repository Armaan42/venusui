"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface CircularTextProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The words around the circle. They're repeated to fill it; end with a separator like " • ". */
  text: string
  /** Diameter in pixels. */
  size?: number
  /** Seconds for one full turn. 0 keeps it still. */
  duration?: number
  /** Turn anticlockwise. */
  reverse?: boolean
  /** Stop turning while the pointer is over it. */
  pauseOnHover?: boolean
  /** Something in the middle, e.g. an icon or a button. */
  children?: React.ReactNode
}

/**
 * Words set around a circle that turns slowly, like a stamp or a badge.
 * The text repeats to fill the ring evenly, and anything you pass as
 * children sits in the middle. Screen readers hear the words once.
 */
function CircularText({
  text,
  size = 160,
  duration = 18,
  reverse = false,
  pauseOnHover = true,
  children,
  className,
  style,
  ...props
}: CircularTextProps) {
  const id = React.useId().replace(/:/g, "")
  const radius = size / 2 - 14
  const circumference = 2 * Math.PI * radius
  // Repeat the phrase so it wraps the whole circle at a comfortable letter size.
  const fontSize = Math.max(10, Math.round(size / 13))
  const perChar = fontSize * 0.62
  const repeats = Math.max(1, Math.round(circumference / (text.length * perChar)))
  const ring = text.repeat(repeats)

  return (
    <div
      data-slot="circular-text"
      className={cn("group/circle relative inline-grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size, ...style }}
      {...props}
    >
      <span className="sr-only">{text.replace(/[•·|/]+/g, " ").trim()}</span>
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${size} ${size}`}
        className={cn(
          "absolute inset-0 size-full motion-reduce:animate-none",
          duration > 0 && "animate-spin",
          pauseOnHover && "group-hover/circle:[animation-play-state:paused]",
        )}
        style={{ animationDuration: `${duration}s`, animationDirection: reverse ? "reverse" : "normal" }}
      >
        <defs>
          <path
            id={`${id}-circle`}
            d={`M ${size / 2} ${size / 2} m -${radius} 0 a ${radius} ${radius} 0 1 1 ${radius * 2} 0 a ${radius} ${radius} 0 1 1 -${radius * 2} 0`}
          />
        </defs>
        <text className="fill-current font-medium tracking-[0.18em] uppercase" style={{ fontSize }}>
          <textPath href={`#${id}-circle`} textLength={circumference - 2} lengthAdjust="spacingAndGlyphs">
            {ring}
          </textPath>
        </text>
      </svg>
      {children ? <div className="relative">{children}</div> : null}
    </div>
  )
}

export { CircularText }
