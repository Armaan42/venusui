import { defineItem } from "../define.ts"

export default defineItem({
  name: "jigsaw-puzzle",
  type: "registry:ui",
  title: "Jigsaw Puzzle",
  description: "Cuts any photo into real tabbed pieces and scatters them. Drag them home and they snap into place.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["interactive"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/jigsaw-puzzle.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "src",
        type: "string",
        description: "The picture to cut up.",
      },
      {
        name: "alt",
        type: "string",
        description: "What the picture shows.",
      },
      {
        name: "rows",
        type: "number",
        description: "Rows of pieces. Defaults to 3.",
      },
      {
        name: "cols",
        type: "number",
        description: "Columns of pieces. Defaults to 4.",
      },
      {
        name: "aspectRatio",
        type: "number",
        description: "Width divided by height of the finished picture. Defaults to 4/3.",
      },
      {
        name: "onSolve",
        type: "(seconds: number) => void",
        description: "Called once every piece is in place, with the time taken.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: [
      "Crop the photo to `aspectRatio` before passing it, or the picture is fitted and trimmed.",
      "Shuffle scatters the pieces again and restarts the timer.",
    ],
    accessibility: [
      "Each piece is a button: arrow keys move it one place at a time, and it locks in when it reaches home.",
      "Pieces placed so far, and the finish time, are announced.",
    ],
    troubleshooting: [
      {
        problem: "The picture doesn't appear.",
        solution: "The image host must allow the page to load it. Check the URL opens on its own.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
