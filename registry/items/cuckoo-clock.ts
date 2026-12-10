import { defineItem } from "../define.ts"

export default defineItem({
  name: "cuckoo-clock",
  type: "registry:ui",
  title: "Cuckoo Clock",
  description: "A carved cuckoo clock that keeps real time. The bird calls once for each hour, or whenever you ask.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["interactive", "animations"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/cuckoo-clock.tsx",
      type: "registry:ui",
    },
  ],
  css: {
    "@keyframes cuckoo-swing": {
      from: {
        transform: "rotate(-9deg)",
      },
      to: {
        transform: "rotate(9deg)",
      },
    },
  },
  pageDocs: {
    props: [
      {
        name: "timeZone",
        type: "string",
        description: "IANA time zone, e.g. “Europe/Berlin”. Defaults to the visitor's own.",
      },
      {
        name: "sound",
        type: "boolean",
        description: "The bird's call. Defaults to true.",
      },
      {
        name: "chimeOnHour",
        type: "boolean",
        description: "Call on the hour by itself, once for each hour. Defaults to true.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: ["Set `timeZone` to show the time somewhere else, such as a shop or an office."],
    accessibility: [
      "The clock's name reads the time; “Call the bird” is a button.",
      "With reduced motion turned on, the pendulum is still and the doors open without swinging.",
    ],
    troubleshooting: [
      {
        problem: "There's no sound.",
        solution: "Browsers only allow sound after a click or key press on the page. Pass `sound={false}` to keep it silent.",
      },
      {
        problem: "The hands show a different time.",
        solution: "Check `timeZone`. Without it the clock follows the visitor's device.",
      },
    ],
  },
})
