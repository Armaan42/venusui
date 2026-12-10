// Pell & Marrow, its kitchen and everyone in it are made up. The email uses the reserved .example domain.

export const restaurant = {
  name: "Pell & Marrow",
  address: "4 Cordwainer Row",
  hours: "Tuesday to Saturday, 18:00 to 23:00",
  email: "tables@pellandmarrow.example",
  phone: "0117 496 0182",
}

export const intro = {
  title: "Ninety seconds at the pass",
  lede: "Table 12's mains are called at 20:14. Six cooks get four plates out in ninety seconds. Then you plate one.",
  cue: "Scroll to watch service",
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
  {
    at: 0,
    text: "Table 12 have finished their starters. Ines, on the pass, calls their mains away: two hake, one lamb, one risotto.",
  },
  {
    at: 8,
    text: "Every station answers “Heard.” Theo, the commis, brings four warm plates from the hot cupboard and sets them under the lamps.",
  },
  {
    at: 20,
    text: "The lamb has rested eight minutes. Grill slices it into five and fans it out. Sauté lifts both hake, skin side up, straight from the pan.",
  },
  {
    at: 41,
    text: "Risotto waits for nobody, so it goes down last: loosened with stock, beaten with butter, spooned onto a warm plate.",
  },
  {
    at: 58,
    text: "Garnish crosses the line four times: herb oil on the hake, jus on the lamb, parmesan on the risotto. Each time she says “Behind.”",
  },
  {
    at: 72,
    text: "Ines checks every plate against the ticket, turns each so the main faces the guest, and wipes one rim again.",
  },
  {
    at: 84,
    text: "The runner takes all four at once and the ticket goes on the spike. Ninety seconds from the call.",
  },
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
