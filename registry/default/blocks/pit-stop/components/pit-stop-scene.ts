import {
  corners,
  stop,
  STOP_SECONDS,
  wheels,
  type Corner,
  type WheelPlan,
} from "@/registry/default/blocks/pit-stop/components/pit-stop-data"
import { easeInOut, span } from "@/registry/default/ui/scroll-story"

export const palette = {
  /** The page and the pit lane. */
  asphalt: "#101214",
  /** The car, the crew, lines and text. */
  paint: "#eef0ee",
  muted: "#969b9e",
  /** New tyres, hands up, the release light and the car's fin: the one accent. */
  go: "#3ddc97",
}

/* ------------------------------------------------------------------ the stop */

/** Everything the drawing needs to know about a stop, in seconds after the car stops. */
export interface PitPlan {
  wheels: Partial<Record<Corner, WheelPlan>>
  jacksUp: number
  jacksDown: number
  green: number
  leaves: number
  /** Draw the jacks, the stabilisers and the release light as well as the wheel crews. */
  fullCrew: boolean
}

export const storyPlan: PitPlan = { wheels, ...stop, fullCrew: true }

/**
 * Where each wheel sits on the car, in metres from its middle. The car points along +x; +z is its right,
 * towards the garage, and -z its left, towards the pit wall.
 */
export const WHEEL_AT: Record<Corner, { x: number; z: number }> = {
  "front left": { x: 1.6, z: -0.85 },
  "front right": { x: 1.6, z: 0.85 },
  "rear left": { x: -1.6, z: -0.85 },
  "rear right": { x: -1.6, z: 0.85 },
}
/** Tyre radius, and how far the jacks lift the car, in metres. */
export const TYRE_RADIUS = 0.36
export const LIFT = 0.06

const ARRIVE = 2.6
const ARRIVE_FROM = 16
/** Where the middle of the car is, in metres along the lane. It brakes to a stop at 0 and pulls away at `leaves`. */
export function carX(t: number, leaves: number) {
  if (t < -ARRIVE) return -ARRIVE_FROM + ((2 * ARRIVE_FROM) / ARRIVE) * (t + ARRIVE)
  if (t < 0) return -ARRIVE_FROM * (t / ARRIVE) ** 2
  if (t < leaves) return 0
  return 10 * (t - leaves) ** 2
}

/* ------------------------------------------------------- scroll and slow motion */

/** The story runs from the car coming in to just after it has gone. */
const STORY_START = -3.2
const STORY_END = 4
/** Where in the scroll the stop starts and ends, as fractions of the story. */
const FROM = 0.05
const TO = 0.95

/** Scroll spent per second: twice as much as the car comes in, and six times while it's stopped, so the stop plays in slow motion. */
function weight(t: number) {
  if (t <= -0.25) return 2
  return t < STOP_SECONDS + 0.15 ? 6 : 1
}
const SAMPLES = 1400
const LENGTH = STORY_END - STORY_START
const table: number[] = [0]
for (let index = 1; index <= SAMPLES; index++) {
  const t = STORY_START + ((index - 0.5) / SAMPLES) * LENGTH
  table.push(table[index - 1] + weight(t) * (LENGTH / SAMPLES))
}
const TOTAL = table[SAMPLES]

/** Seconds of the stop shown at this point of the story (negative while the car comes in). */
export function stopTimeAt(progress: number) {
  const target = span(progress, FROM, TO) * TOTAL
  let index = 1
  while (index < SAMPLES && table[index] < target) index++
  const before = table[index - 1]
  const part = table[index] === before ? 0 : (target - before) / (table[index] - before)
  return STORY_START + ((index - 1 + part) / SAMPLES) * LENGTH
}

/** The point of the story at which the stop reaches `t` seconds. */
export function progressAtTime(t: number) {
  const exact = ((Math.min(Math.max(t, STORY_START), STORY_END) - STORY_START) / LENGTH) * SAMPLES
  const index = Math.floor(exact)
  const value = index >= SAMPLES ? TOTAL : table[index] + (table[index + 1] - table[index]) * (exact - index)
  return FROM + (value / TOTAL) * (TO - FROM)
}

