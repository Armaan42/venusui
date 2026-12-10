"use client"

import * as React from "react"
import { Check, RotateCcw } from "lucide-react"

import { cn } from "@/lib/utils"
import { buttonOrder, LINE_SECONDS, plateParts, type PlatePart } from "@/registry/default/blocks/dinner-rush/components/dinner-rush-data"
import { palette } from "@/registry/default/blocks/dinner-rush/components/dinner-rush-scene"

const count = (n: number) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] ?? String(n)

/** Plate the hake: pick the five parts in the order they go on. */
export function DinnerRushPlate({ id, className }: { id?: string; className?: string }) {
  const [placed, setPlaced] = React.useState<PlatePart["id"][]>([])
  const [startedAt, setStartedAt] = React.useState<number | null>(null)
  const [finishedAt, setFinishedAt] = React.useState<number | null>(null)
  const [slips, setSlips] = React.useState(0)
  const [message, setMessage] = React.useState("")
  const [now, setNow] = React.useState(0)
  const firstButton = React.useRef<HTMLButtonElement>(null)
  const running = startedAt !== null && finishedAt === null
  const has = (part: PlatePart["id"]) => placed.includes(part)

  React.useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setNow(performance.now()), 100)
    return () => window.clearInterval(timer)
  }, [running])

  /** `time` is the click's timestamp, on the same clock as `performance.now()`. */
  const pick = (part: PlatePart["id"], time: number) => {
    if (finishedAt !== null || has(part)) return
    const start = startedAt ?? time
    if (startedAt === null) {
      setStartedAt(time)
      setNow(time)
    }
    const next = plateParts[placed.length]
    if (part !== next.id) {
      setSlips(slips + 1)
      setMessage(`Not yet. ${next.why}`)
      return
    }
    const nextPlaced = [...placed, part]
    setPlaced(nextPlaced)
    if (nextPlaced.length < plateParts.length) {
      setMessage(`${next.label}: on. ${nextPlaced.length} of ${plateParts.length}.`)
      return
    }
    setFinishedAt(time)
    const seconds = (time - start) / 1000
    const slipText = slips ? `, with ${count(slips)} ${slips === 1 ? "slip" : "slips"}` : " without a slip"
    setMessage(
      `Plated in ${seconds.toFixed(1)} seconds${slipText}. Sauté does it in about ${count(LINE_SECONDS)}, ${
        seconds <= LINE_SECONDS ? "so you'd keep up on the line." : "between three other pans."
      }`,
    )
  }

  const reset = () => {
    setPlaced([])
    setStartedAt(null)
    setFinishedAt(null)
    setSlips(0)
    setMessage("")
    firstButton.current?.focus()
  }

  const elapsed = startedAt === null ? 0 : ((finishedAt ?? Math.max(now, startedAt)) - startedAt) / 1000
  const smudged = has("puree") && !has("wipe")

  return (
    <section id={id} tabIndex={-1} aria-labelledby="plate-title" className={cn("outline-none", className)}>
      <div className="mx-auto grid max-w-5xl items-center gap-10 px-6 py-20 sm:py-28 md:grid-cols-2 md:gap-16">
        <div>
          <h2 id="plate-title" className="text-4xl leading-tight font-medium tracking-tight text-balance sm:text-5xl">
            Now you plate one
          </h2>
          <p className="mt-4 max-w-md text-lg leading-relaxed" style={{ color: palette.muted }}>
            The hake, as it leaves the pass. Pick the five parts in the order they go on the plate.
          </p>
          <div role="group" aria-label="Parts of the dish" className="mt-8 grid grid-cols-2 gap-2 sm:max-w-sm">
            {buttonOrder.map((partId, index) => {
              const part = plateParts.find((item) => item.id === partId)!
              const on = has(partId)
              return (
                <button
                  key={partId}
                  ref={index === 0 ? firstButton : undefined}
                  type="button"
                  aria-pressed={on}
                  onClick={(event) => pick(partId, event.timeStamp)}
                  className={cn(
                    "inline-flex h-9 items-center justify-between gap-2 rounded-md border px-3 text-left text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                    on ? "border-transparent text-[#f2ede4]" : "border-[#1f1c18]/25 hover:bg-[#1f1c18]/5",
                  )}
                  style={{
                    backgroundColor: on ? palette.ink : undefined,
                    ["--tw-ring-color" as string]: palette.accent,
                    ["--tw-ring-offset-color" as string]: palette.paper,
                  }}
                >
                  {part.label}
                  {on ? <Check aria-hidden="true" className="size-4 shrink-0" /> : null}
                </button>
              )
            })}
          </div>
          <div className="mt-6 flex min-h-9 items-center gap-4">
            <span aria-hidden="true" className="text-2xl font-medium tabular-nums">
              {elapsed.toFixed(1)} s
            </span>
            {finishedAt !== null ? (
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-9 items-center gap-2 rounded-md border border-[#1f1c18]/25 px-3 text-sm font-medium outline-none hover:bg-[#1f1c18]/5 focus-visible:ring-2 focus-visible:ring-offset-2"
                style={{ ["--tw-ring-color" as string]: palette.accent, ["--tw-ring-offset-color" as string]: palette.paper }}
              >
                <RotateCcw aria-hidden="true" className="size-4" />
                Plate another
              </button>
            ) : null}
          </div>
          <p role="status" className="mt-3 min-h-14 max-w-md text-base leading-relaxed">
            {message}
          </p>
        </div>

        <svg viewBox="0 0 240 240" role="img" aria-label={plateLabel(placed, smudged)} className="mx-auto w-full max-w-sm">
          <circle cx="120" cy="120" r="112" fill="#fbf8f3" stroke={palette.ink} strokeWidth="2" />
          <circle cx="120" cy="120" r="84" fill="none" stroke={palette.line} strokeWidth="1.5" />
          <g className={layer(has("puree"))}>
            <path
              d="M70 140 C 80 100, 130 92, 170 104 C 182 108, 180 122, 166 124 C 132 128, 100 132, 82 150 C 74 158, 64 152, 70 140 Z"
              fill={palette.accent}
              opacity="0.28"
            />
          </g>
          <g className={layer(has("leeks"))} fill={palette.ink}>
            {[0, 1, 2].map((index) => (
              <g key={index} transform={`translate(${92 + index * 22} ${104 + index * 4}) rotate(-18)`}>
                <rect width="14" height="40" rx="6" opacity="0.85" />
                <rect x="3" y="8" width="8" height="3" rx="1.5" fill="#fbf8f3" opacity="0.6" />
                <rect x="3" y="20" width="8" height="3" rx="1.5" fill="#fbf8f3" opacity="0.6" />
              </g>
            ))}
          </g>
          <g className={layer(has("hake"))}>
            <ellipse
              cx="124"
              cy="118"
              rx="46"
              ry="22"
              fill="#fbf8f3"
              stroke={palette.ink}
              strokeWidth="2"
              transform="rotate(-10 124 118)"
            />
            <ellipse cx="124" cy="113" rx="36" ry="11" fill={palette.accent} transform="rotate(-10 124 113)" />
          </g>
          <g className={layer(has("oil"))} fill={palette.accent}>
            {[
              [76, 112],
              [84, 160],
              [118, 168],
              [158, 150],
              [176, 118],
              [150, 82],
              [98, 84],
            ].map(([cx, cy]) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3.5" />
            ))}
          </g>
          <g className={layer(smudged)} stroke={palette.muted} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.5">
            <path d="M40 150 q 6 10 14 16" />
            <path d="M196 70 q -4 -6 -10 -10" />
          </g>
        </svg>
      </div>
    </section>
  )
}

function layer(on: boolean) {
  return cn(
    "origin-center [transform-box:fill-box] transition-[opacity,scale] duration-300 motion-reduce:transition-none",
    on ? "opacity-100" : "scale-95 opacity-0",
  )
}

function plateLabel(placed: PlatePart["id"][], smudged: boolean) {
  if (!placed.length) return "An empty plate"
  const names = placed.filter((part) => part !== "wipe").map((part) => plateParts.find((item) => item.id === part)!.label.toLowerCase())
  return `A plate with ${names.join(", ")}${smudged ? "; the rim has splashes on it" : placed.includes("wipe") ? "; the rim is clean" : ""}`
}
