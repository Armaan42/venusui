"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { useLiveStatus, useOnScreen, useReducedMotion } from "@/registry/default/blocks/artboard/components/artboard-canvas"
import type { MiniKind } from "@/registry/default/blocks/artboard/components/artboard-data"

/**
 * One small working piece of each project, shown in its frame instead of a
 * screenshot: approve expenses, play a voice note, water a plant, pick a
 * train and book a pottery wheel.
 */

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })

const button =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3a55f0] disabled:opacity-50"
const primary = cn(button, "bg-[#3a55f0] text-white hover:bg-[#2d47dc]")
const quiet = cn(button, "border border-[#d8d6cf] bg-white text-[#1c1b19] hover:bg-[#f1f0eb]")

function Status({ live, children, className }: { live: "polite" | "off"; children: React.ReactNode; className?: string }) {
  return (
    <p aria-live={live} className={cn("min-h-5 text-[13px] text-[#5d5b55]", className)}>
      {children}
    </p>
  )
}

/* -------------------------------------------------------------- Quillcount */

const EXPENSES = [
  { who: "Priya Shah", what: "Client lunch", where: "Harbour Café, 3 people", amount: 86.4, ok: true },
  { who: "Marcus Lee", what: "Train fare", where: "Client visit, return", amount: 42, ok: true },
  { who: "Aiko Tanaka", what: "Monitor arm", where: "Home office", amount: 129.99, ok: false },
  { who: "Sam Rivera", what: "Launch night pizza", where: "Team of 9", amount: 212.5, ok: true },
]

function Approvals() {
  const reduced = useReducedMotion()
  const [index, setIndex] = React.useState(0)
  const [cleared, setCleared] = React.useState(0)
  const [leaving, setLeaving] = React.useState<"approve" | "ask" | null>(null)
  const [message, setMessage] = React.useState("")
  const [live, used] = useLiveStatus()
  const current = EXPENSES[index]
  const next = EXPENSES[index + 1]

  const decide = (choice: "approve" | "ask") => {
    if (!current || leaving) return
    used()
    const first = current.who.split(" ")[0]
    setMessage(
      choice === "approve"
        ? `Approved ${money.format(current.amount)} for ${first}.`
        : `Asked ${first} about the ${current.what.toLowerCase()}.`,
    )
    const advance = () => {
      if (choice === "approve") setCleared((total) => total + current.amount)
      setIndex((i) => i + 1)
      setLeaving(null)
    }
    if (reduced) return advance()
    setLeaving(choice)
    window.setTimeout(advance, 260)
  }

  const restart = () => {
    setIndex(0)
    setCleared(0)
    setMessage("")
  }

  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <div className="flex items-baseline justify-between text-[13px]">
        <span className="font-medium">To approve</span>
        <span className="text-[#5d5b55] tabular-nums">
          {Math.max(EXPENSES.length - index, 0)} of {EXPENSES.length} left
        </span>
      </div>
      <div className="relative h-44">
        {current ? (
          <>
            {next ? <div aria-hidden className="absolute inset-x-3 top-3 bottom-0 rounded-lg border border-[#d8d6cf] bg-white/70" /> : null}
            <div
              data-expense
              className={cn(
                "absolute inset-x-0 top-0 bottom-3 flex flex-col rounded-lg border border-[#d8d6cf] bg-white p-4 shadow-sm transition-[transform,opacity] duration-250 ease-out",
                leaving === "approve" && "translate-x-10 rotate-3 opacity-0",
                leaving === "ask" && "-translate-x-10 -rotate-3 opacity-0",
              )}
            >
              <div className="flex items-center gap-2 text-[13px]">
                <span
                  aria-hidden
                  className="grid size-6 place-items-center rounded-full bg-[#e8ecfe] text-[10px] font-semibold text-[#3a55f0]"
                >
                  {current.who
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </span>
                <span className="font-medium">{current.who}</span>
              </div>
              <p className="mt-3 text-sm">{current.what}</p>
              <p className="text-[13px] text-[#5d5b55]">{current.where}</p>
              <div className="mt-auto flex items-end justify-between">
                <span className="text-2xl font-semibold tracking-tight tabular-nums">{money.format(current.amount)}</span>
                <span className={cn("flex items-center gap-1.5 text-xs", current.ok ? "text-[#5d5b55]" : "font-medium text-[#1c1b19]")}>
                  <span aria-hidden className={cn("size-1.5 rounded-full", current.ok ? "bg-[#7a9a6a]" : "bg-[#c25b35]")} />
                  {current.ok ? "Within policy" : "Over the $100 limit"}
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="grid h-full place-items-center rounded-lg border border-dashed border-[#c9c7c0] text-center">
            <div>
              <p className="font-medium">All clear.</p>
              <p className="text-[13px] text-[#5d5b55]">Go outside.</p>
            </div>
          </div>
        )}
      </div>
      {current ? (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={quiet} onClick={() => decide("ask")}>
            Ask why
          </button>
          <button type="button" className={primary} onClick={() => decide("approve")}>
            Approve
          </button>
        </div>
      ) : (
        <button type="button" className={quiet} onClick={restart}>
          Start over
        </button>
      )}
      <Status live={live}>
        {message || `Cleared ${money.format(cleared)} today`}
        {message ? <span className="sr-only"> Cleared {money.format(cleared)} today.</span> : null}
      </Status>
    </div>
  )
}

