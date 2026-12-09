import { BarChart } from "@/registry/default/ui/bar-chart"

// Tickets opened and closed each month by a small support team.
const data = [
  { month: "Jun", opened: 412, closed: 388 },
  { month: "Jul", opened: 468, closed: 451 },
  { month: "Aug", opened: 391, closed: 402 },
  { month: "Sep", opened: 527, closed: 489 },
  { month: "Oct", opened: 556, closed: 571 },
  { month: "Nov", opened: 498, closed: 517 },
]

export default function BarChartDemo() {
  return (
    <div className="w-full max-w-3xl rounded-xl border bg-card p-5 text-card-foreground">
      <h3 className="font-semibold tracking-tight">Support tickets</h3>
      <p className="mb-4 text-sm text-muted-foreground">Opened and closed each month, June to November</p>
      <BarChart
        data={data}
        xKey="month"
        xLabel="Month"
        label="Support tickets opened and closed each month, June to November"
        series={[
          { key: "opened", label: "Opened" },
          { key: "closed", label: "Closed" },
        ]}
      />
    </div>
  )
}
