import { FilmProjector } from "@/registry/default/ui/film-projector"

export default function FilmProjectorDemo() {
  return (
    <FilmProjector
      label="Holiday slides"
      slides={[
        {
          src: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=750&fit=crop&auto=format&q=80",
          alt: "Snowy peaks above a sea of cloud",
          caption: "Above the inversion",
        },
        {
          src: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1200&h=750&fit=crop&auto=format&q=80",
          alt: "A wide valley below snow-capped mountains",
          caption: "The long valley",
        },
        {
          src: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=1200&h=750&fit=crop&auto=format&q=80",
          alt: "Rowing boats on a turquoise lake",
          caption: "Far shore",
        },
        {
          src: "https://images.unsplash.com/photo-1476610182048-b716b8518aae?w=1200&h=750&fit=crop&auto=format&q=80",
          alt: "A waterfall over green cliffs",
          caption: "After the rain",
        },
      ]}
    />
  )
}
