"use client"

import * as React from "react"
import { Check } from "lucide-react"

import { confetti } from "@/registry/default/ui/confetti-burst"

export const meta = {
  title: "Onboarding checklist",
  description: "Confetti when a new team ticks off the last step of their setup checklist, with the success also announced in words.",
}

// Pulsewise is a made-up analytics product.
const tasks = [
  { id: "install", label: "Install the tracking snippet" },
  { id: "event", label: "Send your first event" },
  { id: "invite", label: "Invite a teammate" },
  { id: "funnel", label: "Build your first funnel" },
]

export default function OnboardingChecklist() {
  const [done, setDone] = React.useState<string[]>(["install", "event"])
  const listRef = React.useRef<HTMLUListElement>(null)
  const complete = done.length === tasks.length

  return (
    <div className="grid min-h-svh place-items-start bg-muted/40 px-4 py-12 text-foreground sm:place-items-center">
      <section aria-labelledby="setup-title" className="w-full max-w-md rounded-2xl border bg-background p-6 shadow-sm">
        <h1 id="setup-title" className="text-lg font-semibold tracking-tight">
          Set up Pulsewise
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {done.length} of {tasks.length} done
        </p>
        <div aria-hidden="true" className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-500"
            style={{ width: `${(done.length / tasks.length) * 100}%` }}
          />
        </div>
        <ul ref={listRef} className="mt-5 space-y-2">
          {tasks.map((task) => {
            const checked = done.includes(task.id)
            return (
              <li key={task.id}>
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={checked}
                    onChange={() => {
                      const next = checked ? done.filter((id) => id !== task.id) : [...done, task.id]
                      setDone(next)
                      if (next.length === tasks.length) confetti({ origin: listRef.current, count: 120 })
                    }}
                  />
                  <span
                    aria-hidden="true"
                    className="grid size-5 shrink-0 place-items-center rounded-full border transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground"
                  >
                    <Check className={checked ? "size-3.5" : "size-3.5 opacity-0"} />
                  </span>
                  <span className={checked ? "text-muted-foreground line-through" : ""}>{task.label}</span>
                </label>
              </li>
            )
          })}
        </ul>
        <p role="status" className="mt-4 min-h-5 text-sm font-medium">
          {complete ? "You're all set up. Welcome to Pulsewise!" : ""}
        </p>
      </section>
    </div>
  )
}
