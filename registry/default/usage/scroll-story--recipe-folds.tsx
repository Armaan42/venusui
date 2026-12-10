"use client"

import * as React from "react"

import { ScrollStory, easeInOut, span, type ScrollStoryFrame } from "@/registry/default/ui/scroll-story"

export const meta = {
  title: "Recipe step",
  description: "A short scroll story inside a recipe page, showing the four folds of a sourdough in a box the reader scrolls.",
}

// The bakery and the recipe are made up.
const FOLDS = ["Far side up and over", "Near side up and over", "Left side over", "Right side over"]

function draw(ctx: CanvasRenderingContext2D, { progress, width, height, style }: ScrollStoryFrame) {
  const ink = style.getPropertyValue("--foreground") || "#111"
  const accent = style.getPropertyValue("--primary") || "#333"
  const cx = width / 2
  const cy = height * 0.36
  const unit = Math.min(width, height) / 7
  // The dough is a square that one side stretches out of, then folds back over.
  const step = Math.min(3, Math.floor(span(progress, 0.08, 0.92) * 4))
  const local = span(progress, 0.08 + step * 0.21, 0.08 + (step + 1) * 0.21)
  const stretch = easeInOut(span(local, 0, 0.5)) * (1 - easeInOut(span(local, 0.5, 1)))
  const dir = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ][step]
  const tight = 1 - 0.12 * (step + easeInOut(span(local, 0.5, 1)))
  const half = unit * 1.4 * tight
  ctx.fillStyle = accent
  ctx.globalAlpha = 0.18
  ctx.beginPath()
  ctx.roundRect(
    cx - half + Math.min(0, dir[0]) * stretch * unit * 1.6,
    cy - half + Math.min(0, dir[1]) * stretch * unit * 1.6,
    half * 2 + Math.abs(dir[0]) * stretch * unit * 1.6,
    half * 2 + Math.abs(dir[1]) * stretch * unit * 1.6,
    half * 0.6,
  )
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.strokeStyle = ink
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fillStyle = ink
  ctx.font = `500 13px ${style.fontFamily}`
  ctx.textAlign = "center"
  ctx.fillText(`Fold ${step + 1} of 4`, cx, cy + unit * 2.6)
}

export default function RecipeFolds() {
  const box = React.useRef<HTMLDivElement>(null)
  return (
    <article className="mx-auto max-w-2xl px-6 py-12">
      <p className="text-sm text-muted-foreground">Brindle Bakehouse · Country loaf</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">Step 4: four folds, thirty minutes apart</h1>
      <p className="mt-3 leading-relaxed text-muted-foreground">
        Wet your hand first. Each fold builds strength without kneading; by the fourth the dough holds its shape in the bowl.
      </p>
      <div
        ref={box}
        tabIndex={0}
        aria-label="The four folds, scrolls inside"
        className="mt-6 h-80 overflow-y-auto rounded-xl border bg-card outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ScrollStory
          label="The four folds"
          container={box}
          length={4}
          draw={draw}
          beatsClassName="p-4 sm:p-4"
          beats={FOLDS.map((fold, index) => ({
            from: index === 0 ? 0 : 0.08 + index * 0.21,
            to: index === 3 ? 1 : 0.08 + (index + 1) * 0.21,
            content: (
              <p className="text-center text-sm font-medium">
                {index + 1}. {fold}
              </p>
            ),
          }))}
        />
      </div>
      <p className="mt-6 leading-relaxed">Cover the bowl after the last fold and leave it at room temperature for three to four hours.</p>
    </article>
  )
}
