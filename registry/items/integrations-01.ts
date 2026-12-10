import { defineItem } from "../define.ts"

export default defineItem({
  "name": "integrations-01",
  "type": "registry:block",
  "title": "Integrations Grid",
  "description": "An integrations directory with search, categories and a connect button on each service.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "features"
  ],
  "dependencies": [
    "lucide-react"
  ],
  "registryDependencies": [
    "button"
  ],
  "files": [
    {
      "path": "registry/default/blocks/integrations-01/components/integrations-01.tsx",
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
      "Replace `INTEGRATIONS` with the tools you connect to, and call your API in `toggle`.",
      "The tiles show initials; use your partners' logos only with their permission."
    ],
    "accessibility": [
      "Category and connect buttons are toggle buttons with `aria-pressed`.",
      "Search results and connection changes are announced."
    ],
    "troubleshooting": [
      {
        "problem": "Something looks different from the preview.",
        "solution": "Blocks use your project’s theme and your own shadcn components, so they follow your styles."
      }
    ]
  }
})
