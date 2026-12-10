"use client"

import * as React from "react"

import { StackedBarChart } from "@/registry/default/ui/stacked-bar-chart"

// Made-up monthly signups by where people came from.
const data = [
  { month: "Jul", search: 420, referral: 180, social: 240, direct: 160 },
  { month: "Aug", search: 460, referral: 210, social: 220, direct: 170 },
  { month: "Sep", search: 510, referral: 260, social: 190, direct: 190 },
  { month: "Oct", search: 540, referral: 330, social: 210, direct: 200 },
  { month: "Nov", search: 590, referral: 410, social: 260, direct: 230 },
  { month: "Dec", search: 560, referral: 470, social: 300, direct: 240 },
]

export default function StackedBarChartDemo() {
  const [mode, setMode] = React.useState<"stacked" | "percent">("stacked")
  return (
    <div className="w-full max-w-3xl rounded-xl border bg-card p-5 text-card-foreground">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold tracking-tight">Signups by source</h3>
          <p className="text-sm text-muted-foreground">Referrals have more than doubled since July.</p>
        </div>
        <div role="radiogroup" aria-label="Show" className="inline-flex rounded-md border p-0.5 text-sm">
          {(["stacked", "percent"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              onClick={() => setMode(m)}
              className="h-7 rounded-[5px] px-2.5 text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-checked:bg-accent aria-checked:text-foreground"
            >
              {m === "stacked" ? "Totals" : "Share"}
            </button>
          ))}
        </div>
      </div>
      <StackedBarChart
        data={data}
        xKey="month"
        xLabel="Month"
        label="Monthly signups by source, July to December"
        mode={mode}
        series={[
          { key: "search", label: "Search" },
          { key: "referral", label: "Referral" },
          { key: "social", label: "Social" },
          { key: "direct", label: "Direct" },
        ]}
      />
    </div>
  )
}
