"use client"

import { ArrowDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { beats, intro, restaurant } from "@/registry/default/blocks/dinner-rush/components/dinner-rush-data"
import { DinnerRushPlate } from "@/registry/default/blocks/dinner-rush/components/dinner-rush-plate"
import { clockAt, drawKitchen, palette, progressAt } from "@/registry/default/blocks/dinner-rush/components/dinner-rush-scene"
import { ScrollStory } from "@/registry/default/ui/scroll-story"

const STORY_BEATS = beats.map((beat, index) => {
  const next = beats[index + 1]
  return {
    from: progressAt(beat.at) - (index === 0 ? 0.01 : 0),
    to: next ? progressAt(next.at) : 1,
    content: (
      <p className="max-w-sm text-lg leading-snug text-balance sm:text-xl">
        <span className="block text-sm font-semibold tabular-nums" style={{ color: palette.accent }}>
          {clockAt(beat.at)}
        </span>
        <span className="mt-1 block">{beat.text}</span>
      </p>
    ),
  }
})

const link =
  "rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#f2ede4]"

/** A restaurant's ninety seconds of service, scrubbed by scroll, and then you plate a dish. */
export function DinnerRush({ className }: { className?: string }) {
  return (
    <div
      className={cn("min-h-svh antialiased", className)}
      style={{
        backgroundColor: palette.paper,
        color: palette.ink,
        fontFamily: "var(--font-rush, ui-serif), Georgia, serif",
        ["--tw-ring-color" as string]: palette.accent,
      }}
    >
      <header
        className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between gap-4 px-4 sm:px-6"
        style={{ backgroundColor: palette.paper }}
      >
        <a href="#top" className={cn(link, "text-lg font-semibold tracking-tight")}>
          {restaurant.name}
        </a>
        <nav aria-label="Main" className="flex items-center gap-5 text-sm font-medium">
          <a href="#plate-it" className={link}>
            Plate one
          </a>
          <a href="#book" className={link}>
            Book a table
          </a>
        </nav>
      </header>

      <main id="top">
        <ScrollStory
          label="Table 12's mains, from the call to the pass"
          length={9}
          draw={drawKitchen}
          showProgress={false}
          stageClassName="text-[#1f1c18]"
          beatsClassName="pb-10 sm:pb-12 lg:inset-y-0 lg:right-auto lg:w-[36%] lg:content-center lg:p-10 lg:pl-12"
          intro={
            <div className="flex h-full flex-col justify-end px-6 pb-14 sm:px-10 lg:w-[36%] lg:justify-center lg:pr-0 lg:pb-0 lg:pl-12">
              <h1 className="text-5xl leading-[1.02] font-medium tracking-tight text-balance sm:text-6xl">{intro.title}</h1>
              <p className="mt-5 max-w-sm text-lg leading-relaxed text-balance" style={{ color: palette.muted }}>
                {intro.lede}
              </p>
              <p className="mt-8 inline-flex items-center gap-2 text-sm font-medium">
                <ArrowDown aria-hidden="true" className="size-4 motion-safe:animate-bounce" />
                {intro.cue}
              </p>
            </div>
          }
          beats={STORY_BEATS}
        />

        <DinnerRushPlate id="plate-it" className="scroll-mt-14 border-t border-[#1f1c18]/15" />
      </main>

      <footer id="book" tabIndex={-1} className="scroll-mt-14 border-t border-[#1f1c18]/15 outline-none">
        <div className="mx-auto grid max-w-5xl gap-8 px-6 py-14 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <h2 className="text-2xl font-medium tracking-tight">Book a table</h2>
            <p className="mt-2 max-w-xs leading-relaxed" style={{ color: palette.muted }}>
              Forty-eight covers, one sitting from six and another from half eight.
            </p>
          </div>
          <div className="text-sm leading-relaxed">
            <p className="font-semibold">Find us</p>
            <p style={{ color: palette.muted }}>{restaurant.address}</p>
            <p style={{ color: palette.muted }}>{restaurant.hours}</p>
          </div>
          <div className="text-sm leading-relaxed">
            <p className="font-semibold">Ask us</p>
            <p>
              <a href={`mailto:${restaurant.email}`} className={link}>
                {restaurant.email}
              </a>
            </p>
            <p>
              <a href={`tel:${restaurant.phone.replace(/\s/g, "")}`} className={link}>
                {restaurant.phone}
              </a>
            </p>
          </div>
        </div>
        <p className="mx-auto max-w-5xl px-6 pb-10 text-sm" style={{ color: palette.muted }}>
          © 2026 {restaurant.name}
        </p>
      </footer>
    </div>
  )
}
