import { ActivityHeatmap } from "@/registry/default/ui/activity-heatmap"

// A year of pages read, generated from a fixed seed so it looks the same on every load.
function pagesRead() {
  const days = []
  let seed = 7
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const end = Date.UTC(2026, 11, 9)
  for (let i = 364; i >= 0; i--) {
    const date = new Date(end - i * 86_400_000)
    const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6
    const roll = next()
    const count = roll < 0.22 ? 0 : Math.round(roll * (weekend ? 64 : 34))
    days.push({ date: date.toISOString().slice(0, 10), count })
  }
  return days
}

const data = pagesRead()

export default function ActivityHeatmapDemo() {
  return (
    <div className="w-full max-w-4xl rounded-xl border bg-card p-5 text-card-foreground">
      <h3 className="font-semibold tracking-tight">Reading</h3>
      <p className="mb-4 text-sm text-muted-foreground">Pages read each day over the last year</p>
      <ActivityHeatmap
        data={data}
        label="Pages read each day"
        formatCount={(n) => `${n.toLocaleString("en-GB")} ${n === 1 ? "page" : "pages"}`}
      />
    </div>
  )
}
