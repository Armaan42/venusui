import { defineItem } from "../define.ts"

const parts = ["", "-scene", "-tv", "-paper", "-notebook", "-pager"]

export default defineItem({
  name: "rewind-room",
  type: "registry:block",
  title: "Rewind Room",
  description:
    "A portfolio as a living room on an old videotape. Hover things to see what you could do with them and click to unfold the notes they hide; circled letters spell the owner's name. The TV's buttons change channel between projects, and each tape plays its site. Contacts come on a pager. 3D room, VHS picture, sound made in code, and progress that's remembered.",
  version: "0.2.0",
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
    // A pen line drawing itself: loops round tags and circles round letters.
    "@keyframes rr-draw": {
      from: { strokeDashoffset: "1" },
      to: { strokeDashoffset: "0" },
    },
    "@keyframes rr-pop": {
      from: { opacity: "0", transform: "scale(0.85)" },
      to: { opacity: "1", transform: "scale(1)" },
    },
    // A crumpled ball of paper opening out flat.
    "@keyframes rr-unfold": {
      "0%": {
        opacity: "0.4",
        transform: "scale(0.55) rotate(-14deg)",
        clipPath: "polygon(38% 30%, 46% 22%, 58% 34%, 66% 26%, 62% 48%, 70% 60%, 60% 70%, 52% 62%, 40% 74%, 34% 58%, 42% 46%)",
      },
      "55%": {
        opacity: "1",
        transform: "scale(1.03) rotate(1deg)",
        clipPath: "polygon(4% 8%, 30% 3%, 58% 9%, 95% 2%, 97% 40%, 92% 70%, 98% 95%, 60% 97%, 34% 92%, 3% 98%, 6% 55%)",
      },
      "100%": {
        opacity: "1",
        transform: "none",
        clipPath: "polygon(1% 2%, 28% 0.5%, 61% 1.6%, 99% 0, 100% 38%, 98.6% 71%, 100% 99%, 63% 100%, 31% 98.4%, 0 100%, 1.4% 58%)",
      },
    },
    "@keyframes rr-rise": {
      from: { opacity: "0", transform: "translateY(24px)" },
      to: { opacity: "1", transform: "none" },
    },
    // A photo or card dropped on the table.
    "@keyframes rr-drop": {
      from: {
        opacity: "0",
        transform: "translateY(-40px) rotate(6deg) scale(0.95)",
      },
      to: { opacity: "1", transform: "none" },
    },
    "@keyframes rr-shine": {
      "0%": { left: "-50%" },
      "60%, 100%": { left: "150%" },
    },
    "@keyframes rr-buzz": {
      "0%, 100%": { transform: "translate(0, 0)" },
      "25%": { transform: "translate(-3px, 1px) rotate(-0.6deg)" },
      "50%": { transform: "translate(3px, -1px) rotate(0.6deg)" },
      "75%": { transform: "translate(-2px, -1px)" },
    },
    // The corner thumbnail when a memory lands in it.
    "@keyframes rr-bump": {
      "0%, 100%": { transform: "scale(1)" },
      "40%": { transform: "scale(1.35)" },
    },
    "@keyframes rr-slide": {
      from: { opacity: "0", transform: "translateX(40px)" },
      to: { opacity: "1", transform: "none" },
    },
    // The "Play the site" sticker, never quite still.
    "@keyframes rr-wobble": {
      "0%, 100%": { transform: "rotate(0deg) translateY(0)" },
      "50%": { transform: "rotate(3deg) translateY(-2px)" },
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
      "`rewind-room.tsx` holds the page and decides what's open. The 3D room is `rewind-room-scene.tsx`; the notes, polaroids, hover tag and gold card are `rewind-room-paper.tsx`; the notebook is `rewind-room-notebook.tsx`; the pager is `rewind-room-pager.tsx`; the tape sleeves and player controls are `rewind-room-tv.tsx`; the TV's picture is `rewind-room-screen.ts`; the sound is `rewind-room-sound.ts`.",
    requirements: [
      "`three` for the room and its VHS picture, `gsap` for the camera, and `lucide-react` for icons. The CLI installs all three.",
      "React 19 and Tailwind CSS v4, with a `cn` helper at `@/lib/utils`.",
      "A browser with WebGL. Without it, a message opens the notebook, where every memory can still be read.",
      "A handwriting font for the notes, tags and tape labels, passed as the `--font-hand` CSS variable. The demo loads Caveat with `next/font/google`; without one, the room falls back to the system's handwriting font.",
    ],
    customization: [
      "All the words live in `rewind-room-data.ts`: the person, the pager's contacts, the five projects and the twelve memories. Each memory has the tag that follows the cursor, the thought written while you look at it, and its note.",
      "The name in the corner fills in from the notes. Put one letter of a note in braces, like `{q}uick`, and it's circled in red and matched to a missing letter of `person.name`. The first letter of each word is given; every other letter needs a note that circles it.",
      'A memory is a crumpled note with the object on top of it (`kind: "note"`), or a polaroid (`kind: "photo"`) with one of the pictures painted in `rewind-room-textures.ts`. The objects on the notes are photographed from the 3D room when it loads, so there are no image files.',
      "Each project is a channel on the TV, with one of five small films from `rewind-room-screen.ts`. Its tape plays a mock-up of the project's site, built from `site.headline`, `site.sections` and `did`.",
      'Every object is built from simple shapes and canvas textures, positioned in `rewind-room-scene.tsx`, one block per object. To add a memory, give it an entry in the data file and an object made with `group("your-id", ...)`. Its clickable area follows the object on screen by itself.',
      "The TV's buttons are drawn on its front in `tvFrontCanvas`, and `TV_PARTS` says where each one is. Move a button in both and its clickable area moves with it.",
      "Progress is saved in `localStorage` under `rewind-room:found`. Change the key if you run more than one room on a domain.",
      "Noa Lindqvist, her clients and her projects are made up. The email address and website use the reserved `.example` domain; change them before you publish.",
    ],
    accessibility: [
      "Every object, and every button on the TV, is a real button laid over it, named after what it is or does, with a visible focus ring. Tab moves through them; on narrow screens the room pans to the one in focus.",
      "Notes, the tape sleeves, the pager and the gold card are modal: focus moves into them, the room behind is inert, and Escape or the button under each closes it and returns focus to where you were.",
      "The notebook is a modal dialog with every memory in it, numbered, so nobody has to hunt with a pointer. Found memories can be read again from there.",
      "The hover tag and the handwritten thoughts are decoration and hidden from screen readers; when a letter is found, the thought is announced. The name in the corner says how many letters are found.",
      "With a tape playing, Space pauses and the arrow keys seek; the deck's state is announced. In front of the TV the arrow keys change channel, and on the tape shelf they move between tapes.",
      "Sound is off until you turn it on, and the switch says whether it's on. The 3D room is hidden from screen readers; the page heading says whose room it is.",
      "With reduced motion the camera cuts instead of gliding, notes appear without unfolding, nothing flies to the corner, the picture stops tearing and the dust doesn't drift.",
    ],
    troubleshooting: [
      {
        problem: "The room stays black.",
        solution: "WebGL may be off or unavailable. The notebook still works. Check the browser console for a WebGL error.",
      },
      {
        problem: "The handwriting shows in a plain font.",
        solution: "Pass a font as `--font-hand` on an element around the room, as the demo does with `next/font`.",
      },
      {
        problem: "There's no sound.",
        solution: "Sound starts only after a click on the Sound button, because browsers block audio that starts on its own.",
      },
      {
        problem: "A letter never shows up in the name.",
        solution:
          "Each hidden letter of `person.name` needs a note that circles the same letter. Count the letters after the first in each word, and make sure there's a `{x}` in a note for every one.",
      },
    ],
  },
})
