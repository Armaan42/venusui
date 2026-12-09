import { defineItem } from "../define.ts"

export default defineItem({
  name: "domino-run",
  type: "registry:ui",
  title: "Domino Run",
  description: "A row of wooden dominoes that topple one after another with soft clicks, then stand back up.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["interactive", "animations"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/domino-run.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "count",
        type: "number",
        description: "How many dominoes stand in the row. Defaults to 12.",
      },
      {
        name: "sound",
        type: "boolean",
        description: "A soft click as each domino hits the next. Defaults to true.",
      },
      {
        name: "onComplete",
        type: "() => void",
        description: "Called once the last domino is down.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: ["Use `onComplete` to reveal something once the run finishes."],
    accessibility: ["Push and Set up are ordinary buttons, and the result is announced.", "With reduced motion the dominoes fall at once."],
    troubleshooting: [
      {
        problem: "No sound.",
        solution: "Browsers only play audio after a click or key press on the page, and `sound` must be on.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
