import { RadarChart } from "@/registry/default/ui/radar-chart"

export const meta = {
  title: "Laptop review",
  description: "A review site's head-to-head of two laptops, scored out of ten, beside the verdict.",
}

// The laptops, scores and review are made up.
const specs = [
  { label: "Battery, video playback", a: "17 h 40 min", b: "13 h 05 min" },
  { label: "Weight", a: "1.42 kg", b: "1.09 kg" },
  { label: "Screen", a: '14" 2880×1800, 120 Hz', b: '13.3" 2560×1600, 60 Hz' },
  { label: "Ports", a: "2× USB-C, USB-A, HDMI, SD", b: "2× USB-C" },
  { label: "Price as tested", a: "£1,349", b: "£1,199" },
]

export default function LaptopReview() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <article className="mx-auto max-w-4xl">
        <p className="text-sm text-muted-foreground">Reviews · Laptops</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-balance">Kestrel 14 vs Orrin Air 13: which thin laptop to buy</h1>
        <div className="mt-6 grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <RadarChart
            label="Kestrel 14 and Orrin Air 13, scored out of 10"
            axes={["Battery", "Performance", "Screen", "Keyboard", "Portability", "Ports"]}
            series={[
              { label: "Kestrel 14", values: [9, 8, 9, 8, 6, 8] },
              { label: "Orrin Air 13", values: [7, 7, 8, 7, 9, 4] },
            ]}
            max={10}
            size={340}
          />
          <div>
            <h2 className="font-semibold tracking-tight">Verdict</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              The Kestrel lasts longer, has the better screen and keeps the ports you still need. The Orrin is the one to carry all day: a
              third lighter, and quiet enough for a library. If you plug in a lot of things, get the Kestrel.
            </p>
            <table className="mt-6 w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-2 pr-3 font-medium">
                    <span className="sr-only">Spec</span>
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Kestrel 14
                  </th>
                  <th scope="col" className="py-2 font-medium">
                    Orrin Air 13
                  </th>
                </tr>
              </thead>
              <tbody>
                {specs.map((s) => (
                  <tr key={s.label} className="border-b last:border-0">
                    <th scope="row" className="py-2 pr-3 text-left font-normal text-muted-foreground">
                      {s.label}
                    </th>
                    <td className="py-2 pr-3">{s.a}</td>
                    <td className="py-2">{s.b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </article>
    </div>
  )
}
