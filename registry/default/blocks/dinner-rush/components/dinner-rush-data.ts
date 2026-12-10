// Pell & Marrow, its kitchen and everyone in it are made up. The email uses the reserved .example domain.

export const restaurant = {
  name: "Pell & Marrow",
  address: "4 Cordwainer Row",
  hours: "Tuesday to Saturday, 18:00 to 23:00",
  email: "tables@pellandmarrow.example",
  phone: "0117 496 0182",
}

export const intro = {
  title: "Six cooks, four plates, ninety seconds.",
  cue: "Scroll",
}

/** The clock on the wall when the story starts, in seconds after midnight (20:14:00). */
export const START_CLOCK = 20 * 3600 + 14 * 60
/** How long the story lasts, in seconds of service. */
export const SERVICE_SECONDS = 90
/** Where service starts and ends in the scroll, as fractions of the story. */
export const STORY_FROM = 0.06
export const STORY_TO = 0.94

export interface Beat {
  /** Seconds after 20:14:00 when this part starts. */
  at: number
  text: string
}

export const beats: Beat[] = [
  { at: 0, text: "Table 12's mains are called. Two hake, a lamb, a risotto." },
  { at: 8, text: "Four warm plates go under the lamps." },
  { at: 20, text: "The lamb is sliced. The hake come out skin side up." },
  { at: 41, text: "Risotto goes down last. It waits for nobody." },
  { at: 58, text: "Garnish crosses the line four times. “Behind.”" },
  { at: 72, text: "Every plate is checked, and turned to face the guest." },
  { at: 84, text: "The runner takes all four. Ninety seconds." },
]

export interface PlatePart {
  id: "puree" | "leeks" | "hake" | "oil" | "wipe"
  label: string
  /** Said when someone picks another part while this one is next. */
  why: string
}

/** The hake, in the order Sauté plates it. */
export const plateParts: PlatePart[] = [
  { id: "puree", label: "Pea purée", why: "The purée goes down first. Everything else sits on it." },
  { id: "leeks", label: "Charred leeks", why: "Leeks next, on the purée, so the hake has something to lean on." },
  { id: "hake", label: "Hake, skin up", why: "Now the hake, skin up so it stays crisp under the lamps." },
  { id: "oil", label: "Herb oil", why: "Herb oil goes round the fish, never on the skin, and only once the fish is down." },
  { id: "wipe", label: "Wipe the rim", why: "Wipe the rim last, when nothing else can drip on it." },
]

/** The order the buttons sit in, so the right order isn't given away. */
export const buttonOrder: PlatePart["id"][] = ["oil", "hake", "wipe", "puree", "leeks"]

/** How long Sauté takes to plate a hake, in seconds. */
export const LINE_SECONDS = 9
