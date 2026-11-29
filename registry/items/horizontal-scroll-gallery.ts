import { defineItem } from "../define.ts"

export default defineItem({
  name: "horizontal-scroll-gallery",
  type: "registry:ui",
  title: "Horizontal Scroll Gallery",
  description:
    "A row of cards that moves sideways as you scroll down: the section pins to the screen while the scroll drives the row across.",
  version: "0.1.0",
  releasedAt: "2026-11-28",
  categories: ["animations", "effects"],
  files: [{ path: "registry/default/ui/horizontal-scroll-gallery.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      { name: "label", type: "string", description: 'Accessible name for the gallery, e.g. "Selected work". Required.' },
      { name: "header", type: "ReactNode", description: "Shown above the row while it's pinned, e.g. a heading." },
      { name: "progress", type: "boolean", default: "true", description: "A thin bar under the row that fills as it moves across." },
      { name: "children", type: "ReactNode", description: "The items. Give each a width, e.g. `w-[75vw] sm:w-[26rem]`. Required." },
    ],
    extends: "All `<section>` props.",
    requirements: ["React 19 and Tailwind CSS v4. No other packages."],
    customization: [
      "The section is exactly as tall as the row is wide, so one pixel of scroll moves the row one pixel across. More or wider items make a longer section.",
      "Items can be anything: project cards, photos, steps of a story.",
      "Put it on a page that scrolls normally; it follows the window's scroll.",
    ],
    accessibility: [
      "It's a labelled section of ordinary content, readable in order.",
      "Tab to a link or button in a card and the page scrolls so that card comes into view.",
      "With reduced motion it becomes a plain row you scroll or swipe sideways, with snap points.",
    ],
    troubleshooting: [
      {
        problem: "The row doesn't pin while scrolling.",
        solution:
          "Sticky positioning stops working inside a parent with `overflow: hidden` or `auto`. Remove it from the gallery's parents.",
      },
    ],
  },
})