/* ---------------------------------------------------------------- Hushnote */

const NOTE =
  "Quick one on onboarding. I think step two can go: people already told us their team size when they signed up. Can we try it without step two this week?"
const NOTE_WORDS = NOTE.split(" ")
const NOTE_SECONDS = 14
// Heights in whole percent, so the server and the browser draw the same bars.
const BARS = Array.from({ length: 42 }, (_, i) => Math.round(22 + 78 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.37 + 1))))
const SPEEDS = [1, 1.5, 2] as const

const clock = (seconds: number) => `0:${String(Math.floor(seconds)).padStart(2, "0")}`

function VoiceNote() {
  const [playing, setPlaying] = React.useState(false)
  const [time, setTime] = React.useState(0)
  const [speed, setSpeed] = React.useState<(typeof SPEEDS)[number]>(1)
  const root = React.useRef<HTMLDivElement>(null)
  const onScreen = useOnScreen(root)
  const active = playing && onScreen
  const position = React.useRef(0)
  const seek = (seconds: number) => {
    position.current = seconds
    setTime(seconds)
  }

  React.useEffect(() => {
    if (!active) return
    let raf = 0
    let last = performance.now()
    const step = (now: number) => {
      const next = Math.min(NOTE_SECONDS, position.current + ((now - last) / 1000) * speed)
      last = now
      position.current = next
      setTime(next)
      if (next >= NOTE_SECONDS) setPlaying(false)
      else raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [active, speed])

  const toggle = () => {
    if (!playing && time >= NOTE_SECONDS) seek(0)
    setPlaying((p) => !p)
  }
  const progress = time / NOTE_SECONDS
  const spoken = Math.min(NOTE_WORDS.length, Math.floor(progress * NOTE_WORDS.length + (time > 0 ? 1 : 0)))

  return (
    <div ref={root} className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex items-center gap-2 text-[13px]">
        <span aria-hidden className="grid size-6 place-items-center rounded-full bg-[#e8ecfe] text-[10px] font-semibold text-[#3a55f0]">
          MO
        </span>
        <span className="font-medium">Maya</span>
        <span className="text-[#5d5b55]">in #onboarding</span>
      </div>
      <div className="flex items-center gap-3 rounded-lg border border-[#d8d6cf] bg-white p-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause voice note" : "Play voice note"}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-[#3a55f0] text-white hover:bg-[#2d47dc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3a55f0]"
        >
          {playing ? (
            <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
              <path d="M4 3h3v10H4zM9 3h3v10H9z" />
            </svg>
          ) : (
            <svg aria-hidden viewBox="0 0 16 16" className="ml-0.5 size-3.5" fill="currentColor">
              <path d="M4 2.5v11l9-5.5z" />
            </svg>
          )}
        </button>
        <div className="relative flex h-9 flex-1 items-center gap-[2px] rounded-sm focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#3a55f0]">
          {BARS.map((height, i) => (
            <span
              key={i}
              aria-hidden
              className={cn("w-full rounded-full", i / BARS.length < progress ? "bg-[#3a55f0]" : "bg-[#c9c7c0]")}
              style={{ height: `${height}%` }}
            />
          ))}
          <input
            type="range"
            min={0}
            max={NOTE_SECONDS * 10}
            value={Math.round(time * 10)}
            onChange={(event) => seek(Number(event.target.value) / 10)}
            aria-label="Position in voice note"
            aria-valuetext={`${clock(time)} of ${clock(NOTE_SECONDS)}`}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>
        <span className="w-9 text-right text-xs text-[#5d5b55] tabular-nums">{clock(time)}</span>
        <button
          type="button"
          onClick={() => setSpeed((s) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length]!)}
          aria-label={`Playback speed ${speed} times`}
          className="h-7 min-w-10 rounded-md border border-[#d8d6cf] px-1.5 text-xs font-medium tabular-nums hover:bg-[#f1f0eb] focus-visible:outline-2 focus-visible:outline-[#3a55f0]"
        >
          {speed}×
        </button>
      </div>
      <p className="text-[15px] leading-relaxed">
        <span className="sr-only">Transcript: </span>
        {NOTE_WORDS.map((word, i) => (
          <span
            key={i}
            className={cn(
              "rounded-[3px] transition-colors",
              i < spoken - 1 && "text-[#1c1b19]",
              i === spoken - 1 && "bg-[#e8ecfe] text-[#1c1b19]",
              i >= spoken && "text-[#6b6862]",
            )}
          >
            {word}{" "}
          </span>
        ))}
      </p>
    </div>
  )
}

/* ------------------------------------------------------------ Pocketgarden */

const soilFeel = (moisture: number) => (moisture < 20 ? "Dry" : moisture < 45 ? "A little dry" : moisture < 75 ? "Damp" : "Wet")
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * t)).join(" ")})`

function Plant() {
  const reduced = useReducedMotion()
  const [moisture, setMoisture] = React.useState(30)
  const [live, used] = useLiveStatus()
  const days = Math.round((moisture / 100) * 8)
  const droop = (1 - moisture / 100) * 28

  const water = () => {
    used()
    if (reduced) return setMoisture(100)
    const from = moisture
    const t0 = performance.now()
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 700)
      setMoisture(Math.round(from + (100 - from) * (1 - (1 - k) ** 3)))
      if (k < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }

  const leaves = [-62, -32, -6, 22, 52]
  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-4">
      <svg viewBox="0 0 160 150" className="h-36 w-auto" aria-hidden>
        <g transform="translate(80 92)">
          {leaves.map((angle, i) => {
            const bend = angle + Math.sign(angle || 1) * droop
            return (
              <g key={i} transform={`rotate(${bend})`} style={{ transition: reduced ? undefined : "transform 400ms ease-out" }}>
                <path d="M0 0 C -9 -22, -8 -46, 0 -62 C 8 -46, 9 -22, 0 0 Z" fill={i % 2 ? "#6f8f5d" : "#5d7f4e"} />
                <path d="M0 -4 L0 -56" stroke="#4b6a3e" strokeWidth="1" />
              </g>
            )
          })}
        </g>
        <path d="M44 92 h72 l-8 52 h-56 z" fill="#c8734f" />
        <rect x="40" y="86" width="80" height="12" rx="2" fill="#b9653f" />
        <ellipse cx="80" cy="89" rx="34" ry="4" fill={mix([186, 160, 122], [74, 54, 38], moisture / 100)} />
      </svg>
      <label className="flex w-full flex-col gap-2 text-[13px]">
        <span className="flex justify-between">
          <span className="font-medium">How the soil feels</span>
          <span className="text-[#5d5b55]">{soilFeel(moisture)}</span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={moisture}
          onChange={(event) => {
            used()
            setMoisture(Number(event.target.value))
          }}
          aria-valuetext={soilFeel(moisture)}
          className="w-full accent-[#3a55f0]"
        />
      </label>
      <div className="flex w-full items-center justify-between gap-3">
        <Status live={live} className="font-medium text-[#1c1b19]">
          {days === 0 ? "Water it today" : `Water in ${days} day${days === 1 ? "" : "s"}`}
        </Status>
        <button type="button" className={quiet} onClick={water}>
          I watered it
        </button>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- Railbird */

const TRIPS = [
  { id: "a", depart: "8:04", arrive: "8:51", minutes: 47, changes: 1, car: 2, via: "Change at Quarry Rd" },
  { id: "b", depart: "8:12", arrive: "9:05", minutes: 53, changes: 0, car: 4, via: "Direct" },
  { id: "c", depart: "8:20", arrive: "9:02", minutes: 42, changes: 2, car: 6, via: "Change at Quarry Rd and Elm Park" },
]
type Sort = "fastest" | "fewest"
const sorted = (sort: Sort) =>
  [...TRIPS].sort((a, b) => (sort === "fastest" ? a.minutes - b.minutes : a.changes - b.changes || a.minutes - b.minutes))

function Trains() {
  const [sort, setSort] = React.useState<Sort>("fastest")
  const [chosen, setChosen] = React.useState(sorted("fastest")[0]!.id)
  const [live, used] = useLiveStatus()
  const trips = sorted(sort)
  const trip = TRIPS.find((t) => t.id === chosen) ?? trips[0]!
  const name = React.useId()

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex items-baseline justify-between text-[13px]">
        <span className="font-medium">Harbour St → Millbrook</span>
        <span className="text-[#5d5b55]">Tomorrow</span>
      </div>
      <fieldset className="grid grid-cols-2 rounded-md border border-[#d8d6cf] bg-white p-0.5 text-[13px]">
        <legend className="sr-only">Sort trips</legend>
        {(["fastest", "fewest"] as const).map((value) => (
          <label
            key={value}
            className={cn(
              "cursor-pointer rounded-[5px] px-2 py-1.5 text-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#3a55f0]",
              sort === value ? "bg-[#1c1b19] text-white" : "text-[#3f3d39] hover:bg-[#f1f0eb]",
            )}
          >
            <input
              type="radio"
              name={`${name}-sort`}
              value={value}
              checked={sort === value}
              onChange={() => {
                used()
                setSort(value)
                setChosen(sorted(value)[0]!.id)
              }}
              className="sr-only"
            />
            {value === "fastest" ? "Fastest" : "Fewest changes"}
          </label>
        ))}
      </fieldset>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="sr-only">Trips</legend>
        {trips.map((t) => (
          <label
            key={t.id}
            className={cn(
              "flex cursor-pointer items-center justify-between gap-3 rounded-md border bg-white px-3 py-2 text-[13px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#3a55f0]",
              chosen === t.id ? "border-[#3a55f0]" : "border-[#d8d6cf] hover:border-[#b9b6ad]",
            )}
          >
            <input
              type="radio"
              name={`${name}-trip`}
              value={t.id}
              checked={chosen === t.id}
              onChange={() => {
                used()
                setChosen(t.id)
              }}
              className="sr-only"
            />
            <span className="font-medium tabular-nums">
              {t.depart} – {t.arrive}
            </span>
            <span className="truncate text-[#5d5b55]">
              {t.minutes} min · {t.changes === 0 ? "direct" : `${t.changes} change${t.changes > 1 ? "s" : ""}`}
            </span>
          </label>
        ))}
      </fieldset>
      <div aria-hidden className="mt-1 flex items-end gap-1">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1">
            <span className={cn("text-[10px] font-medium text-[#3a55f0]", i + 1 !== trip.car && "invisible")}>Exit</span>
            <span
              className={cn(
                "h-5 w-full rounded-[4px] border transition-colors",
                i + 1 === trip.car ? "border-[#3a55f0] bg-[#3a55f0]" : "border-[#c9c7c0] bg-white",
              )}
            />
          </div>
        ))}
      </div>
      <Status live={live} className="text-[#1c1b19]">
        Board car {trip.car}. At Millbrook the exit and lift are right by its doors.
      </Status>
    </div>
  )
}

/* --------------------------------------------------------- Slipware Studio */

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"]
const DAY_NAMES: Record<string, string> = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday" }
const TIMES = ["10 am", "2 pm", "6 pm"]
const TAKEN: Record<string, string> = {
  "Mon 6 pm": "RK",
  "Tue 10 am": "LS",
  "Tue 6 pm": "AB",
  "Wed 2 pm": "MO",
  "Wed 6 pm": "TD",
  "Thu 10 am": "JP",
  "Fri 6 pm": "CN",
  "Fri 2 pm": "EV",
}

function Booking() {
  const [mine, setMine] = React.useState<string | null>(null)
  const [live, used] = useLiveStatus()
  const [day, time] = mine ? [mine.split(" ")[0]!, mine.split(" ").slice(1).join(" ")] : ["", ""]

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex items-baseline justify-between text-[13px]">
        <span className="font-medium">Wheel 2</span>
        <span className="text-[#5d5b55]">Week of 14 December</span>
      </div>
      <table className="w-full table-fixed border-separate border-spacing-1 text-center text-xs">
        <caption className="sr-only">Wheel 2 bookings this week</caption>
        <thead>
          <tr>
            <td className="w-11" />
            {DAYS.map((d) => (
              <th key={d} scope="col" className="pb-1 font-medium text-[#5d5b55]">
                <abbr title={DAY_NAMES[d]} className="no-underline">
                  {d}
                </abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {TIMES.map((t) => (
            <tr key={t}>
              <th scope="row" className="pr-1 text-right font-medium whitespace-nowrap text-[#5d5b55]">
                {t}
              </th>
              {DAYS.map((d) => {
                const slot = `${d} ${t}`
                const taken = TAKEN[slot]
                if (taken)
                  return (
                    <td key={d} className="h-9 rounded-[4px] bg-[#e4e2dc] text-[11px] text-[#5d5b55]">
                      <span aria-hidden>{taken}</span>
                      <span className="sr-only">Taken</span>
                    </td>
                  )
                const isMine = mine === slot
                return (
                  <td key={d} className="h-9 p-0">
                    <button
                      type="button"
                      aria-pressed={isMine}
                      onClick={() => {
                        used()
                        setMine(isMine ? null : slot)
                      }}
                      className={cn(
                        "size-full rounded-[4px] border text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3a55f0]",
                        isMine
                          ? "border-[#3a55f0] bg-[#3a55f0] text-white"
                          : "border-[#d8d6cf] bg-white text-[#3a55f0] hover:border-[#3a55f0]",
                      )}
                    >
                      <span className="sr-only">
                        {DAY_NAMES[d]} {t},{" "}
                      </span>
                      {isMine ? "You" : "Open"}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <Status live={live} className="text-[#1c1b19]">
        {mine ? `You’re on wheel 2, ${DAY_NAMES[day]} at ${time}. We’ll remind you the day before.` : "Pick an open slot."}
      </Status>
    </div>
  )
}

const MINIS: Record<MiniKind, () => React.JSX.Element> = {
  approvals: Approvals,
  voice: VoiceNote,
  plant: Plant,
  trains: Trains,
  booking: Booking,
}

export function Mini({ kind }: { kind: MiniKind }) {
  const Component = MINIS[kind]
  return <Component />
}
