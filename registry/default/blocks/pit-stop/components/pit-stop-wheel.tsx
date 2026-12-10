"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { wheels, yourCorner } from "@/registry/default/blocks/pit-stop/components/pit-stop-data"
import { paintPit, palette, type PitPlan } from "@/registry/default/blocks/pit-stop/components/pit-stop-scene"

type Phase = "ready" | "off" | "on" | "done"

/** One go, in seconds after Start. A press that is null hasn't happened (or didn't count). */
interface Go {
  stopsAt: number
  off: number | null
  on: number | null
  /** Seconds after Start the go ended, and whether the car got away. */
  end: number
  away: boolean
}

const { undo, swap, doUp, patience, corner } = yourCorner
/** How long the crew in the story took over the front left, from stop to hand up. */
export const STORY_CORNER = wheels["front left"].up

/** The drawing's plan for a go, in seconds after the car stops. */
function planFor(go: Go | null, stopsAt: number): PitPlan {
  const off = go?.off ?? null
  const on = go?.on ?? null
  const nutOff = off === null ? Infinity : off - stopsAt + undo
  const up = on === null ? Infinity : on - stopsAt + doUp
  return {
    wheels: {
      [corner]: {
        loosen: off === null ? [Infinity, Infinity] : [off - stopsAt, nutOff],
        off: nutOff,
        seated: nutOff + swap,
        tighten: on === null ? [Infinity, Infinity] : [on - stopsAt, up],
        up,
      },
    },
    jacksUp: 0.1,
    jacksDown: go?.away ? up + 0.1 : Infinity,
    green: Infinity,
    leaves: go?.away ? up + 0.35 : Infinity,
    fullCrew: false,
  }
}

/** When the new wheel is on the hub, in seconds after Start. */
const seatedAt = (off: number) => off + undo + swap

export function verdict(go: Go) {
  if (go.off === null && go.end < go.stopsAt) return "Too early. The car was still rolling when you went for the nut."
  if (go.off === null) return "The car sat there, and nobody touched the front left nut."
  if (go.on === null && go.end < seatedAt(go.off))
    return "Too soon. The new wheel wasn’t on the hub yet, so the nut went on crooked. The car can’t go."
  if (go.on === null) return "The new wheel sat on the hub with no nut on it. The car can’t go."
  const done = (go.on + doUp - go.stopsAt).toFixed(2)
  const reactions = `You were on the nut ${(go.off - go.stopsAt).toFixed(2)} s after the car stopped, and ${(go.on - seatedAt(go.off)).toFixed(2)} s after the new wheel went on.`
  const story = STORY_CORNER.toFixed(2)
  const took = Number(done)
  if (took <= STORY_CORNER + 0.05)
    return `Quick. Your corner was done in ${done} s, against ${story} s for the crew in the story. ${reactions}`
  if (took <= 2) return `Good. ${done} s for your corner, a few tenths behind the crew in the story (${story} s). ${reactions}`
  return `Slow. ${done} s for your corner, and the car waited on you. ${reactions}`
}

/** The front left corner, close up: the car's front half and your three crew. */
const VIEW = { x0: -5, x1: 7, y0: -3.1, y1: 1.5 }

