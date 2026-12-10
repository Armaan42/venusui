"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { handover, ZONE_LENGTH } from "@/registry/default/blocks/changeover/components/changeover-data"
import { accelerate, palette } from "@/registry/default/blocks/changeover/components/changeover-scene"

type Phase = "ready" | "running" | "done"

interface Run {
  /** When she went, in seconds after Start (or when the baton reached her, if she never went). */
  go: number
  /** When the baton changed hands, and how far into the zone. */
  pass: number
  at: number
  /** Seconds the baton took to cross the zone. */
  zoneTime: number
  standing: boolean
}

const { from, speed, top, tau, mark, reach } = handover
/** When Maya reaches the tape: the moment to go. */
export const MARK_TIME = (mark - from) / speed

/** Plays the changeover out for a given moment of going (null: she never went). */
export function simulate(go: number | null): Run {
  const dt = 0.001
  let start = go
  let pass = 0
  let at = 0
  for (let t = 0; t < 20; t += dt) {
    const incoming = from + speed * t
    const outgoing = start !== null && t >= start ? accelerate(top, tau, t - start) : 0
    if (incoming >= outgoing - reach) {
      pass = t
      at = outgoing
      break
    }
  }
  const standing = start === null || start >= pass
  if (standing) start = pass
  const baton = (t: number) => (t < pass ? from + speed * t : accelerate(top, tau, t - (start as number)))
  let enters = 0
  let leaves = 0
  for (let t = 0; t < 20 && !leaves; t += dt) {
    if (!enters && baton(t) >= 0) enters = t
    if (baton(t) >= ZONE_LENGTH) leaves = t
  }
  return { go: start as number, pass, at, zoneTime: leaves - enters, standing }
}

/** Where everyone is `t` seconds after Start. */
function positions(run: Run | null, t: number) {
  const passed = run !== null && t >= run.pass
  const incoming = passed ? from + speed * run.pass + speed * 1.2 * (1 - Math.exp(-(t - run.pass) / 1.2)) : from + speed * t
  const outgoing = run && t >= run.go ? accelerate(top, tau, t - run.go) : 0
  return { incoming, outgoing, baton: passed ? outgoing : incoming }
}

export function verdict(run: Run) {
  const where = `${run.at.toFixed(1)} m into the zone`
  const time = `the baton crossed it in ${run.zoneTime.toFixed(2)} seconds`
  if (run.standing) return `You didn't go. ${handover.incoming} ran into you standing still, and ${time}.`
  if (run.at > ZONE_LENGTH)
    return `Too early. ${handover.incoming} only reached you ${run.at.toFixed(1)} m in, past the end of the zone. In a race, that's a disqualification.`
  if (run.at > 25) return `A touch early: the pass came ${where}, close to the end. It counts, and ${time}.`
  if (run.at >= 13) return `Clean. The pass came ${where}, both of you near full speed, and ${time}.`
  if (run.at >= 5) return `A touch late: ${handover.incoming} was on your back by ${where}, and ${time}.`
  return `Late. ${handover.incoming} caught you ${where}, still getting going, and ${time}.`
}

