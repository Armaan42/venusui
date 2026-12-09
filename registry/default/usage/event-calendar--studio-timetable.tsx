import { EventCalendar, type CalendarEvent } from "@/registry/default/ui/event-calendar"

export const meta = {
  title: "Yoga studio timetable",
  description: "A yoga studio's month of classes and workshops, with prices beside the calendar.",
}

// The studio, classes and prices are made up.
const classes: CalendarEvent[] = [
  ...["01", "03", "08", "10", "15", "17", "22", "29", "31"].map((d) => ({
    id: `flow-${d}`,
    title: "07:00 Morning flow",
    start: `2026-12-${d}T07:00`,
    color: "#00a888",
  })),
  ...["02", "09", "16", "23", "30"].map((d) => ({
    id: `yin-${d}`,
    title: "19:30 Yin and breath",
    start: `2026-12-${d}T19:30`,
    color: "#8e5bd8",
  })),
  ...["05", "12", "19"].map((d) => ({ id: `beg-${d}`, title: "10:00 Beginners", start: `2026-12-${d}T10:00`, color: "#257de0" })),
  { id: "arm", title: "Workshop: arm balances", start: "2026-12-06T13:00", color: "#e0473b" },
  { id: "retreat", title: "Winter retreat", start: "2026-12-12", end: "2026-12-13", color: "#f2a600" },
  { id: "solstice", title: "Solstice candlelit class", start: "2026-12-21T18:00", color: "#e0473b" },
  { id: "closed", title: "Studio closed", start: "2026-12-24", end: "2026-12-27", color: "#8a8f98" },
]

const prices = [
  { label: "Drop-in class", price: "£14" },
  { label: "10-class pass", price: "£120" },
  { label: "Unlimited, monthly", price: "£85" },
  { label: "Workshops", price: "from £28" },
]

export default function StudioTimetable() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm text-muted-foreground">Willow Room Yoga · 12 Orchard Lane</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">December timetable</h1>
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <EventCalendar events={classes} defaultMonth="2026-12" maxPerDay={2} />
          <aside className="rounded-xl border bg-card p-5 text-card-foreground">
            <h2 className="font-semibold tracking-tight">Prices</h2>
            <dl className="mt-3 space-y-2 text-sm">
              {prices.map((p) => (
                <div key={p.label} className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{p.label}</dt>
                  <dd className="font-medium tabular-nums">{p.price}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-muted-foreground">
              Mats and blocks are provided. Arrive ten minutes early for your first class.
            </p>
          </aside>
        </div>
      </div>
    </div>
  )
}