/** Work the front left wheel: Gun off when the car stops, Gun on when the new wheel is on. */
export function PitStopWheel({ id, className }: { id?: string; className?: string }) {
  const [phase, setPhase] = React.useState<Phase>("ready")
  const [message, setMessage] = React.useState("")
  const [last, setLast] = React.useState<Go | null>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const startRef = React.useRef(0)
  const goRef = React.useRef<Go>({ stopsAt: 0, off: null, on: null, end: 0, away: false })
  const saidRef = React.useRef("")

  // Draws the corner; while a go is on, every frame, and once it's over until the car is gone.
  React.useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    let frame = 0
    const paint = (t: number, go: Go | null, stopsAt: number) => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      if (canvas.width !== Math.round(width * ratio)) canvas.width = Math.round(width * ratio)
      if (canvas.height !== Math.round(height * ratio)) canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, width, height)
      paintPit(ctx, { x: 0, y: 0, width, height }, VIEW, t - stopsAt, planFor(go, stopsAt))
    }
    const finish = (go: Go) => {
      goRef.current = go
      setLast(go)
      setMessage(verdict(go))
      setPhase("done")
    }

    if (phase === "done" || phase === "ready") {
      // Before a go the box is empty and the crew waits; after one, the last frame plays on until the car has gone.
      const go = phase === "done" ? last : null
      const stopsAt = go ? go.stopsAt : 3
      const until = go?.away && go.on !== null ? go.on + doUp + 1.4 : (go?.end ?? 0)
      const began = performance.now()
      const still = () => paint(until, go, stopsAt)
      const outro = () => {
        const t = Math.min(go ? go.end + (performance.now() - began) / 1000 : 0, until)
        paint(t, go, stopsAt)
        if (t < until) frame = requestAnimationFrame(outro)
      }
      frame = requestAnimationFrame(outro)
      const sizes = new ResizeObserver(still)
      sizes.observe(canvas)
      return () => {
        cancelAnimationFrame(frame)
        sizes.disconnect()
      }
    }

    const tick = () => {
      const t = (performance.now() - startRef.current) / 1000
      const go = goRef.current
      paint(t, go, go.stopsAt)
      const say = (text: string) => {
        if (saidRef.current === text) return
        saidRef.current = text
        setMessage(text)
      }
      if (go.off === null) {
        if (t >= go.stopsAt) say("Stopped. Gun off!")
        if (t > go.stopsAt + patience) return finish({ ...go, end: t })
      } else {
        if (t >= seatedAt(go.off)) say("New wheel’s on. Gun on!")
        if (go.on === null && t > seatedAt(go.off) + patience) return finish({ ...go, end: t })
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [phase, last])

  const press = (event: React.MouseEvent<HTMLButtonElement>) => {
    const t = (event.timeStamp - startRef.current) / 1000
    const go = goRef.current
    if (phase === "off") {
      if (t < go.stopsAt) {
        const early = { ...go, end: t }
        goRef.current = early
        setLast(early)
        setMessage(verdict(early))
        setPhase("done")
        return
      }
      goRef.current = { ...go, off: t }
      saidRef.current = "Nut’s off. The old wheel is coming away."
      setMessage(saidRef.current)
      setPhase("on")
      return
    }
    if (phase === "on" && go.off !== null) {
      const finished = t < seatedAt(go.off) ? { ...go, end: t } : { ...go, on: t, end: t, away: true }
      goRef.current = finished
      setLast(finished)
      setMessage(verdict(finished))
      setPhase("done")
      return
    }
    // Start: the car stops somewhere in a window you can't predict.
    const [soonest, latest] = yourCorner.stopsAfter
    startRef.current = event.timeStamp
    goRef.current = { stopsAt: soonest + Math.random() * (latest - soonest), off: null, on: null, end: 0, away: false }
    saidRef.current = "The car is coming. Gun off as soon as it stops."
    setMessage(saidRef.current)
    setPhase("off")
  }

  return (
    <section id={id} tabIndex={-1} aria-labelledby="corner-title" className={cn("outline-none", className)}>
      <div className="mx-auto max-w-3xl px-6 py-24 text-center sm:py-32">
        <h2 id="corner-title" className="text-4xl leading-tight font-medium tracking-tight text-balance sm:text-5xl">
          Now take a corner
        </h2>
        <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-balance" style={{ color: palette.muted }}>
          You’re the front left gunner. Press Gun off the moment the car stops, then Gun on the moment the new wheel is on.
        </p>
        <canvas ref={canvasRef} aria-hidden="true" className="mt-10 h-48 w-full sm:h-56" />
        <button
          type="button"
          onClick={press}
          className="mt-6 inline-flex h-11 min-w-32 items-center justify-center rounded-md px-6 text-base font-medium outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          style={{
            backgroundColor: palette.paint,
            color: palette.asphalt,
            ["--tw-ring-color" as string]: palette.go,
            ["--tw-ring-offset-color" as string]: palette.asphalt,
          }}
        >
          {phase === "off" ? "Gun off" : phase === "on" ? "Gun on" : phase === "done" ? "Again" : "Start"}
        </button>
        <p role="status" className="mx-auto mt-6 min-h-14 max-w-md text-base leading-relaxed text-balance">
          {message}
        </p>
      </div>
    </section>
  )
}
