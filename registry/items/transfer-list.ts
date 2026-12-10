import { defineItem } from "../define.ts"

export default defineItem({
  "name": "transfer-list",
  "type": "registry:ui",
  "title": "Transfer List",
  "description": "Two lists side by side: pick items on one side and move them across, with search, multi-select, limits and full keyboard support.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "inputs",
    "forms"
  ],
  "dependencies": [
    "lucide-react"
  ],
  "files": [
    {
      "path": "registry/default/ui/transfer-list.tsx",
      "type": "registry:ui"
    }
  ],
  "pageDocs": {
    "props": [
      {
        "name": "items",
        "type": "{ id: string; label: string; description?: string; disabled?: boolean }[]",
        "description": "Everything that can be moved. Disabled items stay where they are."
      },
      {
        "name": "value",
        "type": "string[]",
        "description": "Ids on the chosen side, when controlled."
      },
      {
        "name": "defaultValue",
        "type": "string[]",
        "description": "Ids on the chosen side at first, when uncontrolled."
      },
      {
        "name": "onValueChange",
        "type": "(value: string[]) => void",
        "description": "Called with the chosen ids."
      },
      {
        "name": "titles",
        "type": "[available: string, chosen: string]",
        "description": "Headings for the two lists. Defaults to “Available” and “Chosen”."
      },
      {
        "name": "max",
        "type": "number",
        "description": "Most items allowed on the chosen side."
      },
      {
        "name": "searchable",
        "type": "boolean",
        "description": "Show a search field above each list. Defaults to true."
      }
    ],
    "extends": "All `<div>` props; `className` sets the size.",
    "requirements": [
      "`lucide-react` for icons. React 19 and Tailwind CSS v4."
    ],
    "customization": [
      "Double-click an item to move it straight across.",
      "Both sides keep the order of `items`, so choices never jump around."
    ],
    "accessibility": [
      "Each side is a multi-select listbox: arrow keys move, Space selects, Shift with arrows extends, Ctrl or ⌘ A selects all, and Enter moves the selection.",
      "Moves and the limit are announced."
    ],
    "troubleshooting": [
      {
        "problem": "Nothing moves to the chosen side.",
        "solution": "It's full: `max` has been reached. Move something back first."
      },
      {
        "problem": "Something looks different from the preview.",
        "solution": "Components use your project’s theme tokens, so surrounding colours and radius follow your styles."
      }
    ]
  }
})
