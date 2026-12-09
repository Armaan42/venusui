import { defineItem } from "../define.ts"

export default defineItem({
  name: "jack-in-the-box",
  type: "registry:ui",
  title: "Jack-in-the-Box",
  description: "A painted tin box with a crank. Turn it and it plays its tune note by note until the jester springs out.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["interactive", "animations"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/jack-in-the-box.tsx",
      type: "registry:ui",
    },
  ],
  css: {
    "@keyframes jack-wobble": {
      "0%": {
        transform: "rotate(0deg)",
      },
      "15%": {
        transform: "rotate(-14deg)",
      },
      "30%": {
        transform: "rotate(11deg)",
      },
      "45%": {
        transform: "rotate(-8deg)",
      },
      "60%": {
        transform: "rotate(5deg)",
      },
      "75%": {
        transform: "rotate(-2deg)",
      },
      "100%": {
        transform: "rotate(0deg)",
      },
    },
  },
  pageDocs: {
    props: [
      {
        name: "sound",
        type: "boolean",
        description: "The music-box tune as the crank turns. Defaults to true.",
      },
      {
        name: "onPop",
        type: "() => void",
        description: "Called when the jester springs out.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: ["The tune is “Pop! Goes the Weasel”, a traditional melody; the jester comes out on the “Pop”."],
    accessibility: [
      "“Turn the crank” winds it a quarter turn; “Push him back in” closes the lid.",
      "The pop is announced. With reduced motion turned on, he appears without bouncing.",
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
