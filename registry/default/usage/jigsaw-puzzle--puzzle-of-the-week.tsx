"use client"

import * as React from "react"

import { JigsawPuzzle } from "@/registry/default/ui/jigsaw-puzzle"

export const meta = {
  title: "Puzzle of the week",
  description: "A travel club's newsletter page with a photo jigsaw from a member's trip and the time it took to finish.",
}

// The club, member and story are made up.
export default function PuzzleOfTheWeek() {
  const [time, setTime] = React.useState<number | null>(null)
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <article className="mx-auto max-w-3xl">
        <p className="text-sm text-muted-foreground">Lantern Lane Travel Club · Week 49</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Puzzle of the week: an old street in Kyoto</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Members&apos; photo by Ines, taken at dusk on the walk up to the temple. Drag the pieces into place, or use the arrow keys.
        </p>
        <div className="mt-6">
          <JigsawPuzzle
            src="https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200&h=900&fit=crop&auto=format&q=80"
            alt="A pagoda at the end of an old street in Kyoto at dusk"
            rows={3}
            cols={4}
            onSolve={setTime}
          />
        </div>
        <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
          {time === null
            ? "This week's fastest member finished in 1:52."
            : `You finished in ${Math.floor(time / 60)}:${String(Math.round(time % 60)).padStart(2, "0")}. This week's fastest member took 1:52.`}
        </p>
      </article>
    </div>
  )
}
