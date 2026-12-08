import { defineItem } from "../define.ts"

export default defineItem({
  name: "time-picker",
  type: "registry:ui",
  title: "Time Picker",
  description: "A time field you can type into or pick from a list, in 12 or 24 hours, that can show the same moment in other cities.",
  version: "0.1.0",
  releasedAt: "2026-12-08",
  categories: ["inputs", "forms"],
  dependencies: ["lucide-react"],
  files: [{ path: "registry/default/ui/time-picker.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      { name: "value / defaultValue", type: "string | null", description: '24-hour time as "HH:mm", e.g. "14:30", controlled or not.' },
      { name: "onValueChange", type: "(value: string | null) => void", description: "Called with the new time, or null when cleared." },
      { name: "label", type: "string", default: '"Time"', description: "Visible label above the field." },
      { name: "hourCycle", type: "12 | 24", default: "24", description: "Show AM/PM or 24-hour time. The value is always 24-hour." },
      { name: "step", type: "number", default: "15", description: "Minutes between times in the list." },
      { name: "min / max", type: "string", default: '"00:00" / "23:59"', description: "First and last times in the list." },
      { name: "timeZone", type: "string", description: 'The zone the time is in, e.g. "Europe/Lisbon". Defaults to the viewer\'s.' },
      { name: "compareZones", type: "string[]", description: 'Show the same moment in these zones, e.g. ["America/New_York"].' },
    ],
    extends: "Takes all `<div>` props.",
    requirements: ["`lucide-react` for the clock icon. The CLI installs it.", "React 19 and Tailwind CSS v4."],
    customization: [
      "For meetings across countries, set `timeZone` to where the meeting is and list attendees' zones in `compareZones`.",
      "Times in other zones use today's date, so daylight saving is right, and say when the time falls on another day.",
      "Use `min`, `max` and `step` for opening hours, e.g. 09:00 to 17:30 every 30 minutes.",
    ],
    accessibility: [
      "Hours, minutes and AM/PM are each a spin button. Type digits or use Up and Down; Page Up and Page Down move minutes by 10; Left and Right move between parts; Backspace clears.",
      "For AM/PM, type A or P. Each part reads out the whole time.",
      "The list opens on the chosen time, works with the arrow keys, and Escape closes it.",
    ],
    troubleshooting: [
      {
        problem: "Other cities don't show.",
        solution:
          "They appear once a time is set and the page has loaded in the browser, since the date and zone come from the viewer's device.",
      },
    ],
  },
})
