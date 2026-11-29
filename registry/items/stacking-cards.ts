import { defineItem } from "../define.ts"

export default defineItem({
  name: "stacking-cards",
  type: "registry:ui",
  title: "Stacking Cards",
  description: "Cards that pile up as you scroll: each sticks near the top, the next slides over it, and the ones below shrink and dim.",
  version: "0.1.0",
  releasedAt: "2026-11-28",
  categories: ["animations", "cards"],
  files: [{ path: "registry/default/ui/stacking-cards.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      {
        name: "cards",
        type: "{ id: string; content: ReactNode; className?: string }[]",
        description: "The cards, in order. `className` sets each card's colours. Required.",
      },
      {
        name: "top",
        type: "number",
        default: "96",
        description: "Where the first card sticks, in pixels from the top. Leave room for a fixed header.",
      },
      { name: "offset", type: "number", default: "20", description: "How much lower each next card sticks, so the edges below show." },
      { name: "shrink", type: "number", default: "0.05", description: "How much a card shrinks for each card stacked on it." },
    ],
    extends: "All `<ol>` props except `children`.",
    requirements: ["React 19 and Tailwind CSS v4. No other packages."],
    customization: [
      "Give each card its own colour with `className`, e.g. `bg-amber-100 text-amber-950`, for a striking stack.",
      "Cards work best a little shorter than the screen, so the next one is in view as it arrives.",
      "Space between cards while scrolling is `mb-[12vh]`; change it in the file to slow the stack down or speed it up.",
    ],
    accessibility: [
      "It's an ordered list of cards; everything is readable in order.",
      "Only scale and brightness change; nothing moves on its own.",
      "With reduced motion the cards still stack, without shrinking or dimming.",
    ],
    troubleshooting: [
      {
        problem: "The cards don't stick.",
        solution: "Remove `overflow: hidden` or `auto` from the list's parents; sticky positioning needs to reach the page's scroll.",
      },
    ],
  },
})
