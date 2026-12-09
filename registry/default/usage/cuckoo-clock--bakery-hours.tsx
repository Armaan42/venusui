import { CuckooClock } from "@/registry/default/ui/cuckoo-clock"

export const meta = {
  title: "Bakery opening hours",
  description: "A mountain village bakery's hours page, with a cuckoo clock showing the time at the shop.",
}

// The bakery, address and hours are made up.
const hours = [
  { day: "Monday", time: "Closed" },
  { day: "Tuesday to Friday", time: "6:30 – 18:00" },
  { day: "Saturday", time: "6:30 – 14:00" },
  { day: "Sunday", time: "8:00 – 11:30" },
]

export default function BakeryHours() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto grid max-w-4xl items-start gap-10 sm:grid-cols-[14rem_minmax(0,1fr)]">
        <div className="flex justify-center">
          <CuckooClock timeZone="Europe/Berlin" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Bäckerei Tannenhof · Hauptstraße 9</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Opening hours</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            The clock shows the time at the shop. The first loaves come out at six; the poppy-seed rolls are usually gone by ten.
          </p>
          <dl className="mt-6 divide-y rounded-xl border">
            {hours.map((h) => (
              <div key={h.day} className="flex justify-between gap-4 px-4 py-3 text-sm">
                <dt>{h.day}</dt>
                <dd className="tabular-nums text-muted-foreground">{h.time}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-muted-foreground">
            Closed 24 December to 2 January. Christmas stollen can be ordered until 20 December.
          </p>
        </div>
      </div>
    </div>
  )
}
