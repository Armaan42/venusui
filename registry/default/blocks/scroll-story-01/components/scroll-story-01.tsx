"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { ScrollStory, easeInOut, fitScene, span, type ScrollStoryFrame } from "@/registry/default/ui/scroll-story"

// Fernmouth, its buses and everyone on the N7 are made up.
const STOPS = [
  {
    name: "Harbour Street",
    x: 70,
    y: 470,
    minute: 12,
    note: "Two nurses off the late shift and a man with a cello case. Dee, driving, holds the doors for a runner.",
  },
  {
    name: "Fish Market",
    x: 220,
    y: 400,
    minute: 16,
    note: "Nobody gets on. The market lights are already on; the first van comes in at three.",
  },
  { name: "Old Mill Bridge", x: 370, y: 430, minute: 20, note: "A student asks if this goes to Hillcrest. It does, the long way round." },
  { name: "St Anne's Hospital", x: 490, y: 300, minute: 25, note: "The nurses get off and two porters going home take their seats." },
  { name: "Corn Exchange", x: 640, y: 250, minute: 31, note: "The busiest stop after midnight: eleven on, still talking about the gig." },
  { name: "Rookery Lane", x: 780, y: 300, minute: 37, note: "The cello gets off. He rings the bell twice, just to be sure." },
  { name: "Hillcrest", x: 930, y: 130, minute: 43, note: "Last stop. Dee has nine minutes before the 00:52 back down to the harbour." },
]

const START = 0.05
const END = 0.95
const LEG = (END - START) / (STOPS.length - 1)
// Each leg is 70% driving and 30% waiting at the stop.
const arrivalAt = (stop: number) => (stop === 0 ? START : START + LEG * (stop - 1) + LEG * 0.7)
const departAt = (stop: number) => START + LEG * stop

const time = (minute: number) => `00:${String(Math.floor(minute)).padStart(2, "0")}`

/** Where the bus is: the leg it's on, how far along (0 to 1), and the minute on the clock. */
function busAt(progress: number) {
  for (let leg = 0; leg < STOPS.length - 1; leg++) {
    if (progress < arrivalAt(leg + 1)) {
      const t = easeInOut(span(progress, departAt(leg), arrivalAt(leg + 1)))
      const minute = STOPS[leg].minute + (STOPS[leg + 1].minute - STOPS[leg].minute) * t
      return { leg, t, minute }
    }
  }
  return { leg: STOPS.length - 2, t: 1, minute: STOPS[STOPS.length - 1].minute }
}

function draw(ctx: CanvasRenderingContext2D, { progress, width, height, style }: ScrollStoryFrame) {
  const ink = style.getPropertyValue("--foreground") || "#111"
  const muted = style.getPropertyValue("--muted-foreground") || "#666"
  const line = style.getPropertyValue("--border") || "#ddd"
  const paper = style.getPropertyValue("--background") || "#fff"
  const accent = style.getPropertyValue("--primary") || "#333"
  const wide = width >= 768
  const box = wide
    ? { x: width * 0.36, y: 72, width: width * 0.64 - 40, height: height - 144 }
    : { x: 20, y: 72, width: width - 40, height: height * 0.62 - 72 }
  const fit = fitScene(box, 1000, 560)
  const at = (stop: (typeof STOPS)[number]) => ({ x: fit.x + stop.x * fit.scale, y: fit.y + stop.y * fit.scale })
  const bus = busAt(progress)
  const from = at(STOPS[bus.leg])
  const to = at(STOPS[bus.leg + 1])
  const here = { x: from.x + (to.x - from.x) * bus.t, y: from.y + (to.y - from.y) * bus.t }

  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  // The whole route, then the part already driven.
  ctx.strokeStyle = line
  ctx.lineWidth = 6
  ctx.beginPath()
  STOPS.forEach((stop, index) => (index ? ctx.lineTo(at(stop).x, at(stop).y) : ctx.moveTo(at(stop).x, at(stop).y)))
  ctx.stroke()
  ctx.strokeStyle = ink
  ctx.beginPath()
  for (let index = 0; index <= bus.leg; index++) {
    const point = at(STOPS[index])
    if (index) ctx.lineTo(point.x, point.y)
    else ctx.moveTo(point.x, point.y)
  }
  ctx.lineTo(here.x, here.y)
  ctx.stroke()

  // Stops: filled once the bus has reached them, the current one's name in full colour.
  const reached = STOPS.findLastIndex((_, index) => progress >= arrivalAt(index))
  const fontSize = wide ? 13 : 11
  STOPS.forEach((stop, index) => {
    const point = at(stop)
    ctx.beginPath()
    ctx.arc(point.x, point.y, wide ? 8 : 6, 0, Math.PI * 2)
    ctx.fillStyle = index <= reached ? ink : paper
    ctx.fill()
    ctx.lineWidth = 2.5
    ctx.strokeStyle = ink
    ctx.stroke()
    if (!wide && index !== reached && index !== 0 && index !== STOPS.length - 1) return
    ctx.fillStyle = index === reached ? ink : muted
    ctx.font = `${index === reached ? 600 : 400} ${fontSize}px ${style.fontFamily}`
    ctx.textAlign = index === STOPS.length - 1 ? "right" : index === 0 ? "left" : "center"
    const below = index % 2 === 0
    ctx.fillText(stop.name, point.x, point.y + (below ? fontSize + 14 : -16))
  })

  // The bus, turned to face along the road.
  ctx.save()
  ctx.translate(here.x, here.y)
  ctx.rotate(Math.atan2(to.y - from.y, to.x - from.x))
  const size = wide ? 1 : 0.75
  ctx.fillStyle = accent
  ctx.beginPath()
  ctx.roundRect(-22 * size, -10 * size, 44 * size, 20 * size, 5 * size)
  ctx.fill()
  ctx.fillStyle = paper
  for (const offset of [-12, -2, 8]) ctx.fillRect(offset * size, -5 * size, 6 * size, 10 * size)
  ctx.restore()

  // The clock.
  ctx.fillStyle = ink
  ctx.textAlign = "left"
  ctx.font = `600 ${wide ? 28 : 20}px ${style.fontFamily}`
  ctx.fillText(time(bus.minute), wide ? box.x : 20, wide ? 64 : 44)
}