/** The stop clock: 0.00 to 2.30. */
export function clockAt(t: number) {
  return Math.min(Math.max(t, 0), STOP_SECONDS).toFixed(2)
}

/* ------------------------------------------------------------ where everything is */

export type Point = { x: number; z: number }

/** How a crew member stands: kneeling at the wheel, carrying a tyre, on a jack, holding the car steady, or just standing. */
export type Pose = "stand" | "kneel" | "carry" | "jack" | "brace"

export interface Figure {
  /** Stable name, so the renderer can keep one figure per person. */
  id: string
  at: Point
  /** The point the person faces. */
  facing: Point
  pose: Pose
  handUp: boolean
}

export interface TyreAt {
  id: string
  fresh: boolean
  /** Centre of the tyre. Its axle runs across the lane. */
  x: number
  y: number
  z: number
  /** On the car, it turns as the car rolls. */
  onCar: boolean
}

export interface GunAt {
  id: string
  /** The gunner's hands and the hub the gun points at. */
  from: Point
  to: Point
  hubY: number
  /** On the nut, and spinning it. */
  engaged: boolean
  spinning: boolean
}

export interface BarAt {
  id: string
  /** The jack's handle end, held by the jack man, and its nose under the car. */
  from: { x: number; y: number; z: number }
  to: { x: number; y: number; z: number }
}

export interface StopFrame {
  carX: number
  /** 0 on the ground, 1 up on the jacks. */
  lift: number
  tyres: TyreAt[]
  crew: Figure[]
  guns: GunAt[]
  jacks: BarAt[]
  /** The release light: 0 off, 1 green. Null when it isn't part of the scene. */
  light: number | null
}

const at = (x: number, z: number): Point => ({ x, z })
const slide = (a: Point, b: Point, amount: number) => {
  const e = easeInOut(Math.min(Math.max(amount, 0), 1))
  return at(a.x + (b.x - a.x) * e, a.z + (b.z - a.z) * e)
}

