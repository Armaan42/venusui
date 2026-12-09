"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import { checkpoint, consoleDemo, dispatch, recording } from "./apsis-data"
import { useOnScreen, useReducedMotion } from "./apsis-motion"
import { Icon, label } from "./apsis-ui"

const mono = "font-[family-name:var(--font-apsis-mono,ui-monospace)]"
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/* -------------------------------------------------------------------------- */
/* Console: ask the crew, watch Apsis hand out the work                         */
/* -------------------------------------------------------------------------- */

type Line = { agent: string; text: string }

export function ConsoleDemo() {
  const ref = React.useRef<HTMLDivElement>(null)
  const on = useOnScreen(ref, "-10% 0px")
  const reduce = useReducedMotion()
  const [pick, setPick] = React.useState(0)
  const [ask, setAsk] = React.useState("")
  const [lines, setLines] = React.useState<Line[]>([])
  const [done, setDone] = React.useState("")
  const [draft, setDraft] = React.useState("")
  const [touched, setTouched] = React.useState(false)
  const run = React.useRef(0)
  const played = React.useRef(false)

  const play = React.useCallback(
    async (index: number, question?: string) => {
      const id = ++run.current
      const convo = consoleDemo.conversations[index]
      const text = question ?? convo.ask
      setPick(index)
      setLines([])
      setDone("")
      if (reduce) {
        setAsk(text)
        setLines(convo.plan)
        setDone(convo.done)
        return
      }
      setAsk("")
      for (let i = 1; i <= text.length; i++) {
        if (run.current !== id) return
        setAsk(text.slice(0, i))
        await wait(22)
      }
      await wait(450)
      for (const line of convo.plan) {
        if (run.current !== id) return
        setLines((all) => [...all, line])
        await wait(520)
      }
      if (run.current === id) setDone(convo.done)
    },
    [reduce],
  )

  React.useEffect(() => {
    if (on && !played.current) {
      played.current = true
      void play(0)
    }
  }, [on, play])
  React.useEffect(
    () => () => {
      run.current++
    },
    [],
  )

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const question = draft.trim()
    if (!question) return
    setTouched(true)
    // Pick the example closest to the question, or the next one along.
    const words = question.toLowerCase()
    const match = consoleDemo.conversations.findIndex((c) =>
      c.ask
        .toLowerCase()
        .split(" ")
        .some((w) => w.length > 4 && words.includes(w)),
    )
    setDraft("")
    void play(match >= 0 ? match : (pick + 1) % consoleDemo.conversations.length, question)
  }

  return (
    <div ref={ref} className="overflow-hidden rounded-xl border border-[#f3f1ec]/12 bg-[#151311] shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
      <div role="group" aria-label="Examples" className="flex gap-1 overflow-x-auto border-b border-[#f3f1ec]/10 p-2">
        {consoleDemo.conversations.map((convo, i) => (
          <button
            key={convo.ask}
            type="button"
            aria-pressed={pick === i}
            onClick={() => {
              setTouched(true)
              void play(i)
            }}
            className="h-8 shrink-0 rounded-md px-3 text-[13px] font-medium text-[#a39d95] transition-colors hover:text-[#f3f1ec] focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:outline-none aria-pressed:bg-[#f3f1ec]/10 aria-pressed:text-[#f3f1ec]"
          >
            {["Refunds", "Slow checkout", "Release notes"][i]}
          </button>
        ))}
      </div>
      <div role="log" aria-live={touched ? "polite" : "off"} className="min-h-[300px] px-5 pt-5 pb-3">
        <p className={cn(label, "text-[11px] text-[#8d877f]")}>You</p>
        <p className="mt-1.5 min-h-[28px] text-[17px] font-medium tracking-[-0.01em]">
          {ask}
          {ask && !lines.length && !reduce ? (
            <span aria-hidden className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[3px] bg-[#9fd0ff] motion-safe:animate-pulse" />
          ) : null}
        </p>
        <p className={cn(label, "mt-6 text-[11px] text-[#8d877f]")}>Apsis</p>
        <ol className="mt-2 grid gap-2">
          {lines.map((line, i) => (
            <li key={i} className="flex items-start gap-3 text-[14px] text-[#d6d1c9] motion-safe:animate-[apsis-rise_0.35s_ease-out]">
              <span
                className={cn(
                  mono,
                  "mt-px w-[74px] shrink-0 rounded border px-1.5 py-0.5 text-center text-[11px]",
                  line.agent === "You" ? "border-[#9fd0ff]/40 text-[#9fd0ff]" : "border-[#f3f1ec]/15 text-[#c9c4bc]",
                )}
              >
                {line.agent}
              </span>
              {line.text}
            </li>
          ))}
        </ol>
        {done ? (
          <p className="mt-4 flex items-start gap-2 text-[14px] text-[#5be49b] motion-safe:animate-[apsis-rise_0.35s_ease-out]">
            <Icon name="check" className="mt-0.5 size-4" />
            {done}
          </p>
        ) : null}
      </div>
      <form
        onSubmit={submit}
        className="m-3 flex items-center gap-2 rounded-lg border border-[#f3f1ec]/12 bg-[#0d0c0b] p-1.5 pl-3 focus-within:border-[#9fd0ff]/60"
      >
        <label htmlFor="apsis-ask" className="sr-only">
          Ask the crew
        </label>
        <input
          id="apsis-ask"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={consoleDemo.placeholder}
          autoComplete="off"
          className="h-8 min-w-0 flex-1 bg-transparent text-sm text-[#f3f1ec] placeholder:text-[#8d877f] focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Send"
          className="grid size-8 place-items-center rounded-md bg-[#f3f1ec]/10 text-[#f3f1ec] transition-colors hover:bg-[#f3f1ec]/20 focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:outline-none"
        >
          <Icon name="send" className="size-4" />
        </button>
      </form>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Dispatch: work flows from its source, through Apsis, to an agent              */
/* -------------------------------------------------------------------------- */

// Positions on a 560 by 380 map.
const W = 560
const H = 380
const sourceY = [64, 148, 232, 316]
const agentY = [48, 118, 190, 262, 332]
const CORE = { x: 280, y: 190 }

const inPath = (i: number) => `M 112 ${sourceY[i]} C 190 ${sourceY[i]}, 200 ${CORE.y}, ${CORE.x - 26} ${CORE.y}`
const outPath = (i: number) => `M ${CORE.x + 26} ${CORE.y} C 360 ${CORE.y}, 370 ${agentY[i]}, 428 ${agentY[i]}`

export function DispatchDemo() {
  const ref = React.useRef<HTMLDivElement>(null)
  const on = useOnScreen(ref, "-10% 0px")
  const reduce = useReducedMotion()
  const [loads, setLoads] = React.useState(() => dispatch.agents.map((_, i) => [22, 46, 30, 14, 38][i] ?? 20))
  const [count, setCount] = React.useState(dispatch.routedToday)
  const [last, setLast] = React.useState<{ task: string; source: number; agent: number } | null>(null)
  const [touched, setTouched] = React.useState(false)
  const packet = React.useRef<SVGCircleElement>(null)
  const inRefs = React.useRef<(SVGPathElement | null)[]>([])
  const outRefs = React.useRef<(SVGPathElement | null)[]>([])
  const turn = React.useRef(dispatch.sources.map(() => 0))
  const busy = React.useRef(false)
  const lastClick = React.useRef(0)
  const loadsRef = React.useRef(loads)
  React.useEffect(() => {
    loadsRef.current = loads
  })

  const send = React.useCallback(
    async (source: number) => {
      if (busy.current) return
      busy.current = true
      const src = dispatch.sources[source]
      const task = src.tasks[turn.current[source]++ % src.tasks.length]
      // The least busy agent that can take this kind of work.
      const options = dispatch.agents.map((agent, i) => ({ agent, i })).filter(({ agent }) => agent.takes.includes(src.id))
      const agent = options.reduce((best, option) => (loadsRef.current[option.i] < loadsRef.current[best.i] ? option : best)).i
      setLast({ task, source, agent: -1 })
      const travel = async (path: SVGPathElement | null | undefined) => {
        const dot = packet.current
        if (!path || !dot) return
        const length = path.getTotalLength()
        if (reduce) return
        dot.style.opacity = "1"
        const begin = performance.now()
        await new Promise<void>((resolve) => {
          const step = (now: number) => {
            const t = Math.min(1, (now - begin) / 650)
            const point = path.getPointAtLength(length * (1 - Math.pow(1 - t, 2)))
            dot.setAttribute("cx", String(point.x))
            dot.setAttribute("cy", String(point.y))
            if (t < 1) requestAnimationFrame(step)
            else resolve()
          }
          requestAnimationFrame(step)
        })
      }
      await travel(inRefs.current[source])
      setLast({ task, source, agent })
      await travel(outRefs.current[agent])
      if (packet.current) packet.current.style.opacity = "0"
      setLoads((all) => all.map((load, i) => (i === agent ? Math.min(92, load + 18) : load)))
      setCount((c) => c + 1)
      busy.current = false
    },
    [reduce],
  )

  // Agents work through their queues.
  React.useEffect(() => {
    if (!on) return
    const id = window.setInterval(() => setLoads((all) => all.map((load) => Math.max(8, load - 3))), 700)
    return () => window.clearInterval(id)
  }, [on])
  // When nobody is clicking, work keeps arriving on its own.
  React.useEffect(() => {
    if (!on || reduce) return
    let n = 0
    const id = window.setInterval(() => {
      if (performance.now() - lastClick.current < 6000) return
      void send([0, 1, 3, 2, 0, 3][n++ % 6])
    }, 2600)
    return () => window.clearInterval(id)
  }, [on, reduce, send])

  const pct = (value: number, of: number) => `${(value / of) * 100}%`
  return (
    <div ref={ref}>
      <p className={cn(mono, "flex items-center gap-2 text-[12px] text-[#c9c4bc]")}>
        <span aria-hidden className="size-1.5 rounded-full bg-[#9fd0ff] shadow-[0_0_10px_#9fd0ff]" />
        <span className="tabular-nums">{count.toLocaleString("en-US")}</span> DISPATCHED TODAY
      </p>
      <div className="relative mt-4 aspect-[560/380] w-full">
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden className="absolute inset-0 size-full overflow-visible">
          <defs>
            <pattern id="apsis-dots" width="16" height="16" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="0.8" fill="rgba(243,241,236,0.07)" />
            </pattern>
          </defs>
          <rect width={W} height={H} fill="url(#apsis-dots)" />
          {dispatch.sources.map((_, i) => (
            <path
              key={`in${i}`}
              ref={(node) => {
                inRefs.current[i] = node
              }}
              d={inPath(i)}
              fill="none"
              stroke={last?.source === i ? "rgba(159,208,255,0.8)" : "rgba(243,241,236,0.14)"}
              strokeWidth="1.2"
              className="transition-[stroke] duration-500"
            />
          ))}
          {dispatch.agents.map((_, i) => (
            <path
              key={`out${i}`}
              ref={(node) => {
                outRefs.current[i] = node
              }}
              d={outPath(i)}
              fill="none"
              stroke={last?.agent === i ? "#5be49b" : "rgba(243,241,236,0.14)"}
              strokeWidth="1.2"
              className="transition-[stroke] duration-500"
            />
          ))}
          <circle ref={packet} r="4" cx={-10} cy={-10} fill="#f3f1ec" style={{ opacity: 0, filter: "drop-shadow(0 0 6px #9fd0ff)" }} />
        </svg>
        {/* The core: a small black hole drawn in CSS. */}
        <div aria-hidden className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: pct(CORE.x, W), top: pct(CORE.y, H) }}>
          <div className="relative grid size-[70px] place-items-center">
            <div className="absolute h-[22px] w-[110px] rounded-[50%] bg-[radial-gradient(closest-side,transparent_38%,#e9f2ff_46%,#7aa7e8_64%,transparent_100%)] opacity-80 blur-[1px] motion-safe:animate-pulse" />
            <div className="relative size-[38px] rounded-full bg-black shadow-[0_0_0_1.5px_#e9f2ff,0_0_18px_4px_rgba(159,208,255,0.45)]" />
            <div className="absolute top-1/2 h-[11px] w-[110px] rounded-b-[50%] bg-[radial-gradient(closest-side_at_50%_0%,transparent_32%,#e9f2ff_42%,#7aa7e8_62%,transparent_100%)] opacity-90" />
          </div>
          <p className={cn(mono, "mt-1 text-center text-[11px] text-[#8d877f]")}>APSIS</p>
        </div>
        {dispatch.sources.map((source, i) => (
          <button
            key={source.id}
            type="button"
            onClick={() => {
              lastClick.current = performance.now()
              setTouched(true)
              void send(i)
            }}
            aria-label={`Send a task from ${source.label}`}
            className={cn(
              mono,
              "absolute flex h-8 -translate-y-1/2 items-center gap-2 rounded-md border bg-[#151311] px-2.5 text-[12px] transition-colors focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:outline-none",
              last?.source === i ? "border-[#9fd0ff]/60 text-[#f3f1ec]" : "border-[#f3f1ec]/14 text-[#c9c4bc] hover:border-[#f3f1ec]/35",
            )}
            style={{ left: 0, top: pct(sourceY[i], H), width: pct(112, W) }}
          >
            <span aria-hidden className={cn("size-1.5 rounded-full", last?.source === i ? "bg-[#9fd0ff]" : "bg-[#8d877f]")} />
            {source.label}
          </button>
        ))}
        {dispatch.agents.map((agent, i) => (
          <div
            key={agent.id}
            className={cn(
              "absolute -translate-y-1/2 rounded-md border bg-[#151311] px-2.5 py-1.5 transition-colors",
              last?.agent === i ? "border-[#5be49b]/60" : "border-[#f3f1ec]/14",
            )}
            style={{ left: pct(428, W), top: pct(agentY[i], H), width: pct(132, W) }}
          >
            <p className="text-[12px] font-medium">{agent.label}</p>
            <div
              role="meter"
              aria-label={`${agent.label} load`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(loads[i])}
              className="mt-1 h-1 overflow-hidden rounded-full bg-[#f3f1ec]/10"
            >
              <div className="h-full rounded-full bg-[#f3f1ec]/70 transition-[width] duration-500" style={{ width: `${loads[i]}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className={cn(mono, "mt-4 flex items-center justify-between gap-4 text-[12px]")}>
        <p role="status" aria-live={touched ? "polite" : "off"} className="min-w-0 truncate text-[#f3f1ec]">
          {last ? (
            <>
              “{last.task}” <span className="text-[#8d877f]">→</span>{" "}
              {last.agent >= 0 ? dispatch.agents[last.agent].label : "scoring agents…"}
            </>
          ) : (
            "waiting for the next task"
          )}
        </p>
        <p className="shrink-0 text-[#8d877f] max-sm:hidden">click a source to send work</p>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Checkpoint: safe calls go through, the risky one waits for a person          */
/* -------------------------------------------------------------------------- */

type Verdict = "waiting" | "approved" | "declined"

export function CheckpointDemo() {
  const ref = React.useRef<HTMLDivElement>(null)
  const on = useOnScreen(ref, "-10% 0px")
  const reduce = useReducedMotion()
  const [ticked, setTicked] = React.useState(0)
  const [seconds, setSeconds] = React.useState(0)
  const [verdict, setVerdict] = React.useState<Verdict>("waiting")
  const [hold, setHold] = React.useState(0)
  const [round, setRound] = React.useState(0)
  const holding = React.useRef<number | null>(null)

  // The safe calls tick through one by one, then the clock starts on the risky one.
  React.useEffect(() => {
    if (!on) return
    if (reduce) {
      const id = requestAnimationFrame(() => setTicked(checkpoint.calls.length))
      return () => cancelAnimationFrame(id)
    }
    const id = window.setInterval(() => setTicked((n) => Math.min(checkpoint.calls.length, n + 1)), 650)
    return () => window.clearInterval(id)
  }, [on, reduce, round])
  const asking = ticked >= checkpoint.calls.length && verdict === "waiting"
  React.useEffect(() => {
    if (!asking || !on) return
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(id)
  }, [asking, on])

  const start = () => {
    if (!asking || holding.current !== null) return
    const begin = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - begin) / 1100)
      setHold(t)
      if (t < 1) holding.current = requestAnimationFrame(step)
      else {
        holding.current = null
        setVerdict("approved")
      }
    }
    holding.current = requestAnimationFrame(step)
  }
  const stop = () => {
    if (holding.current !== null) cancelAnimationFrame(holding.current)
    holding.current = null
    setHold((h) => (h < 1 ? 0 : h))
  }
  const again = () => {
    setTicked(0)
    setSeconds(0)
    setVerdict("waiting")
    setHold(0)
    setRound((r) => r + 1)
  }
  const clock = `00:${String(seconds).padStart(2, "0")}`

  return (
    <div ref={ref} className={cn(mono, "mx-auto w-full max-w-[470px] text-[13px]")}>
      <ul>
        {checkpoint.calls.map((call, i) => (
          <li key={call.tool} className="flex items-center gap-3 border-b border-[#f3f1ec]/8 py-2.5">
            {i < ticked ? (
              <Icon name="check" className="size-3.5 text-[#5be49b]" />
            ) : (
              <span aria-hidden className="grid size-3.5 place-items-center">
                <span className="size-2 rounded-full border border-[#8d877f]" />
              </span>
            )}
            <span className={cn("transition-colors duration-300", i < ticked ? "text-[#f3f1ec]" : "text-[#8d877f]")}>{call.tool}</span>
            <span className="text-[#8d877f]">· {call.agent}</span>
            <span className="ml-auto text-[#8d877f]">auto</span>
          </li>
        ))}
      </ul>
      <p className="my-4 flex items-center gap-3 text-[11px] tracking-[0.12em] text-[#a39d95]">
        <span aria-hidden className="h-px flex-1 border-t border-dashed border-[#f3f1ec]/20" />
        NEEDS A PERSON
        <span aria-hidden className="h-px flex-1 border-t border-dashed border-[#f3f1ec]/20" />
      </p>
      <div
        className={cn(
          "rounded-xl border bg-[#151311] p-4 font-[family-name:var(--font-apsis,inherit)] transition-colors duration-300",
          verdict === "approved" ? "border-[#5be49b]/50" : verdict === "declined" ? "border-[#f3f1ec]/10" : "border-[#f3f1ec]/16",
        )}
      >
        <div className="flex items-start gap-3">
          <span className={cn(mono, "grid size-8 shrink-0 place-items-center rounded-md border border-[#f3f1ec]/16 text-[11px]")}>
            {checkpoint.request.initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-[#a39d95]">{checkpoint.request.wants}</p>
            <p className="text-[15px] font-medium">{checkpoint.request.action}</p>
          </div>
          <span className={cn(mono, "flex items-center gap-1.5 text-[12px] tabular-nums")}>
            <span aria-hidden className={cn("size-1.5 rounded-full", asking ? "bg-[#5be49b] motion-safe:animate-pulse" : "bg-[#8d877f]")} />
            {clock}
          </span>
        </div>
        <div className={cn(mono, "mt-3 rounded-lg border border-[#f3f1ec]/10 bg-[#0d0c0b] px-3 py-2.5 text-[12px] leading-relaxed")}>
          {checkpoint.request.diff.map((line) => (
            <p key={line.text} className={line.sign === "+" ? "text-[#f3f1ec]" : "text-[#8d877f] line-through"}>
              {line.sign} {line.text}
            </p>
          ))}
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-[#c9c4bc]">{checkpoint.request.reason}</p>
        <p className={cn(mono, "mt-3 inline-block rounded border border-[#f3f1ec]/12 px-2 py-1 text-[11px] text-[#a39d95]")}>
          {checkpoint.request.rule}
        </p>
        <div className="mt-4">
          {verdict === "waiting" ? (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!asking}
                onPointerDown={start}
                onPointerUp={stop}
                onPointerLeave={stop}
                onPointerCancel={stop}
                onKeyDown={(event) => {
                  if ((event.key === " " || event.key === "Enter") && !event.repeat) {
                    event.preventDefault()
                    start()
                  }
                }}
                onKeyUp={(event) => {
                  if (event.key === " " || event.key === "Enter") stop()
                }}
                onContextMenu={(event) => event.preventDefault()}
                aria-describedby="apsis-hold-hint"
                className="relative h-10 flex-1 touch-none overflow-hidden rounded-lg bg-[#f3f1ec] text-sm font-medium text-[#0d0c0b] select-none focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#151311] focus-visible:outline-none disabled:opacity-50"
              >
                <span aria-hidden className="absolute inset-y-0 left-0 bg-[#5be49b]" style={{ width: `${hold * 100}%` }} />
                <span className="relative">Hold to approve</span>
              </button>
              <span id="apsis-hold-hint" className="sr-only">
                Press and hold for about a second.
              </span>
              <button
                type="button"
                disabled={!asking}
                onClick={() => {
                  setVerdict("declined")
                }}
                className="h-10 rounded-lg border border-[#f3f1ec]/16 px-4 text-sm font-medium hover:border-[#f3f1ec]/40 focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:outline-none disabled:opacity-50"
              >
                Decline
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <p role="status" className={cn("text-[13px]", verdict === "approved" ? "text-[#5be49b]" : "text-[#c9c4bc]")}>
                {verdict === "approved"
                  ? `Approved by you after 00:${String(seconds).padStart(2, "0")}. The run carries on.`
                  : "Declined. Ops keeps the current limit and notes why."}
              </p>
              <button
                type="button"
                onClick={again}
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#f3f1ec]/16 px-3 text-[13px] hover:border-[#f3f1ec]/40 focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:outline-none"
              >
                <Icon name="replay" className="size-3.5" />
                Run again
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Flight recorder: scrub through a recorded run                               */
/* -------------------------------------------------------------------------- */

const TOTAL = recording.steps[recording.steps.length - 1].end

export function RecorderDemo() {
  const ref = React.useRef<HTMLDivElement>(null)
  const on = useOnScreen(ref, "-10% 0px")
  const reduce = useReducedMotion()
  const [time, setTime] = React.useState(TOTAL)
  const playing = React.useRef(0)
  const played = React.useRef(false)

  const replay = React.useCallback(() => {
    cancelAnimationFrame(playing.current)
    if (reduce) {
      setTime(TOTAL)
      return
    }
    const begin = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - begin) / 3200)
      setTime(t * TOTAL)
      if (t < 1) playing.current = requestAnimationFrame(step)
    }
    playing.current = requestAnimationFrame(step)
  }, [reduce])
  React.useEffect(() => {
    if (on && !played.current) {
      played.current = true
      replay()
    }
  }, [on, replay])
  React.useEffect(() => () => cancelAnimationFrame(playing.current), [])

  const done = recording.steps.filter((s) => s.start <= time)
  const current = [...recording.steps].reverse().find((s) => s.start <= time) ?? recording.steps[0]
  const share = (s: (typeof recording.steps)[number]) => Math.min(1, Math.max(0, (time - s.start) / (s.end - s.start)))
  const tokens = done.reduce((sum, s) => sum + s.tokens * share(s), 0)
  const cost = done.reduce((sum, s) => sum + s.cost * share(s), 0)
  const at = (value: number) => `${(value / TOTAL) * 100}%`

  return (
    <div
      ref={ref}
      className={cn(mono, "mx-auto w-full max-w-[470px] overflow-hidden rounded-xl border border-[#f3f1ec]/12 bg-[#151311] text-[12px]")}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <p className="truncate text-[#f3f1ec]">
          {recording.id} <span className="text-[#8d877f]">·</span> {recording.title}
        </p>
        <button
          type="button"
          onClick={replay}
          className="flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-[#f3f1ec]/16 px-2.5 font-[family-name:var(--font-apsis,inherit)] text-[13px] font-medium hover:border-[#f3f1ec]/40 focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:outline-none"
        >
          <Icon name="replay" className="size-3.5" />
          Replay
        </button>
      </div>
      <dl className="grid grid-cols-3 border-y border-[#f3f1ec]/10">
        {[
          ["Elapsed", `${time.toFixed(2)}s`],
          ["Tokens", Math.round(tokens).toLocaleString("en-US")],
          ["Cost", `$${cost.toFixed(4)}`],
        ].map(([name, value]) => (
          <div key={name} className="border-r border-[#f3f1ec]/10 px-4 py-3 last:border-r-0">
            <dt className="text-[11px] tracking-[0.08em] text-[#8d877f] uppercase">{name}</dt>
            <dd className="mt-1 font-[family-name:var(--font-apsis,inherit)] text-lg font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="px-4 pt-4">
        <ol className="relative grid gap-1.5">
          {recording.steps.map((step) => (
            <li key={step.name} className="grid grid-cols-[104px_1fr] items-center gap-2">
              <span className={cn("truncate transition-colors", step.start <= time ? "text-[#f3f1ec]" : "text-[#8d877f]")}>
                {step.name}
              </span>
              <span className="relative h-2">
                <span
                  className={cn(
                    "absolute inset-y-0 rounded-sm transition-colors",
                    step.start <= time ? "bg-[#f3f1ec]/80" : "bg-[#f3f1ec]/12",
                  )}
                  style={{ left: at(step.start), width: at(step.end - step.start) }}
                />
              </span>
            </li>
          ))}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-[-4px] w-px bg-[#9fd0ff]"
            style={{ left: `calc(112px + (100% - 112px) * ${time / TOTAL})` }}
          />
        </ol>
        <div className="mt-4 grid grid-cols-[104px_1fr] items-center gap-2 pb-4">
          <span aria-hidden className="text-[#a39d95]">
            drag →
          </span>
          <input
            id="apsis-scrub"
            type="range"
            min={0}
            max={TOTAL}
            step={0.01}
            value={time}
            aria-label="Scrub through the run"
            aria-valuetext={`${time.toFixed(2)} seconds, ${current.name}`}
            onChange={(event) => {
              cancelAnimationFrame(playing.current)
              setTime(Number(event.target.value))
            }}
            className="h-5 w-full cursor-ew-resize accent-[#9fd0ff]"
          />
        </div>
      </div>
      <p className="border-t border-[#f3f1ec]/10 px-4 py-3 leading-relaxed">
        <span className="text-[#f3f1ec]">{current.name}</span> <span className="text-[#8d877f]">·</span>{" "}
        <span className="text-[#c9c4bc]">{current.agent}</span>{" "}
        <span className="font-[family-name:var(--font-apsis,inherit)] text-[13px] text-[#a39d95]">{current.note}</span>
      </p>
    </div>
  )
}
