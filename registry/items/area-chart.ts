import { defineItem } from "../define.ts"

export default defineItem({
  name: "area-chart",
  type: "registry:ui",
  title: "Area Chart",
  description:
    "An area chart for one or more series over time, with a crosshair and tooltip on hover or arrow keys, a legend and a data table for screen readers.",
  version: "0.1.0",
  releasedAt: "2026-11-30",
  categories: ["charts", "data-display"],
  files: [{ path: "registry/default/ui/area-chart.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      {
        name: "data",
        type: "Record<string, string | number>[]",
        description: "One row per point along the x-axis, e.g. one per day. Required.",
      },
      { name: "xKey", type: "string", description: "The key in each row that holds the x-axis label. Required." },
      {
        name: "series",
        type: "{ key: string; label: string; color?: string }[]",
        description: "The lines to draw. Each one reads its values from `key`. Required.",
      },
      { name: "label", type: "string", description: "What the chart shows. Names it and its data table for screen readers. Required." },
      { name: "height", type: "number", default: "260", description: "Height of the plot in pixels." },
      {
        name: "formatValue",
        type: "(value: number) => string",
        description: "Formats the y-axis, tooltip and table, e.g. as kWh or money.",
      },
      { name: "curve", type: '"smooth" | "linear"', default: '"smooth"', description: "Smooth curves or straight lines between points." },
      { name: "xLabel", type: "string", description: 'Heading for the x column in the screen-reader table, e.g. "Day".' },
    ],
    extends: "Takes all `<div>` props.",
    requirements: ["React 19 and Tailwind CSS v4. No other packages."],
    customization: [
      "Compare like with like: this month against last month, or two things measured in the same unit. Put measures with different scales in separate charts.",
      "Up to six series get palette colours that stay distinct for colour-blind readers. Pass `color` per series to use your own.",
      "The smooth curve never overshoots the data, so peaks and dips sit exactly on the real values.",
    ],
    accessibility: [
      "The plot is focusable. Left and Right move between points, Home and End jump to the ends, and each point is read out.",
      "A full data table is always in the page for screen readers.",
      "With two or more series a legend names each line, so you never have to match colours to tell series apart.",
      "With reduced motion the areas appear without sweeping in.",
    ],
    troubleshooting: [
      {
        problem: "The chart is empty.",
        solution: "It measures its width before drawing. Make sure its container has a width; it draws as soon as it does.",
      },
    ],
  },
})
