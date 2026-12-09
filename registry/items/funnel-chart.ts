import { defineItem } from "../define.ts"

export default defineItem({
  name: "funnel-chart",
  type: "registry:ui",
  title: "Funnel Chart",
  description: "Steps of a journey as centred bars, with the share that carries on and the number that drops off between each.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["charts", "data-display"],
  files: [
    {
      path: "registry/default/ui/funnel-chart.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "steps",
        type: "{ label: string; value: number }[]",
        description: "The steps in order, from the widest to the narrowest.",
      },
      {
        name: "label",
        type: "string",
        description: "What the funnel shows. Names the list for screen readers.",
      },
      {
        name: "color",
        type: "string",
        description: "Any CSS colour for the bars. Defaults to blue.",
      },
      {
        name: "formatValue",
        type: "(value: number) => string",
        description: "Formats the counts.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["React 19 and Tailwind CSS v4."],
    customization: ["The footer gives the share that made it from the first step to the last."],
    accessibility: [
      "The funnel is an ordered list, so steps are read in order with their counts and drop-off.",
      "With reduced motion turned on, the movement is replaced by still states and short fades.",
    ],
    troubleshooting: [
      {
        problem: "A step is wider than the one before.",
        solution: "Steps are drawn as given. Check the order, or that later steps count the same people.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
