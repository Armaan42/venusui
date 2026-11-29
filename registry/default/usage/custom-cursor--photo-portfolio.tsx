import { CustomCursor } from "@/registry/default/ui/custom-cursor"

export const meta = {
  title: "Photographer's portfolio",
  description: "A custom cursor across a photographer's portfolio: it grows over links and says “View” over each series.",
}

// Ilse Varga is a made-up photographer.
const series = [
  { id: "1506905925346-21bda4d32df4", title: "Above the clouds", year: 2020, alt: "Mountain peaks above a sea of clouds" },
  { id: "1531366936337-7c912a4589a7", title: "Northern skies", year: 2023, alt: "Green and violet northern lights over snow" },
  { id: "1473580044384-7ba9967e16a0", title: "Dunes", year: 2018, alt: "Rippled sand dunes under a hazy sun" },
  { id: "1507525428034-b723cf961d3e", title: "Low tide", year: 2024, alt: "Waves on a sandy beach at sunset" },
]

export default function PhotoPortfolio() {
  return (
    <CustomCursor className="min-h-svh bg-background px-6 py-10 text-foreground sm:px-12">
      <header className="flex items-center justify-between">
        <span className="font-semibold tracking-tight">Ilse Varga</span>
        <nav aria-label="Main">
          <ul className="flex gap-6 text-sm">
            <li>
              <a href="#" className="hover:underline">
                Series
              </a>
            </li>
            <li>
              <a href="#" className="hover:underline">
                Prints
              </a>
            </li>
            <li>
              <a href="#" className="hover:underline">
                Contact
              </a>
            </li>
          </ul>
        </nav>
      </header>
      <h1 className="mt-16 max-w-2xl text-5xl font-semibold tracking-tight sm:text-7xl">Landscapes, slowly.</h1>
      <ul className="mt-12 grid list-none gap-8 p-0 sm:grid-cols-2">
        {series.map((item) => (
          <li key={item.id}>
            <a href="#" data-cursor="View" className="group block rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              <span className="block overflow-hidden rounded-2xl">
                <img
                  src={`https://images.unsplash.com/photo-${item.id}?w=900&h=700&fit=crop&auto=format&q=80`}
                  alt={item.alt}
                  className="aspect-[9/7] w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
                />
              </span>
              <span className="mt-3 flex justify-between text-sm">
                <span className="font-medium">{item.title}</span>
                <span className="text-muted-foreground tabular-nums">{item.year}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </CustomCursor>
  )
}
