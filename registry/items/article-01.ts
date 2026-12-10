import { defineItem } from "../define.ts"

export default defineItem({
  "name": "article-01",
  "type": "registry:block",
  "title": "Article Page",
  "description": "A long-form article with a photo, a contents list that follows your reading position, and an author preview card.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "content"
  ],
  "internalDependencies": [
    "hover-card"
  ],
  "files": [
    {
      "path": "registry/default/blocks/article-01/components/article-01.tsx",
      "type": "registry:component"
    }
  ],
  "pageDocs": {
    "props": [],
    "extends": "No props. The content is at the top of the file.",
    "requirements": [
      "VenusUI `hover-card` (the CLI installs it). React 19 and Tailwind CSS v4."
    ],
    "customization": [
      "Edit `SECTIONS`; the contents list is built from them.",
      "On small screens the contents fold into a disclosure above the article."
    ],
    "accessibility": [
      "The contents list marks the section you're reading with `aria-current`.",
      "The author card opens on hover and on focus, and its links are reachable with Tab."
    ],
    "troubleshooting": [
      {
        "problem": "Something looks different from the preview.",
        "solution": "Blocks use your project’s theme and your own shadcn components, so they follow your styles."
      }
    ]
  }
})
