/**
 * Everything the room says: who lives here, the tapes in the TV, and the
 * memories hidden in the objects. Noa Lindqvist, her clients and her projects
 * are made up. Change this file to make the room yours.
 */

export const person = {
  name: "Noa Lindqvist",
  roles: ["Motion designer", "Creative developer"],
  /** Three-letter city code next to the clock, and the time zone it shows. */
  city: "LIS",
  timeZone: "Europe/Lisbon",
  /** The status line cycles through what she's open for. */
  openFor: ["projects", "title sequences", "websites", "odd ideas"],
  email: "hello@noalindqvist.example",
  website: "https://noalindqvist.example",
  /** Signs every note. */
  signature: "N.L.",
}

/** What the pager shows, one message per entry. The screen links to `href`. */
export const contacts = [
  { label: "Email", value: person.email, href: `mailto:${person.email}` },
  { label: "Website", value: "noalindqvist.example", href: person.website },
  {
    label: "Showreel",
    value: "noalindqvist.example/reel",
    href: `${person.website}/reel`,
  },
]

export type Project = {
  id: string
  channel: number
  title: string
  /** Shown under the title on the tape's sleeve. */
  tagline: string
  client: string
  year: number
  kind: string
  role: string
  summary: string
  did: string[]
  /** Screen colours for the tape: background, ink and one accent. */
  palette: [string, string, string]
  /** Which little film plays on the channel. */
  film: "harbour" | "oven" | "signal" | "orbit" | "vinyl"
  /** The site that plays when you put the tape in: a headline and the sections you scroll past. */
  site: { headline: string; sections: string[] }
}

export const projects: Project[] = [
  {
    id: "harbour-line",
    channel: 1,
    title: "Harbour Line",
    tagline: "Catch the next boat",
    client: "Estuário Ferries",
    year: 2026,
    kind: "Mobile app",
    role: "Motion and interface design",
    summary:
      "A timetable app for a river ferry with six piers. Boats move on a live map, and the next crossing counts down on your lock screen.",
    did: ["Live map and boat animation", "Countdown widget", "Sound for departures"],
    palette: ["#0e2a3a", "#e9f1ee", "#f2a65a"],
    film: "harbour",
    site: {
      headline: "Six piers. One river.",
      sections: ["Live map", "Next crossing", "Lock screen"],
    },
  },
  {
    id: "saltbox",
    channel: 2,
    title: "Saltbox Bakery",
    tagline: "Gone by eleven",
    client: "Saltbox, Porto",
    year: 2025,
    kind: "Website",
    role: "Website and art direction",
    summary:
      "A website for a bakery that sells out by eleven. The homepage shows what's still on the shelf, and an oven timer counts down to the next tray.",
    did: ["Shelf stock that updates through the morning", "Hand-drawn bread icons", "Oven timer"],
    palette: ["#f3e6cf", "#3b2418", "#d0562b"],
    film: "oven",
    site: {
      headline: "Still warm at 9:40.",
      sections: ["On the shelf", "Next tray", "Find us"],
    },
  },
  {
    id: "night-signals",
    channel: 3,
    title: "Night Signals",
    tagline: "Calls after midnight",
    client: "Rádio Margem",
    year: 2025,
    kind: "Title sequence",
    role: "Title sequence",
    summary:
      "Ninety seconds of opening titles for a documentary series about people who call late-night radio shows. Waveforms of real calls draw each name.",
    did: ["Title sequence and end credits", "Waveform type system", "Trailer cut-downs"],
    palette: ["#120f1f", "#d7d2ff", "#5ce0b8"],
    film: "signal",
    site: {
      headline: "You're on the air.",
      sections: ["Episodes", "The callers", "Listen"],
    },
  },
  {
    id: "paper-orbit",
    channel: 4,
    title: "Paper Orbit",
    tagline: "Planets you can poke",
    client: "Little Atlas Books",
    year: 2024,
    kind: "Interactive book",
    role: "Interactive picture book",
    summary:
      "A picture book about the planets that children can poke. Every planet is cut paper and turns when you drag it; the moon has its own page.",
    did: ["Paper-cut illustration in code", "Touch interactions for ages 4–8", "Narration timing"],
    palette: ["#1d2b5c", "#fbeedd", "#f4c84a"],
    film: "orbit",
    site: {
      headline: "Spin the moon.",
      sections: ["The planets", "For grown-ups", "Get the book"],
    },
  },
  {
    id: "low-tide",
    channel: 5,
    title: "Low Tide Records",
    tagline: "Side B first",
    client: "Low Tide, Lisbon",
    year: 2024,
    kind: "Identity and shop",
    role: "Identity and website",
    summary:
      "A small record label's identity and shop. Every release gets a colour from its cover, and the site plays the first track as you scroll the catalogue.",
    did: ["Logo and colour system", "Catalogue with previews", "Release-day posters"],
    palette: ["#e8e2d4", "#1c1a17", "#e2483d"],
    film: "vinyl",
    site: {
      headline: "New this Friday.",
      sections: ["Catalogue", "Release days", "Shop"],
    },
  },
]

