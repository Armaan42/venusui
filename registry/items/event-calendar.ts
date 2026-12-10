import { defineItem } from "../define.ts"

export default defineItem({
  name: "event-calendar",
  type: "registry:ui",
  title: "Event Calendar",
  description: "A month grid of events with chips, “+N more”, keyboard moves between days and a list for the chosen day.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["data-display", "interactive"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/event-calendar.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "events",
        type: "CalendarEvent[]",
        description: "Events with `id`, `title`, `start` and optional `end` and `color`. Dates are YYYY-MM-DD or YYYY-MM-DDTHH:mm.",
      },
      {
        name: "defaultMonth",
        type: "string",
        description: "The month shown first, as YYYY-MM. Defaults to the month of the first event.",
      },
      {
        name: "weekStart",
        type: "0 | 1",
        description: "First day of the week: 1 for Monday, 0 for Sunday.",
      },
      {
        name: "maxPerDay",
        type: "number",
        description: "Chips shown in a day before “+N more”. Defaults to 3.",
      },
      {
        name: "onSelectDate",
        type: "(date: string) => void",
        description: "Called when a day is chosen, as YYYY-MM-DD.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: [
      "Events with an `end` show on every day they cover.",
      "On phones, days show coloured dots instead of chips; choosing a day lists its events.",
    ],
    accessibility: [
      "The grid is one tab stop: arrow keys move a day or a week, Home and End go to the ends of the week, Page Up and Page Down change month.",
      "Each day's button says how many events it has.",
    ],
    troubleshooting: [
      {
        problem: "Today isn't highlighted on first paint.",
        solution: "Today comes from the visitor's clock, so it appears once the page is running in the browser.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
