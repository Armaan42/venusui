import { Bold, Italic, Link, List, ListOrdered, Underline } from "lucide-react"

import { Tooltip } from "@/registry/default/ui/tooltip"

const tools = [
  { label: "Bold", keys: "Ctrl B", icon: Bold },
  { label: "Italic", keys: "Ctrl I", icon: Italic },
  { label: "Underline", keys: "Ctrl U", icon: Underline },
  { label: "Add a link", keys: "Ctrl K", icon: Link },
  { label: "Bulleted list", keys: "Ctrl Shift 8", icon: List },
  { label: "Numbered list", keys: "Ctrl Shift 7", icon: ListOrdered },
]

export default function TooltipDemo() {
  return (
    <div role="toolbar" aria-label="Formatting" className="inline-flex gap-1 rounded-lg border bg-card p-1">
      {tools.map(({ label, keys, icon: Icon }) => (
        <Tooltip
          key={label}
          content={
            <>
              {label} <span className="opacity-70">{keys}</span>
            </>
          }
        >
          <button
            type="button"
            aria-label={label}
            className="flex size-9 items-center justify-center rounded-md outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Icon aria-hidden="true" className="size-4" />
          </button>
        </Tooltip>
      ))}
    </div>
  )
}
