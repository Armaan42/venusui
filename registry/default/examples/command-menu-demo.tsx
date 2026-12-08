"use client"

import * as React from "react"
import { CreditCard, FilePlus, FolderOpen, LayoutDashboard, LogOut, Moon, Settings, UserPlus, Users } from "lucide-react"

import { CommandMenu, type CommandGroup } from "@/registry/default/ui/command-menu"

const groups: CommandGroup[] = [
  {
    heading: "Pages",
    items: [
      { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { id: "projects", label: "Projects", icon: FolderOpen, keywords: ["work", "files"] },
      { id: "team", label: "Team members", icon: Users, keywords: ["people", "staff"] },
      { id: "billing", label: "Billing", icon: CreditCard, keywords: ["invoice", "payment", "plan"] },
      { id: "settings", label: "Settings", icon: Settings, keywords: ["preferences", "account"] },
    ],
  },
  {
    heading: "Actions",
    items: [
      { id: "new-project", label: "New project", icon: FilePlus, shortcut: ["⌘", "N"] },
      { id: "invite", label: "Invite a teammate", icon: UserPlus },
      { id: "theme", label: "Switch to dark mode", icon: Moon, keywords: ["theme", "night"] },
      { id: "sign-out", label: "Sign out", icon: LogOut },
    ],
  },
]

export default function CommandMenuDemo() {
  const [open, setOpen] = React.useState(false)
  const [last, setLast] = React.useState<string | null>(null)
  return (
    <div className="grid place-items-center gap-3 text-center">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 w-72 items-center gap-2 rounded-lg border bg-background px-3 text-sm text-muted-foreground shadow-xs outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        Search or jump to…
        <kbd className="ml-auto rounded border bg-background px-1.5 font-mono text-[11px]">⌘K</kbd>
      </button>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {last ? `You chose “${last}”.` : "Or press ⌘K (Ctrl+K on Windows)."}
      </p>
      <CommandMenu open={open} onOpenChange={setOpen} groups={groups} onSelect={(item) => setLast(item.label)} />
    </div>
  )
}
