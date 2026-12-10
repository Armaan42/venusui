"use client"

import * as React from "react"

import { ScrollStory, easeInOut, fitScene, span, type ScrollStoryFrame } from "@/registry/default/ui/scroll-story"

// A pour-over, scrubbed by scroll inside its own box. 18 g of coffee, 300 g of water.
const BEATS = [
  { from: 0.06, to: 0.3, text: "0:00. Bloom: 50 g of water over the grounds, then wait. The coffee puffs up as it lets go of gas." },
  { from: 0.3, to: 0.56, text: "0:40. Pour in slow circles up to 200 g, keeping off the paper." },
  { from: 0.56, to: 0.8, text: "1:30. Top up to 300 g and give the dripper one gentle swirl." },
  { from: 0.8, to: 1, text: "3:00. It's drained. 300 g of water in, about 260 g of coffee in the jug." },
]

function water(progress: number) {
  return 50 * span(progress, 0.08, 0.14) + 150 * span(progress, 0.32, 0.5) + 100 * span(progress, 0.58, 0.7)
}

function draw(ctx: CanvasRenderingContext2D, { progress, width, height, style }: ScrollStoryFrame) {
  const ink = style.getPropertyValue("--foreground") || "#111"
  const line = style.getPropertyValue("--border") || "#ddd"
  const accent = style.getPropertyValue("--primary") || "#333"
  const { scale, x, y } = fitScene({ x: 16, y: 16, width: width - 32, height: height * 0.62 - 16 }, 220, 220)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.lineWidth = 2.5
  ctx.lineJoin = "round"

  // Kettle stream while pouring.
  const pouring = [span(progress, 0.08, 0.14), span(progress, 0.32, 0.5), span(progress, 0.58, 0.7)].some((t) => t > 0 && t < 1)
  if (pouring) {
    ctx.strokeStyle = accent
    ctx.beginPath()
    ctx.moveTo(110 + Math.sin(progress * 90) * 14, 0)
    ctx.lineTo(110 + Math.sin(progress * 90) * 10, 46)
    ctx.stroke()
  }

  // Dripper, with the coffee bed rising in the bloom.
  ctx.strokeStyle = ink
  ctx.beginPath()
  ctx.moveTo(60, 40)
  ctx.lineTo(160, 40)
  ctx.lineTo(126, 104)
  ctx.lineTo(94, 104)
  ctx.closePath()
  ctx.stroke()
  const bloom = easeInOut(span(progress, 0.1, 0.24)) * (1 - span(progress, 0.75, 0.95))
  const inDripper = Math.max(0, water(progress) - 300 * span(progress, 0.2, 0.95) * 0.86)
  const bed = 22 + bloom * 8 + Math.min(inDripper / 300, 1) * 28
  ctx.fillStyle = ink
  ctx.globalAlpha = 0.85
  ctx.beginPath()
  const top = 104 - bed
  const half = 16 + ((104 - top) / 64) * 34
  ctx.moveTo(110 - half, top)
  ctx.quadraticCurveTo(110, top - bloom * 10, 110 + half, top)
  ctx.lineTo(126, 104)
  ctx.lineTo(94, 104)
  ctx.closePath()
  ctx.fill()
  ctx.globalAlpha = 1

  // Jug, filling as the coffee drains through.
  const drained = 260 * easeInOut(span(progress, 0.2, 0.95))
  ctx.strokeStyle = line
  ctx.strokeRect(70, 112, 80, 96)
  ctx.fillStyle = accent
  const level = (drained / 300) * 90
  ctx.fillRect(72, 206 - level, 76, level)
  ctx.strokeStyle = ink
  ctx.strokeRect(70, 112, 80, 96)
  ctx.restore()

  // Scale reading under the jug.
  ctx.fillStyle = ink
  ctx.font = `500 14px ${style.fontFamily}`
  ctx.textAlign = "center"
  ctx.fillText(`${Math.round(water(progress))} g`, width / 2, y + 230 * scale)
}

export default function ScrollStoryDemo() {
  const box = React.useRef<HTMLDivElement>(null)
  return (
    <div
      ref={box}
      tabIndex={0}
      aria-label="Pour-over story, scrolls inside"
      className="h-[26rem] w-full max-w-md overflow-y-auto rounded-xl border bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ScrollStory
        label="How a pour-over is made"
        container={box}
        length={5}
        draw={draw}
        stageClassName="text-foreground"
        beatsClassName="p-5 sm:p-5"
        intro={
          <div className="flex h-full flex-col items-center justify-end gap-1 p-5 pb-10 text-center">
            <p className="text-base font-semibold">A pour-over in three minutes</p>
            <p className="text-sm text-muted-foreground">Scroll this box to brew it.</p>
          </div>
        }
        beats={BEATS.map((beat) => ({
          from: beat.from,
          to: beat.to,
          content: <p className="rounded-lg border bg-background/95 p-3 text-sm leading-relaxed">{beat.text}</p>,
        }))}
      />
    </div>
  )
}
