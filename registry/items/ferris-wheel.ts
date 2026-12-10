import { defineItem } from "../define.ts"

export default defineItem({
  name: "ferris-wheel",
  type: "registry:ui",
  title: "Ferris Wheel",
  description: "A fairground wheel whose cabins hang level and swing as it speeds up and slows down. Drag it round or let it turn.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["interactive", "animations"],
  files: [
    {
      path: "registry/default/ui/ferris-wheel.tsx",
      type: "registry:ui",
    },
  ],
  css: {
    "@keyframes ferris-twinkle": {
      "0%, 100%": {
        opacity: "1",
      },
      "50%": {
        opacity: "0.35",
      },
    },
  },
  pageDocs: {
    props: [
      {
        name: "cabins",
        type: "number",
        description: "Number of cabins, 6 to 16. Defaults to 12.",
      },
      {
        name: "colors",
        type: "string[]",
        description: "Cabin colours, used in turn.",
      },
      {
        name: "speed",
        type: "number",
        description: "Degrees a second when it turns by itself. Defaults to 9.",
      },
      {
        name: "defaultPlaying",
        type: "boolean",
        description: "Whether it starts turning. Defaults to true.",
      },
      {
        name: "sound",
        type: "boolean",
        description: "A bell when the wheel starts. Defaults to true.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["React 19 and Tailwind CSS v4."],
    customization: ["Fling the wheel and let go: it coasts, then settles back to its own speed."],
    accessibility: [
      "The wheel is a slider: arrow keys turn it one cabin, Page Up and Page Down three, Home back to the start. It says which cabin is at the top.",
      "With reduced motion turned on, it waits to be started and the cabins don't swing.",
    ],
    troubleshooting: [
      {
        problem: "There's no sound.",
        solution: "Browsers only allow sound after a click or key press on the page. Pass `sound={false}` to keep it silent.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
