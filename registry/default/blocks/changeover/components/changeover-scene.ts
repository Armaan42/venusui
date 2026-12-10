import { RACE_SECONDS, ZONE_BEFORE_LINE, ZONE_LENGTH } from "@/registry/default/blocks/changeover/components/changeover-data"
import { fitScene, span, type ScrollStoryFrame } from "@/registry/default/ui/scroll-story"

export const palette = {
  /** The page and the infield. */
  night: "#111312",
  /** Runners, lines and text. */
  chalk: "#ece8e1",
  muted: "#9a968e",
  hairline: "rgba(236, 232, 225, 0.16)",
  /** The baton and the takeover zones: the one accent. */
  ember: "#ff6b35",
}

/* ------------------------------------------------------------------ the race */

/** Distance covered after `t` seconds by a runner with top speed `top` who takes about `tau` seconds to get going. */
export function accelerate(top: number, tau: number, t: number) {
  return t <= 0 ? 0 : top * (t - tau * (1 - Math.exp(-t / tau)))
}

/** Smallest t in [lo, hi] where `f(t) >= target`, for an increasing f. */
function solve(f: (t: number) => number, target: number, lo = 0, hi = 60) {
  for (let step = 0; step < 50; step++) {
    const mid = (lo + hi) / 2
    if (f(mid) < target) lo = mid
    else hi = mid
  }
  return hi
}

const START_TAU = 1.3
const TOP = 400 / (RACE_SECONDS - START_TAU * (1 - Math.exp(-RACE_SECONDS / START_TAU)))
/** Where the baton is, in metres from the start, `t` seconds after the gun. */
export const batonAt = (t: number) => accelerate(TOP, START_TAU, t)

const OUT_TOP = 9
const OUT_TAU = 0.9
/** How long the outgoing runner takes to cover the 20 m from the back of the zone to the line. */
const RUN_UP = solve((t) => accelerate(OUT_TOP, OUT_TAU, t), ZONE_BEFORE_LINE, 0, 10)

/** The three changeovers: where the zone starts, when the outgoing runner goes, where her tape is, and when the baton changes hands. */
export const changes = [1, 2, 3].map((leg) => {
  const line = leg * 100
  const hand = solve(batonAt, line)
  const go = hand - RUN_UP
  return { leg, zone: line - ZONE_BEFORE_LINE, line, go, hand, mark: batonAt(go) }
})

/** Where runner `index` (0 to 3) is at time `t`, and how visible she is. */
export function runnerAt(index: number, t: number) {
  const takes = index === 0 ? null : changes[index - 1]
  const gives = index === 3 ? null : changes[index]
  const ends = gives ? gives.hand : RACE_SECONDS
  let distance: number
  if (takes && t < takes.go) distance = takes.zone
  else if (takes && t < takes.hand) distance = takes.zone + accelerate(OUT_TOP, OUT_TAU, t - takes.go)
  else if (t < ends) distance = batonAt(t)
  // After handing over (or finishing) she eases off and fades.
  else distance = batonAt(ends) + 9 * 1.4 * (1 - Math.exp(-(t - ends) / 1.4))
  const fade = t < ends ? 1 : 1 - span(t, ends + 0.6, ends + 2.4)
  return { distance, fade }
}

/* ------------------------------------------------------- scroll and slow motion */

/** The story runs from the gun to just after the finish. */
export const STORY_END = RACE_SECONDS + 1.6
/** Where in the scroll the race starts and ends, as fractions of the story. */
const FROM = 0.05
const TO = 0.95

/** Scroll spent per second of race: four times as much around each changeover, so it plays in slow motion. */
function weight(t: number) {
  return changes.some((change) => t > change.go - 1.2 && t < change.hand + 0.8) ? 4 : 1
}
const SAMPLES = 1200
const table: number[] = [0]
for (let index = 1; index <= SAMPLES; index++) {
  const t = (index / SAMPLES) * STORY_END
  table.push(table[index - 1] + weight(t - STORY_END / SAMPLES / 2) * (STORY_END / SAMPLES))
}
const TOTAL = table[SAMPLES]

