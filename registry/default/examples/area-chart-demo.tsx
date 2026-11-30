import { AreaChart } from "@/registry/default/ui/area-chart"

// Daily visitors this month and last month: same unit, so they share one axis.
const thisMonth = [
  1840, 2010, 1960, 2240, 2610, 1720, 1540, 2120, 2380, 2290, 2560, 2890, 1980, 1810, 2450, 2710, 2630, 2980, 3240, 2240, 2050,
]
const lastMonth = [
  1620, 1710, 1690, 1880, 2050, 1490, 1380, 1760, 1930, 1870, 2100, 2240, 1610, 1520, 1990, 2120, 2080, 2310, 2420, 1750, 1640,
]

const data = thisMonth.map((visitors, i) => ({
  day: `Nov ${i + 1}`,
  current: visitors,
  previous: lastMonth[i],
}))

export default function AreaChartDemo() {
  return (
    <div className="w-full max-w-3xl rounded-xl border bg-card p-5 text-card-foreground">
      <h3 className="font-semibold tracking-tight">Visitors</h3>
      <p className="mb-4 text-sm text-muted-foreground">Daily visitors, November against October</p>
      <AreaChart
        data={data}
        xKey="day"
        xLabel="Day"
        label="Daily visitors, November against October"
        series={[
          { key: "current", label: "November" },
          { key: "previous", label: "October" },
        ]}
      />
    </div>
  )
}
