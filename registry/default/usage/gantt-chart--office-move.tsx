"use client"

import * as React from "react"

import { GanttChart, type GanttTask } from "@/registry/default/ui/gantt-chart"

export const meta = {
  title: "Office move plan",
  description: "An operations team's plan for moving offices, with tasks you can drag to new dates and a note of the last change.",
}

// The company, people and dates are made up.
const tasks: GanttTask[] = [
  { id: "lease", name: "Sign new lease", start: "2026-12-07", end: "2026-12-11", progress: 1, color: "#00a888" },
  { id: "survey", name: "Floor survey", start: "2026-12-14", end: "2026-12-16", progress: 0.5 },
  { id: "network", name: "Network and Wi-Fi", start: "2026-12-17", end: "2027-01-08", progress: 0 },
  { id: "furniture", name: "Order furniture", start: "2026-12-14", end: "2026-12-18", progress: 0.2 },
  { id: "delivery", name: "Furniture delivery", start: "2027-01-04", end: "2027-01-06" },
  { id: "pack", name: "Pack desks", start: "2027-01-11", end: "2027-01-13", color: "#f2a600" },
  { id: "move", name: "Moving day", start: "2027-01-15", end: "2027-01-15", color: "#e0473b" },
]

export default function OfficeMove() {
  const [note, setNote] = React.useState("No changes yet.")
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm text-muted-foreground">Brightwell Studio · Operations</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Moving to Canal Street</h1>
        <div className="mt-6 rounded-xl border bg-card p-4 text-card-foreground sm:p-5">
          <GanttChart
            label="Office move plan"
            today="2026-12-10"
            defaultTasks={tasks}
            onTasksChange={(next) => {
              const changed = next.find((t, i) => t.start !== tasks[i].start || t.end !== tasks[i].end)
              setNote(changed ? `${changed.name} now runs ${changed.start} to ${changed.end}.` : "Back to the original plan.")
            }}
          />
        </div>
        <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
          {note}
        </p>
      </div>
    </div>
  )
}
