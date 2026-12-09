"use client"

import * as React from "react"
import { FileText } from "lucide-react"

import { Padlock } from "@/registry/default/ui/padlock"

export const meta = {
  title: "Private folder",
  description: "A padlock guarding the private folder of a household paperwork app; unlock it to show the files.",
}

// The app and the files are made up.
const files = [
  { name: "Passport scans.pdf", size: "2.4 MB" },
  { name: "Home insurance 2027.pdf", size: "860 KB" },
  { name: "Will, signed copy.pdf", size: "1.1 MB" },
]

export default function PrivateFolder() {
  const [open, setOpen] = React.useState(false)

  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-3xl">
        <p className="text-sm text-muted-foreground">Homefile · Documents</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Private folder</h1>
        <div className="mt-6 grid items-start gap-6 md:grid-cols-[18rem_minmax(0,1fr)]">
          <Padlock label="Private folder" onOpen={() => setOpen(true)} onLock={() => setOpen(false)} />
          <div className="rounded-xl border">
            {open ? (
              <ul className="divide-y">
                {files.map((file) => (
                  <li key={file.name} className="flex items-center gap-3 p-4 text-sm">
                    <FileText aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate">{file.name}</span>
                    <span className="text-muted-foreground tabular-nums">{file.size}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-4 text-sm text-muted-foreground">3 files are locked away.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
