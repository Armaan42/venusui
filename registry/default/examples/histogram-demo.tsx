import { Histogram } from "@/registry/default/ui/histogram"

// Made-up delivery times for 120 orders, in hours. Most arrive the next day; a few wait for the weekend.
const hours = Array.from({ length: 120 }, (_, i) => {
  const wave = ((i * 37) % 23) - 11
  return i % 17 === 0 ? 62 + (i % 9) : 22 + wave * 0.9 + ((i * 7) % 5)
})

export default function HistogramDemo() {
  return (
    <div className="w-full max-w-3xl rounded-xl border bg-card p-5 text-card-foreground">
      <h3 className="font-semibold tracking-tight">Delivery times</h3>
      <p className="mb-4 text-sm text-muted-foreground">Hours from order to doorstep, last 120 orders.</p>
      <Histogram
        values={hours}
        label="Delivery times for the last 120 orders, in hours"
        xLabel="Hours"
        yLabel="Orders"
        formatValue={(v) => `${v}h`}
        markers={[{ value: 48, label: "48h promise" }]}
        showMedian
      />
    </div>
  )
}
