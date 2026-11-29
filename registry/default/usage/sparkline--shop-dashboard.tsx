import { Sparkline } from "@/registry/default/ui/sparkline"

export const meta = {
  title: "Online shop dashboard",
  description: "Sparklines in the stat tiles of a small ceramics shop's admin home, each under the number it explains.",
}

// The shop and its numbers are made up.
const days = Array.from({ length: 14 }, (_, i) => `Nov ${i + 16}`)

const tiles = [
  {
    label: "Sales",
    value: "€6,842",
    note: "+9% on last fortnight",
    good: true,
    data: [312, 405, 388, 451, 520, 610, 274, 330, 468, 502, 489, 575, 698, 820],
    format: (v: number) => `€${v.toLocaleString("en-US")}`,
  },
  {
    label: "Orders",
    value: "118",
    note: "+6 on last fortnight",
    good: true,
    data: [6, 7, 7, 8, 9, 11, 5, 6, 8, 9, 8, 10, 11, 13],
    format: (v: number) => `${v} orders`,
  },
  {
    label: "Conversion rate",
    value: "2.8%",
    note: "−0.3 pts on last fortnight",
    good: false,
    data: [3.2, 3.1, 3.3, 3.0, 2.9, 3.1, 2.7, 2.8, 2.9, 2.6, 2.7, 2.8, 2.7, 2.8],
    format: (v: number) => `${v.toFixed(1)}%`,
  },
  {
    label: "Returns",
    value: "3",
    note: "Same as last fortnight",
    good: true,
    data: [0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
    format: (v: number) => `${v} returned`,
  },
]

const orders = [
  { id: "#2291", customer: "Aoife Brennan", items: "Speckled mug × 2", total: "€48.00" },
  { id: "#2290", customer: "Jonas Weber", items: "Serving bowl, large", total: "€86.00" },
  { id: "#2289", customer: "Mei Lin", items: "Bud vase set", total: "€64.00" },
]

export default function ShopDashboard() {
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-sm text-muted-foreground">Copperleaf Ceramics</p>
            <h1 className="text-2xl font-semibold tracking-tight">Last 14 days</h1>
          </div>
          <p className="text-sm text-muted-foreground">16 – 29 November</p>
        </header>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {tiles.map((tile) => (
            <section key={tile.label} className="rounded-xl border bg-card p-4 text-card-foreground">
              <h2 className="text-sm text-muted-foreground">{tile.label}</h2>
              <p className="mt-1 text-2xl font-semibold tracking-tight">{tile.value}</p>
              <p className={tile.good ? "text-xs text-muted-foreground" : "text-xs font-medium text-red-700 dark:text-red-400"}>
                {tile.note}
              </p>
              <Sparkline
                data={tile.data}
                labels={days}
                label={`${tile.label} per day, 16 to 29 November`}
                formatValue={tile.format}
                className="mt-4 h-9"
              />
            </section>
          ))}
        </div>
        <section className="mt-6 rounded-xl border bg-card text-card-foreground">
          <h2 className="border-b px-4 py-3 text-sm font-medium">Latest orders</h2>
          <ul className="divide-y text-sm">
            {orders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                <span className="w-14 font-medium tabular-nums">{order.id}</span>
                <span className="min-w-32 flex-1">{order.customer}</span>
                <span className="text-muted-foreground">{order.items}</span>
                <span className="ml-auto font-medium tabular-nums">{order.total}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