export type MemoryId =
  "tapes" | "phone" | "print" | "plant" | "camera" | "sketchbooks" | "mug" | "records" | "postcard" | "headphones" | "armchair" | "vcr"

export type Memory = {
  id: MemoryId
  /** What the object is, for its button and the notebook. */
  object: string
  /** The tag that follows the cursor: what you'd do with it. A line break splits it in two. */
  badge: string
  /** The thought written at the bottom while you look at it. */
  hover: string
  /** A crumpled note with the object on top, or a polaroid. */
  kind: "note" | "photo"
  /** For polaroids: which picture is in it. */
  photo?: "print" | "aurora" | "harbour"
  title: string
  /**
   * The note itself. One letter in braces, like `{q}`, is circled in red: it's
   * one of the missing letters of the name in the corner.
   */
  text: string
}

export const memories: Memory[] = [
  {
    id: "tapes",
    object: "Stack of tapes",
    badge: "Read the\nlabels",
    hover: "Somebody labelled all of these.",
    kind: "note",
    title: "Tapes",
    text: "I keep one tape for every project I'm pr{o}ud of. The labels are in my handwriting, which is why nobody else can read them. They play in the TV.",
  },
  {
    id: "phone",
    object: "Telephone",
    badge: "Pick up\nthe phone",
    hover: "It only calls one number.",
    kind: "note",
    title: "One number",
    text: "The dial still works. Pick it up and you'll get me, or at le{a}st my inbox. I read everything, even the strange ones. Especially the strange ones.",
  },
  {
    id: "print",
    object: "Framed print",
    badge: "Look at\nthe print",
    hover: "Forty euros. My first sale.",
    kind: "photo",
    photo: "print",
    title: "First sale",
    text: "A screen print from my second year of art school: three shapes and a lot of orange. A stranger bought it at a fa{i}r, and I framed the receipt behind it.",
  },
  {
    id: "plant",
    object: "Pothos plant",
    badge: "Water\nthe plant",
    hover: "Eleven years old. Still alive.",
    kind: "note",
    title: "Survivor",
    text: "It came from a cutting in a jam jar. It's moved flat with me five times and outlived every deadli{n}e, which is more than I can say for my other plants.",
  },
  {
    id: "camera",
    object: "Film camera",
    badge: "Wind on\nthe film",
    hover: "Thirty-six frames. No screen.",
    kind: "photo",
    photo: "harbour",
    title: "Grandad's camera",
    text: "With no screen you think before you press. That habit is the best thing I bring to motion work: {d}ecide the frame, then move.",
  },
  {
    id: "sketchbooks",
    object: "Sketchbooks",
    badge: "Flip through\nthe pages",
    hover: "Everything starts in pencil.",
    kind: "note",
    title: "Pencil first",
    text: "Every project starts as {q}uick thumbnails the size of a stamp. These go from 2019 to now. The one on top is half full of boats.",
  },
  {
    id: "mug",
    object: "Coffee mug",
    badge: "Smell\nthe coffee",
    hover: "Third one today. Don't judge.",
    kind: "note",
    title: "The lopsided mug",
    text: "A client in Porto made it on her wheel and ga{v}e it to me on launch day. It leans a little to the left, and it's the only one I use.",
  },
  {
    id: "records",
    object: "Record player",
    badge: "Drop\nthe needle",
    hover: "Side B is always better.",
    kind: "note",
    title: "Timing",
    text: "I cut animat{i}on to music before I cut it to anything else. If the timing's wrong, the record tells you straight away.",
  },
  {
    id: "postcard",
    object: "Postcard",
    badge: "Turn over\nthe postcard",
    hover: "Tromsø, January 2019.",
    kind: "photo",
    photo: "aurora",
    title: "Minus nineteen",
    text: "My first paid motion job was a film about the northern lights. I {s}ent myself this from the shoot so I'd remember how cold it was. Very.",
  },
  {
    id: "headphones",
    object: "Headphones",
    badge: "Put on the\nheadphones",
    hover: "Sound is half the picture.",
    kind: "note",
    title: "Half the picture",
    text: "Turn the sound on in the corner and lis{t}en to this room. Every hum and click was made in code. A film without sound is only half finished.",
  },
  {
    id: "armchair",
    object: "Armchair",
    badge: "Sit down\nfor a bit",
    hover: "The best seat in the house.",
    kind: "note",
    title: "Thinking chair",
    text: "Found on the street in Alfama with a sign that said “works fine”. It does. Most of my ideas arrive here, usually around midnight.",
  },
  {
    id: "vcr",
    object: "Video recorder",
    badge: "Set the\nclock",
    hover: "It's been 12:00 since 1998.",
    kind: "note",
    title: "12:00",
    text: "Nobody in my family ever set the clock on this thing. I don't plan to start now. Some things should blink forever.",
  },
]

