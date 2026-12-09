import { defineItem } from "../define.ts"

export default defineItem({
  name: "activity-heatmap",
  type: "registry:ui",
  title: "Activity Heatmap",
  description: "A year of daily counts as a calendar grid, with month labels, a tooltip and keyboard reading.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["charts", "data-display"],
  files: [
    {
      path: "registry/default/ui/activity-heatmap.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "data",
        type: "{ date: string; count: number }[]",
        description: "Daily counts, with dates as YYYY-MM-DD.",
      },
      {
        name: "label",
        type: "string",
        description: "What the heatmap shows. Names it for screen readers.",
      },
      {
        name: "endDate",
        type: "string",
        description: "The last day shown. Defaults to the latest day in `data`.",
      },
      {
        name: "weeks",
        type: "number",
        description: "How many weeks to show. Defaults to 53.",
      },
      {
        name: "weekStart",
        type: "0 | 1",
        description: "First day of each column: 1 for Monday, 0 for Sunday.",
      },
      {
        name: "color",
        type: "string",
        description: "Any CSS colour for the busiest days. Defaults to green.",
      },
      {
        name: "formatCount",
        type: "(count: number) => string",
        description: "How a day's count reads in the tooltip.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["React 19 and Tailwind CSS v4."],
    customization: [
      "Shades come from four quartiles of your own data, so a quiet year still shows contrast.",
      "Pass `weeks={26}` for half a year in a narrow column.",
    ],
    accessibility: [
      "The grid is one tab stop: arrow keys move a day or a week, and the focused day is announced.",
      "A hidden table lists the total for each month.",
    ],
    troubleshooting: [
      {
        problem: "The grid is cut off on a phone.",
        solution: "It scrolls sideways and starts at the most recent weeks. Reduce `weeks` if you'd rather it fit.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