const BEATS = STOPS.map((stop, index) => ({
  from: index === 0 ? 0.04 : arrivalAt(index) - 0.01,
  to: index === STOPS.length - 1 ? 1 : arrivalAt(index + 1) - 0.01,
  content: (
    <div className="max-w-sm rounded-lg border bg-background/95 p-4 shadow-sm">
      <p className="text-sm font-semibold">
        {stop.name}, {time(stop.minute)}
      </p>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{stop.note}</p>
    </div>
  ),
}))

export function ScrollStory01() {
  const [stop, setStop] = React.useState<number | null>(null)
  const chosen = stop === null ? null : STOPS[stop]

  return (
    <div className="bg-background text-foreground">
      <ScrollStory
        label="The N7 night bus, from Harbour Street to Hillcrest"
        length={7}
        draw={draw}
        skipTo="n7-stops"
        beatsClassName="md:inset-y-0 md:right-auto md:w-[36%] md:content-center md:pl-10"
        intro={
          <div className="flex h-full flex-col justify-end p-6 pb-16 sm:p-10 sm:pb-20 md:w-[36%] md:justify-center">
            <p className="text-sm font-medium text-muted-foreground">Fernmouth Buses</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">The N7, after midnight</h2>
            <p className="mt-3 max-w-sm text-base leading-relaxed text-muted-foreground">
              Harbour Street to Hillcrest: seven stops, thirty-one minutes and one driver. Scroll to ride along.
            </p>
          </div>
        }
        beats={BEATS}
      />

      <section id="n7-stops" tabIndex={-1} aria-labelledby="n7-stops-title" className="mx-auto max-w-2xl px-6 py-20 outline-none sm:py-28">
        <h2 id="n7-stops-title" className="text-2xl font-semibold tracking-tight">
          Where are you getting off?
        </h2>
        <p className="mt-2 text-muted-foreground">The N7 leaves Harbour Street at 12 and 42 minutes past, from midnight to five.</p>
        <div role="group" aria-label="Stops" className="mt-6 flex flex-wrap gap-2">
          {STOPS.slice(1).map((item, index) => (
            <button
              key={item.name}
              type="button"
              aria-pressed={stop === index + 1}
              onClick={() => setStop(index + 1)}
              className={cn(
                "h-9 rounded-md border px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                stop === index + 1 ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
              )}
            >
              {item.name}
            </button>
          ))}
        </div>
        <p role="status" className="mt-6 min-h-12 text-base leading-relaxed">
          {chosen
            ? `${chosen.name}: you'd be off at ${time(chosen.minute)}, ${chosen.minute - 12} minutes after Harbour Street. Ring the bell as you pass ${STOPS[(stop ?? 1) - 1].name}.`
            : null}
        </p>
      </section>
    </div>
  )
}
