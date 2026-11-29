import { defineItem } from "../define.ts"

export default defineItem({
  name: "custom-cursor",
  type: "registry:ui",
  title: "Custom Cursor",
  description: "A dot and a trailing ring that replace the cursor in an area, growing over links and turning into a label like “View”.",
  version: "0.1.0",
  releasedAt: "2026-11-28",
  categories: ["effects", "interactive"],
  files: [{ path: "registry/default/ui/custom-cursor.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      { name: "smoothing", type: "number", default: "0.2", description: "How quickly the ring catches up with the pointer, from 0 to 1." },
      { name: "children", type: "ReactNode", description: "The area where the custom cursor shows." },
      {
        name: "data-cursor",
        type: "attribute",
        description: 'Put `data-cursor="View"` on any element inside to turn the ring into a pill with that label over it.',
      },
    ],
    extends: "All `<div>` props.",
    requirements: ["React 19 and Tailwind CSS v4. No other packages."],
    customization: [
      "Wrap a whole page or just a gallery. Outside the area the normal cursor returns.",
      'Label cards with `data-cursor="Play"`, `"Drag"` or `"Open"` to hint at what a click does.',
      "The dot and ring use your `foreground` colour; the label pill uses `foreground` and `background`.",
    ],
    accessibility: [
      "It only replaces the cursor for a mouse or trackpad. Touch screens and keyboards work as usual.",
      "Text fields keep the normal text cursor, so it's clear where you can type.",
      "It's purely visual and hidden from screen readers; labels like “View” are extras, so links still need their own names.",
      "With reduced motion the ring follows the pointer without lag.",
    ],
    troubleshooting: [
      {
        problem: "The custom cursor sits under an element.",
        solution: "It draws above the area's content at `z-[60]`. Raise it in the file if your content uses higher layers.",
      },
    ],
  },
})
