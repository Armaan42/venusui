import { ScatterPlot } from "@/registry/default/ui/scatter-plot"

export const meta = {
  title: "Flat hunting",
  description: "A scatter plot in a lettings search comparing rent with floor space, grouped by area and sized by commute time.",
}

// The flats, areas and rents are made up.
const flats = [
  { label: "2 bed, Canal Street", x: 58, y: 1450, size: 18, group: "riverside" },
  { label: "1 bed, Mill Lane", x: 41, y: 1180, size: 15, group: "riverside" },
  { label: "2 bed, Wharf Road", x: 66, y: 1620, size: 20, group: "riverside" },
  { label: "Studio, Quay Court", x: 29, y: 940, size: 12, group: "riverside" },
  { label: "2 bed, Orchard Rise", x: 71, y: 1260, size: 34, group: "hillside" },
  { label: "3 bed, Beech Avenue", x: 88, y: 1490, size: 38, group: "hillside" },
  { label: "1 bed, Hawthorn Close", x: 46, y: 960, size: 31, group: "hillside" },
  { label: "1 bed, Station Road", x: 38, y: 1310, size: 8, group: "centre" },
  { label: "2 bed, Market Row", x: 54, y: 1720, size: 6, group: "centre" },
  { label: "Studio, Bell Yard", x: 26, y: 1090, size: 5, group: "centre" },
  { label: "2 bed, Abbey Street", x: 62, y: 1840, size: 9, group: "centre" },
]

export default function FlatHunting() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-semibold tracking-tight">11 flats match your search</h1>
        <p className="mt-1 text-sm text-muted-foreground">Up to £1,900 a month · 1 bedroom or more · within 40 minutes of work</p>
        <section className="mt-6 rounded-xl border p-5">
          <h2 className="font-semibold tracking-tight">Rent against space</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Dots below the line give you more room for the money. Bigger dots mean a longer commute.
          </p>
          <ScatterPlot
            data={flats}
            label="Monthly rent against floor space for 11 flats"
            xLabel="Floor space"
            yLabel="Rent a month"
            sizeLabel="Commute"
            groups={[
              { key: "centre", label: "Centre" },
              { key: "riverside", label: "Riverside" },
              { key: "hillside", label: "Hillside" },
            ]}
            formatX={(v) => `${v} m²`}
            formatY={(v) => `£${v.toLocaleString("en-GB")}`}
            formatSize={(v) => `${v} min`}
            height={360}
            trend
          />
        </section>
      </div>
    </div>
  )
}
