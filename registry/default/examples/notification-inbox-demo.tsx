"use client"

import * as React from "react"
import { AlertTriangle, Rocket } from "lucide-react"

import { NotificationInbox, type InboxNotification } from "@/registry/default/ui/notification-inbox"

// Made-up notifications, timed back from when the page opened so they always read naturally.
// They're made once, in the browser, so the server and the browser never disagree.
let made: InboxNotification[] | null = null
function sample() {
  if (made) return made
  const now = Date.now()
  const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString()
  made = [
    {
      id: "1",
      title: "Priya Raman mentioned you",
      body: "“Can you check the spacing on the pricing cards before Friday?”",
      createdAt: ago(4),
      actor: { name: "Priya Raman" },
    },
    { id: "2", title: "Deploy finished", body: "Version 2.4.0 is live on production.", createdAt: ago(38), icon: Rocket },
    {
      id: "3",
      title: "Tom Ashby approved your changes",
      body: "Checkout: move delivery date above payment",
      createdAt: ago(120),
      actor: { name: "Tom Ashby" },
    },
    {
      id: "4",
      title: "Card payment failed",
      body: "The card ending 4242 was declined. Update it to keep your plan.",
      createdAt: ago(60 * 26),
      icon: AlertTriangle,
      read: true,
    },
    { id: "5", title: "Lena Fischer joined the team", createdAt: ago(60 * 50), actor: { name: "Lena Fischer" }, read: true },
  ]
  return made
}

const subscribe = () => () => {}

export default function NotificationInboxDemo() {
  const items = React.useSyncExternalStore(subscribe, sample, () => null)
  return (
    <div className="flex h-[30rem] w-full max-w-md items-start justify-end">
      {items ? <NotificationInbox defaultItems={items} onOpenItem={() => {}} /> : <div className="size-10" />}
    </div>
  )
}
