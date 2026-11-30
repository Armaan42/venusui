import { DonutChart } from "@/registry/default/ui/donut-chart"

export default function DonutChartDemo() {
  return (
    <div className="w-full max-w-xl rounded-xl border bg-card p-5 text-card-foreground">
      <h3 className="font-semibold tracking-tight">Where visitors came from</h3>
      <p className="mb-5 text-sm text-muted-foreground">Last 30 days</p>
      <DonutChart
        label="Visits by source, last 30 days"
        totalLabel="Visits"
        data={[
          { label: "Search", value: 21480 },
          { label: "Direct", value: 12310 },
          { label: "Social", value: 7940 },
          { label: "Newsletter", value: 4620 },
          { label: "Other sites", value: 2870 },
        ]}
      />
    </div>
  )
}
