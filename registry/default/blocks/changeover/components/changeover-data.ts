// Ashvale Athletic Club, its relay team and everyone in it are made up. The email uses the reserved .example domain.

export const club = {
  name: "Ashvale AC",
  training: "Tuesdays and Thursdays from 18:30",
  track: "Ashvale Park track, lane 4 and up",
  email: "join@ashvale-ac.example",
}

export const intro = {
  title: "Four runners, one baton, forty-six seconds.",
  cue: "Scroll",
}

/** The four legs, in order. Each runs 100 m; the hand is the one she carries the baton in. */
export const runners = [
  { name: "Maya", hand: "right" },
  { name: "Ines", hand: "left" },
  { name: "Priya", hand: "right" },
  { name: "Ada", hand: "left" },
] as const

/** The team's time, in seconds. */
export const RACE_SECONDS = 45.94
/** Since 2018 each takeover zone is 30 m long and starts 20 m before the end of the leg. */
export const ZONE_LENGTH = 30
export const ZONE_BEFORE_LINE = 20

export interface Beat {
  /** What the line is pinned to: a second of the race, or a moment of a changeover (1, 2 or 3). */
  at: { second: number } | { change: 1 | 2 | 3; moment: "waiting" | "go" | "hand" }
  text: string
}

export const beats: Beat[] = [
  { at: { second: 0 }, text: "The gun. Maya comes off the bend, baton in her right hand." },
  { at: { change: 1, moment: "waiting" }, text: "Ines waits at the back of the zone, eyes on a strip of tape eight metres behind her." },
  { at: { change: 1, moment: "go" }, text: "Maya crosses the tape. Ines goes, and doesn't look back." },
  { at: { change: 1, moment: "hand" }, text: "“Hand!” Her left arm comes back. The baton changes at full speed." },
  { at: { change: 2, moment: "go" }, text: "Ines to Priya, onto the bend. Inside the zone, still flat out." },
  { at: { change: 3, moment: "go" }, text: "Priya to Ada for the home straight." },
  { at: { second: RACE_SECONDS - 1.2 }, text: "45.94. The baton never stopped." },
]

/* The changeover you time yourself, at the end. Distances are metres from the start of the zone. */
export const handover = {
  incoming: "Maya",
  outgoing: "Ines",
  /** Where the incoming runner starts, and her speed in metres per second. */
  from: -40,
  speed: 9.2,
  /** The outgoing runner's top speed, and roughly how many seconds she takes to reach it. */
  top: 8,
  tau: 0.9,
  /** The tape mark the outgoing runner watches. Going exactly as Maya crosses it puts the pass about 19 m in. */
  mark: -12,
  /** How close they need to be for the baton to change hands. */
  reach: 1.1,
}
