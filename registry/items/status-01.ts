import { defineItem } from "../define.ts"

export default defineItem({
  "name": "status-01",
  "type": "registry:block",
  "title": "Status Page",
  "description": "A service status page with the overall state, 90 days of uptime per service, response times and incident updates.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "data-display"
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
      "path": "registry/default/blocks/status-01/components/status-01.tsx",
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
      "Load services, daily uptime and incidents from your monitoring.",
      "Each day bar is coloured by its worst problem: working, delayed or down."
    ],
    "accessibility": [
      "Each uptime strip is focusable: Left and Right read one day at a time, Page Up and Page Down jump a week, and the day is announced.",
      "Status is always given in words as well as colour."
    ],
    "troubleshooting": [
      {
        "problem": "Something looks different from the preview.",
        "solution": "Blocks use your project’s theme and your own shadcn components, so they follow your styles."
      }
    ]
  }
})
