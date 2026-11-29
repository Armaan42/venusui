import { CalendarDays } from "lucide-react"

import { CircularText } from "@/registry/default/ui/circular-text"

export const meta = {
  title: "Restaurant booking badge",
  description: "A turning circular-text badge on a restaurant's hero photo that links to table booking.",
}

// Kiln Corner is a made-up restaurant.
export default function RestaurantHero() {
  return (
    <div className="relative isolate flex min-h-svh flex-col justify-end overflow-hidden px-6 py-10 text-white sm:px-12">
      <img
        src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=2000&h=1300&fit=crop&auto=format&q=80"
        alt="The dining room: wooden tables, black chairs and warm pendant lights"
        className="absolute inset-0 -z-10 size-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/80 via-black/30 to-black/20" />
      <p className="absolute top-8 left-6 font-semibold tracking-tight sm:left-12">Kiln Corner</p>
      <div className="flex flex-wrap items-end justify-between gap-8">
        <div>
          <h1 className="max-w-xl text-5xl font-semibold tracking-tight text-balance sm:text-7xl">Wood-fired, every night</h1>
          <p className="mt-4 max-w-md text-lg text-white/85">Seasonal plates cooked over oak, in an old pottery kiln by the river.</p>
        </div>
        <a href="#" aria-label="Book a table" className="rounded-full outline-none focus-visible:ring-4 focus-visible:ring-white/60">
          <CircularText text="Book a table • Open every night • " size={150} className="text-white">
            <span className="grid size-14 place-items-center rounded-full bg-amber-400 text-neutral-950">
              <CalendarDays aria-hidden="true" className="size-6" />
            </span>
          </CircularText>
        </a>
      </div>
    </div>
  )
}
