import { defineItem } from "../define.ts"

export default defineItem({
  "name": "settings-01",
  "type": "registry:block",
  "title": "Account Settings",
  "description": "Account settings in three tabs: profile, notifications with quiet hours, and security with devices.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "forms"
  ],
  "dependencies": [
    "lucide-react"
  ],
  "registryDependencies": [
    "button"
  ],
  "internalDependencies": [
    "toggle-switch",
    "time-picker"
  ],
  "files": [
    {
      "path": "registry/default/blocks/settings-01/components/settings-01.tsx",
      "type": "registry:component"
    }
  ],
  "pageDocs": {
    "props": [],
    "extends": "No props. The content is at the top of the file.",
    "requirements": [
      "shadcn `button`, VenusUI `toggle-switch` and `time-picker`. The CLI installs them. `lucide-react` for icons."
    ],
    "customization": [
      "Load the profile from your API and save it in the form's submit handler.",
      "Quiet hours use 15-minute steps; change `step` for finer times."
    ],
    "accessibility": [
      "Tabs follow the tabs pattern: arrow keys, Home and End move between them.",
      "Each change is confirmed in a status message."
    ],
    "troubleshooting": [
      {
        "problem": "Something looks different from the preview.",
        "solution": "Blocks use your project’s theme and your own shadcn components, so they follow your styles."
      }
    ]
  }
})
