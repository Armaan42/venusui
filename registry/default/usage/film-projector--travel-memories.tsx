import { FilmProjector } from "@/registry/default/ui/film-projector"

export const meta = {
  title: "Travel memories",
  description: "A film projector playing a family's trip photos on a shared album page, next to the trip details.",
}

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?w=1200&h=750&fit=crop&auto=format&q=80`

// The family and the trip are made up.
export default function TravelMemories() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm text-muted-foreground">The Okafor album · Shared with 6 people</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Alps and lakes, August</h1>
        <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <FilmProjector
            label="Alps and lakes, August"
            interval={5000}
            slides={[
              { src: photo("1506905925346-21bda4d32df4"), alt: "Snowy peaks above a sea of cloud", caption: "Day 2 · Above the inversion" },
              {
                src: photo("1464822759023-fed622ff2c3b"),
                alt: "A wide valley below snow-capped mountains",
                caption: "Day 3 · The long valley",
              },
              { src: photo("1501785888041-af3ef285b470"), alt: "Rowing boats on a turquoise lake", caption: "Day 5 · Boats for hire" },
              { src: photo("1476610182048-b716b8518aae"), alt: "A waterfall over green cliffs", caption: "Day 6 · After the rain" },
            ]}
          />
          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-muted-foreground">Dates</dt>
              <dd className="font-medium">9–16 August</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Photos</dt>
              <dd className="font-medium">4 picked from 212</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Added by</dt>
              <dd className="font-medium">Chidi, Ada and Grandpa Obi</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  )
}
