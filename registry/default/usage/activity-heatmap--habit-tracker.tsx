import { ActivityHeatmap } from "@/registry/default/ui/activity-heatmap"

export const meta = {
  title: "Running log",
  description: "An activity heatmap on a running app's profile, showing a year of kilometres run each day.",
}

// The runner and the runs are made up, generated from a fixed seed so they look the same on every load.
function runs() {
  const days = []
  let seed = 11
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const end = Date.UTC(2026, 11, 9)
  for (let i = 364; i >= 0; i--) {
    const date = new Date(end - i * 86_400_000)
    const day = date.getUTCDay()
    const roll = next()
    let km = 0
    if (day === 0) km = Math.round(14 + roll * 8)
    else if (day === 2 || day === 4) km = roll < 0.85 ? Math.round(6 + roll * 4) : 0
    else if (day === 6) km = roll < 0.5 ? 5 : 0
    days.push({ date: date.toISOString().slice(0, 10), count: km })
  }
  return days
}

const data = runs()
const total = data.reduce((sum, d) => sum + d.count, 0)
const active = data.filter((d) => d.count > 0).length

export default function HabitTracker() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm text-muted-foreground">Stride · Profile</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Tomás Ferreira</h1>
        <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-3">
          <div>
            <dt className="text-sm text-muted-foreground">Last 12 months</dt>
            <dd className="text-xl font-semibold tabular-nums">{total.toLocaleString("en-GB")} km</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Days run</dt>
            <dd className="text-xl font-semibold tabular-nums">{active}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Long run</dt>
            <dd className="text-xl font-semibold">Sundays</dd>
          </div>
        </dl>
        <section className="mt-6 rounded-xl border bg-card p-5 text-card-foreground">
          <h2 className="mb-4 font-semibold tracking-tight">Kilometres run</h2>
          <ActivityHeatmap
            data={data}
            label="Kilometres run each day"
            color="#ea580c"
            formatCount={(n) => (n ? `${n.toLocaleString("en-GB")} km` : "Rest day")}
          />
        </section>
      </div>
    </div>
  )
}
