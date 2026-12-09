import { defineItem } from "../define.ts"

export default defineItem({
  name: "artboard",
  type: "registry:block",
  title: "Artboard",
  description:
    "A product designer's portfolio laid out like an open design file. The headline sits in a selection box whose handles really resize it, two teammates' cursors drift around, and hovering shows the spacing. Each project is a frame with a small working piece of the product: approve expenses, play a voice note with its transcript, water a plant, pick a train and book a pottery wheel. Testimonials are comment pins, and the career is a version history you can restore, which puts that year's headline back on the page. With a Layers panel, case studies, a résumé and a live local clock.",
  version: "0.1.0",
  releasedAt: "2026-12-09",
  categories: ["templates"],
  files: [
    ...["", "-canvas", "-minis"].map((part) => ({
      path: `registry/default/blocks/artboard/components/artboard${part}.tsx`,
      type: "registry:component" as const,
    })),
    {
      path: "registry/default/blocks/artboard/components/artboard-data.ts",
      type: "registry:component" as const,
    },
  ],
  pageDocs: {
    props: [
      {
        name: "className",
        type: "string",
        description: "Added to the page's outer element. Render it as the whole screen; the top bar is fixed to the top.",
      },
    ],
    extends:
      "`artboard.tsx` holds the page: the top bar, the hero, the project frames, comments, version history, contact, the case studies and the résumé. The design-tool pieces (handles, frame labels, the resizable headline, measurement lines, cursors, the Layers panel and dialogs) are in `artboard-canvas.tsx`, and the five small products in `artboard-minis.tsx`.",
    requirements: [
      "React 19 and Tailwind CSS v4, with a `cn` helper at `@/lib/utils`. No other packages.",
      "Two fonts as CSS variables: `--font-artboard` for the text and `--font-artboard-mono` for the measurements and the clock. The demo loads Bricolage Grotesque and Geist Mono with `next/font/google`; without them the page uses the system's fonts.",
    ],
    customization: [
      "All the words live in `artboard-data.ts`: the person, the hero, the five projects and their case studies, the comments, the version history and the contact text.",
      "Each version in `versions` has the headline the page had back then. The first version is the current one; Restore this version puts an older headline in the hero until you choose Back.",
      "Each project picks its small product with `mini`. Replace one by adding a component to `MINIS` in `artboard-minis.tsx`; it only needs to fit a panel about 24rem wide.",
      "The clock shows the time in `person.timeZone`, any IANA name such as `Europe/Lisbon`.",
      "The palette is a few fixed colours: canvas `#eeede8`, ink `#1c1b19`, grey text `#5d5b55`, lines `#d8d6cf` and the selection blue `#3a55f0`. Search and replace to change it.",
      "Juno Marlowe, her clients and the people quoting her are made up, and the email uses the reserved `.example` domain. The portraits are stock photos; replace them with your own.",
    ],
    accessibility: [
      "The headline is the page's h1. Its bottom-right handle is a size slider and its right handle a width slider, so the resize works with arrow keys, Page Up/Down, Home and End as well as by dragging.",
      "The cursors and measurement lines are decoration and hidden from screen readers. With reduced motion the cursors stand still and nothing slides.",
      "Every small product works by keyboard. Their status lines only speak after you've used them.",
      "Links to sections move focus to the section's heading. Case studies, the résumé and the phone menu are native modal dialogs.",
      "Restoring a version moves focus to the new headline and announces it, with a button to go back.",
    ],
    troubleshooting: [
      {
        problem: "The headline doesn't change when I drag a handle.",
        solution:
          "The handles need pointer events. If something sits on top of the hero (a sticky banner, a cookie bar), give it `pointer-events: none` there or move it.",
      },
      {
        problem: "The clock is empty.",
        solution:
          "It renders after the page loads, so the server and the browser agree. If it stays empty, check `person.timeZone` is a valid IANA time zone name.",
      },
    ],
  },
})
