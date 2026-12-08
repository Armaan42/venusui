"use client"

import * as React from "react"
import { CreditCard, Rocket } from "lucide-react"

import { NotificationInbox, type InboxNotification } from "@/registry/default/ui/notification-inbox"

export const meta = {
  title: "Dashboard header",
  description: "A notification inbox in an analytics dashboard's header, with mentions, a finished export and a billing reminder.",
}

// Made up, and timed back from when the page opened. Built once in the browser, so the server and browser match.
let made: InboxNotification[] | null = null
function sample() {
  if (made) return made
  const now = Date.now()
  const ago = (m: number) => new Date(now - m * 60_000).toISOString()
  made = [
    { id: "a", title: "Your export is ready", body: "Orders, 1 to 30 November (CSV, 466 rows)", createdAt: ago(2), icon: Rocket },
    {
      id: "b",
      title: "Marta Novak commented on “Q4 revenue”",
      body: "“The dip on the 14th is the payment outage, worth a note.”",
      createdAt: ago(25),
      actor: { name: "Marta Novak" },
    },
    { id: "c", title: "Weekly report sent to 6 people", createdAt: ago(60 * 3), icon: Rocket, read: true },
    {
      id: "d",
      title: "Your trial ends in 3 days",
      body: "Add a card to keep your dashboards and history.",
      createdAt: ago(60 * 30),
      icon: CreditCard,
    },
  ]
  return made
}
const subscribe = () => () => {}

export default function DashboardHeader() {
  const items = React.useSyncExternalStore(subscribe, sample, () => null)
  const [opened, setOpened] = React.useState<string | null>(null)
  return (
    <div className="min-h-svh bg-muted/40 text-foreground">
      <header className="flex items-center gap-4 border-b bg-background px-4 py-3 sm:px-6">
        <span className="font-semibold tracking-tight">Pulsewise</span>
        <nav aria-label="Main" className="hidden gap-4 text-sm text-muted-foreground sm:flex">
          <a href="#" aria-current="page" className="font-medium text-foreground">
            Overview
          </a>
          <a href="#">Reports</a>
          <a href="#">Exports</a>
        </nav>
        <div className="ml-auto">
          {items ? <NotificationInbox defaultItems={items} onOpenItem={(n) => setOpened(n.title)} /> : <span className="block size-10" />}
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
          {opened ? `Opened: ${opened}` : "Open the bell to see what's new."}
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            ["Visitors", "48,210"],
            ["Sign-ups", "1,204"],
            ["Conversion", "2.5%"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border bg-card p-4">
              <p className="text-sm text-muted-foreground">{k}</p>
              <p className="mt-1 text-2xl font-semibold tracking-tight">{v}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
