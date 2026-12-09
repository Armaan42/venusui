import { defineItem } from "../define.ts"

export default defineItem({
  name: "apsis",
  type: "registry:block",
  title: "Apsis",
  description:
    "A launch site for an AI agent platform. You scroll down into a ray-traced black hole drawn live in WebGL, headlines light up word by word, and four working demos show the product: ask the crew in a console, send tasks along a dispatch map, hold to approve a risky change, and scrub through a recorded run. With testimonials, numbers that count up, pricing with a monthly and yearly switch, questions, and Pricing and About pages.",
  version: "0.1.0",
  releasedAt: "2026-12-09",
  categories: ["templates"],
  files: [
    ...["", "-demos", "-hole", "-nav", "-ui"].map((part) => ({
      path: `registry/default/blocks/apsis/components/apsis${part}.tsx`,
      type: "registry:component" as const,
    })),
    ...["data", "motion"].map((part) => ({
      path: `registry/default/blocks/apsis/components/apsis-${part}.ts`,
      type: "registry:component" as const,
    })),
  ],
  css: {
    // Lines and panels coming up into place.
    "@keyframes apsis-rise": {
      from: { opacity: "0", transform: "translateY(8px)" },
      to: { opacity: "1", transform: "translateY(0)" },
    },
    // The integrations strip.
    "@keyframes apsis-marquee": {
      to: { transform: "translateX(-100%)" },
    },
    // The light running down the "scroll" cue under the hero.
    "@keyframes apsis-cue": {
      from: { transform: "translateY(-100%)" },
      to: { transform: "translateY(300%)" },
    },
  },
  pageDocs: {
    props: [
      {
        name: "href",
        type: '(page: "home" | "pricing" | "about", hash?: string) => string',
        default: "/, /pricing and /about",
        description:
          "Builds every internal link: the three pages and the sections on the home page. `ApsisHome`, `ApsisPricing` and `ApsisAbout` all take it, so you can change the routes in one place.",
      },
      {
        name: "className",
        type: "string",
        description: "Added to each page's `<main>`. Render a page as the whole screen; the top bar is fixed to the top.",
      },
    ],
    extends:
      "`apsis.tsx` holds the three pages and the home page's sections. The black hole is `apsis-hole.tsx`, one fragment shader in plain WebGL 2. The four demos are in `apsis-demos.tsx`, the top bar, menu and footer in `apsis-nav.tsx`, and the shared pieces (headlines that light up, counters, the marquee, plans, questions and the closing section) in `apsis-ui.tsx`.",
    requirements: [
      "No 3D library: the black hole is a single WebGL 2 shader. Everything else is React, Tailwind CSS and a little canvas 2D.",
      "React 19 and Tailwind CSS v4, with a `cn` helper at `@/lib/utils`.",
      "Two fonts as CSS variables: `--font-apsis` for the text and `--font-apsis-mono` for the small labels. The demo loads Geist and Geist Mono with `next/font/google`; without them the page uses the system's fonts.",
    ],
    customization: [
      "All the words live in `apsis-data.ts`: the hero, the console's example conversations, the three features and their demos, customers, numbers, plans, the comparison table, questions and the About page.",
      "The camera's path into the black hole is in `Hero` (`apsis.tsx`): distance, height above the disk, roll and turn, each blended by scroll. The disk's colours are at the end of `disk()` in the shader; swap the three colours for a warmer or cooler glow.",
      "The dispatch map's sources, agents and which agent takes which kind of work are in `dispatch` in `apsis-data.ts`. The least busy agent that can take a task gets it.",
      "The palette is a handful of fixed colours: warm black `#0d0c0b`, off-white `#f3f1ec`, ice blue `#9fd0ff` and status green `#5be49b`. Search and replace to change it.",
      "Apsis, its customers and its people are made up, and the addresses use the reserved `.example` domain. The portraits are stock photos; replace them with your own.",
    ],
    accessibility: [
      "The black hole is decoration and hidden from screen readers. Every section has a real heading, and headlines that light up are ordinary text underneath.",
      "With reduced motion the hero is a single screen with the black hole held still, headlines are lit from the start, numbers don't count, the marquee stops and the demos show their end state at once.",
      "Every demo works by keyboard. The source buttons send tasks; Hold to approve works by holding Space or Enter; the run has a slider with its time and step announced. Their status lines speak only after you've used them, not while they play on their own.",
      "Links to sections glide there and move focus to the section. The phone menu is a native modal dialog.",
      "The comparison table has row and column headers, and ticks and dashes have text for screen readers.",
    ],
    troubleshooting: [
      {
        problem: "The black hole is a still picture, or a flat drawing.",
        solution:
          "Without a graphics card (a virtual machine, a blocked driver) the shader would take seconds a frame, so the page draws one small still frame and scales it as you scroll. Without WebGL 2 it shows a drawing made in CSS.",
      },
      {
        problem: "The black hole looks soft.",
        solution:
          "It lowers its resolution when frames take longer than about 20ms, and raises it again when there's room. Pass fewer `steps` to `BlackHole` for speed, or raise the starting `scale` in `apsis-hole.tsx` for sharpness on fast machines.",
      },
    ],
  },
})
