"use client"

import * as React from "react"
import { Archive, Inbox, Send, Star } from "lucide-react"

import { ResizablePanels } from "@/registry/default/ui/resizable-panels"

export const meta = {
  title: "Email client",
  description: "Three resizable panes in a mail app: folders, the message list and the open message. The sizes are remembered.",
}

// The senders and messages are made up.
const folders = [
  { name: "Inbox", icon: Inbox, count: 3 },
  { name: "Starred", icon: Star },
  { name: "Sent", icon: Send },
  { name: "Archive", icon: Archive },
]
const mail = [
  {
    id: "1",
    from: "Hana Sato",
    subject: "Notes from Tuesday's workshop",
    body: "Hi all — here are the notes. The main decision: we ship the new onboarding in two steps, starting with the welcome screen.",
    time: "09:12",
  },
  {
    id: "2",
    from: "Kiln Corner",
    subject: "Your table for Friday is booked",
    body: "We look forward to seeing you at 19:30. The table is by the window, as requested.",
    time: "08:40",
  },
  {
    id: "3",
    from: "Leo Martins",
    subject: "New homepage mock-ups",
    body: "Three directions attached. I lean towards the second; it keeps the product front and centre.",
    time: "Yesterday",
  },
  {
    id: "4",
    from: "Tidewell Audio",
    subject: "Launch day timings",
    body: "Press embargo lifts at 14:00 UK time. The landing page goes live ten minutes before.",
    time: "Mon",
  },
]

export default function EmailClient() {
  const [open, setOpen] = React.useState("1")
  const message = mail.find((m) => m.id === open)!
  return (
    <div className="h-svh bg-background text-foreground">
      <ResizablePanels
        defaultSizes={[18, 34, 48]}
        minSizes={[12, 22, 30]}
        handleLabels={["Resize folders", "Resize message list"]}
        storageKey="mail-panes"
      >
        <nav aria-label="Folders" className="h-full p-3">
          <p className="px-2 pb-3 text-sm font-semibold">Oakline Mail</p>
          <ul className="space-y-0.5 text-sm">
            {folders.map((f) => (
              <li key={f.name}>
                <a
                  href="#"
                  aria-current={f.name === "Inbox" ? "page" : undefined}
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-muted aria-[current=page]:font-medium"
                >
                  <f.icon aria-hidden="true" className="size-4 text-muted-foreground" />
                  <span className="truncate">{f.name}</span>
                  {f.count ? <span className="ml-auto text-xs text-foreground/70">{f.count}</span> : null}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <ul aria-label="Messages" className="h-full divide-y border-x-0">
          {mail.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                aria-pressed={m.id === open}
                onClick={() => setOpen(m.id)}
                className="block w-full px-4 py-3 text-left outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-pressed:bg-muted"
              >
                <span className="flex justify-between gap-2 text-sm">
                  <span className="truncate font-medium">{m.from}</span>
                  <span className="shrink-0 text-xs text-foreground/70">{m.time}</span>
                </span>
                <span className="block truncate text-sm">{m.subject}</span>
                <span className="block truncate text-xs text-foreground/70">{m.body}</span>
              </button>
            </li>
          ))}
        </ul>
        <article className="h-full p-6">
          <h1 className="text-xl font-semibold tracking-tight">{message.subject}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            From {message.from} · {message.time}
          </p>
          <p className="mt-6 max-w-prose leading-relaxed">{message.body}</p>
        </article>
      </ResizablePanels>
    </div>
  )
}
