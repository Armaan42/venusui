import { defineItem } from "../define.ts"

export default defineItem({
  name: "inline-edit",
  type: "registry:ui",
  title: "Inline Edit",
  description: "Text that turns into a field when clicked, saves on Enter or blur, and offers an undo.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["inputs", "forms"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/inline-edit.tsx",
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
        description: "The starting text, when uncontrolled.",
      },
      {
        name: "onValueChange",
        type: "(value: string) => void",
        description: "Called when an edit is saved or undone.",
      },
      {
        name: "label",
        type: "string",
        description: "What the text is. Names the field for screen readers.",
      },
      {
        name: "placeholder",
        type: "string",
        description: "Shown when the text is empty.",
      },
      {
        name: "multiline",
        type: "boolean",
        description: "A field for several lines. Ctrl or ⌘ + Enter saves.",
      },
      {
        name: "validate",
        type: "(value: string) => string | null",
        description: "Return a message to stop the save.",
      },
      {
        name: "maxLength",
        type: "number",
        description: "Longest text allowed.",
      },
      {
        name: "textClassName",
        type: "string",
        description: "Classes for the text and the field, e.g. a heading size.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: ["Use `textClassName` so the field matches the text it replaces, from page titles to table cells."],
    accessibility: [
      "The text is a button named with its label and value; Escape cancels and returns focus to it.",
      'Errors are tied to the field, and "Saved" with an Undo button is announced.',
    ],
    troubleshooting: [
      {
        problem: "A save fires when I click Cancel elsewhere.",
        solution: "Leaving the field saves by design. Validate to refuse bad values, or use Undo.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
