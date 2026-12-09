import { defineItem } from "../define.ts"

export default defineItem({
  name: "diff-viewer",
  type: "registry:ui",
  title: "Diff Viewer",
  description: "Compares two versions of a text line by line, with word highlights, folded context and unified or split views.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["data-display"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/diff-viewer.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "oldValue",
        type: "string",
        description: "The text before the change.",
      },
      {
        name: "newValue",
        type: "string",
        description: "The text after the change.",
      },
      {
        name: "fileName",
        type: "string",
        description: "Shown in the header.",
      },
      {
        name: "defaultView",
        type: '"unified" | "split"',
        description: "One column, or before and after side by side. Defaults to unified.",
      },
      {
        name: "context",
        type: "number",
        description: "Unchanged lines kept around each change. Defaults to 3.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: [
      'Longer unchanged runs fold into a "Show N unchanged lines" button.',
      "Very large inputs skip the line matching and show everything removed then added, so the page never freezes.",
    ],
    accessibility: [
      "Added and removed lines say so in hidden text, not only in colour.",
      "The code area is a focusable region, so it can be scrolled with the keyboard.",
    ],
    troubleshooting: [
      {
        problem: "Long lines run off the side.",
        solution: "The code area scrolls sideways; the split view keeps both columns at least half the width.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
