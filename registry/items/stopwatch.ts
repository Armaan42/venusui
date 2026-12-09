import { defineItem } from "../define.ts"

export default defineItem({
  name: "stopwatch",
  type: "registry:ui",
  title: "Stopwatch",
  description: "A stopwatch with laps that marks the fastest and slowest, worked by buttons or Space, L and R.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["data-display", "interactive"],
  files: [
    {
      path: "registry/default/ui/stopwatch.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "onLapsChange",
        type: "(laps: number[]) => void",
        description: "Called with every lap time, in milliseconds, when a lap is added or the watch is reset.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["React 19 and Tailwind CSS v4."],
    customization: ["Save the laps from `onLapsChange` to keep a session after the page closes."],
    accessibility: [
      "Space starts and stops, L adds a lap and R resets while the stopwatch has focus.",
      "Starts, stops and laps are announced; the time itself is not, so readers aren't flooded.",
    ],
    troubleshooting: [
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
