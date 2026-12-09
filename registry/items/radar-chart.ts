import { defineItem } from "../define.ts"

export default defineItem({
  name: "radar-chart",
  type: "registry:ui",
  title: "Radar Chart",
  description: "Compares a few things across several measures on one web, with a spoke readout and a data table for screen readers.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["charts", "data-display"],
  files: [
    {
      path: "registry/default/ui/radar-chart.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "axes",
        type: "string[]",
        description: "The measures around the circle, clockwise from the top. Three or more.",
      },
      {
        name: "series",
        type: "{ label: string; values: number[]; color?: string }[]",
        description: "One shape per thing compared, with a value for each axis.",
      },
      {
        name: "label",
        type: "string",
        description: "What the chart shows. Names it and its table for screen readers.",
      },
      {
        name: "max",
        type: "number",
        description: "The value at the outer ring. Defaults to the largest value, rounded up.",
      },
      {
        name: "rings",
        type: "number",
        description: "Rings drawn between the centre and the edge. Defaults to 4.",
      },
      {
        name: "size",
        type: "number",
        description: "Width and height in pixels. Defaults to 320.",
      },
      {
        name: "formatValue",
        type: "(value: number) => string",
        description: "Formats values in the readout and the table.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["React 19 and Tailwind CSS v4."],
    customization: [
      "Set `max` when scores have a fixed scale, such as out of 10, so shapes are comparable between charts.",
      "Hovering a legend entry fades the other series.",
    ],
    accessibility: [
      "The web is focusable: arrow keys move from spoke to spoke, Home and End jump to the ends, Escape clears the readout.",
      "The focused spoke's values are announced, and a hidden table holds every value.",
    ],
    troubleshooting: [
      {
        problem: "The shapes are hard to tell apart.",
        solution: "Keep to two or three series; beyond that, small multiples or a bar chart read better.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
