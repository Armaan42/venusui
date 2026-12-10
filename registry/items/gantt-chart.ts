import { defineItem } from "../define.ts"

export default defineItem({
  name: "gantt-chart",
  type: "registry:ui",
  title: "Gantt Chart",
  description: "Tasks as bars on a calendar of days. Drag a bar to move it or its end to change its length.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["charts", "interactive"],
  files: [
    {
      path: "registry/default/ui/gantt-chart.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "defaultTasks",
        type: "GanttTask[]",
        description: "Tasks with `id`, `name`, `start` and `end` as YYYY-MM-DD, and optional `progress` and `color`.",
      },
      {
        name: "onTasksChange",
        type: "(tasks: GanttTask[]) => void",
        description: "Called with every task once a move or resize is finished.",
      },
      {
        name: "label",
        type: "string",
        description: "What the plan is. Names the chart for screen readers.",
      },
      {
        name: "today",
        type: "string",
        description: "Draws a line on this day, as YYYY-MM-DD.",
      },
      {
        name: "dayWidth",
        type: "number",
        description: "Width of one day in pixels. Defaults to 36.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["React 19 and Tailwind CSS v4."],
    customization: [
      "Weekends are shaded and the range is padded to whole weeks starting on Monday.",
      "Pass a smaller `dayWidth` to fit longer plans without scrolling.",
    ],
    accessibility: [
      "Each bar is a button: arrow keys move the task a day, Shift + arrows change its length, and the new dates are announced.",
      "Task names stay visible in a fixed column while the days scroll.",
    ],
    troubleshooting: [
      {
        problem: "The chart scrolls sideways.",
        solution: "Long plans don't fit at the default day width. It opens scrolled to the first task.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
