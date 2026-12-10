"use client"

import * as React from "react"
import { AlertTriangle, CheckCircle2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { LineChart } from "@/registry/default/ui/line-chart"

// The service, history and incidents are made up. Load your own from your monitoring.
type Level = "ok" | "minor" | "major"

interface Day {
  date: string
  uptime: number
  level: Level
  note?: string
}

const DAYS = 90
const TODAY = Date.UTC(2026, 11, 10)

// A small seeded generator, so the made-up history is the same on the server and in the browser.
function seeded(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const NOTES: Record<Level, string[]> = {
  ok: [],
  minor: ["Slow responses for some users", "Delayed scans from two depots", "Retries on a payment step"],
  major: ["Service unavailable for 38 minutes", "Failed requests after a deploy"],
}

function history(seed: number, incidents: Record<number, Level>): Day[] {
  const random = seeded(seed)
  return Array.from({ length: DAYS }, (_, i) => {
    const date = new Date(TODAY - (DAYS - 1 - i) * 86_400_000).toISOString().slice(0, 10)
    const roll = random()
    const level: Level = incidents[i] ?? (roll > 0.97 ? "minor" : "ok")
    const uptime = level === "major" ? 97.4 + random() * 1.5 : level === "minor" ? 99.2 + random() * 0.6 : 100
    const notes = NOTES[level]
    return { date, uptime, level, note: notes.length ? notes[Math.floor(random() * notes.length)] : undefined }
  })
}

const SERVICES = [
  { id: "website", name: "Website and tracking page", status: "ok" as Level, days: history(11, {}) },
  { id: "tracking", name: "Parcel tracking updates", status: "minor" as Level, days: history(23, { 89: "minor", 61: "major" }) },
  { id: "labels", name: "Label printing", status: "ok" as Level, days: history(37, { 40: "minor" }) },
  { id: "courier-app", name: "Courier app", status: "ok" as Level, days: history(41, {}) },
  { id: "api", name: "Shipping API", status: "ok" as Level, days: history(53, { 61: "major" }) },
  { id: "notifications", name: "Email and text notifications", status: "ok" as Level, days: history(67, { 12: "minor" }) },
]

const LEVEL_TEXT: Record<Level, string> = { ok: "Working", minor: "Delayed", major: "Down" }
const BAR: Record<Level, string> = { ok: "bg-emerald-600 dark:bg-emerald-500", minor: "bg-amber-500", major: "bg-red-600" }

// Response time of the Shipping API over the last day, sampled hourly.
const RESPONSE = Array.from({ length: 24 }, (_, h) => {
  const random = seeded(h + 300)
  const busy = h >= 8 && h <= 18 ? 60 : 0
  return {
    hour: `${String(h).padStart(2, "0")}:00`,
    p50: Math.round(118 + busy * 0.6 + random() * 24),
    p95: Math.round(240 + busy + random() * 70 + (h === 14 ? 120 : 0)),
  }
})

const INCIDENTS = [
  {
    id: "inc-1210",
    title: "Tracking updates delayed for some parcels",
    level: "minor" as Level,
    updates: [
      {
        state: "Monitoring",
        time: "2026-12-10T09:42Z",
        text: "Scans from the Leeds depot are arriving again. We’re watching the backlog clear.",
      },
      {
        state: "Identified",
        time: "2026-12-10T08:15Z",
        text: "A scanner gateway at the Leeds depot stopped sending events. Parcels are moving as normal.",
      },
    ],
  },
  {
    id: "inc-1012",
    title: "Shipping API and tracking unavailable",
    level: "major" as Level,
    updates: [
      {
        state: "Resolved",
        time: "2026-10-12T16:20Z",
        text: "A database change was rolled back and all requests are succeeding. We’ve added a check to stop it happening again.",
      },
      {
        state: "Investigating",
        time: "2026-10-12T15:42Z",
        text: "Requests to the API are failing and tracking pages won’t load. We’re looking into it.",
      },
    ],
  },
]

const dayLabel = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
const timeLabel = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC"
const describe = (day: Day) =>
  `${dayLabel(day.date)}: ${day.uptime === 100 ? "no problems" : `${day.uptime.toFixed(2)}% uptime. ${day.note}`}`

function UptimeBars({ name, days }: { name: string; days: Day[] }) {
  const [day, setDay] = React.useState<number | null>(null)
  const [keyboard, setKeyboard] = React.useState(false)
  const id = React.useId()
  const average = days.reduce((sum, d) => sum + d.uptime, 0) / days.length
  const shown = day === null ? null : days[day]

  return (
    <div className="relative">
      <div
        tabIndex={0}
        role="group"
        aria-label={`${name}, last ${DAYS} days. Use the arrow keys to read each day.`}
        aria-describedby={`${id}-readout`}
        onFocus={() => {
          setKeyboard(true)
          if (day === null) setDay(days.length - 1)
        }}
        onBlur={() => {
          setKeyboard(false)
          setDay(null)
        }}
        onKeyDown={(event) => {
          const current = day ?? days.length - 1
          const moves: Record<string, number> = {
            ArrowLeft: current - 1,
            ArrowRight: current + 1,
            Home: 0,
            End: days.length - 1,
            PageUp: current - 7,
            PageDown: current + 7,
          }
          if (!(event.key in moves)) return
          event.preventDefault()
          setDay(Math.max(0, Math.min(days.length - 1, moves[event.key])))
        }}
        onPointerLeave={() => !keyboard && setDay(null)}
        className="flex h-8 gap-px rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:gap-[2px]"
      >
        {days.map((d, i) => (
          <span
            key={d.date}
            aria-hidden="true"
            onPointerEnter={() => setDay(i)}
            className={cn("flex-1 rounded-[1px]", BAR[d.level], day !== null && day !== i && "opacity-60", day === i && "scale-y-110")}
          />
        ))}
      </div>
      {shown && (
        <span
          aria-hidden="true"
          style={{ left: `${((day! + 0.5) / days.length) * 100}%` }}
          className="pointer-events-none absolute bottom-full z-10 mb-2 w-max max-w-60 -translate-x-1/2 rounded-md border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md"
        >
          <span className="block font-medium">{dayLabel(shown.date)}</span>
          <span className="block text-muted-foreground">
            {shown.uptime === 100 ? "No problems" : `${shown.uptime.toFixed(2)}% · ${shown.note}`}
          </span>
        </span>
      )}
      <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
        <span>{DAYS} days ago</span>
        <span>{average.toFixed(2)}% uptime</span>
        <span>Today</span>
      </div>
      <p id={`${id}-readout`} aria-live="polite" className="sr-only">
        {shown && keyboard ? describe(shown) : `${average.toFixed(2)}% uptime over ${DAYS} days.`}
      </p>
    </div>
  )
}

/**
 * A service status page: the overall state, each service with 90 days of
 * uptime you can read day by day, response times and recent incidents.
 */
export function Status01() {
  const [subscribed, setSubscribed] = React.useState(false)
  const problems = SERVICES.filter((s) => s.status !== "ok")
  const worst: Level = problems.some((s) => s.status === "major") ? "major" : problems.length ? "minor" : "ok"

  return (
    <section aria-labelledby="status-01-title" className="bg-background px-4 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 id="status-01-title" className="text-2xl font-semibold tracking-tight">
              Parcelpoint status
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">Updated 10 Dec 2026, 09:45 UTC</p>
          </div>
          <Button variant="outline" size="sm" aria-pressed={subscribed} onClick={() => setSubscribed(!subscribed)}>
            {subscribed ? "Subscribed to updates" : "Get updates by email"}
          </Button>
        </header>

        <div
          className={cn(
            "mt-8 flex items-start gap-3 rounded-xl border p-5",
            worst === "ok" ? "bg-muted/40" : "border-amber-500/50 bg-amber-500/10",
          )}
        >
          {worst === "ok" ? (
            <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-500" />
          ) : (
            <AlertTriangle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-500" />
          )}
          <div>
            <h2 className="font-semibold">
              {worst === "ok" ? "Everything is working" : `${problems.map((p) => p.name).join(", ")}: delayed`}
            </h2>
            <p className="mt-0.5 text-sm text-foreground/80">
              {worst === "ok" ? "No known problems right now." : INCIDENTS[0].updates[0].text}
            </p>
          </div>
        </div>

        <ul className="mt-8 divide-y rounded-xl border">
          {SERVICES.map((service) => (
            <li key={service.id} className="p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-sm font-medium">{service.name}</h3>
                <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <span aria-hidden="true" className={cn("size-2 rounded-full", BAR[service.status])} />
                  {LEVEL_TEXT[service.status]}
                </span>
              </div>
              <UptimeBars name={service.name} days={service.days} />
            </li>
          ))}
        </ul>

        <div className="mt-10 rounded-xl border p-5">
          <h2 className="text-base font-semibold">Shipping API response time</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Last 24 hours, in milliseconds.</p>
          <div className="mt-4">
            <LineChart
              label="Shipping API response time over the last 24 hours"
              data={RESPONSE}
              xKey="hour"
              xLabel="Hour (UTC)"
              series={[
                { key: "p50", label: "Typical" },
                { key: "p95", label: "Slowest 5%", dashed: true },
              ]}
              referenceLines={[{ value: 400, label: "Target" }]}
              formatValue={(v) => `${Math.round(v)} ms`}
              height={200}
            />
          </div>
        </div>

        <div className="mt-10">
          <h2 className="text-base font-semibold">Recent incidents</h2>
          <ol className="mt-4 grid gap-4">
            {INCIDENTS.map((incident) => (
              <li key={incident.id} className="rounded-xl border p-5">
                <h3 className="flex items-center gap-2 font-medium">
                  <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", BAR[incident.level])} />
                  {incident.title}
                </h3>
                <ol className="mt-3 grid gap-3 border-l pl-4">
                  {incident.updates.map((update) => (
                    <li key={update.time} className="text-sm">
                      <p>
                        <span className="font-medium">{update.state}</span>{" "}
                        <time dateTime={update.time} className="text-muted-foreground">
                          · {timeLabel(update.time)}
                        </time>
                      </p>
                      <p className="mt-0.5 text-muted-foreground">{update.text}</p>
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ol>
        </div>
        <p role="status" className="sr-only">
          {subscribed ? "You’ll get an email when an incident starts or ends." : ""}
        </p>
      </div>
    </section>
  )
}