/** Seconds of the race shown at this point of the story. */
export function raceTimeAt(progress: number) {
  const target = span(progress, FROM, TO) * TOTAL
  let index = 1
  while (index < SAMPLES && table[index] < target) index++
  const before = table[index - 1]
  const part = table[index] === before ? 0 : (target - before) / (table[index] - before)
  return ((index - 1 + part) / SAMPLES) * STORY_END
}

/** The point of the story at which the race reaches `t` seconds. */
export function progressAtTime(t: number) {
  const exact = (Math.min(Math.max(t, 0), STORY_END) / STORY_END) * SAMPLES
  const index = Math.floor(exact)
  const value = index >= SAMPLES ? TOTAL : table[index] + (table[index + 1] - table[index]) * (exact - index)
  return FROM + (value / TOTAL) * (TO - FROM)
}

/** The race clock: 0.00 to 45.94. */
export function clockAt(t: number) {
  return Math.min(Math.max(t, 0), RACE_SECONDS).toFixed(2)
}

/* ------------------------------------------------------------------ drawing */

/** The track from above, in a drawing 820 × 360 wide, with metres scaled by `M`. */
const W = 820
const H = 360
const M = 4.4
const STRAIGHT = 100 * M
const RADIUS = (100 / Math.PI) * M
const LANE = 1.22 * M
const CX = W / 2
const CY = H / 2

/** A point on lane 4, `d` metres from the start, and the direction of running there. */
function onTrack(d: number, offset = 0) {
  const lap = ((d % 400) + 400) % 400
  const r = RADIUS + offset
  const half = STRAIGHT / 2
  if (lap < 100) {
    const a = Math.PI / 2 - Math.PI * (lap / 100)
    return { x: CX + half + r * Math.cos(a), y: CY + r * Math.sin(a), angle: a - Math.PI / 2 }
  }
  if (lap < 200) return { x: CX + half - STRAIGHT * ((lap - 100) / 100), y: CY - r, angle: Math.PI }
  if (lap < 300) {
    const a = -Math.PI / 2 - Math.PI * ((lap - 200) / 100)
    return { x: CX - half + r * Math.cos(a), y: CY + r * Math.sin(a), angle: a - Math.PI / 2 }
  }
  return { x: CX - half + STRAIGHT * ((lap - 300) / 100), y: CY + r, angle: 0 }
}

