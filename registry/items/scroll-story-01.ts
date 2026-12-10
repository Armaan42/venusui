import { defineItem } from "../define.ts"

export default defineItem({
  name: "scroll-story-01",
  type: "registry:block",
  title: "Scroll Story: Night Bus",
  description:
    "A night bus route told by scrolling: the bus drives from stop to stop, the clock runs and a line about each stop comes up as you reach it. After the ride, pick your stop to see when you'd get off.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["content"],
  internalDependencies: ["scroll-story"],
  files: [{ path: "registry/default/blocks/scroll-story-01/components/scroll-story-01.tsx", type: "registry:component" }],
  pageDocs: {
    props: [],
    extends: "No props. Render it as a full-width section; the story is seven screens tall.",
    requirements: ["VenusUI `scroll-story`, which the CLI installs.", "React 19 and Tailwind CSS v4, with a `cn` helper at `@/lib/utils`."],
    customization: [
      "The route lives in `STOPS`: each stop's name, its place on a 1000 × 560 drawing, the minute past midnight the bus gets there, and a line about it.",
      "Colours come from your theme: `--foreground` for the route, `--primary` for the bus, `--border` for the road ahead.",
      "Fernmouth, its buses and the people on the N7 are made up.",
    ],
    accessibility: [
      "Screen readers get every stop as an ordered list, and the Skip the story link jumps to the stop picker.",
      "The stop buttons say which one is picked, and the answer is announced.",
    ],
    troubleshooting: [
      {
        problem: "The bus doesn't move.",
        solution: "The story pins with `position: sticky`. Remove `overflow: hidden` from any parent of the block.",
      },
    ],
  },
})
