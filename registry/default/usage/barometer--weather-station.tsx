import { Barometer } from "@/registry/default/ui/barometer"

export const meta = {
  title: "Home weather station",
  description: "A barometer on a home weather station's dashboard, beside the latest readings from the garden sensor.",
}

// The station and the readings are made up.
const readings = [
  { label: "Outside", value: "8.4 °C" },
  { label: "Humidity", value: "81%" },
  { label: "Wind", value: "14 km/h SW" },
  { label: "Rain today", value: "3.2 mm" },
]

export default function WeatherStation() {
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm text-muted-foreground">Garden station · Updated 07:40</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Weather at home</h1>
        <div className="mt-6 grid items-start gap-6 md:grid-cols-[20rem_minmax(0,1fr)]">
          <section aria-label="Pressure" className="rounded-xl border bg-card p-5 text-card-foreground">
            <Barometer value={1004} trend="falling" defaultReference={1013} />
          </section>
          <section className="rounded-xl border bg-card p-5 text-card-foreground">
            <h2 className="font-semibold tracking-tight">Now</h2>
            <dl className="mt-4 grid grid-cols-2 gap-4">
              {readings.map((r) => (
                <div key={r.label}>
                  <dt className="text-sm text-muted-foreground">{r.label}</dt>
                  <dd className="text-lg font-semibold tabular-nums">{r.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-sm text-muted-foreground">Pressure has dropped 9 hPa since last night. Expect rain by the afternoon.</p>
          </section>
        </div>
      </div>
    </div>
  )
}
