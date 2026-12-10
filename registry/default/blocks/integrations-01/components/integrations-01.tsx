"use client"

import * as React from "react"
import { Check, Search } from "lucide-react"

import { Button } from "@/components/ui/button"

// The product and the services are made up. Replace them with the tools you really connect to.
type Category = "Calendar" | "Messaging" | "Payments" | "Files" | "Reports"

interface Integration {
  id: string
  name: string
  category: Category
  description: string
  popular?: boolean
}

const INTEGRATIONS: Integration[] = [
  {
    id: "pebblecal",
    name: "Pebblecal",
    category: "Calendar",
    description: "Two-way sync for appointments and staff rotas.",
    popular: true,
  },
  { id: "quayside", name: "Quayside Calendar", category: "Calendar", description: "Show free slots from a shared team calendar." },
  { id: "oriel", name: "Oriel Video", category: "Calendar", description: "Add a video link to every remote appointment." },
  {
    id: "sorrel",
    name: "Sorrel Chat",
    category: "Messaging",
    description: "Post new bookings and cancellations to a team channel.",
    popular: true,
  },
  { id: "ravenpost", name: "Ravenpost", category: "Messaging", description: "Send appointment reminders by text message." },
  {
    id: "yarrowpay",
    name: "Yarrowpay",
    category: "Payments",
    description: "Take deposits and card payments when people book.",
    popular: true,
  },
  { id: "tallybook", name: "Tallybook", category: "Payments", description: "Copy paid invoices into your accounts each night." },
  { id: "wickfile", name: "Wickfile", category: "Files", description: "Attach intake forms and consent documents to a visit." },
  { id: "mossdrive", name: "Mossdrive", category: "Files", description: "Back up your exports to a folder you choose." },
  { id: "vantasheet", name: "Vantasheet", category: "Reports", description: "Send booking data to a spreadsheet as it changes." },
  { id: "lumenstat", name: "Lumenstat", category: "Reports", description: "Charts for no-shows, utilisation and busy hours." },
]

const CATEGORIES: ("All" | Category)[] = ["All", "Calendar", "Messaging", "Payments", "Files", "Reports"]

/**
 * An integrations directory with search, categories and a connect button on
 * each service.
 */
export function Integrations01() {
  const [query, setQuery] = React.useState("")
  const [category, setCategory] = React.useState<(typeof CATEGORIES)[number]>("All")
  const [connected, setConnected] = React.useState<Set<string>>(() => new Set(["pebblecal", "sorrel"]))
  const [message, setMessage] = React.useState("")
  const searchId = React.useId()

  const needle = query.trim().toLowerCase()
  const shown = INTEGRATIONS.filter(
    (item) =>
      (category === "All" || item.category === category) &&
      (!needle || item.name.toLowerCase().includes(needle) || item.description.toLowerCase().includes(needle)),
  )
  const count = (c: (typeof CATEGORIES)[number]) =>
    c === "All" ? INTEGRATIONS.length : INTEGRATIONS.filter((i) => i.category === c).length

  const toggle = (item: Integration) => {
    const next = new Set(connected)
    if (next.has(item.id)) next.delete(item.id)
    else next.add(item.id)
    setConnected(next)
    setMessage(next.has(item.id) ? `${item.name} connected.` : `${item.name} disconnected.`)
  }

  return (
    <section aria-labelledby="integrations-01-title" className="bg-background px-4 py-16 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-xl">
            <h2 id="integrations-01-title" className="text-3xl font-semibold tracking-tight">
              Integrations
            </h2>
            <p className="mt-2 text-muted-foreground">
              Connect Tidewell to the tools your clinic already uses. {connected.size} connected.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <label htmlFor={searchId} className="sr-only">
              Search integrations
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search integrations"
              className="h-9 w-full rounded-md border bg-transparent pr-3 pl-9 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            />
          </div>
        </header>

        <div className="mt-8 grid gap-8 lg:grid-cols-[12rem_1fr]">
          <div
            role="group"
            aria-label="Categories"
            className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0"
          >
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                className="flex h-9 shrink-0 items-center justify-between gap-3 rounded-md px-3 text-sm text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:bg-accent aria-pressed:font-medium aria-pressed:text-foreground"
              >
                {c}
                <span className="text-xs tabular-nums">{count(c)}</span>
              </button>
            ))}
          </div>

          <div>
            <p role="status" className="sr-only">
              {shown.length === 1 ? "1 integration" : `${shown.length} integrations`}
            </p>
            {shown.length === 0 ? (
              <div className="rounded-lg border border-dashed p-10 text-center">
                <p className="font-medium">No integrations match “{query.trim()}”.</p>
                <p className="mt-1 text-sm text-muted-foreground">Check the spelling, or look in another category.</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => {
                    setQuery("")
                    setCategory("All")
                  }}
                >
                  Clear search
                </Button>
              </div>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {shown.map((item) => {
                  const on = connected.has(item.id)
                  return (
                    <li key={item.id} className="flex flex-col rounded-lg border bg-card p-4">
                      <div className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="flex size-10 shrink-0 items-center justify-center rounded-md border bg-muted text-base font-semibold"
                        >
                          {item.name[0]}
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-medium">{item.name}</h3>
                          <p className="text-xs text-muted-foreground">
                            {item.category}
                            {item.popular ? " · Popular" : ""}
                          </p>
                        </div>
                      </div>
                      <p className="mt-3 flex-1 text-sm text-muted-foreground">{item.description}</p>
                      <div className="mt-4 flex items-center justify-between gap-2">
                        <a
                          href={`#integrations/${item.id}`}
                          className="text-sm underline-offset-4 hover:underline"
                          aria-label={`About ${item.name}`}
                        >
                          Details
                        </a>
                        <Button
                          size="sm"
                          variant={on ? "outline" : "default"}
                          aria-pressed={on}
                          aria-label={`Connect ${item.name}`}
                          onClick={() => toggle(item)}
                        >
                          {on && <Check aria-hidden="true" />}
                          {on ? "Connected" : "Connect"}
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
            <p role="status" className="sr-only">
              {message}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
