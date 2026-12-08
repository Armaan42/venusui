"use client"

import * as React from "react"
import { Copy, Download, FileText, FolderInput, Image as ImageIcon, Pencil, Share2, Star, Trash2 } from "lucide-react"

import { ContextMenu } from "@/registry/default/ui/context-menu"

export const meta = {
  title: "Shared files",
  description: "Context menus on files in a team drive: right-click a file to rename, star, move, share or delete it.",
}

// The drive and its files are made up.
type File = { id: string; name: string; kind: "doc" | "image"; size: string; starred: boolean }
const start: File[] = [
  { id: "1", name: "Brand guidelines.pdf", kind: "doc", size: "4.2 MB", starred: true },
  { id: "2", name: "Hero photo.jpg", kind: "image", size: "2.8 MB", starred: false },
  { id: "3", name: "Q4 plan.docx", kind: "doc", size: "180 KB", starred: false },
  { id: "4", name: "Team offsite.jpg", kind: "image", size: "3.1 MB", starred: false },
  { id: "5", name: "Invoice 2291.pdf", kind: "doc", size: "96 KB", starred: false },
  { id: "6", name: "Logo sketches.png", kind: "image", size: "1.4 MB", starred: true },
]

export default function FileManager() {
  const [files, setFiles] = React.useState(start)
  const [note, setNote] = React.useState("Right-click a file, long-press it, or focus it and press Shift+F10.")
  const update = (id: string, change: Partial<File>) => setFiles((all) => all.map((f) => (f.id === id ? { ...f, ...change } : f)))

  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm text-muted-foreground">Paperkite Drive</p>
        <h1 className="text-2xl font-semibold tracking-tight">Shared with the team</h1>
        <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
          {note}
        </p>
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {files.map((file) => {
            const Icon = file.kind === "image" ? ImageIcon : FileText
            return (
              <li key={file.id}>
                <ContextMenu
                  label={`${file.name} actions`}
                  items={[
                    { type: "label", label: file.name },
                    { label: "Rename", icon: Pencil, shortcut: ["F2"], onSelect: () => setNote(`Rename ${file.name}`) },
                    { label: "Make a copy", icon: Copy, onSelect: () => setNote(`Copied ${file.name}`) },
                    { label: "Download", icon: Download, onSelect: () => setNote(`Downloading ${file.name} (${file.size})`) },
                    {
                      label: "Move to",
                      icon: FolderInput,
                      items: ["Design", "Finance", "Archive"].map((folder) => ({
                        label: folder,
                        onSelect: () => setNote(`Moved ${file.name} to ${folder}`),
                      })),
                    },
                    { label: "Share", icon: Share2, onSelect: () => setNote(`Sharing ${file.name}`) },
                    { type: "separator" },
                    {
                      type: "checkbox",
                      label: "Starred",
                      checked: file.starred,
                      onCheckedChange: (on) => update(file.id, { starred: on }),
                    },
                    { type: "separator" },
                    {
                      label: "Delete",
                      icon: Trash2,
                      destructive: true,
                      onSelect: () => {
                        setFiles((all) => all.filter((f) => f.id !== file.id))
                        setNote(`Deleted ${file.name}`)
                      },
                    },
                  ]}
                >
                  <div className="rounded-xl border bg-card p-4 outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50">
                    <div className="flex items-start justify-between">
                      <Icon aria-hidden="true" className="size-8 text-muted-foreground" />
                      {file.starred ? <Star aria-label="Starred" className="size-4 fill-amber-400 text-amber-500" /> : null}
                    </div>
                    <p className="mt-4 truncate text-sm font-medium">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{file.size}</p>
                  </div>
                </ContextMenu>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
