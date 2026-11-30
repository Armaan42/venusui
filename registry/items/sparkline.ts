import { defineItem } from "../define.ts"

export default defineItem({
  name: "sparkline",
  type: "registry:ui",
  title: "Sparkline",
  description: "A small line chart with no axes for a trend beside a number, with the latest value marked and a readout on hover.",
  version: "0.1.1",
  releasedAt: "2026-11-30",
  categories: ["charts", "data-display"],
  files: [{ path: "registry/default/ui/sparkline.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      { name: "data", type: "number[]", description: "The values, oldest first. Required." },
      {
        name: "label",
        type: "string",
        description: 'What the line shows, e.g. "Revenue, last 12 weeks". Screen readers hear it with a summary. Required.',
      },
      { name: "labels", type: "string[]", description: "A label per value for the hover readout, e.g. week names." },
      { name: "color", type: "string", default: "blue", description: "Line colour: any CSS colour or variable, e.g. `var(--primary)`." },
      { name: "fill", type: "boolean", default: "true", description: "Shade the area under the line." },
      { name: "formatValue", type: "(value: number) => string", description: "Formats values in the readout and the summary." },
    ],
    extends: "Takes all `<div>` props. Set its size with `className`, e.g. `h-10 w-32`; it fills the width by default.",
    requirements: ["React 19 and Tailwind CSS v4. No other packages."],
    customization: [
      "Put it in a stat tile under the number it explains, with the change against last period beside the number.",
      'Pass `color="var(--primary)"` to match your theme, or a green or red for a metric where direction matters.',
      "Turn `fill` off for a lighter look in dense tables.",
    ],
    accessibility: [
      "It's an image with a full description: the label plus the first, latest, lowest and highest values.",
      "The hover readout is extra. It only appears for a mouse and repeats values that are already in the description.",
      "Show the current value as text next to it. The line shows the trend, and the number gives the exact value.",
    ],
    troubleshooting: [
      {
        problem: "The line is flat.",
        solution: "All values are the same. The line sits in the middle when there's nothing to compare.",
      },
    ],
  },
})
