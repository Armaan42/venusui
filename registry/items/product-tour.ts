import { defineItem } from "../define.ts"

export default defineItem({
  name: "product-tour",
  type: "registry:ui",
  title: "Product Tour",
  description:
    "A guided tour that highlights one part of the page at a time, glides between steps and explains each one in a card beside it.",
  version: "0.1.0",
  releasedAt: "2026-11-30",
  categories: ["navigation", "interactive"],
  dependencies: ["lucide-react"],
  files: [{ path: "registry/default/ui/product-tour.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      {
        name: "steps",
        type: '{ target?: string | RefObject; title: string; content: ReactNode; side?: "auto" | "top" | "bottom" | "left" | "right" }[]',
        description: "The stops. `target` is a CSS selector or a ref; leave it out for a step in the middle of the screen. Required.",
      },
      { name: "open", type: "boolean", description: "Whether the tour is running. Required." },
      {
        name: "onOpenChange",
        type: "(open: boolean) => void",
        description: "Called when it ends: Done, Escape or the close button. Required.",
      },
      {
        name: "onFinish",
        type: "() => void",
        description: "Called only when someone reaches the end and presses Done, e.g. to stop showing the tour.",
      },
      { name: "onStepChange", type: "(step: number) => void", description: "Called with each new step's index." },
      { name: "padding", type: "number", default: "6", description: "Space between the highlight and the element." },
      { name: "doneLabel", type: "string", default: '"Done"', description: "Label on the last step's button." },
      { name: "className", type: "string", description: "Classes for the card." },
    ],
    extends: "Only the props above.",
    requirements: ["`lucide-react` for the close icon. The CLI installs it.", "React 19 and Tailwind CSS v4."],
    customization: [
      "Keep tours short: three to five steps on the things people need first. Let them start it again from a help menu.",
      'Mark the elements with `data-tour="..."` attributes and use selectors like `[data-tour=search]`, so restyling never breaks the tour.',
      "Save that someone finished it in `onFinish`, and don't open it automatically again.",
    ],
    accessibility: [
      "It's a native modal `dialog`: focus starts on the step's title and stays in the card, and the page behind can't be clicked.",
      "Left and Right arrows move between steps, and Escape ends the tour. Each new step is read out.",
      "Focus stays on the button you pressed, so pressing Enter repeatedly walks through the tour.",
      "The highlighted element scrolls into view. With reduced motion it jumps instead of gliding.",
    ],
    troubleshooting: [
      {
        problem: "A step shows in the middle of the screen with no highlight.",
        solution: "Its target wasn't found. Check the selector, and that the element is on the page when that step starts.",
      },
      {
        problem: "The tour starts on the wrong step.",
        solution: "It always restarts at the first step when `open` turns true.",
      },
    ],
  },
})
