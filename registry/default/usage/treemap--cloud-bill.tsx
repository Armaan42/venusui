import { Treemap } from "@/registry/default/ui/treemap"

export const meta = {
  title: "Cloud bill",
  description: "A billing page breaking last month's cloud spend down by service, so the biggest costs stand out.",
}

// The company, services and costs are made up.
const usd = (value: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value)

const spend = [
  {
    label: "Compute",
    children: [
      { label: "App servers", value: 6820 },
      { label: "Background jobs", value: 2140 },
      { label: "Functions", value: 610 },
    ],
  },
  {
    label: "Databases",
    children: [
      { label: "Postgres primary", value: 3980 },
      { label: "Read replicas", value: 1720 },
      { label: "Cache", value: 540 },
    ],
  },
  {
    label: "Storage",
    children: [
      { label: "Uploads", value: 1460 },
      { label: "Backups", value: 890 },
      { label: "Logs", value: 1310 },
    ],
  },
  {
    label: "Network",
    children: [
      { label: "Data out", value: 2270 },
      { label: "Load balancers", value: 360 },
    ],
  },
]

export default function CloudBill() {
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm text-muted-foreground">Larkfield · Billing</p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">November spend</h1>
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground tabular-nums">{usd(22100)}</span> · up 6% on October
          </p>
        </div>
        <section className="mt-6 rounded-xl border bg-card p-4 text-card-foreground sm:p-5">
          <Treemap label="Spend by service" data={spend} formatValue={usd} height={400} />
        </section>
        <p className="mt-4 text-sm text-muted-foreground">
          Logs grew 40% after debug logging was left on in the jobs service on 12 November.
        </p>
      </div>
    </div>
  )
}
