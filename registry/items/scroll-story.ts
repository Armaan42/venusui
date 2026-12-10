import { defineItem } from "../define.ts"

export default defineItem({
  name: "scroll-story",
  type: "registry:ui",
  title: "Scroll Story",
  description:
    "A scene on a canvas that plays forwards and backwards as the reader scrolls, with text that comes and goes at set points. The scene stays pinned while the story scrolls past, and the whole story is also there as a list for screen readers.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["animations", "interactive"],
  files: [{ path: "registry/default/ui/scroll-story.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      { name: "label", type: "string", description: "Accessible name of the story section. Required." },
      {
        name: "draw",
        type: "(ctx: CanvasRenderingContext2D, frame: ScrollStoryFrame) => void",
        description:
          "Paints one frame on the 2D canvas. `frame` has `progress` (0 to 1), `width` and `height` in CSS pixels, `reducedMotion`, and `style`, the stage's computed style for colours and the font.",
      },
      {
        name: "scene",
        type: "ReactNode",
        description:
          "Your own scene behind the 2D canvas, filling the pinned stage, such as a WebGL canvas. Hidden from screen readers. Drive it from `onProgress`.",
      },
      {
        name: "beats",
        type: "{ from: number; to: number; content: ReactNode }[]",
        description:
          "Text shown over the scene between two points of the story, as fractions from 0 to 1. A beat with `to: 1` stays up at the end.",
      },
      { name: "intro", type: "ReactNode", description: "Shown before the reader scrolls; fades out over the first 4% of the story." },
      { name: "length", type: "number", default: "6", description: "How long the story is, in screen heights. Longer means slower." },
      {
        name: "showProgress",
        type: "boolean",
        default: "true",
        description: "Shows how far through the story the reader is, as a percentage.",
      },
      {
        name: "formatProgress",
        type: "(progress: number) => string",
        description: "Text for the progress counter in place of the percentage, such as a clock that runs with the story.",
      },
      {
        name: "progressClassName",
        type: "string",
        description: "Classes for the progress counter, e.g. `top-auto bottom-5 left-5` to move it.",
      },
      {
        name: "container",
        type: "RefObject<HTMLElement | null>",
        description: "The scrolling element the story is in, for a story inside a box. Defaults to the page.",
      },
      {
        name: "skipTo",
        type: "string",
        description: "Id of what comes after the story. Adds a Skip the story link that appears on focus.",
      },
      { name: "onProgress", type: "(progress: number) => void", description: "Called with the progress whenever it changes." },
      {
        name: "beatsClassName",
        type: "string",
        description: "Classes for the box that holds the beats. They sit along the bottom by default.",
      },
      { name: "stageClassName", type: "string", description: "Classes for the pinned stage, such as its background and text colour." },
    ],
    extends: "Other props go to the outer `<section>`.",
    requirements: ["React 19 and Tailwind CSS v4, with a `cn` helper at `@/lib/utils`. No other packages."],
    customization: [
      "Draw anything with the canvas API. The file also exports `span(progress, from, to)` for a 0 to 1 value between two points, `easeInOut`, `mix` and `fitScene`, which scales a fixed-size drawing to fit a box.",
      'Read your theme in `draw`: `frame.style.getPropertyValue("--primary")` gives the colour, and `frame.style.fontFamily` the font.',
      "Progress eases towards the scroll position for a smooth scrub. With reduced motion it follows the scroll exactly.",
      "For a 3D scene, pass your WebGL canvas as `scene` and render it from `onProgress`, which runs once per changed frame. The Pit Stop template does this with three.js.",
      "Put the beats beside the scene with `beatsClassName`, e.g. `md:inset-y-0 md:right-auto md:w-1/3 md:content-center`, and leave that side of the canvas empty in `draw`.",
    ],
    accessibility: [
      "The canvas and the visible beats are hidden from screen readers. The beats are also in an ordered list that screen readers read in full, so nobody has to scroll to hear the story.",
      "The intro stays readable to screen readers after it fades out.",
      "With `skipTo`, keyboard users get a link past the story as their first stop in it.",
      "The story moves only when the reader scrolls, never on its own.",
    ],
    troubleshooting: [
      {
        problem: "Nothing moves when I scroll.",
        solution:
          "The stage is `position: sticky`. A parent with `overflow: hidden` or `overflow: auto` stops it; for a story in a scrolling box, pass that box as `container`.",
      },
      {
        problem: "The drawing is blurry.",
        solution:
          "Draw in CSS pixels with `frame.width` and `frame.height`. The canvas is already sized for the screen's pixel ratio, up to 2×.",
      },
    ],
  },
})
