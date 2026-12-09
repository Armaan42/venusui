import { defineItem } from "../define.ts"

export default defineItem({
  name: "film-projector",
  type: "registry:ui",
  title: "Film Projector",
  description: "A slideshow on a screen lit by a projector, with flicker, grain and turning reels.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["interactive", "data-display"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/film-projector.tsx",
      type: "registry:ui",
    },
  ],
  css: {
    "@keyframes projector-flicker": {
      "0%, 100%": {
        opacity: "1",
      },
      "50%": {
        opacity: "0.82",
      },
    },
    "@keyframes projector-grain": {
      "0%": {
        transform: "translate(0, 0)",
      },
      "25%": {
        transform: "translate(-12px, 8px)",
      },
      "50%": {
        transform: "translate(10px, -14px)",
      },
      "75%": {
        transform: "translate(-6px, -4px)",
      },
      "100%": {
        transform: "translate(0, 0)",
      },
    },
    "@keyframes projector-jitter": {
      "0%, 100%": {
        transform: "translate(0, 0)",
      },
      "50%": {
        transform: "translate(0.4px, -0.5px)",
      },
    },
  },
  pageDocs: {
    props: [
      {
        name: "slides",
        type: "{ src: string; alt: string; caption?: string }[]",
        description: "The photos to show.",
      },
      {
        name: "interval",
        type: "number",
        description: "Milliseconds each slide stays up while playing. Defaults to 4000.",
      },
      {
        name: "autoPlay",
        type: "boolean",
        description: "Start playing on load. Defaults to true.",
      },
      {
        name: "label",
        type: "string",
        description: "Names the slideshow for screen readers.",
      },
      {
        name: "onSlideChange",
        type: "(index: number) => void",
        description: "Called when the slide changes.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: ["Captions show under the screen next to the slide count."],
    accessibility: [
      "Play and pause, previous and next are labelled buttons; arrow keys also move between slides.",
      "Only slides you move to yourself are announced. With reduced motion it starts paused, with no flicker.",
    ],
    troubleshooting: [
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
