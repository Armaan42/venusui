import {
  corners,
  stop,
  STOP_SECONDS,
  wheels,
  type Corner,
  type WheelPlan,
} from "@/registry/default/blocks/pit-stop/components/pit-stop-data"
import { easeInOut, fitScene, span, type ScrollStoryFrame } from "@/registry/default/ui/scroll-story"

export const palette = {
  /** The page and the pit lane. */
  asphalt: "#101214",
  /** The car, the crew, lines and text. */
  paint: "#eef0ee",
  muted: "#969b9e",
  hairline: "rgba(238, 240, 238, 0.14)",
  /** New wheels, hands up and the release light: the one accent. */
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

/** Where each wheel sits on the car, in metres from its middle. The car points right, so left is up. */
export const WHEEL_AT: Record<Corner, { x: number; y: number }> = {
  "front left": { x: 1.6, y: -0.85 },
  "front right": { x: 1.6, y: 0.85 },
  "rear left": { x: -1.6, y: -0.85 },
  "rear right": { x: -1.6, y: 0.85 },
}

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

/* ------------------------------------------------------------------ drawing */

type Point = { x: number; y: number }
/** The part of the pit lane on show, in metres. */
export type PitView = { x0: number; x1: number; y0: number; y1: number }

const at = (x: number, y: number): Point => ({ x, y })
const slide = (a: Point, b: Point, amount: number) => {
  const e = easeInOut(Math.min(Math.max(amount, 0), 1))
  return at(a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e)
}

/**
 * Draws the pit box from above at `t` seconds, fitted into `box` (CSS pixels). On a tall box the lane
 * stands on end and the car drives up the screen.
 */
export function paintPit(
  ctx: CanvasRenderingContext2D,
  box: { x: number; y: number; width: number; height: number },
  view: PitView,
  t: number,
  plan: PitPlan,
) {
  const { paint, hairline, go, asphalt } = palette
  const wide = view.x1 - view.x0
  const tall = view.y1 - view.y0
  const upright = box.height > box.width * 1.1
  const fit = upright ? fitScene(box, tall, wide) : fitScene(box, wide, tall)
  const s = fit.scale
  /** One CSS pixel, in metres. */
  const px = 1 / s

  ctx.save()
  if (upright) ctx.transform(0, -s, s, 0, fit.x - view.y0 * s, fit.y + view.x1 * s)
  else ctx.transform(s, 0, 0, s, fit.x - view.x0 * s, fit.y - view.y0 * s)
  ctx.beginPath()
  ctx.rect(view.x0, view.y0, wide, tall)
  ctx.clip()
  ctx.lineCap = "round"
  ctx.lineJoin = "round"

  const line = (points: Point[], width: number, color: string, alpha = 1) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width * px
    ctx.globalAlpha = alpha
    ctx.beginPath()
    points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
    ctx.stroke()
    ctx.globalAlpha = 1
  }
  const dot = (p: Point, radius: number, color: string, alpha = 1) => {
    ctx.fillStyle = color
    ctx.globalAlpha = alpha
    ctx.beginPath()
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  }
  const ring = (p: Point, since: number) => {
    const pulse = span(t, since, since + 0.6)
    if (pulse <= 0 || pulse >= 1) return
    ctx.strokeStyle = go
    ctx.lineWidth = 1.5 * px
    ctx.globalAlpha = 1 - pulse
    ctx.beginPath()
    ctx.arc(p.x, p.y, 0.28 + 0.5 * pulse, 0, Math.PI * 2)
    ctx.stroke()
    ctx.globalAlpha = 1
  }
  const tyre = (p: Point, fresh: boolean) => {
    ctx.fillStyle = paint
    ctx.globalAlpha = fresh ? 0.95 : 0.5
    ctx.beginPath()
    ctx.roundRect(p.x - 0.33, p.y - 0.18, 0.66, 0.36, 0.08)
    ctx.fill()
    ctx.globalAlpha = 1
    if (fresh) line([at(p.x - 0.22, p.y), at(p.x + 0.22, p.y)], 2.5, go)
  }

  // The lane: the pit wall, the fast lane, the box and the garage front.
  const across = (y: number, width: number, color: string, alpha = 1) => line([at(view.x0, y), at(view.x1, y)], width, color, alpha)
  across(-4.05, 1, paint, 0.35)
  across(-4.3, 1, paint, 0.35)
  ctx.setLineDash([0.6, 0.5])
  across(-2.6, 1, hairline)
  ctx.setLineDash([])
  across(3.2, 1, hairline)
  ctx.fillStyle = paint
  ctx.globalAlpha = 0.03
  ctx.fillRect(view.x0, 3.2, wide, view.y1 - 3.2)
  ctx.globalAlpha = 1
  for (const x of [-6.5, 6.5]) line([at(x, 3.2), at(x, view.y1)], 1, hairline)
  line([at(-4.2, -2.6), at(-4.2, 3.2)], 1, hairline)
  line([at(4.2, -2.6), at(4.2, 3.2)], 1, hairline)
  // Where each wheel should stop.
  for (const corner of corners) {
    const { x, y } = WHEEL_AT[corner]
    line([at(x - 0.5, y), at(x + 0.5, y)], 1, paint, 0.18)
    line([at(x, y - 0.3), at(x, y + 0.3)], 1, paint, 0.18)
  }

  const car = carX(t, plan.leaves)
  const lift = span(t, plan.jacksUp - 0.02, plan.jacksUp + 0.1) * (1 - span(t, plan.jacksDown, plan.jacksDown + 0.1))

  // Old wheels on the ground, and new wheels in their on-men's hands, until each is on the car.
  type Crew = { corner: Corner; plan: WheelPlan; side: number; hub: Point }
  const crews: Crew[] = corners.flatMap((corner) => {
    const wheel = plan.wheels[corner]
    if (!wheel) return []
    const { x, y } = WHEEL_AT[corner]
    return [{ corner, plan: wheel, side: Math.sign(y), hub: at(x, y) }]
  })
  for (const { plan: wheel, side, hub } of crews) {
    if (t >= wheel.off) tyre(slide(hub, at(hub.x - 0.9, hub.y + side * 1.6), span(t, wheel.off, wheel.off + 0.35)), false)
    if (t < wheel.seated) tyre(slide(at(hub.x + 0.9, hub.y + side * 1.6), hub, span(t, wheel.off + 0.2, wheel.seated)), true)
  }

  // The car, a little bigger while it's up on the jacks.
  ctx.save()
  ctx.translate(car, 0)
  ctx.scale(1 + 0.03 * lift, 1 + 0.03 * lift)
  for (const corner of corners) {
    const { x, y } = WHEEL_AT[corner]
    const wheel = plan.wheels[corner]
    const side = Math.sign(y)
    line([at(x - 0.2, side * 0.24), at(x, y - side * 0.18), at(x + 0.2, side * 0.24)], 1, paint, 0.45)
    if (!wheel) tyre(at(x, y), false)
    else if (t < wheel.off) tyre(at(x, y), false)
    else if (t >= wheel.seated) tyre(at(x, y), true)
  }
  const outline: Point[] = [
    at(2.85, 0.07),
    at(2.3, 0.13),
    at(1.9, 0.2),
    at(1.1, 0.24),
    at(0.7, 0.5),
    at(-0.6, 0.56),
    at(-1.3, 0.4),
    at(-2.0, 0.24),
    at(-2.4, 0.2),
  ]
  const body = [...outline, ...outline.map((p) => at(p.x, -p.y)).reverse()]
  ctx.fillStyle = asphalt
  ctx.beginPath()
  body.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = paint
  ctx.globalAlpha = 0.07
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.strokeStyle = paint
  ctx.lineWidth = 1.25 * px
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(0.15, 0, 0.42, 0.2, 0, 0, Math.PI * 2)
  ctx.lineWidth = 1 * px
  ctx.globalAlpha = 0.6
  ctx.stroke()
  ctx.globalAlpha = 1
  dot(at(0.05, 0), 0.13, paint, 0.85)
  ctx.fillStyle = paint
  ctx.globalAlpha = 0.85
  ctx.fillRect(2.45, -0.95, 0.27, 1.9)
  ctx.fillRect(-2.78, -0.52, 0.36, 1.04)
  ctx.globalAlpha = 1
  ctx.restore()

  const R = 0.16
  // The wheel crews: a gunner, a man to take the old wheel off and one to put the new one on.
  for (const { plan: wheel, side, hub } of crews) {
    const gunner = slide(
      slide(at(hub.x + 0.05, hub.y + side * 1.55), at(hub.x + 0.05, hub.y + side * 0.95), span(t, -0.12, 0.08)),
      at(hub.x + 0.05, hub.y + side * 1.75),
      span(t, wheel.up + 0.1, wheel.up + 0.4),
    )
    const offMan = slide(at(hub.x - 0.75, hub.y + side * 1.0), at(hub.x - 1.35, hub.y + side * 1.95), span(t, wheel.off, wheel.off + 0.35))
    const onMan = slide(
      slide(at(hub.x + 1.35, hub.y + side * 1.95), at(hub.x + 0.75, hub.y + side * 1.0), span(t, wheel.off + 0.2, wheel.seated)),
      at(hub.x + 1.25, hub.y + side * 1.75),
      span(t, wheel.seated + 0.1, wheel.seated + 0.4),
    )
    const onTheNut = (t >= wheel.loosen[0] - 0.03 && t < wheel.off) || (t >= wheel.seated && t < wheel.up)
    if (onTheNut) line([gunner, at(hub.x + car, hub.y)], 2, paint, 0.7)
    const spinning = (t >= wheel.loosen[0] && t < wheel.loosen[1]) || (t >= wheel.tighten[0] && t < wheel.tighten[1])
    if (spinning) {
      ctx.strokeStyle = paint
      ctx.lineWidth = 1.5 * px
      ctx.beginPath()
      ctx.arc(hub.x + car, hub.y, 0.26, t * 40, t * 40 + 2)
      ctx.stroke()
    }
    dot(offMan, R, paint)
    dot(onMan, R, paint)
    dot(gunner, R, t >= wheel.up ? go : paint)
    ring(gunner, wheel.up)
  }

  if (plan.fullCrew) {
    // Front and rear jacks, the two who hold the car steady, and the release light with its operator.
    const down = span(t, plan.jacksDown + 0.05, plan.jacksDown + 0.3)
    const front = slide(at(3.5, 0), at(3.5, -2.1), down)
    const rear = slide(slide(at(-4.0, 1.4), at(-3.45, 0), span(t, -0.05, 0.1)), at(-4.0, 1.4), down)
    const bar = (man: Point, toward: number, carried: boolean) =>
      line([man, at(man.x + toward * 0.6, man.y)], 3, paint, carried ? 0.95 : 0.4)
    bar(front, -1, lift > 0.5)
    bar(rear, 1, lift > 0.5)
    dot(front, R, paint)
    dot(rear, R, paint)
    for (const side of [-1, 1]) {
      dot(slide(slide(at(0.05, side * 2.0), at(0.05, side * 1.3), span(t, -0.05, 0.12)), at(0.05, side * 2.0), down), R, paint)
    }
    const light = at(4.4, -3.25)
    const lit = t >= plan.green
    ctx.beginPath()
    ctx.arc(light.x, light.y, 0.22, 0, Math.PI * 2)
    ctx.fillStyle = lit ? go : "rgba(238, 240, 238, 0.12)"
    ctx.fill()
    ctx.strokeStyle = lit ? go : hairline
    ctx.lineWidth = 1 * px
    ctx.stroke()
    ring(light, plan.green)
    dot(at(5.0, -3.25), R, paint)
  }

  ctx.restore()
}

/** The full pit box on a wide screen; on a tall one, a shorter stretch of lane so the car can be bigger. */
const WIDE_VIEW: PitView = { x0: -10, x1: 10, y0: -4.4, y1: 4.4 }
const TALL_VIEW: PitView = { x0: -7, x1: 7, y0: -4.4, y1: 4.4 }

export function drawPitStop(ctx: CanvasRenderingContext2D, { progress, width, height }: ScrollStoryFrame) {
  const narrow = width < 768
  // Room underneath for the lines of the story; on a wide screen the lane is capped so it doesn't reach down into them.
  const across = Math.min(width - 128, 1120)
  const box = narrow
    ? { x: 16, y: 80, width: width - 32, height: Math.max(180, height - 80 - 250) }
    : { x: (width - across) / 2, y: 80, width: across, height: Math.max(220, height - 80 - 230) }
  const upright = box.height > box.width * 1.1
  paintPit(ctx, box, upright ? TALL_VIEW : WIDE_VIEW, stopTimeAt(progress), storyPlan)
}
