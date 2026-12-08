"use client"

import * as React from "react"

import { MentionInput, type MentionUser } from "@/registry/default/ui/mention-input"

export const meta = {
  title: "Task comments",
  description: "A mention input in a task's comment box: tag teammates with @, post the comment, and see who will be notified.",
}

// The people and the task are made up.
const team: MentionUser[] = [
  { id: "u1", name: "Priya Raman", description: "Design lead" },
  { id: "u2", name: "Tom Ashby", description: "Frontend" },
  { id: "u3", name: "Tom Okafor", description: "Backend" },
  { id: "u4", name: "Lena Fischer", description: "Product manager" },
  { id: "u5", name: "Kofi Mensah", description: "Customer support" },
]

type Post = { text: string; notified: string[] }

export default function TaskComments() {
  const [draft, setDraft] = React.useState("")
  const [tagged, setTagged] = React.useState<MentionUser[]>([])
  const [posts, setPosts] = React.useState<Post[]>([
    { text: "@Lena Fischer can we ship this behind a flag first?", notified: ["Lena Fischer"] },
  ])

  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-2xl">
        <p className="text-sm text-muted-foreground">Website refresh · Task 48</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">New pricing page copy</h1>
        <p className="mt-2 text-sm text-muted-foreground">Due Friday · Assigned to Priya Raman</p>

        <h2 className="mt-8 text-sm font-medium">Comments</h2>
        <ul className="mt-3 space-y-3">
          {posts.map((post, i) => (
            <li key={i} className="rounded-lg border p-3 text-sm">
              <p>
                {post.text.split(/(@(?:Priya Raman|Tom Ashby|Tom Okafor|Lena Fischer|Kofi Mensah))/).map((part, j) =>
                  part.startsWith("@") ? (
                    <span key={j} className="rounded bg-primary/12 px-0.5 text-primary">
                      {part}
                    </span>
                  ) : (
                    <React.Fragment key={j}>{part}</React.Fragment>
                  ),
                )}
              </p>
              {post.notified.length ? <p className="mt-1 text-xs text-muted-foreground">Notified {post.notified.join(", ")}</p> : null}
            </li>
          ))}
        </ul>

        <form
          className="mt-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (!draft.trim()) return
            setPosts((all) => [...all, { text: draft.trim(), notified: tagged.map((u) => u.name) }])
            setDraft("")
            setTagged([])
          }}
        >
          <MentionInput
            label="Add a comment"
            users={team}
            value={draft}
            placeholder="Type @ to tag a teammate"
            onValueChange={(text, mentioned) => {
              setDraft(text)
              setTagged(mentioned)
            }}
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {tagged.length ? `Will notify ${tagged.map((u) => u.name).join(", ")}` : "Tagged teammates get a notification."}
            </p>
            <button
              type="submit"
              disabled={!draft.trim()}
              className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
            >
              Comment
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
