import { defineItem } from "../define.ts"

export default defineItem({
  name: "chess-clock",
  type: "registry:ui",
  title: "Chess Clock",
  description: "A wooden two-sided game clock with plungers: press yours to stop your time and start your opponent's.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["interactive", "animations"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/chess-clock.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "minutes",
        type: "number",
        description: "Starting time for each side, in minutes. Defaults to 5.",
      },
      {
        name: "increment",
        type: "number",
        description: "Seconds added after each move. Defaults to 3.",
      },
      {
        name: "players",
        type: "[string, string]",
        description: "Names for the two sides. Defaults to White and Black.",
      },
      {
        name: "sound",
        type: "boolean",
        description: "A click as each plunger goes down, and a tone when time runs out. Defaults to true.",
      },
      {
        name: "onTimeUp",
        type: "(player: 0 | 1) => void",
        description: "Called with 0 or 1 when that side runs out of time.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: ["Tenths of a second show once a side is under 20 seconds."],
    accessibility: [
      "Space presses the plunger of whoever is moving; Pause and Reset are ordinary buttons.",
      "Each plunger is a button named for its side, and the times are shown as text.",
    ],
    troubleshooting: [
      {
        problem: "There's no sound.",
        solution: "Browsers only allow sound after a click or key press on the page. Pass `sound={false}` to keep it silent.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
