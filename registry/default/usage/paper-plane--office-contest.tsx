"use client"

import * as React from "react"

import { PaperPlane } from "@/registry/default/ui/paper-plane"

export const meta = {
  title: "Office paper plane contest",
  description: "A Friday office contest page: fold and throw a plane, and your best distance joins the leaderboard.",
}

// The company and colleagues are made up.
const others = [
  { name: "Marta (Finance)", metres: 14.2 },
  { name: "Jonah (Design)", metres: 12.8 },
  { name: "Aisha (Support)", metres: 11.5 },
  { name: "Callum (Sales)", metres: 9.1 },
]

export default function OfficeContest() {
  const [best, setBest] = React.useState<number | null>(null)
  const board = [...others, ...(best === null ? [] : [{ name: "You", metres: best }])].sort((a, b) => b.metres - a.metres)
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm text-muted-foreground">Quayside Labs · Friday social</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Paper plane contest</h1>
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <section className="rounded-xl border bg-card p-4 text-card-foreground sm:p-5">
            <PaperPlane onLand={(m) => setBest((b) => (b === null || m > b ? m : b))} />
          </section>
          <section className="rounded-xl border bg-card p-5 text-card-foreground">
            <h2 className="font-semibold tracking-tight">Leaderboard</h2>
            <ol className="mt-3 space-y-2 text-sm">
              {board.map((p, i) => (
                <li key={p.name} className={p.name === "You" ? "flex justify-between font-semibold" : "flex justify-between"}>
                  <span>
                    {i + 1}. {p.name}
                  </span>
                  <span className="tabular-nums">{p.metres.toFixed(1)} m</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm text-muted-foreground">The winner picks next week&apos;s lunch spot.</p>
          </section>
        </div>
      </div>
    </div>
  )
}
