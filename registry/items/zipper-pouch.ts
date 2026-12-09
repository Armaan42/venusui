import { defineItem } from "../define.ts"

export default defineItem({
  name: "zipper-pouch",
  type: "registry:ui",
  title: "Zipper Pouch",
  description: "A canvas pouch with a brass zip: drag the pull to open it, and what's inside slides up.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["interactive", "cards"],
  files: [
    {
      path: "registry/default/ui/zipper-pouch.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "children",
        type: "React.ReactNode",
        description: "What's inside. It slides out, and can be used, once the pouch is fully open.",
      },
      {
        name: "label",
        type: "string",
        description: "Names the pouch for screen readers. Defaults to Pouch.",
      },
      {
        name: "onOpenChange",
        type: "(open: boolean) => void",
        description: "Called when the pouch opens fully or starts to close.",
      },
    ],
    extends: "All `<div>` props.",
    requirements: ["React 19 and Tailwind CSS v4."],
    customization: ["Put a gift card, a code or a coupon inside; it stays hidden from screen readers until the pouch is open."],
    accessibility: ["The zip pull is a slider: arrow keys move it, Home closes and End opens.", "Opening is announced."],
    troubleshooting: [
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
