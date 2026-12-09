import { defineItem } from "../define.ts"

export default defineItem({
  name: "barometer",
  type: "registry:ui",
  title: "Barometer",
  description: "A brass aneroid barometer: tap the glass to free the needle, and set the brass hand to track the change.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["data-display", "interactive"],
  files: [
    {
      path: "registry/default/ui/barometer.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "value",
        type: "number",
        description: "Air pressure in hPa. The dial runs from 950 to 1060.",
      },
      {
        name: "unit",
        type: '"hPa" | "inHg"',
        description: "Units on the dial and in the readout. Defaults to hPa.",
      },
      {
        name: "trend",
        type: '"rising" | "falling" | "steady"',
        description: "Which way the pressure is heading. Tapping the glass frees the needle that way.",
      },
      {
        name: "reference",
        type: "number",
        description: "The set-hand, in hPa, when controlled.",
      },
      {
        name: "defaultReference",
        type: "number",
        description: "Where the set-hand starts. Defaults to `value`.",
      },
      {
        name: "onReferenceChange",
        type: "(reference: number) => void",
        description: "Called when the set-hand moves.",
      },
      {
        name: "label",
        type: "string",
        description: "Names the instrument for screen readers.",
      },
      {
        name: "sound",
        type: "boolean",
        description: "A soft knock when the glass is tapped. Defaults to true.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["React 19 and Tailwind CSS v4."],
    customization: ["Store the set-hand with `onReferenceChange` so the change since last visit survives a reload."],
    accessibility: [
      "The set-hand is a slider: arrow keys move 1 hPa, Page Up and Page Down 10.",
      "The reading, forecast and change since the hand was set are shown as text; a tap's result is announced.",
    ],
    troubleshooting: [
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
