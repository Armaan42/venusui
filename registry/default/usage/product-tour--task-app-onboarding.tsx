"use client"

import * as React from "react"
import { Calendar, CheckCircle2, Circle, Inbox, Plus, Settings, Users } from "lucide-react"

import { ProductTour, type ProductTourStep } from "@/registry/default/ui/product-tour"

export const meta = {
  title: "Task app first run",
  description:
    "A product tour in a task app's first-run screen: a welcome card offers the tour, which walks through adding, planning and sharing.",
}

// The app is made up.
const steps: ProductTourStep[] = [
  {
    title: "Welcome to Ridgeway",
    content: "A quick look around: four stops, under a minute. You can leave at any time with Escape.",
  },
  {
    target: "[data-tour=add]",
    title: "Add a task",
    content: 'Type what needs doing. Add a date like "fri" or "next week" and it\'s scheduled for you.',
  },
  {
    target: "[data-tour=today]",
    title: "Plan your day",
    content: "Today shows what's due and what's overdue. Drag tasks here from your inbox when you're ready for them.",
  },
  {
    target: "[data-tour=team]",
    title: "Work together",
    content: "Share a list with your team to assign tasks and see who's doing what.",
    side: "right",
  },
]

const nav = [
  { icon: Inbox, label: "Inbox", count: 4 },
  { icon: Calendar, label: "Today", count: 3, tour: "today" },
  { icon: Users, label: "Team", tour: "team" },
  { icon: Settings, label: "Settings" },
]

const tasks = [
  { title: "Send the venue the final guest list", done: true },
  { title: "Book the photographer for Saturday", done: false },
  { title: "Draft the welcome email", done: false },
]

export default function TaskAppOnboarding() {
  const [open, setOpen] = React.useState(false)
  const [finished, setFinished] = React.useState(false)

  return (
    <div className="flex min-h-svh bg-background text-foreground">
      <aside className="hidden w-56 shrink-0 border-r bg-muted/40 p-3 sm:block">
        <p className="px-2 py-1.5 font-semibold tracking-tight">Ridgeway</p>
        <nav aria-label="Main" className="mt-4">
          <ul className="space-y-0.5 text-sm">
            {nav.map((item) => (
              <li key={item.label}>
                <a
                  href="#"
                  data-tour={item.tour}
                  aria-current={item.label === "Today" ? "page" : undefined}
                  className="flex items-center gap-2.5 rounded-md px-2 py-1.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-background aria-[current=page]:font-medium aria-[current=page]:shadow-sm"
                >
                  <item.icon className="size-4 text-muted-foreground" />
                  {item.label}
                  {item.count && <span className="ml-auto text-xs text-muted-foreground tabular-nums">{item.count}</span>}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8">
        <h1 className="text-2xl font-semibold tracking-tight">Today</h1>
        <p className="text-sm text-muted-foreground">Monday 30 November</p>

        {!finished && (
          <section aria-labelledby="welcome" className="mt-6 rounded-xl border bg-muted/40 p-5">
            <h2 id="welcome" className="font-semibold tracking-tight">
              New here?
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Take a one-minute tour of the basics.</p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                Take the tour
              </button>
              <button
                type="button"
                onClick={() => setFinished(true)}
                className="h-9 rounded-md px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                Not now
              </button>
            </div>
          </section>
        )}

        <form data-tour="add" onSubmit={(event) => event.preventDefault()} className="mt-6 flex items-center gap-2 rounded-lg border px-3">
          <Plus className="size-4 text-muted-foreground" />
          <label htmlFor="new-task" className="sr-only">
            Add a task
          </label>
          <input
            id="new-task"
            placeholder="Add a task, e.g. Call the caterer fri"
            className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </form>

        <ul className="mt-4 divide-y rounded-lg border">
          {tasks.map((task) => (
            <li key={task.title} className="flex items-center gap-3 px-3 py-3 text-sm">
              {task.done ? <CheckCircle2 className="size-4 text-primary" /> : <Circle className="size-4 text-muted-foreground" />}
              <span className={task.done ? "text-muted-foreground line-through" : ""}>{task.title}</span>
            </li>
          ))}
        </ul>
      </main>
      <ProductTour steps={steps} open={open} onOpenChange={setOpen} onFinish={() => setFinished(true)} doneLabel="Get started" />
    </div>
  )
}
