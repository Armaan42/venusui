import { defineItem } from "../define.ts"

export default defineItem({
  name: "padlock",
  type: "registry:ui",
  title: "Padlock",
  description: "A brass padlock: slide the key in, turn it and the shackle springs open.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["interactive"],
  files: [
    {
      path: "registry/default/ui/padlock.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "label",
        type: "string",
        description: "What the lock protects, used in labels and messages. Defaults to Lock.",
      },
      {
        name: "sound",
        type: "boolean",
        description: "A click as the key goes in and a clunk as it opens. Defaults to true.",
      },
      {
        name: "onOpen",
        type: "() => void",
        description: "Called when the lock opens.",
      },
      {
        name: "onLock",
        type: "() => void",
        description: "Called when it is locked again.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["React 19 and Tailwind CSS v4."],
    customization: ["Use `onOpen` to reveal protected content. It is a playful gate, not security."],
    accessibility: [
      "The key is a button: press it once to put it in and again to turn it.",
      "Each step is announced, and focus moves to Lock it after opening.",
    ],
    troubleshooting: [
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
