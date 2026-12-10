import { Info } from "lucide-react"

import { Tooltip } from "@/registry/default/ui/tooltip"

export const meta = {
  title: "Metric definitions",
  description: "Tooltips on info buttons in an analytics dashboard, explaining how each number is worked out.",
}

// The shop and its numbers are made up.
const metrics = [
  {
    name: "Conversion rate",
    value: "3.2%",
    change: "+0.4 pts",
    help: "Orders divided by sessions. A session ends after 30 minutes of inactivity.",
  },
  { name: "Average order", value: "£41.80", change: "−£1.20", help: "Revenue divided by orders, before refunds and after discounts." },
  { name: "Returning buyers", value: "38%", change: "+3 pts", help: "Buyers this month who had also ordered in the 12 months before." },
  { name: "Refund rate", value: "1.9%", change: "−0.2 pts", help: "Refunded orders divided by all orders placed in the same month." },
]

export default function MetricDefinitions() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-semibold tracking-tight">This month</h1>
        <p className="mt-1 text-sm text-muted-foreground">1–30 November, compared with October.</p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {metrics.map((m) => (
            <li key={m.name} className="rounded-xl border p-5">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm text-muted-foreground">{m.name}</h2>
                <Tooltip content={m.help} side="right">
                  <button
                    type="button"
                    aria-label={`How ${m.name.toLowerCase()} is worked out`}
                    className="flex size-6 items-center justify-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <Info aria-hidden="true" className="size-4" />
                  </button>
                </Tooltip>
              </div>
              <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{m.value}</p>
              <p className="mt-1 text-sm text-muted-foreground">{m.change} on October</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
