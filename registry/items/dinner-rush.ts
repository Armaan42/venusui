import { defineItem } from "../define.ts"

export default defineItem({
  name: "dinner-rush",
  type: "registry:block",
  title: "Dinner Rush",
  description:
    "A restaurant's page told as ninety seconds of service. Scroll and the kitchen plays out from above, at night, under the heat lamps: the ticket prints, six cooks get four mains onto the pass, and the runner takes them away, with the clock running in the corner and one short line for each moment. Then you plate a dish yourself, against the clock.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["templates"],
  dependencies: ["lucide-react"],
  internalDependencies: ["scroll-story"],
  files: [
    ...["", "-plate"].map((part) => ({
      path: `registry/default/blocks/dinner-rush/components/dinner-rush${part}.tsx`,
      type: "registry:component" as const,
    })),
    ...["-scene", "-data"].map((part) => ({
      path: `registry/default/blocks/dinner-rush/components/dinner-rush${part}.ts`,
      type: "registry:component" as const,
    })),
  ],
  pageDocs: {
    props: [
      {
        name: "className",
        type: "string",
        description: "Added to the page's outer element. Render it as the whole page; the header is fixed to the top.",
      },
    ],
    extends:
      "`dinner-rush.tsx` holds the page: the header, the story and the booking details. The kitchen is drawn in `dinner-rush-scene.ts`, and the dish you plate is `dinner-rush-plate.tsx`.",
    requirements: [
      "`lucide-react` for two icons, and VenusUI `scroll-story`. The CLI installs both.",
      "React 19 and Tailwind CSS v4, with a `cn` helper at `@/lib/utils`.",
      "A font as the CSS variable `--font-rush`. The demo loads Newsreader with `next/font/google`; without it the page uses the system's serif.",
    ],
    customization: [
      "The words live in `dinner-rush-data.ts`: the restaurant, the intro, the seven moments of service (each with the second it starts) and the five parts of the dish.",
      "Who goes where is in `PEOPLE` in `dinner-rush-scene.ts`: each person is a list of [second, x, y] points on a 1000 × 600 plan of the kitchen, and they ease from one to the next.",
      "The palette is in `palette`: night `#121311` for the page, chalk `#ece6dc` for people, lines and text, grey `#9b958b`, and one accent, ember `#ff6b35`, for the heat lamps and the food. The plate you build is `plate` and `plateInk`.",
      "Pell & Marrow, its kitchen and everyone in it are made up, and the email uses the reserved `.example` domain.",
    ],
    accessibility: [
      "The kitchen drawing is decoration. The seven moments are also an ordered list that screen readers read in full, with the time of each.",
      "The h1 and intro stay readable to screen readers after they fade out.",
      "Plating is five ordinary buttons. Each says whether it's on the plate, and the status line says why when one is picked too early, and how long you took.",
      "The plate is an image whose description changes as you add to it. The running timer is hidden from screen readers; the final time is announced.",
      "With reduced motion the story follows the scroll exactly and the plate's layers appear without animating.",
    ],
    troubleshooting: [
      {
        problem: "The kitchen doesn't move when I scroll.",
        solution: "The story pins with `position: sticky`. Remove `overflow: hidden` from any parent of the page.",
      },
      {
        problem: "Links to Plate one land under the header.",
        solution: "The sections have `scroll-mt-14` for the 56 px header. Change both if you change the header's height.",
      },
    ],
  },
})
