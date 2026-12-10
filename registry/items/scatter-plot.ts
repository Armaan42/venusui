import { defineItem } from "../define.ts"

export default defineItem({
  "name": "scatter-plot",
  "type": "registry:ui",
  "title": "Scatter Plot",
  "description": "Shows how two measures relate, one dot per item, with optional dot sizes, groups, a trend line and keyboard stepping.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "charts",
    "data-display"
  ],
  "files": [
    {
      "path": "registry/default/ui/scatter-plot.tsx",
      "type": "registry:ui"
    }
  ],
  "pageDocs": {
    "props": [
      {
        "name": "data",
        "type": "{ label: string; x: number; y: number; size?: number; group?: string }[]",
        "description": "One dot per item. `size` scales the dot's area."
      },
      {
        "name": "label",
        "type": "string",
        "description": "What the chart shows. Names it and its table for screen readers."
      },
      {
        "name": "xLabel",
        "type": "string",
        "description": "Name of the horizontal measure."
      },
      {
        "name": "yLabel",
        "type": "string",
        "description": "Name of the vertical measure."
      },
      {
        "name": "sizeLabel",
        "type": "string",
        "description": "Name of the size measure in the tooltip and the table. Defaults to “Size”."
      },
      {
        "name": "groups",
        "type": "{ key: string; label: string; color?: string }[]",
        "description": "Colours and legend entries for each `group`."
      },
      {
        "name": "height",
        "type": "number",
        "description": "Height in pixels. The width fills the container. Defaults to 320."
      },
      {
        "name": "formatX",
        "type": "(value: number) => string",
        "description": "Formats x values."
      },
      {
        "name": "formatY",
        "type": "(value: number) => string",
        "description": "Formats y values."
      },
      {
        "name": "formatSize",
        "type": "(value: number) => string",
        "description": "Formats size values."
      },
      {
        "name": "trend",
        "type": "boolean",
        "description": "Draws a least-squares trend line and says how strong the link is. Defaults to false."
      }
    ],
    "extends": "All `<div>` props; `className` sets the size.",
    "requirements": [
      "React 19 and Tailwind CSS v4."
    ],
    "customization": [
      "Hovering a legend entry fades the other groups.",
      "The tooltip picks the nearest dot within 24 pixels, so small dots are easy to hit."
    ],
    "accessibility": [
      "The plot is focusable: arrow keys step through the dots from left to right, Home and End jump to the ends, and each dot is announced.",
      "The trend is described in words, and a hidden table lists every item."
    ],
    "troubleshooting": [
      {
        "problem": "Dots overlap.",
        "solution": "Make the chart taller, drop `size`, or split the data into groups so the legend can fade the rest."
      },
      {
        "problem": "Something looks different from the preview.",
        "solution": "Components use your project’s theme tokens, so surrounding colours and radius follow your styles."
      }
    ]
  }
})
