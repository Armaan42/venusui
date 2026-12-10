import { defineItem } from "../define.ts"

export default defineItem({
  name: "marble-run",
  type: "registry:ui",
  title: "Marble Run",
  description: "A wooden marble run: drop a marble in the funnel and it rolls down the ramps, ringing a chime at every drop.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["interactive", "animations"],
  files: [
    {
      path: "registry/default/ui/marble-run.tsx",
      type: "registry:ui",
    },
  ],
  css: {
    "@keyframes marble-chime": {
      "0%": {
        transform: "rotate(0deg)",
      },
      "20%": {
        transform: "rotate(9deg)",
      },
      "45%": {
        transform: "rotate(-6deg)",
      },
      "70%": {
        transform: "rotate(3deg)",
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
        description: "The chimes as marbles pass the tubes. Defaults to true.",
      },
      {
        name: "colors",
        type: "string[]",
        description: "Marble colours, used in turn.",
      },
      {
        name: "onLand",
        type: "(count: number) => void",
        description: "Called each time a marble lands in the cup, with the new count.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["React 19 and Tailwind CSS v4."],
    customization: ["Up to six marbles can be on the run at once."],
    accessibility: [
      "“Drop a marble” and “Tip out the cup” are buttons; the count in the cup is announced.",
      "With reduced motion turned on, marbles land straight away and the chimes play in turn.",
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
