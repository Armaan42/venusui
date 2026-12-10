import { LineChart } from "@/registry/default/ui/line-chart"

export const meta = {
  title: "Savings goal",
  description: "A line chart in a banking app tracking a holiday fund against its goal, with the plan shown as a dashed line.",
}

// The balances are made up. One month was missed, so the plan and the balance part ways in June.
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const saved = [150, 310, 455, 620, 790, 790, 965, 1140, 1320, 1505, 1690, null]
const data = months.map((month, i) => ({ month, saved: saved[i], plan: 150 * (i + 1) }))
const pounds = (v: number) => `£${v.toLocaleString("en-GB")}`

export default function SavingsGoal() {
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-3xl">
        <p className="text-sm text-muted-foreground">Pots · Holiday in Porto</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">£1,690 of £1,800</h1>
        <p className="mt-1 text-sm text-muted-foreground">£110 to go. At £185 a month you’ll reach it in December.</p>
        <section className="mt-6 rounded-xl border bg-card p-5">
          <h2 className="font-semibold tracking-tight">This year</h2>
          <p className="mb-4 text-sm text-muted-foreground">Your balance at the end of each month, against the plan you set.</p>
          <LineChart
            data={data}
            xKey="month"
            xLabel="Month"
            label="Holiday fund balance against plan, by month"
            series={[
              { key: "saved", label: "Saved" },
              { key: "plan", label: "Plan", dashed: true },
            ]}
            referenceLines={[{ value: 1800, label: "Goal" }]}
            formatValue={pounds}
          />
        </section>
        <section className="mt-6 rounded-xl border bg-card p-5 text-sm">
          <h2 className="font-semibold tracking-tight">Recent moves</h2>
          <ul className="mt-3 divide-y">
            <li className="flex justify-between py-2">
              <span>Round-ups, November</span>
              <span className="tabular-nums">+£35</span>
            </li>
            <li className="flex justify-between py-2">
              <span>Monthly transfer</span>
              <span className="tabular-nums">+£150</span>
            </li>
            <li className="flex justify-between py-2">
              <span>Monthly transfer</span>
              <span className="tabular-nums">+£150</span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  )
}
