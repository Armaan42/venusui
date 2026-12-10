import { defineItem } from "../define.ts"

export default defineItem({
  name: "markdown-editor",
  type: "registry:ui",
  title: "Markdown Editor",
  description: "A text area with formatting buttons, keyboard shortcuts and a preview tab that renders the Markdown safely.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["inputs", "forms"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/markdown-editor.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "value",
        type: "string",
        description: "The text, when controlled.",
      },
      {
        name: "defaultValue",
        type: "string",
        description: "The starting text.",
      },
      {
        name: "onValueChange",
        type: "(value: string) => void",
        description: "Called on every change.",
      },
      {
        name: "label",
        type: "string",
        description: "Names the text box for screen readers, e.g. “Release notes”.",
      },
      {
        name: "placeholder",
        type: "string",
        description: "Shown while the text box is empty.",
      },
      {
        name: "height",
        type: "number",
        description: "Height of the writing area and the preview, in pixels. Defaults to 240.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: [
      "The preview covers headings, lists, quotes, code, links, bold, italic and strikethrough.",
      "Toolbar changes keep the browser's undo history.",
    ],
    accessibility: [
      "Write and Preview are tabs; arrow keys move between them.",
      "Ctrl or ⌘ with B, I, E and K add bold, italic, code and a link.",
    ],
    troubleshooting: [
      {
        problem: "A link in the preview isn't clickable.",
        solution: "Only http, https, mailto and relative links are kept; anything else shows as plain text.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