/** Everything in the pit box at `t` seconds after the car stops, in metres. */
export function stopAt(t: number, plan: PitPlan): StopFrame {
  const car = carX(t, plan.leaves)
  const lift = span(t, plan.jacksUp - 0.02, plan.jacksUp + 0.1) * (1 - span(t, plan.jacksDown, plan.jacksDown + 0.1))
  const onCarY = TYRE_RADIUS + LIFT * lift
  const tyres: TyreAt[] = []
  const crew: Figure[] = []
  const guns: GunAt[] = []
  const jacks: BarAt[] = []

  for (const corner of corners) {
    const hub = at(WHEEL_AT[corner].x, WHEEL_AT[corner].z)
    const side = Math.sign(hub.z)
    const wheel = plan.wheels[corner]
    const onCar = (fresh: boolean): TyreAt => ({
      id: `${corner} ${fresh ? "new" : "old"}`,
      fresh,
      x: car + hub.x,
      y: onCarY,
      z: hub.z,
      onCar: true,
    })
    if (!wheel) {
      tyres.push(onCar(false))
      continue
    }
    // The old tyre comes off and is carried out and back; the new one comes in from out and forward.
    if (t < wheel.off) tyres.push(onCar(false))
    else {
      const out = slide(hub, at(hub.x - 0.9, hub.z + side * 1.6), span(t, wheel.off, wheel.off + 0.35))
      tyres.push({ id: `${corner} old`, fresh: false, x: out.x, y: TYRE_RADIUS + LIFT, z: out.z, onCar: false })
    }
    if (t >= wheel.seated) tyres.push(onCar(true))
    else {
      const coming = slide(at(hub.x + 0.9, hub.z + side * 1.6), hub, span(t, wheel.off + 0.2, wheel.seated))
      tyres.push({ id: `${corner} new`, fresh: true, x: coming.x, y: TYRE_RADIUS + LIFT, z: coming.z, onCar: false })
    }

    // The gunner kneels at the wheel; the off-man takes the old tyre, the on-man brings the new one.
    const gunner = slide(
      slide(at(hub.x + 0.05, hub.z + side * 1.55), at(hub.x + 0.05, hub.z + side * 0.95), span(t, -0.12, 0.08)),
      at(hub.x + 0.05, hub.z + side * 1.75),
      span(t, wheel.up + 0.1, wheel.up + 0.4),
    )
    const offMan = slide(at(hub.x - 0.75, hub.z + side * 1.0), at(hub.x - 1.35, hub.z + side * 1.95), span(t, wheel.off, wheel.off + 0.35))
    const onMan = slide(
      slide(at(hub.x + 1.35, hub.z + side * 1.95), at(hub.x + 0.75, hub.z + side * 1.0), span(t, wheel.off + 0.2, wheel.seated)),
      at(hub.x + 1.25, hub.z + side * 1.75),
      span(t, wheel.seated + 0.1, wheel.seated + 0.4),
    )
    const wheelAt = at(car + hub.x, hub.z)
    crew.push(
      {
        id: `${corner} gunner`,
        at: gunner,
        facing: wheelAt,
        pose: t > -0.6 && t < wheel.up + 0.25 ? "kneel" : "stand",
        handUp: t >= wheel.up,
      },
      { id: `${corner} off`, at: offMan, facing: wheelAt, pose: t > -0.6 && t < wheel.off + 0.6 ? "carry" : "stand", handUp: false },
      { id: `${corner} on`, at: onMan, facing: wheelAt, pose: t < wheel.seated + 0.15 ? "carry" : "stand", handUp: false },
    )
    guns.push({
      id: corner,
      from: gunner,
      to: wheelAt,
      hubY: onCarY,
      engaged: (t >= wheel.loosen[0] - 0.03 && t < wheel.off) || (t >= wheel.seated && t < wheel.up),
      spinning: (t >= wheel.loosen[0] && t < wheel.loosen[1]) || (t >= wheel.tighten[0] && t < wheel.tighten[1]),
    })
  }

  if (plan.fullCrew) {
    // Front and rear jacks, the two who hold the car steady, and the release light's operator.
    const down = span(t, plan.jacksDown + 0.05, plan.jacksDown + 0.3)
    const front = slide(at(3.7, 0), at(3.7, -2.1), down)
    const rear = slide(slide(at(-4.1, 1.4), at(-3.6, 0), span(t, -0.05, 0.1)), at(-4.1, 1.4), down)
    const center = at(car, 0)
    const jacking = t > -0.3 && down < 0.6 ? "jack" : "stand"
    crew.push(
      { id: "front jack", at: front, facing: center, pose: jacking, handUp: false },
      { id: "rear jack", at: rear, facing: center, pose: jacking, handUp: false },
    )
    const under = lift > 0.5
    if (down < 1) {
      jacks.push(
        { id: "front", from: { x: front.x - 0.25, y: under ? 0.35 : 0.8, z: front.z }, to: { x: front.x - 1.0, y: 0.12, z: front.z } },
        { id: "rear", from: { x: rear.x + 0.25, y: under ? 0.35 : 0.8, z: rear.z }, to: { x: rear.x + 1.0, y: 0.12, z: rear.z } },
      )
    }
    for (const side of [-1, 1]) {
      const steady = slide(slide(at(0.05, side * 2.0), at(0.05, side * 1.35), span(t, -0.05, 0.12)), at(0.05, side * 2.0), down)
      crew.push({ id: `stabiliser ${side}`, at: steady, facing: center, pose: t > -0.05 && down < 0.5 ? "brace" : "stand", handUp: false })
    }
    crew.push({ id: "release", at: at(5.2, -3.0), facing: center, pose: "stand", handUp: false })
  }

  return { carX: car, lift, tyres, crew, guns, jacks, light: plan.fullCrew ? (t >= plan.green ? 1 : 0) : null }
}
