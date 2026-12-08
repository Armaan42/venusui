"use client"

import * as React from "react"
import { BookOpen, Code2 } from "lucide-react"

import { TreeView, type TreeNode } from "@/registry/default/ui/tree-view"

export const meta = {
  title: "API docs sidebar",
  description: "A tree view as the navigation of an API reference: sections open and close, and choosing a page shows it beside the tree.",
}

// The API and its pages are made up.
const pages: Record<string, { title: string; body: string }> = {
  intro: {
    title: "Introduction",
    body: "The Halden API lets you manage bookings, guests and rooms. Every request is made over HTTPS and returns JSON.",
  },
  auth: {
    title: "Authentication",
    body: "Send your secret key in the Authorization header as a Bearer token. Keys can be rotated from the dashboard at any time.",
  },
  errors: {
    title: "Errors",
    body: "Failed requests return a 4xx or 5xx status with a JSON body holding a code and a human-readable message.",
  },
  "bookings-list": {
    title: "List bookings",
    body: "GET /v1/bookings returns bookings newest first, 25 per page. Filter by status, guest or date range.",
  },
  "bookings-create": {
    title: "Create a booking",
    body: "POST /v1/bookings creates a booking. The room must be free for every night between check-in and check-out.",
  },
  "bookings-cancel": {
    title: "Cancel a booking",
    body: "POST /v1/bookings/:id/cancel cancels a booking and refunds the guest according to the rate's policy.",
  },
  "guests-get": { title: "Retrieve a guest", body: "GET /v1/guests/:id returns a guest with their contact details and past stays." },
  "rooms-list": { title: "List rooms", body: "GET /v1/rooms returns every room with its type, capacity and nightly rate." },
}

const tree: TreeNode[] = [
  {
    id: "start",
    label: "Getting started",
    icon: BookOpen,
    children: [
      { id: "intro", label: "Introduction" },
      { id: "auth", label: "Authentication" },
      { id: "errors", label: "Errors" },
    ],
  },
  {
    id: "reference",
    label: "API reference",
    icon: Code2,
    children: [
      {
        id: "bookings",
        label: "Bookings",
        children: [
          { id: "bookings-list", label: "List bookings" },
          { id: "bookings-create", label: "Create a booking" },
          { id: "bookings-cancel", label: "Cancel a booking" },
        ],
      },
      { id: "guests", label: "Guests", children: [{ id: "guests-get", label: "Retrieve a guest" }] },
      { id: "rooms", label: "Rooms", children: [{ id: "rooms-list", label: "List rooms" }] },
    ],
  },
]

export default function ApiDocs() {
  const [page, setPage] = React.useState("bookings-create")
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground md:flex-row">
      <aside className="border-b p-3 md:w-72 md:shrink-0 md:border-r md:border-b-0">
        <p className="px-2 pb-3 text-sm font-semibold">Halden API</p>
        <TreeView
          data={tree}
          label="Documentation"
          defaultExpanded={["start", "reference", "bookings"]}
          selectedId={page}
          onSelect={(n) => setPage(n.id)}
        />
      </aside>
      <main className="max-w-2xl px-6 py-8">
        <h1 className="text-2xl font-semibold tracking-tight">{pages[page].title}</h1>
        <p className="mt-3 leading-relaxed text-muted-foreground">{pages[page].body}</p>
      </main>
    </div>
  )
}
