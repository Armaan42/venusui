import { LineChart } from "@/registry/default/ui/line-chart"

// Weekly orders for two made-up shops. The Harbour Street shop was closed for a refit in weeks 7 and 8.
const market = [142, 156, 149, 171, 188, 176, 194, 203, 189, 214, 228, 236]
const harbour = [98, 104, 111, 108, 117, 121, null, null, 96, 128, 139, 152]

const data = market.map((orders, i) => ({ week: `W${i + 1}`, market: orders, harbour: harbour[i] }))

export default function LineChartDemo() {
  return (
    <div className="w-full max-w-3xl rounded-xl border bg-card p-5 text-card-foreground">
      <h3 className="font-semibold tracking-tight">Orders by shop</h3>
      <p className="mb-4 text-sm text-muted-foreground">Weekly orders this quarter. The gap is the Harbour Street refit.</p>
      <LineChart
        data={data}
        xKey="week"
        xLabel="Week"
        label="Weekly orders by shop this quarter"
        series={[
          { key: "market", label: "Market Square" },
          { key: "harbour", label: "Harbour Street" },
        ]}
        referenceLines={[{ value: 200, label: "Target" }]}
      />
    </div>
  )
}