/** The name's letters, with the ones still to find marked by the memory that holds each. */
export type NameSlot = { char: string; given: boolean; memory?: MemoryId }

/** Splits a note's text around its circled letter. */
export function splitLetter(text: string) {
  const match = /\{(.)\}/.exec(text)
  if (!match) return { before: text, letter: null, after: "" }
  return {
    before: text.slice(0, match.index),
    letter: match[1],
    after: text.slice(match.index + 3),
  }
}

/**
 * The name as slots. Each word's first letter and every space are given; the
 * rest are hidden, and each hidden letter is matched to the memory that
 * circles it, in order.
 */
export const nameSlots: NameSlot[] = (() => {
  const pending = memories
    .map((memory) => ({
      id: memory.id,
      letter: splitLetter(memory.text).letter?.toLowerCase(),
    }))
    .filter((entry): entry is { id: MemoryId; letter: string } => !!entry.letter)
  return [...person.name].map((char, i, all) => {
    const given = char === " " || i === 0 || all[i - 1] === " "
    if (given) return { char, given }
    const at = pending.findIndex((entry) => entry.letter === char.toLowerCase())
    const memory = at >= 0 ? pending.splice(at, 1)[0].id : undefined
    return { char, given: !memory, memory }
  })
})()

/** How many letters the memories hide. */
export const LETTER_COUNT = nameSlots.filter((slot) => slot.memory).length

/** What the room thinks when you're not looking at anything, in order. */
export const thoughts = [
  "This room feels oddly familiar.",
  "Maybe I should check the TV.",
  "Whose room is this, anyway?",
  "Those tapes look well watched.",
  "Everything in here has a story.",
  "The lamp's a bit bright, isn't it?",
]

/** Once everything's been found. */
export const finalThoughts = ["That's everything. Thanks for looking around.", "Now you know my name. Say hello?", "The phone's always on."]
