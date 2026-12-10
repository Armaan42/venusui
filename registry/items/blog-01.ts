import { defineItem } from "../define.ts"

export default defineItem({
  "name": "blog-01",
  "type": "registry:block",
  "title": "Blog Index",
  "description": "A blog index with a featured story, topic filters and a grid of recent posts with photos.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "content"
  ],
  "files": [
    {
      "path": "registry/default/blocks/blog-01/components/blog-01.tsx",
      "type": "registry:component"
    }
  ],
  "pageDocs": {
    "props": [],
    "extends": "No props. The content is at the top of the file.",
    "requirements": [
      "React 19 and Tailwind CSS v4."
    ],
    "customization": [
      "Replace `FEATURED` and `POSTS` with your own posts, or load them in a Server Component and pass them in.",
      "The photos are samples; swap in your own."
    ],
    "accessibility": [
      "Topic filters are toggle buttons and the number of posts shown is announced.",
      "Each card is one link, with the title as its name."
    ],
    "troubleshooting": [
      {
        "problem": "Something looks different from the preview.",
        "solution": "Blocks use your project’s theme and your own shadcn components, so they follow your styles."
      }
    ]
  }
})
