import { defineItem } from "../define.ts"

export default defineItem({
  name: "pit-stop",
  type: "registry:block",
  title: "Pit Stop",
  description:
    "A race team's page told as one pit stop in 3D. Scroll and the camera follows the car down the pit lane into its box, circles it while seventeen crew change four wheels in slow motion, and rises overhead as the release light goes green, with the stop clock in the corner and one short line for each moment. Then you're the front left gunner: Gun off when the car stops, Gun on when the new wheel is on.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["templates"],
  dependencies: ["three"],
  devDependencies: ["@types/three"],
  internalDependencies: ["scroll-story"],
  files: [
    ...["", "-wheel"].map((part) => ({
      path: `registry/default/blocks/pit-stop/components/pit-stop${part}.tsx`,
      type: "registry:component" as const,
    })),
    ...["-scene", "-world", "-models", "-data"].map((part) => ({
      path: `registry/default/blocks/pit-stop/components/pit-stop${part}.ts`,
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
      "`pit-stop.tsx` holds the page: the header, the story and the footer. The timings and where everyone is at each moment are in `pit-stop-scene.ts`; `pit-stop-models.ts` builds the car, tyres, crew and wheel guns from simple shapes; `pit-stop-world.ts` lays out the pit lane and garage, lights it, moves the camera and renders with ambient occlusion and bloom, stepping them down on a slow device; the corner you work is `pit-stop-wheel.tsx`.",
    requirements: [
      "VenusUI `scroll-story`, and `three`, which the CLI installs, with `@types/three` as a dev dependency.",
      "A browser with WebGL. Without it the story still reads in words, with the clock.",
      "React 19 and Tailwind CSS v4, with a `cn` helper at `@/lib/utils`.",
      "A font as the CSS variable `--font-pit`. The demo loads Inter Tight with `next/font/google`; without it the page uses the system's sans-serif.",
    ],
    customization: [
      "The words live in `pit-stop-data.ts`: the team, the lines of the story and the stop itself. Each line is pinned to a second of the stop, so it stays in place if you change the timings.",
      "Each wheel has its own timings in `wheels`: when the gun undoes the nut, when the old wheel comes off, when the new one is on and when the gunner's hand goes up. The jacks and the release light are in `stop`.",
      "The scroll slows to a sixth of the speed while the car is stopped; change `weight` in `pit-stop-scene.ts` for more or less.",
      "The camera's path is `STORY_KEYS` in `pit-stop-world.ts`: a position and a point to look at for moments of the stop. The car is `buildCar` in `pit-stop-models.ts`, its livery is the `twoTone` paint, and every colour is in `materials`. Crew poses are joint angles in `POSES`.",
      "The game's timings are in `yourCorner`: the window the car stops in, how long the old nut takes to come off, the wheel swap, and how long you can wait before the stop is called off.",
      "The page's palette is in `palette`: asphalt `#101214`, paint `#eef0ee` for text, grey `#969b9e`, and one accent, green `#3ddc97`, for new tyres, hands up, the release light, the driver's helmet and the car's fin.",
      "Vireo Racing and its crew are made up, and the email uses the reserved `.example` domain.",
    ],
    accessibility: [
      "The 3D scene is decoration. Every line of the story is also in an ordered list that screen readers read in full, with the second of the stop for each.",
      "The h1 stays readable to screen readers after it fades.",
      "The game is one button that stays focused throughout: Start, Gun off, Gun on, then Again, so Space or Enter plays it. The status line says when the car has stopped and when the new wheel is on, so you can play it by ear, then how long your corner took.",
      "With reduced motion the story follows the scroll exactly. The game only moves when you start it.",
    ],
    troubleshooting: [
      {
        problem: "Nothing moves when I scroll.",
        solution: "The story pins with `position: sticky`. Remove `overflow: hidden` from any parent of the page.",
      },
      {
        problem: "Links to Take a corner land under the header.",
        solution: "The sections have `scroll-mt-14` for the 56 px header. Change both if you change the header's height.",
      },
    ],
  },
})
