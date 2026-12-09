import { Lighthouse } from "@/registry/default/ui/lighthouse"

export const meta = {
  title: "Page not found",
  description: "A ferry company's 404 page, with the message over a lighthouse scene and a way back to the timetable.",
}

// The ferry company is made up.
export default function NotFound() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm font-medium">Saltmarsh Ferries</p>
        <Lighthouse className="mt-6">
          <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-4xl">We can&apos;t find that page</h1>
          <p className="mt-2 max-w-md text-sm text-white/80 sm:text-base">It may have moved when we changed the winter timetable.</p>
          <div className="mt-4">
            <a
              href="#"
              className="inline-flex h-9 items-center rounded-md bg-white px-4 text-sm font-medium text-neutral-900 hover:bg-white/90"
            >
              See sailing times
            </a>
          </div>
        </Lighthouse>
      </div>
    </div>
  )
}
