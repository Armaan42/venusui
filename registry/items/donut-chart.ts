import { defineItem } from "../define.ts"

export default defineItem({
  name: "donut-chart",
  type: "registry:ui",
  title: "Donut Chart",
  description: "A ring split into parts of a whole with the total in the middle and a legend of every value and share.",
  version: "0.1.0",
  releasedAt: "2026-11-30",
  categories: ["charts", "data-display"],
  files: [{ path: "registry/default/ui/donut-chart.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      {
        name: "data",
        type: "{ label: string; value: number; color?: string }[]",
        description: "The parts, drawn clockwise from the top. Required.",
      },
      { name: "label", type: "string", description: "What the chart shows, for screen readers. Required." },
      { name: "totalLabel", type: "string", default: '"Total"', description: "Small text above the total in the middle." },
      { name: "size", type: "number", default: "200", description: "Width and height of the ring in pixels." },
      { name: "thickness", type: "number", default: "26", description: "How thick the ring is." },
      { name: "formatValue", type: "(value: number) => string", description: "Formats the total and the legend values." },
      {
        name: "legend",
        type: '"side" | "bottom"',
        default: '"side"',
        description: "Legend beside the ring or under it. Beside it wraps underneath on narrow screens.",
      },
    ],
    extends: "Takes all `<div>` props.",
    requirements: ["React 19 and Tailwind CSS v4. No other packages."],
    customization: [
      'Keep it to six parts or fewer. Fold the smallest into an "Other" part so each slice stays readable.',
      "Sort the parts from largest to smallest unless they have a natural order.",
      'Pass `color` per part for fixed meanings, such as the same colour for "Rent" everywhere in your app.',
    ],
    accessibility: [
      "Screen readers hear every part with its value and share, then the total.",
      "The legend shows each value and percentage as text, so nothing depends on colour alone.",
      "Hovering a part or its legend row shows that part in the middle. That's a convenience; the legend already shows it.",
      "With reduced motion the ring appears without sweeping in.",
    ],
    troubleshooting: [
      {
        problem: "A part doesn't show.",
        solution: "Parts with a value of zero or less take no space in the ring, but still appear in the legend.",
      },
    ],
  },
})
