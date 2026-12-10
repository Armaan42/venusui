import { MarbleRun } from "@/registry/default/ui/marble-run"

export const meta = {
  title: "Museum exhibit",
  description: "A science centre's page for its marble run exhibit, explaining where a falling marble's energy goes.",
}

// The museum and exhibit are made up.
export default function MuseumExhibit() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto grid max-w-4xl items-start gap-10 md:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="flex justify-center">
          <MarbleRun />
        </div>
        <article>
          <p className="text-sm text-muted-foreground">Kettleworth Discovery Centre · Hall of Motion</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Where does the marble&apos;s energy go?</h1>
          <p className="mt-4 leading-relaxed">
            Lifted to the funnel, a marble stores energy from its height. As it falls and rolls, that stored energy turns into movement.
            Each time it drops off a ramp and taps a chime, a little goes into sound.
          </p>
          <p className="mt-3 leading-relaxed">
            By the time it reaches the cup, almost all of it has become sound and a tiny bit of heat. That&apos;s why it never climbs back
            up on its own.
          </p>
          <h2 className="mt-6 font-semibold tracking-tight">Try this</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
            <li>Drop three marbles quickly. Do the chimes ever play at the same time?</li>
            <li>Count the seconds from funnel to cup. Is it the same every time?</li>
          </ul>
        </article>
      </div>
    </div>
  )
}
