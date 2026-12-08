import { defineItem } from "../define.ts"

export default defineItem({
  name: "resizable-panels",
  type: "registry:ui",
  title: "Resizable Panels",
  description:
    "Side-by-side or stacked panels with dividers you drag or move with the keyboard, limits for each panel, and sizes it can remember.",
  version: "0.1.0",
  releasedAt: "2026-12-08",
  categories: ["interactive", "data-display"],
  files: [{ path: "registry/default/ui/resizable-panels.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      { name: "children", type: "ReactNode", description: "One child per panel. Required." },
      { name: "direction", type: '"horizontal" | "vertical"', default: '"horizontal"', description: "Side by side, or stacked." },
      {
        name: "defaultSizes",
        type: "number[]",
        description: "Starting sizes in percent, one per panel, adding up to 100. Defaults to equal sizes.",
      },
      {
        name: "minSizes",
        type: "number | number[]",
        default: "10",
        description: "Smallest size in percent, for every panel or one per panel.",
      },
      { name: "handleLabels", type: "string[]", description: 'Names each divider for screen readers, e.g. ["Resize file list"].' },
      { name: "storageKey", type: "string", description: "Remember the sizes in this browser under this key." },
      { name: "onSizesChange", type: "(sizes: number[]) => void", description: "Called with the sizes as they change." },
    ],
    extends: "Takes all `<div>` props. Give it a height, e.g. `h-[32rem]`, for stacked panels.",
    requirements: ["React 19 and Tailwind CSS v4. No other packages."],
    customization: [
      "Nest one inside another for layouts like an editor: a file list beside a code area, with a terminal underneath.",
      "Each panel scrolls on its own when its content is bigger than it.",
      "Double-click a divider, or press Enter on it, to put the sizes back to the start.",
    ],
    accessibility: [
      "Each divider is a focusable separator that says the size of the panel before it and its limits.",
      "Arrow keys move it by 2%, or 10% with Shift. Home and End move it as far as the limits allow.",
      "Give dividers `handleLabels` so screen reader users know which panel they resize.",
    ],
    troubleshooting: [
      {
        problem: "Stacked panels don't appear.",
        solution: "Vertical panels share the height of their container, so the container needs a height.",
      },
    ],
  },
})
