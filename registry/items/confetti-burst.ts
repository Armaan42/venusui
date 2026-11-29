import { defineItem } from "../define.ts"

export default defineItem({
  name: "confetti-burst",
  type: "registry:ui",
  title: "Confetti Burst",
  description:
    "A burst of paper confetti from a button or any point, with fluttering ribbons that fall and fade, for moments worth celebrating.",
  version: "0.1.0",
  releasedAt: "2026-11-28",
  categories: ["effects", "animations"],
  files: [{ path: "registry/default/ui/confetti-burst.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      {
        name: "confetti(options)",
        type: "(options?) => Promise<void>",
        description: "Fires a burst. Resolves when the last piece is gone.",
      },
      {
        name: "origin",
        type: "{ x: number; y: number } | Element",
        description: "Where it bursts from: a point on the screen or an element's centre. Defaults to the middle of the screen.",
      },
      { name: "count", type: "number", default: "90", description: "How many pieces." },
      { name: "colors", type: "string[]", description: "Colours to pick from, e.g. your brand colours." },
      { name: "spread", type: "number", default: "70", description: "How wide the burst fans out, in degrees." },
      { name: "power", type: "number", default: "13", description: "How hard it launches." },
      {
        name: "ConfettiButton",
        type: "component",
        description: "A button that bursts from itself when pressed. Takes all `<button>` props and `options`.",
      },
    ],
    extends: "`ConfettiButton` takes all `<button>` props.",
    requirements: ["React 19 and Tailwind CSS v4. No other packages."],
    customization: [
      "Call `confetti()` after something succeeds, e.g. a first project, a paid order or a finished checklist.",
      "Pass your brand colours as `colors` for a burst that matches the page.",
      "Burst from a specific element with `origin: element`, or from where someone clicked with `origin: { x: event.clientX, y: event.clientY }`.",
    ],
    accessibility: [
      "The confetti is decorative and hidden from screen readers. Say what happened in words too, e.g. with a status message.",
      "It doesn't fire at all for people who prefer reduced motion.",
      "It never blocks clicks: the canvas lets the pointer through and removes itself when done.",
    ],
    troubleshooting: [
      {
        problem: "Nothing happens.",
        solution: "Check your system's reduced-motion setting: the burst is skipped when it's on.",
      },
    ],
  },
})
