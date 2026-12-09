import { defineItem } from "../define.ts"

export default defineItem({
  name: "bar-chart",
  type: "registry:ui",
  title: "Bar Chart",
  description: "Grouped or stacked bars with a tooltip, arrow-key reading and a data table for screen readers.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["charts", "data-display"],
  files: [
    {
      path: "registry/default/ui/bar-chart.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "data",
        type: "Record<string, string | number>[]",
        description: "One row per group of bars along the x-axis.",
      },
      {
        name: "xKey",
        type: "string",
        description: "The key in each row that holds the x-axis label.",
      },
      {
        name: "series",
        type: "{ key: string; label: string; color?: string }[]",
        description: "The values to draw. Colours default to the chart palette.",
      },
      {
        name: "label",
        type: "string",
        description: "What the chart shows. Names the chart and its table for screen readers.",
      },
      {
        name: "layout",
        type: '"grouped" | "stacked"',
        description: "Bars side by side or on top of each other. Defaults to grouped.",
      },
      {
        name: "height",
        type: "number",
        description: "Height of the plot in pixels. Defaults to 260.",
      },
      {
        name: "formatValue",
        type: "(value: number) => string",
        description: "Formats axis ticks, the tooltip and the table.",
      },
      {
        name: "xLabel",
        type: "string",
        description: "Heading for the x column in the screen-reader table.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["React 19 and Tailwind CSS v4."],
    customization: [
      "Set `color` on a series to use a brand colour; otherwise the `--series-N` palette is used.",
      'Use `layout="stacked"` when the parts add up to a meaningful total; the table then gains a Total column.',
    ],
    accessibility: [
      "The plot is focusable: arrow keys move between groups, Home and End jump to the ends, Escape hides the tooltip.",
      "The values for the focused group are announced, and a hidden table holds every value.",
    ],
    troubleshooting: [
      {
        problem: "Bars are very thin.",
        solution: "Too many groups for the width. Show fewer rows or give the chart more room.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
