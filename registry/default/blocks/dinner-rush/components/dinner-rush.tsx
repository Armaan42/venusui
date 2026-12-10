"use client"

import { cn } from "@/lib/utils"
import { beats, intro, restaurant } from "@/registry/default/blocks/dinner-rush/components/dinner-rush-data"
import { DinnerRushPlate } from "@/registry/default/blocks/dinner-rush/components/dinner-rush-plate"
import { clockAt, drawKitchen, palette, progressAt, secondsAt } from "@/registry/default/blocks/dinner-rush/components/dinner-rush-scene"
import { ScrollStory } from "@/registry/default/ui/scroll-story"

const STORY_BEATS = beats.map((beat, index) => {
  const next = beats[index + 1]
  return {
    from: progressAt(beat.at) - (index === 0 ? 0.01 : 0),
    to: next ? progressAt(next.at) : 1,
    content: (
      <p className="max-w-[34rem] text-xl leading-snug text-balance sm:text-[1.65rem]">
        <span className="sr-only">{clockAt(beat.at)}. </span>
        {beat.text}
      </p>
    ),
  }
})

const link =
  "rounded-sm underline-offset-4 outline-none transition-colors hover:text-[#ece6dc] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#121311]"

/** A restaurant's ninety seconds of service, scrubbed by scroll, and then you plate a dish. */
export function DinnerRush({ className }: { className?: string }) {
  return (
    <div
      className={cn("min-h-svh antialiased", className)}
      style={{
        backgroundColor: palette.night,
        color: palette.chalk,
        fontFamily: "var(--font-rush, ui-serif), Georgia, serif",
        ["--tw-ring-color" as string]: palette.ember,
      }}
    >
      <header
        className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between gap-4 px-5 sm:px-8"
        style={{ backgroundColor: palette.night }}
      >
        <a href="#top" className={cn(link, "text-[15px] font-medium tracking-tight")}>
          {restaurant.name}
        </a>
        <nav aria-label="Main" className="flex items-center gap-6 text-[13px]" style={{ color: palette.muted }}>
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
          formatProgress={(progress) => clockAt(secondsAt(progress))}
          progressClassName="top-auto right-auto bottom-6 left-5 text-[13px] tracking-wide text-[#9b958b] sm:bottom-8 sm:left-8"
          beatsClassName="justify-items-center px-6 pb-16 text-center sm:pb-20"
          intro={
            <div className="flex h-full flex-col items-center justify-end px-6 pb-16 text-center sm:pb-20">
              <h1 className="max-w-xl text-3xl leading-tight font-normal tracking-tight text-balance sm:text-[2.6rem]">{intro.title}</h1>
              <p className="mt-6 flex flex-col items-center gap-3 text-[13px]" style={{ color: palette.muted }}>
                {intro.cue}
                <span aria-hidden="true" className="block h-8 w-px bg-[#ece6dc]/40 motion-safe:animate-pulse" />
              </p>
            </div>
          }
          beats={STORY_BEATS}
        />

        <DinnerRushPlate id="plate-it" className="scroll-mt-14 border-t border-[#ece6dc]/12" />
      </main>

      <footer id="book" tabIndex={-1} className="scroll-mt-14 border-t border-[#ece6dc]/12 outline-none">
        <div className="mx-auto grid max-w-5xl gap-10 px-6 py-16 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <h2 className="text-2xl font-normal tracking-tight">Book a table</h2>
            <p className="mt-3 max-w-xs leading-relaxed" style={{ color: palette.muted }}>
              Forty-eight covers, one sitting from six and another from half eight.
            </p>
          </div>
          <div className="text-sm leading-relaxed">
            <p>Find us</p>
            <p style={{ color: palette.muted }}>{restaurant.address}</p>
            <p style={{ color: palette.muted }}>{restaurant.hours}</p>
          </div>
          <div className="text-sm leading-relaxed">
            <p>Ask us</p>
            <p style={{ color: palette.muted }}>
              <a href={`mailto:${restaurant.email}`} className={link}>
                {restaurant.email}
              </a>
            </p>
            <p style={{ color: palette.muted }}>
              <a href={`tel:${restaurant.phone.replace(/\s/g, "")}`} className={link}>
                {restaurant.phone}
              </a>
            </p>
          </div>
        </div>
        <p className="mx-auto max-w-5xl px-6 pb-10 text-[13px]" style={{ color: palette.muted }}>
          © 2026 {restaurant.name}
        </p>
      </footer>
    </div>
  )
}
