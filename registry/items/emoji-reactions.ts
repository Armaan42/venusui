import { defineItem } from "../define.ts"

export default defineItem({
  name: "emoji-reactions",
  type: "registry:ui",
  title: "Emoji Reactions",
  description: "Reaction pills with rolling counts and a picker, for comments, posts and messages.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["interactive", "buttons"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/emoji-reactions.tsx",
      type: "registry:ui",
    },
  ],
  css: {
    "@keyframes reaction-roll-up": {
      from: {
        transform: "translateY(70%)",
        opacity: "0",
      },
      to: {
        transform: "translateY(0)",
        opacity: "1",
      },
    },
    "@keyframes reaction-roll-down": {
      from: {
        transform: "translateY(-70%)",
        opacity: "0",
      },
      to: {
        transform: "translateY(0)",
        opacity: "1",
      },
    },
    "@keyframes reaction-pop": {
      from: {
        transform: "scale(0.94) translateY(-4px)",
        opacity: "0",
      },
      to: {
        transform: "scale(1) translateY(0)",
        opacity: "1",
      },
    },
  },
  pageDocs: {
    props: [
      {
        name: "value",
        type: "Reaction[]",
        description: "The reactions, when controlled.",
      },
      {
        name: "defaultValue",
        type: "Reaction[]",
        description: "The starting reactions, when uncontrolled.",
      },
      {
        name: "onValueChange",
        type: "(reactions: Reaction[]) => void",
        description: "Called when someone adds or removes a reaction.",
      },
      {
        name: "options",
        type: "{ emoji: string; label: string }[]",
        description: "Reactions offered by the add button. Defaults to eight common ones.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: ["A reaction whose count drops to zero is removed; picking it again from the menu adds it back."],
    accessibility: [
      "Each pill is a toggle button with its name and count read out instead of the emoji.",
      "The picker works with arrow keys, Home and End; Escape closes it and returns focus.",
    ],
    troubleshooting: [
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
