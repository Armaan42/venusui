import { defineItem } from "../define.ts"

export default defineItem({
  "name": "json-viewer",
  "type": "registry:ui",
  "title": "JSON Viewer",
  "description": "A collapsible view of JSON, such as an API response, with typed colours, item counts, keyboard navigation and copyable paths.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "data-display"
  ],
  "dependencies": [
    "lucide-react"
  ],
  "files": [
    {
      "path": "registry/default/ui/json-viewer.tsx",
      "type": "registry:ui"
    }
  ],
  "pageDocs": {
    "props": [
      {
        "name": "data",
        "type": "unknown",
        "description": "Any JSON-safe value: objects, arrays, strings, numbers, booleans and null."
      },
      {
        "name": "label",
        "type": "string",
        "description": "Names the tree for screen readers, e.g. “Order response”."
      },
      {
        "name": "defaultExpandDepth",
        "type": "number",
        "description": "Levels open at first. 0 shows only the root. Defaults to 1."
      },
      {
        "name": "rootName",
        "type": "string",
        "description": "Name of the root in paths, e.g. \"data\" gives data.items[0].id. Defaults to \"data\"."
      }
    ],
    "extends": "All `<div>` props; `className` sets the size.",
    "requirements": [
      "`lucide-react` for icons. React 19 and Tailwind CSS v4."
    ],
    "customization": [
      "Copy path gives a JavaScript path to the chosen value, ready to paste into code.",
      "Give it a `key` when the data changes to reset which levels are open."
    ],
    "accessibility": [
      "Follows the tree pattern: Up and Down move, Right opens or goes in, Left closes or goes up, and Enter toggles.",
      "Each row is read with its key, value and type, and copies are announced."
    ],
    "troubleshooting": [
      {
        "problem": "Dates show as text.",
        "solution": "JSON has no date type; dates arrive as strings. That's what an API sends, so the viewer shows it as is."
      },
      {
        "problem": "Something looks different from the preview.",
        "solution": "Components use your project’s theme tokens, so surrounding colours and radius follow your styles."
      }
    ]
  }
})
