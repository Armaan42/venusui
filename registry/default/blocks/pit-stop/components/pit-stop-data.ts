// Vireo Racing, its car and its crew are made up. The email uses the reserved .example domain.

export const team = {
  name: "Vireo Racing",
  trials: "Crew trials in March",
  base: "Unit 4, Harrowfield Park",
  email: "crew@vireo-racing.example",
}

export const intro = {
  title: "Seventeen people, four wheels, 2.3 seconds.",
  cue: "Scroll",
}

/** How long the car stands still, in seconds. The story's clock runs from 0.00 to this. */
export const STOP_SECONDS = 2.3

/** One wheel's stop, in seconds after the car stops. */
export interface WheelPlan {
  /** The gun undoes the nut over this stretch. */
  loosen: [number, number]
  /** The old wheel comes off. */
  off: number
  /** The new wheel is on the hub. */
  seated: number
  /** The gun does the nut up over this stretch. */
  tighten: [number, number]
  /** The gunner's hand goes up. */
  up: number
}

/** The four corners as seen from above, the car pointing right: front left is at the top. */
export const corners = ["front left", "front right", "rear left", "rear right"] as const
export type Corner = (typeof corners)[number]

export const wheels: Record<Corner, WheelPlan> = {
  "front left": { loosen: [0.18, 0.52], off: 0.52, seated: 1.12, tighten: [1.12, 1.45], up: 1.55 },
  "front right": { loosen: [0.18, 0.48], off: 0.48, seated: 1.05, tighten: [1.05, 1.38], up: 1.48 },
  "rear left": { loosen: [0.18, 0.56], off: 0.56, seated: 1.18, tighten: [1.18, 1.52], up: 1.62 },
  "rear right": { loosen: [0.18, 0.6], off: 0.6, seated: 1.24, tighten: [1.24, 1.6], up: 1.71 },
}

/** The rest of the stop, in seconds after the car stops. */
export const stop = {
  jacksUp: 0.1,
  jacksDown: 1.8,
  green: 2.1,
  leaves: STOP_SECONDS,
}

export interface Beat {
  /** The second of the stop the line is pinned to. Negative is the car coming in. */
  at: number
  text: string
}

export const beats: Beat[] = [
  { at: -2.5, text: "Lap 31. The car comes down the pit lane on the limiter. The crew is already on its marks." },
  { at: 0, text: "It stops on the lines. The jacks are under it before it settles." },
  { at: 0.25, text: "Four guns on four wheel nuts, at once." },
  { at: 0.55, text: "The old wheels come off and go straight out of the way." },
  { at: 0.85, text: "New wheels on. The guns spin the nuts tight." },
  { at: 1.5, text: "A hand goes up at each corner. When the last one is up, the jacks drop." },
  { at: stop.green, text: "Green light." },
  { at: STOP_SECONDS + 0.25, text: "2.30. The car is back in the lane before the guns stop ringing." },
]

/* The corner you work yourself, at the end. */
export const yourCorner = {
  corner: "front left" as Corner,
  /** The car stops somewhere in this window after you press Start. */
  stopsAfter: [1.2, 2] as [number, number],
  /** From the gun to the nut coming off, then the swap, then the gun to the hand going up. */
  undo: 0.12,
  swap: 0.7,
  doUp: 0.15,
  /** After this long without a press, the stop is called off. */
  patience: 2.5,
}
