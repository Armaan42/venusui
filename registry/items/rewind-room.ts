import { defineItem } from "../define.ts"

const parts = ["", "-scene", "-tv"]

export default defineItem({
  name: "rewind-room",
  type: "registry:block",
  title: "Rewind Room",
  description:
    "A portfolio as a living room on an old videotape. Click the things in the room to find twelve memories, put a tape in the TV to watch the work, and pick up the phone to get in touch. 3D room, VHS picture, sound made in code, and progress that's remembered.",
  version: "0.1.0",
  releasedAt: "2026-12-08",
  categories: ["templates"],
  dependencies: ["three", "gsap", "lucide-react"],
  files: [
    ...parts.map((part) => ({
      path: `registry/default/blocks/rewind-room/components/rewind-room${part}.tsx`,
      type: "registry:component" as const,
    })),
    ...["data", "screen", "sound", "textures"].map((part) => ({
      path: `registry/default/blocks/rewind-room/components/rewind-room-${part}.ts`,
      type: "registry:component" as const,
    })),
  ],
  css: {
    // The status word flickers in like a channel changing.
    "@keyframes rr-flick": {
      "0%": { opacity: "0", transform: "translateX(-2px)" },
      "50%": { opacity: "1", transform: "translateX(2px)" },
      "100%": { opacity: "1", transform: "translateX(0)" },
    },
    // A handwritten thought appears left to right, as if being written.
    "@keyframes rr-write": {
      from: { clipPath: "inset(0 100% 0 0)", opacity: "0.4" },
      to: { clipPath: "inset(0 0 0 0)", opacity: "1" },
    },
    "@keyframes rr-card": {
      from: { opacity: "0", filter: "blur(6px)" },
      to: { opacity: "1", filter: "blur(0)" },
    },
  },
  pageDocs: {
    props: [
      {
        name: "className",
        type: "string",
        description: "Added to the room's outer element. The room fills the screen (`h-dvh`); render it as the whole page.",
      },
    ],
    extends:
      "`rewind-room.tsx` holds the page: the corner labels, memory cards, the memory log and the intro. The 3D room is `rewind-room-scene.tsx`, the TV's picture is `rewind-room-screen.ts`, the VCR buttons are `rewind-room-tv.tsx`, and the sound is `rewind-room-sound.ts`.",
    requirements: [
      "`three` for the room and its VHS picture, `gsap` for the camera, and `lucide-react` for icons. The CLI installs all three.",
      "React 19 and Tailwind CSS v4, with a `cn` helper at `@/lib/utils`.",
      "A browser with WebGL. Without it, a message offers the memory log, which still holds every memory.",
      "A handwriting font for the notes and tape labels, passed as the `--font-hand` CSS variable. The demo loads Caveat with `next/font/google`; without one, the room falls back to the system's handwriting font.",
    ],
    customization: [
      "All the words live in `rewind-room-data.ts`: the person, the five tapes and the twelve memories. Each memory has the object's name, a handwritten thought, a title, a short story and a hint for when it's still hidden.",
      "A tape's film is one of five small animations drawn in `rewind-room-screen.ts`, chosen by its `film` key and coloured by its `palette`. Add your own by writing another function in `films`.",
      "Every object is built from simple shapes and canvas textures in `rewind-room-textures.ts`, so the template ships with no image, model or audio files. Positions are in `rewind-room-scene.tsx`, one block per object.",
      'To add a memory, give it an entry in the data file and an object in the scene made with `group("your-id", ...)`. Its clickable area follows the object on screen by itself.',
      "The VHS look is one shader pass (`VHS_SHADER` in the scene): colour fringing, scanlines, grain, a rolling tracking band and the warm-up warp. Turn any of them down through its uniform.",
      "Progress is saved in `localStorage` under `rewind-room:found`. Change the key if you run more than one room on a domain.",
      "Noa Lindqvist, her clients and her projects are made up. The email address uses the reserved `.example` domain; change it before you publish.",
    ],
    accessibility: [
      "Every object is a real button laid over it in the room, named after the object, with a visible focus ring. Tab moves through them; on narrow screens the room pans to the one in focus.",
      "Opening a memory moves focus to its card; Escape, the Back button or the top bar's link takes you back to the object you came from. The room behind can't be tabbed into while a card is open.",
      "The memory log is a modal dialog that lists every memory, found or not, with a hint and a button to go to each, so nobody has to hunt with a pointer.",
      "The VCR buttons have spoken names, and what the deck is doing (playing, paused, rewinding) is announced.",
      "Sound is off until you turn it on, and the switch says whether it's on. The 3D room is hidden from screen readers; the page heading says whose room it is.",
      "With reduced motion the camera cuts instead of gliding, the picture stops tearing, the grain holds still and the dust doesn't drift.",
    ],
    troubleshooting: [
      {
        problem: "The room stays black.",
        solution: "WebGL may be off or unavailable. The memory log still works. Check the browser console for a WebGL error.",
      },
      {
        problem: "The handwriting shows in a plain font.",
        solution: "Pass a font as `--font-hand` on an element around the room, as the demo does with `next/font`.",
      },
      {
        problem: "There's no sound.",
        solution:
          "Sound starts only after a click on the Sound button or the headphones, because browsers block audio that starts on its own.",
      },
    ],
  },
})
