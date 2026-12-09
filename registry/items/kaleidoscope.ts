import { defineItem } from "../define.ts"

export default defineItem({
  name: "kaleidoscope",
  type: "registry:ui",
  title: "Kaleidoscope",
  description: "A photo mirrored into wedges inside a brass tube; drag or use the arrow keys to turn it.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["effects", "interactive"],
  files: [
    {
      path: "registry/default/ui/kaleidoscope.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "src",
        type: "string",
        description: "The photo seen through the tube. Busy, colourful photos work best.",
      },
      {
        name: "alt",
        type: "string",
        description: "What the photo shows.",
      },
      {
        name: "segments",
        type: "number",
        description: "Mirror pairs around the circle. Defaults to 6, which makes 12 wedges.",
      },
      {
        name: "autoTurn",
        type: "boolean",
        description: "Drift slowly when nobody is turning it. Defaults to true.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["React 19 and Tailwind CSS v4."],
    customization: ["Fewer segments give big bold shapes; more give fine lace."],
    accessibility: [
      "It is a slider: arrow keys turn 5 degrees, Page Up and Page Down 30.",
      "Drifting stops when reduced motion is on, and pauses while it is off screen.",
    ],
    troubleshooting: [
      {
        problem: "The circle stays black.",
        solution: "The photo failed to load. Check the URL and that the host allows it.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
