import { ScatterPlot } from "@/registry/default/ui/scatter-plot"

// Made-up ad campaigns: spend against sign-ups, sized by clicks.
const data = [
  { label: "Spring search", x: 1200, y: 86, size: 4100, group: "search" },
  { label: "Brand terms", x: 650, y: 71, size: 2900, group: "search" },
  { label: "Competitor terms", x: 2100, y: 104, size: 5200, group: "search" },
  { label: "Retargeting", x: 900, y: 63, size: 3600, group: "social" },
  { label: "Video teaser", x: 2600, y: 58, size: 9100, group: "social" },
  { label: "Lookalike audience", x: 1700, y: 77, size: 6400, group: "social" },
  { label: "Stories", x: 480, y: 22, size: 2100, group: "social" },
  { label: "Welcome series", x: 300, y: 49, size: 1800, group: "email" },
  { label: "Win-back", x: 420, y: 38, size: 1500, group: "email" },
  { label: "Newsletter slot", x: 800, y: 41, size: 2400, group: "email" },
]

export default function ScatterPlotDemo() {
  return (
    <div className="w-full max-w-3xl rounded-xl border bg-card p-5 text-card-foreground">
      <h3 className="font-semibold tracking-tight">Campaigns this month</h3>
      <p className="mb-4 text-sm text-muted-foreground">Spend against sign-ups. Bigger dots had more clicks.</p>
      <ScatterPlot
        data={data}
        label="Campaign spend against sign-ups"
        xLabel="Spend"
        yLabel="Sign-ups"
        sizeLabel="Clicks"
        groups={[
          { key: "search", label: "Search" },
          { key: "social", label: "Social" },
          { key: "email", label: "Email" },
        ]}
        formatX={(v) => `£${v.toLocaleString("en-GB")}`}
        trend
      />
    </div>
  )
}
