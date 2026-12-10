import { defineItem } from "../define.ts"

export default defineItem({
  "name": "help-01",
  "type": "registry:block",
  "title": "Help Centre",
  "description": "A help centre with a search that opens a command palette, topics, popular articles and ways to contact support.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "content",
    "faq"
  ],
  "dependencies": [
    "lucide-react"
  ],
  "registryDependencies": [
    "button"
  ],
  "internalDependencies": [
    "command-menu"
  ],
  "files": [
    {
      "path": "registry/default/blocks/help-01/components/help-01.tsx",
      "type": "registry:component"
    }
  ],
  "pageDocs": {
    "props": [],
    "extends": "No props. The content is at the top of the file.",
    "requirements": [
      "shadcn `button` and VenusUI `command-menu`. The CLI installs both. `lucide-react` for icons."
    ],
    "customization": [
      "Build `SEARCH_ITEMS` from your help articles; `keywords` catch words that aren't in titles.",
      "⌘K or Ctrl K opens the search anywhere on the page."
    ],
    "accessibility": [
      "The search is a modal dialog with a combobox; results are announced.",
      "Topic cards are single links named by their titles."
    ],
    "troubleshooting": [
      {
        "problem": "Something looks different from the preview.",
        "solution": "Blocks use your project’s theme and your own shadcn components, so they follow your styles."
      }
    ]
  }
})
