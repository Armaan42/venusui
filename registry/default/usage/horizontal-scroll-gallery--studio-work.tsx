import { HorizontalScrollGallery } from "@/registry/default/ui/horizontal-scroll-gallery"

export const meta = {
  title: "Studio work section",
  description: "A horizontal scroll gallery on a design studio's home page: the projects slide past as visitors scroll down.",
}

// Arcwell and its clients are made up.
const projects = [
  {
    id: "1505740420928-5e560c06d30e",
    client: "Tidewell Audio",
    title: "A launch site you can hear",
    alt: "Black headphones on a yellow background",
  },
  {
    id: "1566073771259-6a8506099945",
    client: "Halden Retreats",
    title: "Booking in three taps",
    alt: "A hotel pool with sun loungers beside a wooden lodge",
  },
  {
    id: "1523275335684-37898b6baf30",
    client: "Copperleaf",
    title: "A quieter brand for a fitness watch",
    alt: "Two white smartwatches on a grey surface",
  },
  {
    id: "1517248135467-4c7edcad34c4",
    client: "Kiln Corner Café",
    title: "Ordering ahead, without the queue",
    alt: "A café with wooden tables and warm lights",
  },
  {
    id: "1487958449943-2429e8be8625",
    client: "Oakline Architects",
    title: "A portfolio that steps aside",
    alt: "A white angular building against a pale sky",
  },
]

export default function StudioWork() {
  return (
    <div className="bg-background text-foreground">
      <header className="mx-auto flex min-h-[70svh] max-w-5xl flex-col justify-center px-6">
        <p className="text-sm font-semibold tracking-tight">Arcwell</p>
        <h1 className="mt-6 max-w-2xl text-5xl font-semibold tracking-tight text-balance sm:text-7xl">Design, build and grow</h1>
        <p className="mt-6 text-muted-foreground">Scroll for recent work.</p>
      </header>
      <HorizontalScrollGallery
        label="Recent work"
        header={
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">Recent work</h2>
            <a href="#" className="text-sm underline underline-offset-4">
              All projects
            </a>
          </div>
        }
      >
        {projects.map((project) => (
          <a key={project.id} href="#" className="group block w-[78vw] outline-none sm:w-[30rem]">
            <span className="block overflow-hidden rounded-2xl">
              <img
                src={`https://images.unsplash.com/photo-${project.id}?w=960&h=640&fit=crop&auto=format&q=80`}
                alt={project.alt}
                className="aspect-[3/2] w-full object-cover transition-transform duration-700 group-hover:scale-105 group-focus-visible:scale-105 motion-reduce:transition-none"
              />
            </span>
            <span className="mt-4 block text-sm text-muted-foreground">{project.client}</span>
            <span className="block text-xl font-medium group-focus-visible:underline">{project.title}</span>
          </a>
        ))}
      </HorizontalScrollGallery>
      <footer className="mx-auto max-w-5xl px-6 py-24 text-muted-foreground">Arcwell Studio · Lisbon</footer>
    </div>
  )
}
