import { defineItem } from "../define.ts"

export default defineItem({
  "name": "stacked-bar-chart",
  "type": "registry:ui",
  "title": "Stacked Bar Chart",
  "description": "Bars split into parts to compare totals and what they're made of, with a percent mode, legend toggles and a keyboard readout.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "charts",
    "data-display"
  ],
  "files": [
    {
      "path": "registry/default/ui/stacked-bar-chart.tsx",
      "type": "registry:ui"
    }
  ],
  "pageDocs": {
    "props": [
      {
        "name": "data",
        "type": "Record<string, string | number | null>[]",
        "description": "One row per bar."
      },
      {
        "name": "xKey",
        "type": "string",
        "description": "The field used for the bar labels."
      },
      {
        "name": "series",
        "type": "{ key: string; label: string; color?: string }[]",
        "description": "The parts of each bar, bottom first."
      },
      {
        "name": "label",
        "type": "string",
        "description": "What the chart shows. Names it and its table for screen readers."
      },
      {
        "name": "mode",
        "type": "\"stacked\" | \"percent\"",
        "description": "Show amounts, or each part's share of its bar. Defaults to \"stacked\"."
      },
      {
        "name": "height",
        "type": "number",
        "description": "Height in pixels. The width fills the container. Defaults to 280."
      },
      {
        "name": "formatValue",
        "type": "(value: number) => string",
        "description": "Formats amounts in the axis, tooltip and table."
      },
      {
        "name": "showTotals",
        "type": "boolean",
        "description": "Write each bar's total above it, in amount mode. Defaults to true."
      },
      {
        "name": "xLabel",
        "type": "string",
        "description": "Names the bars in the readout and the table."
      }
    ],
    "extends": "All `<div>` props; `className` sets the size.",
    "requirements": [
      "React 19 and Tailwind CSS v4."
    ],
    "customization": [
      "Put the part you most want to compare at the bottom, where bars share a baseline.",
      "Click a legend entry to hide a part; totals update to match."
    ],
    "accessibility": [
      "The chart is focusable: Left and Right step through bars and each part, share and total is announced.",
      "A hidden table holds every value."
    ],
    "troubleshooting": [
      {
        "problem": "Small parts are hard to see.",
        "solution": "Switch to `mode=\"percent\"`, or hide the big parts with the legend."
      },
      {
        "problem": "Something looks different from the preview.",
        "solution": "Components use your project’s theme tokens, so surrounding colours and radius follow your styles."
      }
    ]
  }
})
