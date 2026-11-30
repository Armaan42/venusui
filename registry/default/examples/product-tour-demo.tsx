"use client"

import * as React from "react"
import { Bell, FolderOpen, Plus, Search } from "lucide-react"

import { ProductTour, type ProductTourStep } from "@/registry/default/ui/product-tour"

const steps: ProductTourStep[] = [
  {
    target: "[data-tour=new]",
    title: "Start a project",
    content: "Every piece of work lives in a project. Create one for each client or campaign.",
  },
  {
    target: "[data-tour=search]",
    title: "Find anything",
    content: "Search projects, files and comments from here. Press / to jump straight in.",
  },
  {
    target: "[data-tour=project]",
    title: "Your projects",
    content: "Each card shows progress and who's working on it. Open one to see its tasks.",
  },
  {
    target: "[data-tour=alerts]",
    title: "Stay in the loop",
    content: "Mentions, reviews and due dates show up here, so nothing slips.",
  },
]

const projects = [
  { name: "Spring catalogue", team: "Design", done: 72 },
  { name: "Website refresh", team: "Product", done: 38 },
  { name: "Launch emails", team: "Marketing", done: 90 },
]

export default function ProductTourDemo() {
  const [open, setOpen] = React.useState(false)
  return (
    <div className="w-full max-w-3xl overflow-hidden rounded-xl border bg-card text-card-foreground">
      <header className="flex items-center gap-3 border-b px-4 py-3">
        <p className="font-semibold tracking-tight">Projects</p>
        <label
          data-tour="search"
          className="ml-auto flex h-9 w-full max-w-56 items-center gap-2 rounded-md border bg-background px-3 text-sm"
        >
          <Search className="size-4 text-muted-foreground" />
          <span className="sr-only">Search</span>
          <input placeholder="Search" className="w-full bg-transparent outline-none placeholder:text-muted-foreground" />
        </label>
        <button
          type="button"
          data-tour="alerts"
          aria-label="Notifications"
          className="grid size-9 shrink-0 place-items-center rounded-md border outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Bell className="size-4" />
        </button>
      </header>
      <div className="p-4">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-tour="new"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Plus className="size-4" />
            New project
          </button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="ml-auto h-9 rounded-md border px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Take the tour
          </button>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3">
          {projects.map((project, i) => (
            <li key={project.name} data-tour={i === 0 ? "project" : undefined} className="rounded-lg border p-3">
              <FolderOpen className="size-4 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium">{project.name}</p>
              <p className="text-xs text-muted-foreground">{project.team}</p>
              <div className="mt-3 h-1.5 rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${project.done}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">{project.done}% done</p>
            </li>
          ))}
        </ul>
      </div>
      <ProductTour steps={steps} open={open} onOpenChange={setOpen} />
    </div>
  )
}
