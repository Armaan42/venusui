import { Sparkline } from "@/registry/default/ui/sparkline"

const weeks = Array.from({ length: 12 }, (_, i) => `Week ${i + 1}`)

const stats = [
  {
    label: "Revenue",
    value: "$48,210",
    change: "+12.4%",
    up: true,
    data: [31.2, 33.8, 32.1, 35.6, 34.9, 38.2, 37.5, 40.1, 42.8, 41.6, 45.3, 48.2],
    format: (v: number) => `$${v.toFixed(1)}k`,
  },
  {
    label: "Active members",
    value: "2,914",
    change: "+3.1%",
    up: true,
    data: [2610, 2655, 2690, 2702, 2688, 2741, 2780, 2795, 2832, 2851, 2877, 2914],
    format: (v: number) => v.toLocaleString("en-US"),
  },
  {
    label: "Support response",
    value: "1h 42m",
    change: "−18 min",
    up: true,
    data: [168, 151, 160, 142, 139, 131, 128, 135, 117, 112, 108, 102],
    format: (v: number) => `${Math.floor(v / 60)}h ${String(Math.round(v % 60)).padStart(2, "0")}m`,
  },
]

export default function SparklineDemo() {
  return (
    <div className="grid w-full max-w-3xl gap-3 sm:grid-cols-3">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-xl border bg-card p-4 text-card-foreground">
          <p className="text-sm text-muted-foreground">{stat.label}</p>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="text-2xl font-semibold tracking-tight">{stat.value}</p>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{stat.change}</p>
          </div>
          <Sparkline
            data={stat.data}
            labels={weeks}
            label={`${stat.label}, last 12 weeks`}
            formatValue={stat.format}
            className="mt-4 h-10"
          />
        </div>
      ))}
    </div>
  )
}
