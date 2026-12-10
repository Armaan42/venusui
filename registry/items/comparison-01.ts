import { defineItem } from "../define.ts"

export default defineItem({
  "name": "comparison-01",
  "type": "registry:block",
  "title": "Plan Comparison",
  "description": "A plan comparison table with a monthly or yearly switch, a header that stays in view, and one plan at a time on phones.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "pricing"
  ],
  "dependencies": [
    "lucide-react"
  ],
  "registryDependencies": [
    "button"
  ],
  "files": [
    {
      "path": "registry/default/blocks/comparison-01/components/comparison-01.tsx",
      "type": "registry:component"
    }
  ],
  "pageDocs": {
    "props": [],
    "extends": "No props. The content is at the top of the file.",
    "requirements": [
      "shadcn `button` (the CLI installs it). `lucide-react` for icons. React 19 and Tailwind CSS v4."
    ],
    "customization": [
      "Edit `PLANS` and `GROUPS`; each row holds one value per plan: `true`, `false` or text."
    ],
    "accessibility": [
      "A real table with row and column headers; ticks and dashes have text for screen readers.",
      "The billing switch is a radio group."
    ],
    "troubleshooting": [
      {
        "problem": "The header doesn't stay in view.",
        "solution": "Sticky headers stop working inside a parent with `overflow: hidden` or `auto`. Remove it from the block's parents."
      },
      {
        "problem": "Something looks different from the preview.",
        "solution": "Blocks use your project’s theme and your own shadcn components, so they follow your styles."
      }
    ]
  }
})
