import { defineItem } from "../define.ts"

export default defineItem({
  "name": "careers-01",
  "type": "registry:block",
  "title": "Careers Page",
  "description": "A careers page with benefits and open roles you can filter by department, location and remote work.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "content",
    "team"
  ],
  "dependencies": [
    "lucide-react"
  ],
  "registryDependencies": [
    "button"
  ],
  "files": [
    {
      "path": "registry/default/blocks/careers-01/components/careers-01.tsx",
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
      "Replace `ROLES` and `BENEFITS`. Departments and locations in the filters come from the roles.",
      "Point each role link at its own page or your applicant tracking system."
    ],
    "accessibility": [
      "Filters are labelled native controls, and the number of roles is announced as it changes.",
      "Each role row is one link named by its title."
    ],
    "troubleshooting": [
      {
        "problem": "Something looks different from the preview.",
        "solution": "Blocks use your project’s theme and your own shadcn components, so they follow your styles."
      }
    ]
  }
})
