import { Stopwatch } from "@/registry/default/ui/stopwatch"

export const meta = {
  title: "Track session",
  description: "A stopwatch on a running club's session page, timing each rep of a track workout.",
}

// The club and the session are made up.
const plan = [
  { rep: "Warm-up", detail: "2 km easy, then four strides" },
  { rep: "6 × 400 m", detail: "At 5 km pace, 90 s walk between" },
  { rep: "4 × 200 m", detail: "Fast and relaxed, 60 s jog between" },
  { rep: "Cool-down", detail: "1.5 km easy" },
]

export default function IntervalTraining() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <p className="text-sm text-muted-foreground">Riverside Harriers · Tuesday track</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">400s and 200s</h1>
          <ol className="mt-6 divide-y rounded-xl border">
            {plan.map((step) => (
              <li key={step.rep} className="p-4">
                <p className="text-sm font-medium">{step.rep}</p>
                <p className="text-sm text-muted-foreground">{step.detail}</p>
              </li>
            ))}
          </ol>
        </div>
        <section aria-label="Timer" className="self-start">
          <Stopwatch />
        </section>
      </div>
    </div>
  )
}
