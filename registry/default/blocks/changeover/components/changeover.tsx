"use client"

import { cn } from "@/lib/utils"
import { beats, club, intro, type Beat } from "@/registry/default/blocks/changeover/components/changeover-data"
import {
  changes,
  clockAt,
  drawRace,
  palette,
  progressAtTime,
  raceTimeAt,
} from "@/registry/default/blocks/changeover/components/changeover-scene"
import { ChangeoverTake } from "@/registry/default/blocks/changeover/components/changeover-take"
import { ScrollStory } from "@/registry/default/ui/scroll-story"

/** The second of the race a line is pinned to. */
function secondOf(at: Beat["at"]) {
  if ("second" in at) return at.second
  const change = changes[at.change - 1]
  return at.moment === "waiting" ? change.go - 1.3 : at.moment === "go" ? change.go : change.hand - 0.25
}

const STORY_BEATS = beats.map((beat, index) => {
  const next = beats[index + 1]
  const second = secondOf(beat.at)
  return {
    from: index === 0 ? progressAtTime(0) - 0.01 : progressAtTime(second),
    to: next ? progressAtTime(secondOf(next.at)) : 1,
    content: (
      <p className="max-w-[34rem] text-xl leading-snug text-balance sm:text-[1.65rem]">
        <span className="sr-only">{clockAt(second)} seconds. </span>
        {beat.text}
      </p>
    ),
  }
})

const link =
  "rounded-sm underline-offset-4 outline-none transition-colors hover:text-[#ece8e1] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111312]"

/** A relay team's 4 × 100 m, from above, played by scroll; then you time a changeover. */
export function Changeover({ className }: { className?: string }) {
  return (
    <div
      className={cn("min-h-svh antialiased", className)}
      style={{
        backgroundColor: palette.night,
        color: palette.chalk,
        fontFamily: "var(--font-changeover, ui-serif), Georgia, serif",
        ["--tw-ring-color" as string]: palette.ember,
      }}
    >
      <header
        className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between gap-4 px-5 sm:px-8"
        style={{ backgroundColor: palette.night }}
      >
        <a href="#top" className={cn(link, "text-[15px] font-medium tracking-tight")}>
          {club.name}
        </a>
        <nav aria-label="Main" className="flex items-center gap-6 text-[13px]" style={{ color: palette.muted }}>
          <a href="#take-it" className={link}>
            Take it
          </a>
          <a href="#join" className={link}>
            Join the club
          </a>
        </nav>
      </header>

      <main id="top">
        <ScrollStory
          label="The 4 × 100 m relay, from the gun to the line"
          length={10}
          draw={drawRace}
          formatProgress={(progress) => clockAt(raceTimeAt(progress))}
          progressClassName="top-auto right-auto bottom-6 left-5 text-[13px] tracking-wide text-[#9a968e] sm:bottom-8 sm:left-8"
          beatsClassName="justify-items-center px-6 pb-16 text-center sm:pb-20"
          intro={
            <div className="flex h-full flex-col items-center justify-end px-6 pb-16 text-center sm:pb-20">
              <h1 className="max-w-xl text-3xl leading-tight font-normal tracking-tight text-balance sm:text-[2.6rem]">{intro.title}</h1>
              <p className="mt-6 flex flex-col items-center gap-3 text-[13px]" style={{ color: palette.muted }}>
                {intro.cue}
                <span aria-hidden="true" className="block h-8 w-px bg-[#ece8e1]/40 motion-safe:animate-pulse" />
              </p>
            </div>
          }
          beats={STORY_BEATS}
        />

        <ChangeoverTake id="take-it" className="scroll-mt-14 border-t border-[#ece8e1]/12" />
      </main>

      <footer id="join" tabIndex={-1} className="scroll-mt-14 border-t border-[#ece8e1]/12 outline-none">
        <div className="mx-auto grid max-w-5xl gap-10 px-6 py-16 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <h2 className="text-2xl font-normal tracking-tight">Join the club</h2>
            <p className="mt-3 max-w-xs leading-relaxed" style={{ color: palette.muted }}>
              Sprinters, hurdlers and anyone who wants to learn a clean changeover. First three sessions are free.
            </p>
          </div>
          <div className="text-sm leading-relaxed">
            <p>Train with us</p>
            <p style={{ color: palette.muted }}>{club.training}</p>
            <p style={{ color: palette.muted }}>{club.track}</p>
          </div>
          <div className="text-sm leading-relaxed">
            <p>Ask us</p>
            <p style={{ color: palette.muted }}>
              <a href={`mailto:${club.email}`} className={link}>
                {club.email}
              </a>
            </p>
          </div>
        </div>
        <p className="mx-auto max-w-5xl px-6 pb-10 text-[13px]" style={{ color: palette.muted }}>
          © 2026 {club.name}
        </p>
      </footer>
    </div>
  )
}
