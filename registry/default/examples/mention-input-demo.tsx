"use client"

import * as React from "react"

import { MentionInput, type MentionUser } from "@/registry/default/ui/mention-input"

// The people are made up.
const team: MentionUser[] = [
  { id: "1", name: "Priya Raman", description: "Design lead" },
  { id: "2", name: "Tom Ashby", description: "Engineering" },
  { id: "3", name: "Lena Fischer", description: "Product" },
  { id: "4", name: "Marco Serrano", description: "Engineering" },
  { id: "5", name: "Marta Novak", description: "Marketing" },
  { id: "6", name: "Kofi Mensah", description: "Support" },
]

export default function MentionInputDemo() {
  const [tagged, setTagged] = React.useState<MentionUser[]>([])
  return (
    <div className="w-full max-w-md">
      <MentionInput
        label="Comment"
        users={team}
        placeholder="Type @ to tag someone"
        defaultValue="Looks good to me. "
        onValueChange={(_, mentioned) => setTagged(mentioned)}
      />
      <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">
        {tagged.length ? `Will notify ${tagged.map((u) => u.name).join(", ")}` : "No one tagged yet."}
      </p>
    </div>
  )
}
