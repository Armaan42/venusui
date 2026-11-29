import { HorizontalScrollGallery } from "@/registry/default/ui/horizontal-scroll-gallery"

const places = [
  {
    id: "1493976040374-85c8e12f0c0e",
    name: "Kyoto",
    note: "Old streets at dusk",
    alt: "A narrow street of wooden houses in Kyoto at dusk",
  },
  {
    id: "1533105079780-92b9be482077",
    name: "Santorini",
    note: "White houses over the sea",
    alt: "White houses on a cliff above a deep blue sea",
  },
  {
    id: "1501785888041-af3ef285b470",
    name: "Dolomites",
    note: "A lake below the peaks",
    alt: "A rowing boat on a turquoise mountain lake",
  },
  {
    id: "1523906834658-6e24ef2386f9",
    name: "Venice",
    note: "Canals and bridges",
    alt: "A stone bridge over a canal lined with old buildings",
  },
  {
    id: "1476610182048-b716b8518aae",
    name: "South Iceland",
    note: "Waterfalls and green cliffs",
    alt: "A tall waterfall falling from a green cliff",
  },
  { id: "1490806843957-31f4c9a91c65", name: "Mount Fuji", note: "Blossom in April", alt: "A snow-capped volcano framed by cherry blossom" },
]

export default function HorizontalScrollGalleryDemo() {
  return (
    <div className="w-full">
      <p className="px-6 py-16 text-center text-muted-foreground">Scroll down: the row moves sideways.</p>
      <HorizontalScrollGallery
        label="Places"
        header={<h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">Six places to see in spring</h2>}
      >
        {places.map((place) => (
          <figure key={place.id} className="m-0 w-[72vw] sm:w-[22rem]">
            <img
              src={`https://images.unsplash.com/photo-${place.id}?w=700&h=860&fit=crop&auto=format&q=80`}
              alt={place.alt}
              className="aspect-[4/5] w-full rounded-2xl object-cover"
            />
            <figcaption className="mt-3">
              <span className="block font-medium">{place.name}</span>
              <span className="text-sm text-muted-foreground">{place.note}</span>
            </figcaption>
          </figure>
        ))}
      </HorizontalScrollGallery>
      <p className="px-6 py-24 text-center text-muted-foreground">And the page carries on.</p>
    </div>
  )
}
