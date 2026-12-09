import { Pinwheel } from "@/registry/default/ui/pinwheel"

export const meta = {
  title: "Garden party invitation",
  description: "An allotment society's invitation to its summer party, with a paper pinwheel to blow on.",
}

// The society, event and address are made up.
export default function GardenParty() {
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto grid max-w-3xl items-center gap-8 rounded-xl border bg-card p-6 text-card-foreground sm:grid-cols-[minmax(0,1fr)_14rem] sm:p-10">
        <div>
          <p className="text-sm text-muted-foreground">Mill Lane Allotment Society</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-balance">Summer garden party</h1>
          <p className="mt-4 leading-relaxed">
            Saturday 12 June, 2 pm until the light goes. Bring a dish to share and something you grew, however small.
          </p>
          <dl className="mt-6 space-y-2 text-sm">
            <div className="flex gap-3">
              <dt className="w-16 text-muted-foreground">Where</dt>
              <dd>The orchard plots, gate C</dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-16 text-muted-foreground">Music</dt>
              <dd>The Bramble Band from 4 pm</dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-16 text-muted-foreground">Reply</dt>
              <dd>By 1 June, so we know how much lemonade to make</dd>
            </div>
          </dl>
          <button
            type="button"
            className="mt-6 inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            I&apos;ll be there
          </button>
        </div>
        <div className="flex justify-center">
          <Pinwheel colors={["#e0473b", "#f2a600", "#00a888", "#257de0"]} />
        </div>
      </div>
    </div>
  )
}
