"use client"

import * as React from "react"

import { MarkdownEditor } from "@/registry/default/ui/markdown-editor"

export const meta = {
  title: "Release notes",
  description: "A product team's form for writing release notes in Markdown, with a version field and a publish button.",
}

// The product and its changes are made up.
const draft = `Tally 3.2 makes recurring invoices easier to keep on top of.

## New
- **Pause a schedule** without deleting it
- Reminders can go out 3, 7 or 14 days before an invoice is due

## Fixed
- Totals in \`CSV\` exports now include tax
- The date picker no longer jumps to January

> Recurring invoices created before 3.0 need opening once to pick up the new reminders.`

export default function ReleaseNotes() {
  const [notes, setNotes] = React.useState(draft)
  const [saved, setSaved] = React.useState(false)
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <form
        className="mx-auto max-w-3xl rounded-xl border bg-card p-5 text-card-foreground sm:p-6"
        onSubmit={(event) => {
          event.preventDefault()
          setSaved(true)
        }}
      >
        <h1 className="text-xl font-semibold tracking-tight">New release</h1>
        <div className="mt-5 grid gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
          <label className="grid gap-1.5 text-sm font-medium">
            Version
            <input defaultValue="3.2.0" className="h-9 rounded-md border bg-background px-3 font-normal" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Title
            <input defaultValue="Pause recurring invoices" className="h-9 rounded-md border bg-background px-3 font-normal" />
          </label>
        </div>
        <div className="mt-5">
          <p className="mb-1.5 text-sm font-medium">Notes</p>
          <MarkdownEditor
            label="Release notes"
            value={notes}
            onValueChange={(value) => {
              setNotes(value)
              setSaved(false)
            }}
            height={300}
          />
        </div>
        <div className="mt-5 flex items-center justify-end gap-3">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {saved ? "Published to the changelog." : ""}
          </p>
          <button
            type="submit"
            className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Publish
          </button>
        </div>
      </form>
    </div>
  )
}
