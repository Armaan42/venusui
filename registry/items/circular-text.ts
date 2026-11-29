import { defineItem } from "../define.ts"

export default defineItem({
  name: "circular-text",
  type: "registry:ui",
  title: "Circular Text",
  description: "Words set around a slowly turning circle, like a badge or stamp, with room for an icon or button in the middle.",
  version: "0.1.0",
  releasedAt: "2026-11-28",
  categories: ["text", "animations"],
  files: [{ path: "registry/default/ui/circular-text.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      {
        name: "text",
        type: "string",
        description: 'The words; they repeat to fill the ring. End with a separator, e.g. `"Open for projects • "`. Required.',
      },
      { name: "size", type: "number", default: "160", description: "Diameter in pixels." },
      { name: "duration", type: "number", default: "18", description: "Seconds per full turn. 0 keeps it still." },
      { name: "reverse", type: "boolean", default: "false", description: "Turn anticlockwise." },
      { name: "pauseOnHover", type: "boolean", default: "true", description: "Stop turning while the pointer is over it." },
      { name: "children", type: "ReactNode", description: "Something in the middle, e.g. an icon, a photo or a button." },
    ],
    extends: "All `<div>` props except `children`. The text uses the current text colour.",
    requirements: ["React 19 and Tailwind CSS v4. No other packages."],
    customization: [
      "Colour it with a text class, e.g. `text-primary`.",
      "Wrap it in a link to make the whole badge clickable, or put a button in the middle.",
      "Short phrases repeat more times; long ones fit fewer times. Letters are spaced evenly to close the ring.",
    ],
    accessibility: [
      "Screen readers hear the phrase once, without the separators; the ring itself is hidden from them.",
      "It turns slowly, pauses on hover, and stands still with reduced motion.",
    ],
    troubleshooting: [
      {
        problem: "Letters look squashed.",
        solution:
          "The phrase is stretched to close the ring. Make the badge bigger or the phrase longer so it repeats a whole number of times.",
      },
    ],
  },
})
