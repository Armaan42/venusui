import { DonutChart } from "@/registry/default/ui/donut-chart"

export const meta = {
  title: "Monthly budget",
  description: "A donut chart in a personal budgeting app showing where November's spending went, next to the budget for each category.",
}

// Made-up spending for one person's month.
const spending = [
  { label: "Rent", value: 1150, budget: 1150 },
  { label: "Groceries", value: 386, budget: 420 },
  { label: "Transport", value: 142, budget: 160 },
  { label: "Eating out", value: 218, budget: 150 },
  { label: "Bills", value: 164, budget: 180 },
  { label: "Other", value: 127, budget: 200 },
]

const euro = (v: number) => `€${v.toLocaleString("en-US")}`

export default function MonthlyBudget() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-3xl">
        <p className="text-sm text-muted-foreground">November</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Where your money went</h1>
        <section className="mt-6 rounded-xl border p-5">
          <DonutChart label="Spending by category in November" totalLabel="Spent" data={spending} formatValue={euro} />
        </section>
        <section className="mt-6">
          <h2 className="font-semibold tracking-tight">Against your budget</h2>
          <ul className="mt-3 divide-y rounded-xl border text-sm">
            {spending.map((item) => {
              const over = item.value > item.budget
              return (
                <li key={item.label} className="flex items-center gap-3 px-4 py-3">
                  <span className="flex-1">{item.label}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {euro(item.value)} of {euro(item.budget)}
                  </span>
                  <span
                    className={
                      over ? "w-24 text-right font-medium text-red-700 dark:text-red-400" : "w-24 text-right text-muted-foreground"
                    }
                  >
                    {over ? `${euro(item.value - item.budget)} over` : `${euro(item.budget - item.value)} left`}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </div>
  )
}
