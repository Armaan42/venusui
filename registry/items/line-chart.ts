import { defineItem } from "../define.ts"

export default defineItem({
  "name": "line-chart",
  "type": "registry:ui",
  "title": "Line Chart",
  "description": "Trends over time as smooth or straight lines, with gaps for missing data, target lines, a legend that hides series, and a keyboard readout.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "charts",
    "data-display"
  ],
  "files": [
    {
      "path": "registry/default/ui/line-chart.tsx",
      "type": "registry:ui"
    }
  ],
  "pageDocs": {
    "props": [
      {
        "name": "data",
        "type": "Record<string, string | number | null>[]",
        "description": "One row per point on the x-axis. `null` leaves a gap in that line."
      },
      {
        "name": "xKey",
        "type": "string",
        "description": "The field used for the x-axis labels."
      },
      {
        "name": "series",
        "type": "{ key: string; label: string; color?: string; dashed?: boolean }[]",
        "description": "One line per series. `dashed` suits plans and forecasts."
      },
      {
        "name": "label",
        "type": "string",
        "description": "What the chart shows. Names it and its table for screen readers."
      },
      {
        "name": "height",
        "type": "number",
        "description": "Height in pixels. The width fills the container. Defaults to 260."
      },
      {
        "name": "formatValue",
        "type": "(value: number) => string",
        "description": "Formats the y-axis, tooltip and table values."
      },
      {
        "name": "referenceLines",
        "type": "{ value: number; label: string }[]",
        "description": "Horizontal lines for targets or limits."
      },
      {
        "name": "includeZero",
        "type": "boolean",
        "description": "Start the y-axis at zero. Defaults to true; turn off for values that sit far from zero."
      },
      {
        "name": "curve",
        "type": "\"smooth\" | \"linear\"",
        "description": "Line shape. Defaults to \"smooth\"."
      },
      {
        "name": "xLabel",
        "type": "string",
        "description": "Names the x-axis in the readout and the table."
      }
    ],
    "extends": "All `<div>` props; `className` sets the size.",
    "requirements": [
      "React 19 and Tailwind CSS v4."
    ],
    "customization": [
      "Click a legend entry to hide or show its line; at least one always stays.",
      "A lone point between two gaps is drawn as a dot so it isn't lost."
    ],
    "accessibility": [
      "The chart is focusable: Left and Right step through points, Home and End jump to the ends, and each point's values are announced.",
      "A hidden table holds every value."
    ],
    "troubleshooting": [
      {
        "problem": "The lines look flat.",
        "solution": "Set `includeZero={false}` when values sit far from zero, such as temperatures or prices."
      },
      {
        "problem": "Something looks different from the preview.",
        "solution": "Components use your project’s theme tokens, so surrounding colours and radius follow your styles."
      }
    ]
  }
})
