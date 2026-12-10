import { defineItem } from "../define.ts"

export default defineItem({
  name: "changeover",
  type: "registry:block",
  title: "Changeover",
  description:
    "A track club's page told as one 4 × 100 m relay, seen from above at night. Scroll and the four runners go round, the baton never stops, and each changeover plays in slow motion, with the race clock in the corner and one short line for each moment. Then you're the outgoing runner: press Go as your teammate crosses the tape, and see where the baton changed hands.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["templates"],
  internalDependencies: ["scroll-story"],
  files: [
    ...["", "-take"].map((part) => ({
      path: `registry/default/blocks/changeover/components/changeover${part}.tsx`,
      type: "registry:component" as const,
    })),
    ...["-scene", "-data"].map((part) => ({
      path: `registry/default/blocks/changeover/components/changeover${part}.ts`,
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
      "`changeover.tsx` holds the page: the header, the story and the footer. The race and the drawing are in `changeover-scene.ts`, and the changeover you time is `changeover-take.tsx`.",
    requirements: [
      "VenusUI `scroll-story`, which the CLI installs.",
      "React 19 and Tailwind CSS v4, with a `cn` helper at `@/lib/utils`.",
      "A font as the CSS variable `--font-changeover`. The demo loads Newsreader with `next/font/google`; without it the page uses the system's serif.",
    ],
    customization: [
      "The words live in `changeover-data.ts`: the club, the four runners, the team's time and the lines of the story. Each line is pinned to a second of the race or to a moment of a changeover (waiting, go or hand), so it stays in place if you change the time.",
      "The race is worked out from `RACE_SECONDS`: the baton's run, when each outgoing runner goes, where her tape is and when the baton changes hands. The scroll slows to a quarter speed around each changeover; change `weight` in `changeover-scene.ts` for more or less.",
      "The game's runners are in `handover`: the incoming runner's speed, the outgoing runner's top speed, and the tape. Going exactly at the tape puts the pass about 19 m into the 30 m zone.",
      "The palette is in `palette`: night `#111312`, chalk `#ece8e1` for the runners, lines and text, grey `#9a968e`, and one accent, ember `#ff6b35`, for the baton and the takeover zones.",
      "Ashvale AC and its runners are made up, and the email uses the reserved `.example` domain.",
    ],
    accessibility: [
      "The drawing is decoration. Every line of the story is also in an ordered list that screen readers read in full, with the race time of each.",
      "The h1 stays readable to screen readers after it fades.",
      "The game is one button that stays focused throughout: Start, then Go, then Run it again, so Space or Enter plays it. The status line says what's happening and how the changeover went, in metres and seconds.",
      "With reduced motion the story follows the scroll exactly. The game only moves when you start it.",
    ],
    troubleshooting: [
      {
        problem: "Nothing moves when I scroll.",
        solution: "The story pins with `position: sticky`. Remove `overflow: hidden` from any parent of the page.",
      },
      {
        problem: "Links to Take it land under the header.",
        solution: "The sections have `scroll-mt-14` for the 56 px header. Change both if you change the header's height.",
      },
    ],
  },
})
