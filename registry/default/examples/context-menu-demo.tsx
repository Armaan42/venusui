"use client"

import * as React from "react"
import { Copy, Download, Link2, Pencil, Share2, Star, Trash2 } from "lucide-react"

import { ContextMenu } from "@/registry/default/ui/context-menu"

export default function ContextMenuDemo() {
  const [starred, setStarred] = React.useState(false)
  const [preview, setPreview] = React.useState(true)
  const [last, setLast] = React.useState<string | null>(null)
  const say = (text: string) => () => setLast(text)

  return (
    <div className="grid w-full max-w-md gap-3 text-center">
      <ContextMenu
        label="Photo actions"
        items={[
          { type: "label", label: "harbour-at-dawn.jpg" },
          { label: "Rename", icon: Pencil, shortcut: ["F2"], onSelect: say("Rename") },
          { label: "Duplicate", icon: Copy, shortcut: ["⌘", "D"], onSelect: say("Duplicate") },
          { label: "Download", icon: Download, onSelect: say("Download") },
          {
            label: "Share",
            icon: Share2,
            items: [
              { label: "Copy link", icon: Link2, onSelect: say("Copy link") },
              { label: "Send to Marta", onSelect: say("Send to Marta") },
              { label: "Send to Tom", onSelect: say("Send to Tom") },
            ],
          },
          { type: "separator" },
          { type: "checkbox", label: "Starred", checked: starred, onCheckedChange: setStarred },
          { type: "checkbox", label: "Show preview", checked: preview, onCheckedChange: setPreview },
          { type: "separator" },
          { label: "Move to bin", icon: Trash2, destructive: true, shortcut: ["⌫"], onSelect: say("Move to bin") },
        ]}
      >
        <div className="grid h-48 place-items-center rounded-xl border-2 border-dashed bg-muted/40 text-sm text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <span>
            {starred ? <Star aria-hidden="true" className="mr-1 inline size-4 fill-amber-400 text-amber-400" /> : null}
            Right-click here, or long-press on a phone
          </span>
        </div>
      </ContextMenu>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {last ? `You chose “${last}”.` : "Keyboard: focus the box and press Shift+F10."}
      </p>
    </div>
  )
}
