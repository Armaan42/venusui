/**
 * Everything the room says: who lives here, the tapes by the TV, and the
 * memories hidden in the objects. Noa Lindqvist, her clients and her projects
 * are made up. Change this file to make the room yours.
 */

export const person = {
  name: "Noa Lindqvist",
  /** Short form for the top-left corner, letters shown with blanks like a word puzzle. */
  initials: "N_ L________",
  roles: ["Motion designer", "Creative developer"],
  /** Three-letter city code next to the clock, and the time zone it shows. */
  city: "LIS",
  timeZone: "Europe/Lisbon",
  /** The status line cycles through what she's open for. */
  openFor: ["projects", "title sequences", "websites", "odd ideas"],
  email: "hello@noalindqvist.example",
  availability: "Booking work from February 2027",
  reply: "Replies within two working days",
  location: "Lisbon, working with teams anywhere",
}

export type Project = {
  id: string
  channel: number
  title: string
  client: string
  year: number
  role: string
  summary: string
  did: string[]
  /** Screen colours for the tape: background, ink and one accent. */
  palette: [string, string, string]
  /** Which little film plays on the TV. */
  film: "harbour" | "oven" | "signal" | "orbit" | "vinyl"
}

export const projects: Project[] = [
  {
    id: "harbour-line",
    channel: 1,
    title: "Harbour Line",
    client: "Estuário Ferries",
    year: 2026,
    role: "Motion and interface design",
    summary:
      "A timetable app for a river ferry with six piers. Boats move on a live map, and the next crossing counts down on your lock screen.",
    did: ["Live map and boat animation", "Countdown widget", "Sound for departures"],
    palette: ["#0e2a3a", "#e9f1ee", "#f2a65a"],
    film: "harbour",
  },
  {
    id: "saltbox",
    channel: 2,
    title: "Saltbox Bakery",
    client: "Saltbox, Porto",
    year: 2025,
    role: "Website and art direction",
    summary:
      "A website for a bakery that sells out by eleven. The homepage shows what's still on the shelf, and an oven timer counts down to the next tray.",
    did: ["Shelf stock that updates through the morning", "Hand-drawn bread icons", "Oven timer"],
    palette: ["#f3e6cf", "#3b2418", "#d0562b"],
    film: "oven",
  },
  {
    id: "night-signals",
    channel: 3,
    title: "Night Signals",
    client: "Rádio Margem",
    year: 2025,
    role: "Title sequence",
    summary:
      "Ninety seconds of opening titles for a documentary series about people who call late-night radio shows. Waveforms of real calls draw each name.",
    did: ["Title sequence and end credits", "Waveform type system", "Trailer cut-downs"],
    palette: ["#120f1f", "#d7d2ff", "#5ce0b8"],
    film: "signal",
  },
  {
    id: "paper-orbit",
    channel: 4,
    title: "Paper Orbit",
    client: "Little Atlas Books",
    year: 2024,
    role: "Interactive picture book",
    summary:
      "A picture book about the planets that children can poke. Every planet is cut paper and turns when you drag it; the moon has its own page.",
    did: ["Paper-cut illustration in code", "Touch interactions for ages 4–8", "Narration timing"],
    palette: ["#1d2b5c", "#fbeedd", "#f4c84a"],
    film: "orbit",
  },
  {
    id: "low-tide",
    channel: 5,
    title: "Low Tide Records",
    client: "Low Tide, Lisbon",
    year: 2024,
    role: "Identity and website",
    summary:
      "A small record label's identity and shop. Every release gets a colour from its cover, and the site plays the first track as you scroll the catalogue.",
    did: ["Logo and colour system", "Catalogue with previews", "Release-day posters"],
    palette: ["#e8e2d4", "#1c1a17", "#e2483d"],
    film: "vinyl",
  },
]

export type MemoryId =
  "tv" | "tapes" | "phone" | "lamp" | "print" | "plant" | "camera" | "sketchbooks" | "mug" | "records" | "postcard" | "headphones"

