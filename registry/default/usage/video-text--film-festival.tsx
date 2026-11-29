import { VideoText } from "@/registry/default/ui/video-text"

export const meta = {
  title: "Short film festival hero",
  description:
    "Video text at the top of a short film festival's site: footage plays inside the festival's name, with dates and tickets below.",
}

// The festival is made up. The footage shows VenusUI's own templates.
export default function FilmFestival() {
  return (
    <div className="dark flex min-h-svh flex-col bg-background px-4 py-8 text-foreground sm:px-10">
      <header className="flex items-center justify-between text-sm">
        <span className="font-semibold tracking-tight">Lisbon Shorts</span>
        <a href="#" className="underline underline-offset-4">
          Programme
        </a>
      </header>
      <div className="my-auto py-16">
        <VideoText as="h1" src="/media/venusui-loop.webm" className="text-[24vw] leading-[0.8] font-black tracking-tighter">
          SHORTS
        </VideoText>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          <p className="max-w-md text-lg text-muted-foreground">
            Sixty films under fifteen minutes, from forty countries. Three nights by the river.
          </p>
          <div className="flex items-center gap-4">
            <p className="text-sm">
              <span className="block font-medium">12 – 14 June</span>
              <span className="text-muted-foreground">Cinema São Jorge</span>
            </p>
            <a
              href="#"
              className="rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background outline-none hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              Get passes
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