/** Time a changeover: press Go as the incoming runner crosses the tape. */
export function ChangeoverTake({ id, className }: { id?: string; className?: string }) {
  const [phase, setPhase] = React.useState<Phase>("ready")
  const [message, setMessage] = React.useState("")
  const [run, setRun] = React.useState<Run | null>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const startRef = React.useRef(0)
  const goRef = React.useRef<number | null>(null)

  // Draws the lane; while running, every frame until the baton is well clear of the zone.
  React.useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    let frame = 0
    const paint = (t: number, current: Run | null, done: Run | null) => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      if (canvas.width !== Math.round(width * ratio)) canvas.width = Math.round(width * ratio)
      if (canvas.height !== Math.round(height * ratio)) canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, width, height)
      const X = (metres: number) => 16 + ((metres + 44) / 88) * (width - 32)
      const mid = height / 2
      const lane = Math.min(18, height / 5)
      ctx.lineCap = "round"
      // The lane, the zone, its line, and the tape.
      ctx.fillStyle = palette.ember
      ctx.globalAlpha = 0.18
      ctx.fillRect(X(0), mid - lane, X(ZONE_LENGTH) - X(0), lane * 2)
      ctx.globalAlpha = 1
      ctx.strokeStyle = palette.hairline
      ctx.lineWidth = 1
      for (const y of [mid - lane, mid + lane]) {
        ctx.beginPath()
        ctx.moveTo(X(-44), y)
        ctx.lineTo(X(44), y)
        ctx.stroke()
      }
      ctx.strokeStyle = palette.chalk
      ctx.globalAlpha = 0.35
      ctx.beginPath()
      ctx.moveTo(X(20), mid - lane)
      ctx.lineTo(X(20), mid + lane)
      ctx.stroke()
      ctx.globalAlpha = 1
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(X(mark), mid - lane)
      ctx.lineTo(X(mark), mid + lane)
      ctx.stroke()
      ctx.fillStyle = palette.muted
      ctx.font = `12px ${getComputedStyle(canvas).fontFamily}`
      ctx.textAlign = "center"
      ctx.fillText("tape", X(mark), mid + lane + 18)
      ctx.fillText("zone", X(0) + 2, mid + lane + 18)
      ctx.fillText("end", X(ZONE_LENGTH), mid + lane + 18)
      // Where the pass happened, once it's done.
      if (done) {
        ctx.strokeStyle = palette.ember
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(X(done.at), mid - lane - 10)
        ctx.lineTo(X(done.at), mid - lane - 2)
        ctx.stroke()
      }
      // The two runners and the baton.
      const now = positions(current, t)
      ctx.fillStyle = palette.chalk
      for (const metres of [now.incoming, now.outgoing]) {
        ctx.beginPath()
        ctx.arc(X(metres), mid, 7, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.strokeStyle = palette.ember
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(X(now.baton) + 4, mid - 9)
      ctx.lineTo(X(now.baton) + 14, mid - 9)
      ctx.stroke()
    }

    if (phase !== "running") {
      const still = () => paint(run ? run.pass + 2.5 : 0, run, run)
      still()
      const sizes = new ResizeObserver(still)
      sizes.observe(canvas)
      return () => sizes.disconnect()
    }
    const tick = () => {
      const t = (performance.now() - startRef.current) / 1000
      const current = simulate(goRef.current)
      // Until she presses Go, only the part of the run that has already happened is drawn.
      const live = goRef.current === null && t < current.pass ? null : current
      paint(t, live ?? { ...current, go: Infinity, pass: Infinity }, null)
      if (t > current.pass + 2.5) {
        setRun(current)
        setMessage(verdict(current))
        setPhase("done")
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [phase, run])

  const press = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (phase === "running") {
      const t = (event.timeStamp - startRef.current) / 1000
      // Too late to go once she's already been run into.
      if (goRef.current === null && t < simulate(null).pass) goRef.current = t
      return
    }
    startRef.current = event.timeStamp
    goRef.current = null
    setRun(null)
    setMessage(`${handover.incoming} is coming. Go as she crosses the tape.`)
    setPhase("running")
  }

  return (
    <section id={id} tabIndex={-1} aria-labelledby="take-title" className={cn("outline-none", className)}>
      <div className="mx-auto max-w-3xl px-6 py-24 text-center sm:py-32">
        <h2 id="take-title" className="text-4xl leading-tight font-normal tracking-tight text-balance sm:text-5xl">
          Now you take it
        </h2>
        <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-balance" style={{ color: palette.muted }}>
          You’re {handover.outgoing}. {handover.incoming} is coming in at full speed. Press Go as she crosses your tape, and don’t look
          back.
        </p>
        <canvas ref={canvasRef} aria-hidden="true" className="mt-10 h-36 w-full sm:h-40" />
        <button
          type="button"
          onClick={press}
          className="mt-6 inline-flex h-11 min-w-32 items-center justify-center rounded-md px-6 text-base font-medium outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          style={{
            backgroundColor: palette.chalk,
            color: palette.night,
            ["--tw-ring-color" as string]: palette.ember,
            ["--tw-ring-offset-color" as string]: palette.night,
          }}
        >
          {phase === "running" ? "Go" : phase === "done" ? "Run it again" : "Start"}
        </button>
        <p role="status" className="mx-auto mt-6 min-h-14 max-w-md text-base leading-relaxed text-balance">
          {message}
        </p>
      </div>
    </section>
  )
}
