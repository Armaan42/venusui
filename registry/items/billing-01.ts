import { defineItem } from "../define.ts"

export default defineItem({
  "name": "billing-01",
  "type": "registry:block",
  "title": "Billing and Invoices",
  "description": "A billing page with the current plan, usage meters, a usage chart, the card on file and past invoices.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "data-display",
    "pricing"
  ],
  "dependencies": [
    "lucide-react"
  ],
  "registryDependencies": [
    "button"
  ],
  "internalDependencies": [
    "line-chart"
  ],
  "files": [
    {
      "path": "registry/default/blocks/billing-01/components/billing-01.tsx",
      "type": "registry:component"
    }
  ],
  "pageDocs": {
    "props": [],
    "extends": "No props. The content is at the top of the file.",
    "requirements": [
      "shadcn `button` and VenusUI `line-chart`. The CLI installs both. `lucide-react` for icons."
    ],
    "customization": [
      "Load the plan, usage and invoices from your billing provider.",
      "Meters turn red at 90% so people notice before they hit a limit."
    ],
    "accessibility": [
      "Usage bars are meters with their values in words.",
      "The invoice table scrolls on its own on small screens and is focusable for keyboard scrolling."
    ],
    "troubleshooting": [
      {
        "problem": "Something looks different from the preview.",
        "solution": "Blocks use your project’s theme and your own shadcn components, so they follow your styles."
      }
    ]
  }
})