export function drawRace(ctx: CanvasRenderingContext2D, { progress, width, height }: ScrollStoryFrame) {
  const narrow = width < 768
  const box = narrow
    ? { x: 16, y: 88, width: width - 32, height: Math.max(180, height - 88 - 210) }
    : { x: 64, y: 80, width: width - 128, height: Math.max(220, height - 80 - 180) }
  // On a tall screen the track stands on end, so it can be twice the size.
  const upright = box.height > box.width * 1.1
  const fit = upright ? fitScene(box, H, W) : fitScene(box, W, H)
  const k = Math.max(fit.scale, 0.55)
  const P = (point: { x: number; y: number }) =>
    upright
      ? { x: fit.x + point.y * fit.scale, y: fit.y + (W - point.x) * fit.scale }
      : { x: fit.x + point.x * fit.scale, y: fit.y + point.y * fit.scale }
  const S = (size: number) => size * k
  const t = raceTimeAt(progress)
  const { chalk, hairline, ember } = palette
  const dot = (x: number, y: number, radius: number) => {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
  }
  /** Strokes lane 4 (or a line `offset` from its centre) from `a` to `b` metres. */
  const along = (a: number, b: number, offset = 0) => {
    ctx.beginPath()
    for (let d = a; d <= b + 0.01; d += 1) {
      const point = P(onTrack(Math.min(d, b), offset))
      if (d === a) ctx.moveTo(point.x, point.y)
      else ctx.lineTo(point.x, point.y)
    }
    ctx.stroke()
  }

  ctx.lineCap = "round"
  ctx.lineJoin = "round"

  // The track: its inner and outer edges, and lane 4's two lines a little brighter.
  ctx.strokeStyle = hairline
  ctx.lineWidth = 1
  along(0, 400, -3.5 * LANE)
  along(0, 400, 4.5 * LANE)
  ctx.globalAlpha = 0.7
  along(0, 400, -LANE / 2)
  along(0, 400, LANE / 2)
  ctx.globalAlpha = 1

  // The finish line, across all eight lanes.
  const finishIn = P(onTrack(0, -3.5 * LANE))
  const finishOut = P(onTrack(0, 4.5 * LANE))
  ctx.strokeStyle = chalk
  ctx.globalAlpha = 0.5
  ctx.beginPath()
  ctx.moveTo(finishIn.x, finishIn.y)
  ctx.lineTo(finishOut.x, finishOut.y)
  ctx.stroke()
  ctx.globalAlpha = 1

  // Takeover zones in lane 4, brighter while a changeover is on, and each runner's tape mark.
  for (const change of changes) {
    const live = span(t, change.go - 1.2, change.go - 0.4) * (1 - span(t, change.hand + 0.6, change.hand + 1.4))
    ctx.strokeStyle = ember
    ctx.lineWidth = Math.max(2, LANE * fit.scale)
    ctx.globalAlpha = 0.16 + 0.22 * live
    along(change.zone, change.zone + ZONE_LENGTH)
    ctx.globalAlpha = 1
    if (t < change.hand + 1) {
      const a = P(onTrack(change.mark, -LANE / 2))
      const b = P(onTrack(change.mark, LANE / 2))
      ctx.strokeStyle = chalk
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.stroke()
    }
  }

  // Runners, with a faint trail while they run.
  for (let index = 0; index < 4; index++) {
    const now = runnerAt(index, t)
    if (now.fade <= 0) continue
    for (const [lag, alpha] of [
      [0.36, 0.07],
      [0.18, 0.16],
    ]) {
      const then = runnerAt(index, t - lag)
      if (now.distance - then.distance < 0.4) continue
      const point = P(onTrack(then.distance))
      ctx.globalAlpha = alpha * now.fade
      ctx.fillStyle = chalk
      dot(point.x, point.y, S(7))
      ctx.fill()
    }
    const point = P(onTrack(now.distance))
    ctx.globalAlpha = now.fade
    ctx.fillStyle = chalk
    dot(point.x, point.y, S(7))
    ctx.fill()
    ctx.globalAlpha = 1
  }

  // The baton: a short ember bar that never stops.
  const anchor = runnerAt(3, t)
  const baton = onTrack((t < RACE_SECONDS ? batonAt(t) : anchor.distance) + 0.9, LANE * 0.32)
  const at = P(baton)
  ctx.save()
  ctx.globalAlpha = t < RACE_SECONDS ? 1 : anchor.fade
  ctx.translate(at.x, at.y)
  ctx.rotate(upright ? baton.angle - Math.PI / 2 : baton.angle)
  ctx.strokeStyle = ember
  ctx.lineWidth = S(3)
  ctx.beginPath()
  ctx.moveTo(-S(6), 0)
  ctx.lineTo(S(6), 0)
  ctx.stroke()
  ctx.restore()

  // Pulses: the outgoing runner goes, and the baton changes hands.
  for (const change of changes) {
    for (const [when, who] of [
      [change.go, runnerAt(change.leg, change.go).distance],
      [change.hand, batonAt(change.hand)],
    ] as const) {
      const pulse = span(t, when, when + 0.7)
      if (pulse <= 0 || pulse >= 1) continue
      const point = P(onTrack(who))
      ctx.strokeStyle = ember
      ctx.lineWidth = 1.5
      ctx.globalAlpha = 1 - pulse
      dot(point.x, point.y, S(9 + 16 * pulse))
      ctx.stroke()
      ctx.globalAlpha = 1
    }
  }
}
