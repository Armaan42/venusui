"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { beats, intro, STOP_SECONDS, team } from "@/registry/default/blocks/pit-stop/components/pit-stop-data"
import { clockAt, palette, progressAtTime, stopTimeAt, storyPlan } from "@/registry/default/blocks/pit-stop/components/pit-stop-scene"
import { PitStopWheel } from "@/registry/default/blocks/pit-stop/components/pit-stop-wheel"
import { usePitWorld } from "@/registry/default/blocks/pit-stop/components/pit-stop-world"
import { ScrollStory } from "@/registry/default/ui/scroll-story"

const STORY_BEATS = beats.map((beat, index) => {
  const next = beats[index + 1]
  return {
    from: progressAtTime(beat.at),
    to: next ? progressAtTime(next.at) : 1,
    content: (
      <p className="max-w-[34rem] text-xl leading-snug font-medium tracking-tight text-balance sm:text-[1.6rem]">
        {/* The last line starts with the time itself. */}
        {beat.at <= STOP_SECONDS ? <span className="sr-only">{beat.at < 0 ? "Coming in. " : `${clockAt(beat.at)} seconds. `}</span> : null}
        {beat.text}
      </p>
    ),
  }
})

const link =
  "rounded-sm underline-offset-4 outline-none transition-colors hover:text-[#eef0ee] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101214]"

/** A race team's page told as one pit stop in 3D, played by scroll; then you work a wheel. */
export function PitStop({ className }: { className?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const { worldRef, redrawRef } = usePitWorld(canvasRef)
  const progressRef = React.useRef(0)
  React.useEffect(() => {
    redrawRef.current = () => worldRef.current?.render(stopTimeAt(progressRef.current), storyPlan, "story")
  }, [worldRef, redrawRef])

  return (
    <div
      className={cn("min-h-svh antialiased", className)}
      style={{
        backgroundColor: palette.asphalt,
        color: palette.paint,
        fontFamily: "var(--font-pit, ui-sans-serif), system-ui, sans-serif",
        ["--tw-ring-color" as string]: palette.go,
      }}
    >
      <header
        className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between gap-4 px-5 sm:px-8"
        style={{ backgroundColor: palette.asphalt }}
      >
        <a href="#top" className={cn(link, "text-[15px] font-semibold tracking-tight")}>
          {team.name}
        </a>
        <nav aria-label="Main" className="flex items-center gap-6 text-[13px]" style={{ color: palette.muted }}>
          <a href="#take-a-corner" className={link}>
            Take a corner
          </a>
          <a href="#join" className={link}>
            Join the crew
          </a>
        </nav>
      </header>

      <main id="top">
        <ScrollStory
          label="One pit stop, from the pit lane to the green light"
          length={10}
          scene={
            <>
              <canvas ref={canvasRef} className="block size-full" />
              {/* A soft vignette, and a fade at the bottom so the lines of the story read over the scene. */}
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(16,18,20,0.75))]" />
              <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#101214] via-[#101214]/70 to-transparent" />
            </>
          }
          onProgress={(progress) => {
            progressRef.current = progress
            redrawRef.current?.()
          }}
          formatProgress={(progress) => clockAt(stopTimeAt(progress))}
          progressClassName="top-auto right-auto bottom-6 left-5 text-[13px] tracking-wide text-[#969b9e] sm:bottom-8 sm:left-8"
          beatsClassName="justify-items-center px-6 pb-16 text-center sm:pb-20"
          intro={
            <div className="flex h-full flex-col items-center justify-end px-6 pb-16 text-center sm:pb-20">
              <h1 className="max-w-xl text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-[2.6rem]">{intro.title}</h1>
              <p className="mt-6 flex flex-col items-center gap-3 text-[13px]" style={{ color: palette.muted }}>
                {intro.cue}
                <span aria-hidden="true" className="block h-8 w-px bg-[#eef0ee]/40 motion-safe:animate-pulse" />
              </p>
            </div>
          }
          beats={STORY_BEATS}
        />

        <PitStopWheel id="take-a-corner" className="scroll-mt-14 border-t border-[#eef0ee]/12" />
      </main>

      <footer id="join" tabIndex={-1} className="scroll-mt-14 border-t border-[#eef0ee]/12 outline-none">
        <div className="mx-auto grid max-w-5xl gap-10 px-6 py-16 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Join the pit crew</h2>
            <p className="mt-3 max-w-xs leading-relaxed" style={{ color: palette.muted }}>
              Mechanics, fabricators and anyone quick with their hands. We teach the rest, one corner at a time.
            </p>
          </div>
          <div className="text-sm leading-relaxed">
            <p>{team.trials}</p>
            <p style={{ color: palette.muted }}>{team.base}</p>
          </div>
          <div className="text-sm leading-relaxed">
            <p>Ask us</p>
            <p style={{ color: palette.muted }}>
              <a href={`mailto:${team.email}`} className={link}>
                {team.email}
              </a>
            </p>
          </div>
        </div>
        <p className="mx-auto max-w-5xl px-6 pb-10 text-[13px]" style={{ color: palette.muted }}>
          © 2026 {team.name}
        </p>
      </footer>
    </div>
  )
}
