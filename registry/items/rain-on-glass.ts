import { defineItem } from "../define.ts"

export default defineItem({
  name: "rain-on-glass",
  type: "registry:ui",
  title: "Rain on Glass",
  description: "Raindrops running down a window over a blurred photo, each drop a tiny lens; drag to wipe the glass clear.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["backgrounds", "effects"],
  files: [
    {
      path: "registry/default/ui/rain-on-glass.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "src",
        type: "string",
        description: "The scene behind the window.",
      },
      {
        name: "alt",
        type: "string",
        description: "What the scene shows.",
      },
      {
        name: "density",
        type: "number",
        description: "How rainy: 0.5 is a light shower, 1.5 a downpour. Defaults to 1.",
      },
      {
        name: "wipe",
        type: "boolean",
        description: "Let people wipe the glass clear by dragging. Defaults to true.",
      },
      {
        name: "children",
        type: "React.ReactNode",
        description: "Laid over the window, e.g. a heading.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["React 19 and Tailwind CSS v4."],
    customization: ["Set the shape with `className`, e.g. `aspect-[16/9]`. It defaults to 16:10."],
    accessibility: [
      "The photo keeps its alt text; the rain is decoration.",
      "With reduced motion the drops stay still, and the animation pauses off screen.",
    ],
    troubleshooting: [
      {
        problem: "The drops look empty.",
        solution: "The photo must come from a host that allows CORS for the drops to show the scene.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
