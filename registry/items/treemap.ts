import { defineItem } from "../define.ts"

export default defineItem({
  name: "treemap",
  type: "registry:ui",
  title: "Treemap",
  description: "Shows how a total splits into parts as nested tiles sized by value. Click a group to look inside it.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["charts", "data-display"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/treemap.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "data",
        type: "TreemapNode[]",
        description: "Tiles, each with `label` and either `value` or `children`. Groups add up their children.",
      },
      {
        name: "label",
        type: "string",
        description: "What the treemap shows. Names it for screen readers and is the first breadcrumb.",
      },
      {
        name: "height",
        type: "number",
        description: "Height in pixels. The width fills the container. Defaults to 360.",
      },
      {
        name: "formatValue",
        type: "(value: number) => string",
        description: "Formats values in the tiles and the table.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: [
      "Give top-level groups a `color`; their children use lighter shades of it.",
      "Tiles too small for a label still show their value in the tooltip and the table.",
    ],
    accessibility: [
      "Group tiles are buttons that open the group; a breadcrumb leads back out, and focus moves to the first tile.",
      "A hidden table lists every tile and its share of the total.",
    ],
    troubleshooting: [
      {
        problem: "Some tiles have no label.",
        solution: "They are too small to fit one. Make the chart taller or group the small items together.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
