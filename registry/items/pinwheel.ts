import { defineItem } from "../define.ts"

export default defineItem({
  name: "pinwheel",
  type: "registry:ui",
  title: "Pinwheel",
  description: "A paper pinwheel on a stick. Flick it, puff on it with the button, or blow into your microphone.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["interactive", "animations"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/pinwheel.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "colors",
        type: "[string, string, string, string]",
        description: "Paper colours for the four blades.",
      },
      {
        name: "sound",
        type: "boolean",
        description: "A soft whirr that rises with the speed. Defaults to true.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: ["The microphone is only used after “Blow on it” is pressed, and stops when it's pressed again."],
    accessibility: [
      "Puff and the microphone toggle are buttons, and whether it is listening is shown and announced.",
      "With reduced motion turned on, the blades turn in quarter steps instead of spinning.",
    ],
    troubleshooting: [
      {
        problem: "Blowing does nothing.",
        solution: "The browser needs microphone permission, and the page must be served over https.",
      },
      {
        problem: "There's no sound.",
        solution: "Browsers only allow sound after a click or key press on the page. Pass `sound={false}` to keep it silent.",
      },
    ],
  },
})
