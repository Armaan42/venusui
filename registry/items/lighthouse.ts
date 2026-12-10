import { defineItem } from "../define.ts"

export default defineItem({
  name: "lighthouse",
  type: "registry:ui",
  title: "Lighthouse",
  description: "A lighthouse on a rock at night, its beam sweeping the sea. Turn the lamp off or sound the foghorn.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["interactive", "animations", "backgrounds"],
  files: [
    {
      path: "registry/default/ui/lighthouse.tsx",
      type: "registry:ui",
    },
  ],
  css: {
    "@keyframes lighthouse-sweep": {
      "0%, 100%": {
        transform: "scaleX(1)",
        opacity: "1",
      },
      "25%, 75%": {
        transform: "scaleX(0.02)",
        opacity: "0.25",
      },
      "50%": {
        transform: "scaleX(-1)",
        opacity: "1",
      },
    },
    "@keyframes lighthouse-flash": {
      "0%, 18%, 32%, 100%": {
        opacity: "0",
      },
      "25%": {
        opacity: "1",
      },
    },
    "@keyframes lighthouse-waves": {
      from: {
        transform: "translateX(0)",
      },
      to: {
        transform: "translateX(-160px)",
      },
    },
    "@keyframes lighthouse-twinkle": {
      "0%, 100%": {
        opacity: "0.9",
      },
      "50%": {
        opacity: "0.25",
      },
    },
    "@keyframes lighthouse-drift": {
      from: {
        transform: "translateX(0)",
      },
      to: {
        transform: "translateX(150px)",
      },
    },
    "@keyframes lighthouse-horn": {
      from: {
        transform: "scale(0.4)",
        opacity: "0.6",
      },
      to: {
        transform: "scale(3)",
        opacity: "0",
      },
    },
  },
  pageDocs: {
    props: [
      {
        name: "sound",
        type: "boolean",
        description: "The foghorn. Defaults to true.",
      },
      {
        name: "defaultOn",
        type: "boolean",
        description: "Whether the lamp starts lit. Defaults to true.",
      },
      {
        name: "period",
        type: "number",
        description: "Seconds for one full turn of the lamp. Defaults to 8.",
      },
      {
        name: "children",
        type: "React.ReactNode",
        description: "Sits over the bottom of the scene, in white, e.g. a 404 message.",
      },
    ],
    extends: "All `<div>` props; `children` sit over the scene.",
    requirements: ["React 19 and Tailwind CSS v4."],
    customization: ["Pass a heading and a link as children to use the scene as a hero or an error page."],
    accessibility: [
      "The lamp and the foghorn are buttons, and both are announced.",
      "With reduced motion turned on, the beam holds still and the sea is calm.",
    ],
    troubleshooting: [
      {
        problem: "There's no sound.",
        solution: "Browsers only allow sound after a click or key press on the page. Pass `sound={false}` to keep it silent.",
      },
      {
        problem: "Text over the scene is hard to read.",
        solution: "Children sit on a dark fade at the bottom; keep them short so they stay inside it.",
      },
    ],
  },
})
