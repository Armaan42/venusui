"use client"

import * as React from "react"
import { Calendar, CheckSquare, FolderOpen, Inbox, Plus, Search, Settings, Tag, UserPlus } from "lucide-react"

import { CommandMenu, type CommandGroup } from "@/registry/default/ui/command-menu"

export const meta = {
  title: "Task app",
  description: "A command menu in a task app's header: jump to projects, find tasks and run actions like New task from one box.",
}

// The app, projects and tasks are made up.
const projects = ["Spring catalogue", "Website refresh", "Launch emails", "Office move"]
const tasks = [
  { title: "Book the photographer for Saturday", project: "Spring catalogue" },
  { title: "Draft the welcome email", project: "Launch emails" },
  { title: "Compare three removal quotes", project: "Office move" },
  { title: "New pricing page copy", project: "Website refresh" },
]

export default function TaskApp() {
  const [open, setOpen] = React.useState(false)
  const [status, setStatus] = React.useState("Press ⌘K (Ctrl+K) to search, or use the box above.")

  const groups: CommandGroup[] = [
    {
      heading: "Actions",
      items: [
        { id: "new", label: "New task", icon: Plus, shortcut: ["N"], onSelect: () => setStatus("New task: opened the composer.") },
        { id: "invite", label: "Invite to workspace", icon: UserPlus, onSelect: () => setStatus("Invite: opened the invite form.") },
        {
          id: "labels",
          label: "Manage labels",
          icon: Tag,
          keywords: ["tags"],
          onSelect: () => setStatus("Labels: opened label settings."),
        },
      ],
    },
    {
      heading: "Go to",
      items: [
        { id: "inbox", label: "Inbox", icon: Inbox, onSelect: () => setStatus("Opened Inbox.") },
        { id: "today", label: "Today", icon: Calendar, keywords: ["due", "agenda"], onSelect: () => setStatus("Opened Today.") },
        {
          id: "settings",
          label: "Settings",
          icon: Settings,
          keywords: ["preferences", "account"],
          onSelect: () => setStatus("Opened Settings."),
        },
      ],
    },
    {
      heading: "Projects",
      items: projects.map((p) => ({ id: `p-${p}`, label: p, icon: FolderOpen, onSelect: () => setStatus(`Opened ${p}.`) })),
    },
    {
      heading: "Tasks",
      items: tasks.map((t) => ({
        id: `t-${t.title}`,
        label: t.title,
        icon: CheckSquare,
        keywords: [t.project],
        onSelect: () => setStatus(`Opened task: ${t.title}.`),
      })),
    },
  ]

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="flex items-center gap-4 border-b px-4 py-3 sm:px-6">
        <span className="font-semibold tracking-tight">Ridgeway</span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="ml-auto inline-flex h-9 w-full max-w-72 items-center gap-2 rounded-md border bg-muted/40 px-3 text-sm text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Search aria-hidden="true" className="size-4" />
          Search tasks and projects
          <kbd className="ml-auto rounded border bg-background px-1.5 font-mono text-[11px]">⌘K</kbd>
        </button>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="text-2xl font-semibold tracking-tight">Today</h1>
        <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
          {status}
        </p>
        <ul className="mt-6 divide-y rounded-lg border text-sm">
          {tasks.map((t) => (
            <li key={t.title} className="flex items-center justify-between gap-4 px-4 py-3">
              <span>{t.title}</span>
              <span className="text-xs text-muted-foreground">{t.project}</span>
            </li>
          ))}
        </ul>
      </main>
      <CommandMenu open={open} onOpenChange={setOpen} groups={groups} placeholder="Search tasks, projects and actions…" />
    </div>
  )
}
