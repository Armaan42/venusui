import { FerrisWheel } from "@/registry/default/ui/ferris-wheel"

export const meta = {
  title: "Winter fair",
  description: "A seaside winter fair's tickets page, with the big wheel turning beside the dates and prices.",
}

// The fair, dates and prices are made up.
const tickets = [
  { label: "Entry", price: "Free" },
  { label: "Big wheel, one ride", price: "£6" },
  { label: "Big wheel, family of four", price: "£20" },
  { label: "Ride wristband, all day", price: "£24" },
]

export default function WinterFair() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto grid max-w-4xl items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <FerrisWheel cabins={12} />
        <div>
          <p className="text-sm text-muted-foreground">Harbourside Winter Fair</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">27 November to 4 January</h1>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Open every day from 11 am to 9 pm on the old pier. The wheel is lit from 4 pm; on a clear night you can see the lighthouse from
            the top.
          </p>
          <dl className="mt-6 divide-y rounded-xl border">
            {tickets.map((t) => (
              <div key={t.label} className="flex justify-between gap-4 px-4 py-3 text-sm">
                <dt>{t.label}</dt>
                <dd className="font-medium tabular-nums">{t.price}</dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            className="mt-6 inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Buy wheel tickets
          </button>
        </div>
      </div>
    </div>
  )
}
