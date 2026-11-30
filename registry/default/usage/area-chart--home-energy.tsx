import { AreaChart } from "@/registry/default/ui/area-chart"

export const meta = {
  title: "Home energy app",
  description: "An area chart in a home energy app comparing what the solar panels made with what the house used, hour by hour.",
}

// Made-up readings for one sunny day, in kWh per hour.
const solar = [0, 0, 0, 0, 0, 0, 0.1, 0.4, 0.9, 1.5, 2.1, 2.5, 2.7, 2.6, 2.3, 1.8, 1.2, 0.6, 0.2, 0, 0, 0, 0, 0]
const used = [0.4, 0.3, 0.3, 0.3, 0.3, 0.4, 0.8, 1.3, 0.9, 0.6, 0.7, 0.8, 1.1, 0.9, 0.7, 0.8, 1.0, 1.6, 2.2, 1.9, 1.4, 1.0, 0.7, 0.5]

const data = solar.map((made, hour) => ({
  hour: `${String(hour).padStart(2, "0")}:00`,
  made,
  used: used[hour],
}))

const totalMade = solar.reduce((a, b) => a + b, 0)
const totalUsed = used.reduce((a, b) => a + b, 0)
// Whatever the panels make beyond what the house is using at that hour goes to the grid.
const exported = solar.reduce((sum, made, hour) => sum + Math.max(0, made - used[hour]), 0)
const kwh = (v: number) => `${v.toFixed(1)} kWh`

export default function HomeEnergy() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm text-muted-foreground">Today · Sunny, 14°C</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Your energy</h1>
        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border p-4">
            <dt className="text-sm text-muted-foreground">Made by your panels</dt>
            <dd className="mt-1 text-2xl font-semibold tracking-tight">{kwh(totalMade)}</dd>
          </div>
          <div className="rounded-xl border p-4">
            <dt className="text-sm text-muted-foreground">Used at home</dt>
            <dd className="mt-1 text-2xl font-semibold tracking-tight">{kwh(totalUsed)}</dd>
          </div>
          <div className="col-span-2 rounded-xl border p-4 sm:col-span-1">
            <dt className="text-sm text-muted-foreground">Sent back to the grid</dt>
            <dd className="mt-1 text-2xl font-semibold tracking-tight">{kwh(exported)}</dd>
          </div>
        </dl>
        <section className="mt-6 rounded-xl border p-5">
          <h2 className="font-semibold tracking-tight">Hour by hour</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Run the washing machine and dishwasher between 11:00 and 15:00 to use your own power.
          </p>
          <AreaChart
            data={data}
            xKey="hour"
            xLabel="Hour"
            label="Solar power made and power used per hour today, in kilowatt-hours"
            formatValue={(v) => (v === 0 ? "0" : `${v.toFixed(1)}`)}
            series={[
              { key: "made", label: "Made (kWh)" },
              { key: "used", label: "Used (kWh)" },
            ]}
            height={240}
          />
        </section>
      </div>
    </div>
  )
}
