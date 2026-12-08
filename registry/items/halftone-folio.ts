import { defineItem } from "../define.ts"

export default defineItem({
  name: "halftone-folio",
  type: "registry:block",
  title: "Halftone Folio",
  description:
    "A creative developer's portfolio drawn in dots. A counter loads the page, the hero types the studio's name in halftone that swells under the cursor, light and dark sections dissolve into each other in letters, chrome 3D letters light up as you scroll, the services icon rearranges itself between tabs, and a wave of dots bends towards you behind Say hello. With a filterable Projects page.",
  version: "0.1.0",
  releasedAt: "2026-12-08",
  categories: ["templates"],
  dependencies: ["three"],
  files: [
    ...["", "-fields", "-chrome", "-nav", "-work"].map((part) => ({
      path: `registry/default/blocks/halftone-folio/components/halftone-folio${part}.tsx`,
      type: "registry:component" as const,
    })),
    ...["data", "canvas", "trace"].map((part) => ({
      path: `registry/default/blocks/halftone-folio/components/halftone-folio-${part}.ts`,
      type: "registry:component" as const,
    })),
  ],
  css: {
    // Text and links coming up into place.
    "@keyframes hf-rise": {
      from: { opacity: "0", transform: "translateY(0.6em)" },
      to: { opacity: "1", transform: "translateY(0)" },
    },
    // The radio preview's level meter.
    "@keyframes hf-bars": {
      from: { transform: "scaleY(0.35)" },
      to: { transform: "scaleY(1)" },
    },
    // The plant in the nursery preview.
    "@keyframes hf-sway": {
      from: { transform: "rotate(-4deg)" },
      to: { transform: "rotate(5deg)" },
    },
    // Letters being spaced in the kerning game preview.
    "@keyframes hf-nudge": {
      from: { transform: "translateX(-0.8cqw)" },
      to: { transform: "translateX(0.8cqw)" },
    },
    // The tide clock's hand.
    "@keyframes hf-turn": {
      to: { transform: "rotate(360deg)" },
    },
  },
  pageDocs: {
    props: [
      {
        name: "href",
        type: '(page: "home" | "projects", hash?: string) => string',
        default: "/ and /projects",
        description:
          "Builds every internal link: the projects page, the home page and its sections. Both `HalftoneFolio` (home) and `HalftoneProjects` take it, so you can change the routes in one place.",
      },
      {
        name: "className",
        type: "string",
        description:
          "Added to the page's `<main>`. Render either component as the whole page; the island and the menu are fixed to the screen.",
      },
    ],
    extends:
      "`halftone-folio.tsx` holds both pages: the loader, each home section and the projects list. The dot pictures (hero, services icon, contact wave, loader line, and the bands between light and dark) are in `halftone-folio-fields.tsx`, drawn with the small engine in `halftone-folio-canvas.ts`. The chrome letters are `halftone-folio-chrome.tsx`, traced from the font by `halftone-folio-trace.ts`. The top bar, island and menu are `halftone-folio-nav.tsx`; the project previews are `halftone-folio-work.tsx`.",
    requirements: [
      "`three` for the chrome letters. The CLI installs it. Everything else is canvas 2D and CSS.",
      "React 19 and Tailwind CSS v4 (the previews use container query units), with a `cn` helper at `@/lib/utils`.",
      "Three fonts as CSS variables: `--font-display` for the text, `--font-wide` for the wordmarks, and `--font-mono` for the small labels. The demo loads Inter Tight, Unbounded and JetBrains Mono with `next/font/google`; without them the page falls back to the system's fonts.",
    ],
    customization: [
      "All the words live in `halftone-folio-data.ts`: the person and studio name, the hero, about, the reasons, six projects, the two services and the contact lines. Words wrapped in asterisks in the hero headline are set in italic.",
      "Change `person.brand` and every picture follows: the hero types it, the chrome letters are traced from it in your `--font-wide` font, and the footer spells it out. Short words (four to eight letters) fit best.",
      "Each project card shows a small live preview built in HTML (`halftone-folio-work.tsx`), not a screenshot. Swap one for an `<img>` of your own work inside `ProjectPreview` if you'd rather.",
      "The two service icons are drawn in `drawIcon`: draw any shape in black on the little canvas it's given, and the dots rearrange between them.",
      "The palette is a handful of fixed colours (paper `#f6f5f1`, ink `#121211`, night `#0f0f0e`) with one accent, `#ff4f1a`. Search and replace to change it.",
      "The loader plays in full once per visit (`sessionStorage` key `halftone-folio:loaded`) and only blinks past after that.",
      "Ida Varga, STDERR, the studios and the projects are made up. The email address and links use the reserved `.example` domain; change them before you publish.",
    ],
    accessibility: [
      "The dot pictures and the chrome letters are decoration and hidden from screen readers; the page has a real heading for every section.",
      "Links to sections glide there and move focus to the section, so keyboard users land where they meant. The island lists the sections over the hero and shows the one you're in after that; it opens on hover or focus.",
      "On small screens the menu is a native modal dialog: focus stays inside it and Escape closes it.",
      "The services are tabs: arrow keys move between them, and the panel says what each includes.",
      "The loader is a status with its percentage; the page under it is inert until it finishes.",
      "With reduced motion the loader is short, the hero shows the name already typed, nothing drifts or breathes, and the chrome letters stay square on while the light still comes up. The pointer effects still follow you.",
    ],
    troubleshooting: [
      {
        problem: "The chrome letters show as flat silver type.",
        solution: "WebGL is unavailable, or `three` couldn't load. The flat version is the fallback; check the browser console.",
      },
      {
        problem: "The chrome letters or the hero look like a different font.",
        solution:
          "Both are drawn from the fonts in `--font-wide` and `--font-display`. Load them on an element around the page, as the demo does with `next/font`, so they're ready before the loader finishes.",
      },
      {
        problem: "The section links jump instead of gliding.",
        solution:
          "They glide only when the section is on the same page and reduced motion is off. Links to the home page from the projects page load the page first.",
      },
    ],
  },
})
