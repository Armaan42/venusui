import { defineItem } from "../define.ts"

export default defineItem({
  "name": "histogram",
  "type": "registry:ui",
  "title": "Histogram",
  "description": "Shows how values spread by counting them into equal ranges, with a median line, markers and a keyboard readout.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "charts",
    "data-display"
  ],
  "files": [
    {
      "path": "registry/default/ui/histogram.tsx",
      "type": "registry:ui"
    }
  ],
  "pageDocs": {
    "props": [
      {
        "name": "values",
        "type": "number[]",
        "description": "The raw values. The chart counts how many fall in each range."
      },
      {
        "name": "label",
        "type": "string",
        "description": "What the chart shows. Names it and its table for screen readers."
      },
      {
        "name": "bins",
        "type": "number",
        "description": "Roughly how many bars. Ranges are rounded, so the result may differ slightly. Defaults to Sturges’ rule."
      },
      {
        "name": "xLabel",
        "type": "string",
        "description": "Names the values, e.g. “Order value”."
      },
      {
        "name": "yLabel",
        "type": "string",
        "description": "Names the counts. Defaults to “Count”."
      },
      {
        "name": "height",
        "type": "number",
        "description": "Height in pixels. The width fills the container. Defaults to 260."
      },
      {
        "name": "formatValue",
        "type": "(value: number) => string",
        "description": "Formats range edges, e.g. as money."
      },
      {
        "name": "markers",
        "type": "{ value: number; label: string }[]",
        "description": "Vertical lines at given values, such as a target or a limit."
      },
      {
        "name": "showMedian",
        "type": "boolean",
        "description": "Draw a line at the median. Defaults to false."
      },
      {
        "name": "color",
        "type": "string",
        "description": "Bar colour. Any CSS colour."
      }
    ],
    "extends": "All `<div>` props; `className` sets the size.",
    "requirements": [
      "React 19 and Tailwind CSS v4."
    ],
    "customization": [
      "Ranges always start and end on round numbers, so edges read cleanly.",
      "Mark a promise or a threshold with `markers` to show how many values fall either side."
    ],
    "accessibility": [
      "The chart is focusable: Left and Right step through bars, Home and End jump to the ends, and each range, count and share is announced.",
      "A hidden table lists every range."
    ],
    "troubleshooting": [
      {
        "problem": "There are fewer bars than `bins`.",
        "solution": "Ranges are rounded to tidy widths. Ask for more bins, or pass values with a wider spread."
      },
      {
        "problem": "Something looks different from the preview.",
        "solution": "Components use your project’s theme tokens, so surrounding colours and radius follow your styles."
      }
    ]
  }
})
