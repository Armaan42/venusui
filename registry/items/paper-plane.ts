import { defineItem } from "../define.ts"

export default defineItem({
  name: "paper-plane",
  type: "registry:ui",
  title: "Paper Plane",
  description: "Fold a sheet into a plane in three steps, then throw it and see how far it flies.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["interactive", "animations"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/paper-plane.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "color",
        type: "string",
        description: "Paper colour. Defaults to off-white.",
      },
      {
        name: "onLand",
        type: "(metres: number) => void",
        description: "Called with the distance after each flight.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: ["Flick the folded plane to the right to throw it harder or softer than the button does."],
    accessibility: [
      "Each fold and the throw are buttons; the distance and your best are announced.",
      "With reduced motion turned on, the plane lands straight away.",
    ],
    troubleshooting: [
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