export type Memory = {
  id: MemoryId
  /** What the object is, for its button and the memory log. */
  object: string
  /** The handwritten thought that appears when you pick it up. */
  thought: string
  title: string
  story: string
  /** Shown as a nudge while this one is still hidden. */
  hint: string
}

export const memories: Memory[] = [
  {
    id: "tv",
    object: "Television",
    thought: "It only gets my channels.",
    title: "The TV",
    story:
      "Fifteen euros at the Feira da Ladra, carried home on the 28 tram. It gets one channel now, and every programme on it is something I made.",
    hint: "Maybe I should check the TV.",
  },
  {
    id: "tapes",
    object: "Stack of tapes",
    thought: "Somebody labelled all of these.",
    title: "The tapes",
    story: "I keep one tape for every project I'm proud of. The labels are in my handwriting, which is why nobody else can read them.",
    hint: "There are tapes next to the TV.",
  },
  {
    id: "phone",
    object: "Telephone",
    thought: "It only calls one number.",
    title: "The telephone",
    story:
      "The dial still works. Pick it up and you'll get me, or at least my inbox. I read everything, even the strange ones. Especially the strange ones.",
    hint: "Is that a telephone on the stand?",
  },
  {
    id: "lamp",
    object: "Floor lamp",
    thought: "Better with the lamp off.",
    title: "The lamp",
    story:
      "My best hours are after ten at night, when the street goes quiet and the only light is the screen. Try the room with the lamp off.",
    hint: "The lamp has a switch.",
  },
  {
    id: "print",
    object: "Framed print",
    thought: "Forty euros. My first sale.",
    title: "The first poster",
    story:
      "A screen print I made in my second year of art school: three shapes and a lot of orange. A stranger bought it at a fair and I framed the receipt.",
    hint: "Somebody hung a picture up there.",
  },
  {
    id: "plant",
    object: "Pothos plant",
    thought: "Eleven years old. Still alive.",
    title: "The plant",
    story:
      "It came from a cutting in a jam jar. It's moved flat with me five times and survived every deadline, which is more than I can say for my other plants.",
    hint: "Something green is growing on a shelf.",
  },
  {
    id: "camera",
    object: "Film camera",
    thought: "Thirty-six frames. No screen.",
    title: "The film camera",
    story:
      "My grandfather's. With no screen you think before you press, and that habit is the best thing I bring to motion work: decide the frame, then move.",
    hint: "There's a camera on a shelf.",
  },
  {
    id: "sketchbooks",
    object: "Sketchbooks",
    thought: "Everything starts in pencil.",
    title: "The sketchbooks",
    story: "Every project starts as thumbnails the size of a stamp. These are 2019 to now. The one on top is half full of boats.",
    hint: "Those notebooks look well used.",
  },
  {
    id: "mug",
    object: "Coffee mug",
    thought: "Third one today. Don't judge.",
    title: "The mug",
    story: "A client in Porto made it on their wheel and gave it to me at launch. It's a little lopsided and it's the only one I use.",
    hint: "Somebody left a mug out.",
  },
  {
    id: "records",
    object: "Record player",
    thought: "Side B is always better.",
    title: "The record player",
    story: "I cut animations to music before I cut them to anything else. If the timing's wrong the record tells you straight away.",
    hint: "Music, anyone? There's a turntable.",
  },
  {
    id: "postcard",
    object: "Postcard",
    thought: "Tromsø, January 2019.",
    title: "The postcard",
    story:
      "My first paid motion job was a film about the northern lights. I sent myself this from the shoot so I'd remember how cold it was. Very.",
    hint: "A postcard is leaning on the shelf.",
  },
  {
    id: "headphones",
    object: "Headphones",
    thought: "Sound is half the picture.",
    title: "The headphones",
    story:
      "Turn the sound on in the corner and listen to this room. Every hum and click was made in code. A film without sound is only half finished.",
    hint: "Someone dropped their headphones.",
  },
]
