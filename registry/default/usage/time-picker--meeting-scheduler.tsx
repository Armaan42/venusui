"use client"

import * as React from "react"

import { TimePicker } from "@/registry/default/ui/time-picker"

export const meta = {
  title: "Meeting across time zones",
  description: "A time picker in a meeting scheduler: set the time in Lisbon and see it for the guests in New York, Bengaluru and Tokyo.",
}

// The meeting and guests are made up.
const guests = [
  { name: "Ines Duarte", place: "Lisbon" },
  { name: "Marco Serrano", place: "New York" },
  { name: "Priya Raman", place: "Bengaluru" },
  { name: "Yuki Sato", place: "Tokyo" },
]

export default function MeetingScheduler() {
  const [start, setStart] = React.useState<string | null>("15:00")
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-xl">
        <p className="text-sm text-muted-foreground">New meeting</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Quarterly design review</h1>
        <p className="mt-1 text-sm text-muted-foreground">45 minutes · Video call</p>
        <div className="mt-6 rounded-xl border p-5">
          <TimePicker
            label="Start time (Lisbon)"
            value={start}
            onValueChange={setStart}
            timeZone="Europe/Lisbon"
            compareZones={["America/New_York", "Asia/Kolkata", "Asia/Tokyo"]}
            min="07:00"
            max="20:00"
            step={30}
            className="max-w-none"
          />
          <h2 className="mt-6 text-sm font-medium">Guests</h2>
          <ul className="mt-2 divide-y text-sm">
            {guests.map((g) => (
              <li key={g.name} className="flex justify-between py-2">
                <span>{g.name}</span>
                <span className="text-muted-foreground">{g.place}</span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            disabled={!start}
            className="mt-5 h-10 w-full rounded-md bg-primary text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
          >
            Send invites
          </button>
        </div>
      </div>
    </div>
  )
}
