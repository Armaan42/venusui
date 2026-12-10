import { Histogram } from "@/registry/default/ui/histogram"

export const meta = {
  title: "Order values",
  description: "A histogram in a shop's analytics showing how basket sizes spread, with the free-delivery threshold marked.",
}

// The orders are made up: most baskets sit just under the free-delivery line, which is the point of the page.
const values = Array.from({ length: 240 }, (_, i) => {
  const a = (i * 53) % 97
  const b = (i * 29) % 41
  if (i % 9 === 0) return 52 + (a % 30)
  return Math.round((18 + a * 0.28 + b * 0.45) * 100) / 100
})
const pounds = (v: number) => `£${v}`

export default function OrderValues() {
  const under = values.filter((v) => v >= 35 && v < 45).length
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm text-muted-foreground">Analytics · Last 30 days</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Basket sizes</h1>
        <section className="mt-6 rounded-xl border bg-card p-5">
          <h2 className="font-semibold tracking-tight">How much people spend</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            {under} of {values.length} orders were between £35 and £45, just short of free delivery.
          </p>
          <Histogram
            values={values}
            label="Order values over the last 30 days"
            xLabel="Order value"
            yLabel="Orders"
            formatValue={pounds}
            markers={[{ value: 45, label: "Free delivery" }]}
            showMedian
            height={300}
          />
        </section>
        <section className="mt-6 rounded-xl border bg-card p-5 text-sm">
          <h2 className="font-semibold tracking-tight">Try next</h2>
          <p className="mt-1 text-muted-foreground">
            Suggest a £6 add-on in the basket when the total is between £39 and £45, and compare next month.
          </p>
        </section>
      </div>
    </div>
  )
}
