import { defineItem } from "../define.ts"

export default defineItem({
  name: "mention-input",
  type: "registry:ui",
  title: "Mention Input",
  description:
    "A text box where typing @ suggests people to tag. Pick one with the keyboard or a click, and the name is highlighted in the text.",
  version: "0.1.0",
  releasedAt: "2026-12-08",
  categories: ["inputs", "forms"],
  files: [{ path: "registry/default/ui/mention-input.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      {
        name: "users",
        type: "{ id: string; name: string; description?: string; avatar?: string }[]",
        description: "The people who can be mentioned. Required.",
      },
      { name: "label", type: "string", description: "Visible label above the box. Required." },
      { name: "value / defaultValue", type: "string", description: "The text, controlled or not." },
      {
        name: "onValueChange",
        type: "(text, mentioned) => void",
        description: "Called with the text and the people mentioned in it, without repeats.",
      },
      { name: "placeholder", type: "string", description: "Placeholder text." },
      { name: "rows", type: "number", default: "3", description: "Height of the box in lines." },
      { name: "limit", type: "number", default: "6", description: "How many suggestions to show." },
    ],
    extends: "Takes all `<div>` props.",
    requirements: ["React 19 and Tailwind CSS v4. No other packages."],
    customization: [
      "Use `mentioned` from `onValueChange` to notify the people tagged when the comment is posted.",
      "Put a role or team in `description` so people with the same first name are easy to tell apart. It's searched too.",
      "Mentions are plain text, `@Name`, so they survive copying, pasting and saving as-is.",
    ],
    accessibility: [
      "It's a real textarea, labelled by its label. While suggesting, it's a combobox: Up and Down move through people, and Enter or Tab tags the highlighted one.",
      "Escape closes the suggestions without changing the text. The number of matches is announced.",
      "Mentions are shown with a tinted background as well as colour.",
    ],
    troubleshooting: [
      {
        problem: "A mention stops being highlighted.",
        solution:
          "It's highlighted while the text matches a name in `users` exactly. Editing the name inside the text turns it back into plain text.",
      },
    ],
  },
})
