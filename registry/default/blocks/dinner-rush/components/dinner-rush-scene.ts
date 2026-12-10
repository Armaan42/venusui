import { SERVICE_SECONDS, START_CLOCK, STORY_FROM, STORY_TO } from "@/registry/default/blocks/dinner-rush/components/dinner-rush-data"
import { easeInOut, fitScene, mix, span, type ScrollStoryFrame } from "@/registry/default/ui/scroll-story"

export const palette = {
  /** The page and the kitchen floor. */
  night: "#121311",
  /** People, structure and text. */
  chalk: "#ece6dc",
  muted: "#9b958b",
  hairline: "rgba(236, 230, 220, 0.18)",
  /** The heat lamps and the food: the one accent. */
  ember: "#ff6b35",
  plate: "#f4efe7",
  plateInk: "#1f1c18",
}

/**
 * The kitchen seen from above, in a 1000 × 600 drawing: the stations along the back wall, the hot
 * cupboard on the right and the pass at the front, with the dining room below it.
 */
const W = 1000
const H = 600
const COUNTER = { top: 80, bottom: 160 }
const PASS = { left: 250, right: 750, top: 444, bottom: 500 }
const PLATES = [
  { x: 350, dish: "lamb" as const, turn: 0.9 },
  { x: 450, dish: "hake" as const, turn: -0.7 },
  { x: 550, dish: "hake" as const, turn: 1.2 },
  { x: 650, dish: "risotto" as const, turn: 0 },
]
const PLATE_Y = 472
const AT_PASS = 430
const COOK_Y = 204

type Key = [seconds: number, x: number, y: number]

/** Where each person is, as a list of [seconds, x, y]: they ease from one point to the next. */
const PEOPLE: Record<string, Key[]> = {
  ines: [
    [0, 500, 372],
    [1.5, 262, 412],
    [3, 262, 412],
    [4.5, 500, 372],
    [72, 500, 372],
    [74, 350, 396],
    [76.5, 450, 396],
    [79, 550, 396],
    [81.5, 650, 396],
    [84, 500, 372],
  ],
  grill: [
    [0, 170, COOK_Y],
    [28, 170, COOK_Y],
    [35, 350, AT_PASS],
    [37, 350, AT_PASS],
    [44, 170, COOK_Y],
  ],
  saute: [
    [0, 380, COOK_Y],
    [30, 380, COOK_Y],
    [36, 450, AT_PASS],
    [38, 450, AT_PASS],
    [39.5, 550, AT_PASS],
    [41, 550, AT_PASS],
    [48, 380, COOK_Y],
  ],
  stove: [
    [0, 590, COOK_Y],
    [43, 590, COOK_Y],
    [49, 650, AT_PASS],
    [51, 650, AT_PASS],
    [57, 590, COOK_Y],
  ],
  garnish: [
    [0, 800, COOK_Y],
    [58, 800, COOK_Y],
    [62, 450, AT_PASS],
    [63.5, 450, AT_PASS],
    [64.5, 550, AT_PASS],
    [66, 550, AT_PASS],
    [68, 350, AT_PASS],
    [69.5, 350, AT_PASS],
    [71, 650, AT_PASS],
    [72.5, 650, AT_PASS],
    [78, 800, COOK_Y],
  ],
  commis: [
    [0, 900, 330],
    [8, 900, 330],
    [10.5, 650, AT_PASS],
    [12, 650, AT_PASS],
    [13, 550, AT_PASS],
    [14, 550, AT_PASS],
    [15, 450, AT_PASS],
    [16, 450, AT_PASS],
    [17, 350, AT_PASS],
    [18, 350, AT_PASS],
    [21, 900, 330],
  ],
  runner: [
    [0, 500, 660],
    [80, 500, 660],
    [84, 500, 536],
    [86, 500, 536],
    [90, 500, 596],
  ],
}

/** When each plate is set down, when each dish lands on it, when garnish reaches it and when Ines checks it. */
const PLATE_DOWN = [17, 15, 13, 11]
const FOOD_DOWN = [35, 37, 39.5, 49]
const GARNISH_DOWN = [69, 63, 65.5, 72]
const CHECKED = [74.5, 77, 79.5, 82]
const PICKED_UP = { lamb: 28, hake: 30, risotto: 43 }

function place(keys: Key[], seconds: number) {
  if (seconds <= keys[0][0]) return { x: keys[0][1], y: keys[0][2] }
  for (let index = 1; index < keys.length; index++) {
    const [end, x, y] = keys[index]
    if (seconds < end) {
      const [start, fromX, fromY] = keys[index - 1]
      const t = easeInOut(span(seconds, start, end))
      return { x: mix(fromX, x, t), y: mix(fromY, y, t) }
    }
  }
  const last = keys[keys.length - 1]
  return { x: last[1], y: last[2] }
}

/** Seconds of service shown at this point of the story. */
export function secondsAt(progress: number) {
  return SERVICE_SECONDS * span(progress, STORY_FROM, STORY_TO)
}

/** Progress at which a moment of service (in seconds) is reached. */
export function progressAt(seconds: number) {
  return STORY_FROM + (seconds / SERVICE_SECONDS) * (STORY_TO - STORY_FROM)
}

export function clockAt(seconds: number) {
  const total = Math.floor(START_CLOCK + seconds)
  const parts = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60]
  return parts.map((part) => String(part).padStart(2, "0")).join(":")
}

export function drawKitchen(ctx: CanvasRenderingContext2D, { progress, width, height }: ScrollStoryFrame) {
  const narrow = width < 768
  // The kitchen sits in the middle, leaving the bottom of the screen for the line of text.
  const box = narrow
    ? { x: 16, y: 88, width: width - 32, height: Math.max(180, height - 88 - 210) }
    : { x: 64, y: 80, width: width - 128, height: Math.max(220, height - 80 - 180) }
  const fit = fitScene(box, W, H)
  const k = Math.max(fit.scale, 0.5)
  const X = (x: number) => fit.x + x * fit.scale
  const Y = (y: number) => fit.y + y * fit.scale
  const S = (size: number) => size * k
  const s = secondsAt(progress)
  const done = (at: number) => s >= at
  const { night, chalk, hairline, ember } = palette
  const ring = (x: number, y: number, radius: number) => {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
  }

  ctx.lineCap = "round"
  ctx.lineJoin = "round"

  // The heat lamps over the pass, brightening as service starts.
  const lamps = 0.55 + 0.45 * span(progress, 0, STORY_FROM)
  for (const plate of PLATES) {
    const glow = ctx.createRadialGradient(X(plate.x), Y(PLATE_Y), 0, X(plate.x), Y(PLATE_Y), S(78))
    glow.addColorStop(0, `rgba(255, 107, 53, ${0.26 * lamps})`)
    glow.addColorStop(1, "rgba(255, 107, 53, 0)")
    ctx.fillStyle = glow
    ctx.fillRect(X(plate.x) - S(80), Y(PLATE_Y) - S(80), S(160), S(160))
  }

  // Structure in hairlines: the back counter and its stations, the hot cupboard, the pass, the printer and the spike.
  ctx.strokeStyle = hairline
  ctx.lineWidth = 1
  ctx.strokeRect(X(70), Y(COUNTER.top), (W - 140) * fit.scale, (COUNTER.bottom - COUNTER.top) * fit.scale)
  for (const split of [275, 485, 695]) {
    ctx.beginPath()
    ctx.moveTo(X(split), Y(COUNTER.top))
    ctx.lineTo(X(split), Y(COUNTER.bottom))
    ctx.stroke()
  }
  ctx.strokeRect(X(940), Y(260), 40 * fit.scale, 140 * fit.scale)
  const stack = done(8.5) ? 4 : 8
  for (let index = 0; index < stack; index++) {
    ctx.beginPath()
    ctx.moveTo(X(948), Y(388 - index * 14))
    ctx.lineTo(X(972), Y(388 - index * 14))
    ctx.stroke()
  }
  ctx.strokeRect(X(PASS.left), Y(PASS.top), (PASS.right - PASS.left) * fit.scale, (PASS.bottom - PASS.top) * fit.scale)
  ctx.strokeRect(X(206), Y(PASS.top + 4), 32 * fit.scale, 32 * fit.scale)
  ctx.beginPath()
  ctx.moveTo(X(800), Y(PASS.bottom - 4))
  ctx.lineTo(X(800), Y(PASS.top - 30))
  ctx.stroke()
  for (const x of [380, 590]) {
    ring(X(x), Y(120), S(22))
    ctx.stroke()
  }

  // The ticket: printed, carried to the rail by Ines, spiked at the end.
  const printed = span(s, 0, 2)
  if (printed > 0) {
    const toRail = easeInOut(span(s, 3, 4.5))
    const toSpike = easeInOut(span(s, 86, 89))
    const tx = mix(mix(222, 300, toRail), 800, toSpike)
    const ty = mix(mix(PASS.bottom + 2, PASS.top - 40, toRail), PASS.top - 22, toSpike)
    const tall = 44 * printed
    ctx.fillStyle = chalk
    ctx.fillRect(X(tx - 12), Y(ty), 24 * fit.scale, tall * fit.scale)
    ctx.fillStyle = night
    for (let row = 0; row < 4 && (row + 1) * 9 < tall; row++)
      ctx.fillRect(X(tx - 7), Y(ty + 8 + row * 9), (row ? 10 : 14) * fit.scale, Math.max(1, 2 * fit.scale))
  }

  // Ines calls it; each station answers with a pulse.
  const call = span(s, 4.5, 8)
  const fadeCall = 1 - span(s, 9, 11)
  if (call > 0 && fadeCall > 0) {
    const from = place(PEOPLE.ines, s)
    ctx.strokeStyle = ember
    ctx.lineWidth = 1
    ctx.setLineDash([S(3), S(7)])
    ctx.globalAlpha = 0.8 * fadeCall
    for (const who of ["grill", "saute", "stove", "garnish", "commis"]) {
      const to = place(PEOPLE[who], s)
      ctx.beginPath()
      ctx.moveTo(X(from.x), Y(from.y))
      ctx.lineTo(X(mix(from.x, to.x, call)), Y(mix(from.y, to.y, call)))
      ctx.stroke()
    }
    ctx.setLineDash([])
    ctx.globalAlpha = 1
  }
  const pulse = (x: number, y: number, t: number) => {
    if (t <= 0 || t >= 1) return
    ctx.strokeStyle = ember
    ctx.lineWidth = 1.5
    ctx.globalAlpha = 1 - t
    ring(x, y, S(12 + 16 * t))
    ctx.stroke()
    ctx.globalAlpha = 1
  }

  // Food waiting at the stations.
  if (!done(PICKED_UP.lamb)) drawLamb(X(170), Y(120), S(1), 0, Math.floor(span(s, 20, 27) * 5))
  if (!done(PICKED_UP.hake)) {
    drawHake(X(372), Y(113), S(0.75), -0.3)
    drawHake(X(388), Y(127), S(0.75), -0.3)
  }
  if (!done(PICKED_UP.risotto)) drawRisotto(X(590), Y(120), S(0.9), false)

  // Plates on the pass, then away with the runner.
  const away = easeInOut(span(s, 86, 89.5))
  PLATES.forEach((plate, index) => {
    const down = span(s, PLATE_DOWN[index] - 0.6, PLATE_DOWN[index])
    if (down <= 0 || away >= 1) return
    const px = X(mix(plate.x, 500 + (index - 1.5) * 18, away))
    // They leave with the runner and fade before reaching the edge of the drawing.
    const py = Y(mix(PLATE_Y, 580, away))
    ctx.globalAlpha = down * (1 - span(s, 87.5, 89.5))
    ctx.fillStyle = night
    ctx.strokeStyle = chalk
    ctx.lineWidth = 1.5
    ring(px, py, S(25) * (0.75 + 0.25 * down))
    ctx.fill()
    ctx.stroke()
    if (done(FOOD_DOWN[index])) {
      const turn = plate.turn * (1 - easeInOut(span(s, CHECKED[index] - 1.2, CHECKED[index])))
      if (plate.dish === "lamb") drawLamb(px, py, S(0.9), turn, 5)
      else if (plate.dish === "hake") drawHake(px, py, S(1), turn)
      else drawRisotto(px, py, S(1), done(GARNISH_DOWN[index]))
      if (done(GARNISH_DOWN[index]) && plate.dish !== "risotto") {
        ctx.fillStyle = plate.dish === "lamb" ? chalk : ember
        for (const angle of [0.4, 1.9, 3.3, 4.8]) {
          ring(px + Math.cos(angle + turn) * S(17), py + Math.sin(angle + turn) * S(17), S(1.8))
          ctx.fill()
        }
      }
    }
    const checked = span(s, CHECKED[index], CHECKED[index] + 0.4)
    if (checked > 0 && away <= 0) {
      ctx.strokeStyle = ember
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(px - S(5), py + S(38))
      ctx.lineTo(px - S(1), py + S(42))
      ctx.lineTo(px + S(7), py + S(33) + S(9) * (1 - checked))
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  })

  // People, each with a faint trail while they move. Cooks carry what they're taking to the pass.
  for (const [who, keys] of Object.entries(PEOPLE)) {
    // The runner only comes into the drawing when he comes for the plates.
    const seen = who === "runner" ? span(s, 79.5, 81) * (1 - span(s, 88, 90)) : 1
    if (seen <= 0) continue
    const at = place(keys, s)
    const x = X(at.x)
    const y = Y(at.y)
    for (const [lag, alpha] of [
      [1.1, 0.07],
      [0.55, 0.16],
    ]) {
      const then = place(keys, Math.max(0, s - lag))
      if (Math.hypot(then.x - at.x, then.y - at.y) < 2) continue
      ctx.globalAlpha = alpha * seen
      ctx.fillStyle = chalk
      ring(X(then.x), Y(then.y), S(10))
      ctx.fill()
    }
    ctx.globalAlpha = seen
    if (who === "grill" && done(PICKED_UP.lamb) && !done(FOOD_DOWN[0])) drawLamb(x + S(18), y - S(6), S(0.7), 0, 5)
    if (who === "saute" && done(PICKED_UP.hake) && !done(FOOD_DOWN[2])) {
      drawHake(x + S(18), y - S(10), S(0.65), 0)
      if (!done(FOOD_DOWN[1])) drawHake(x + S(18), y + S(4), S(0.65), 0)
    }
    if (who === "stove" && done(PICKED_UP.risotto) && !done(FOOD_DOWN[3])) drawRisotto(x + S(18), y - S(4), S(0.6), false)
    if (who === "commis" && done(8.5) && !done(PLATE_DOWN[0])) {
      ctx.strokeStyle = chalk
      ctx.lineWidth = 1
      const left = PLATE_DOWN.filter((time) => !done(time)).length
      for (let index = 0; index < left; index++) {
        ring(x + S(20), y - S(4) - index * S(3), S(10))
        ctx.stroke()
      }
    }
    ctx.fillStyle = chalk
    ctx.strokeStyle = chalk
    ctx.lineWidth = 1.5
    ring(x, y, S(who === "runner" ? 9 : 10))
    if (who === "runner") ctx.stroke()
    else ctx.fill()
    ctx.globalAlpha = 1
    if (who !== "ines" && who !== "runner") pulse(x, y, span(s, 7.6, 9.2))
    if (who === "garnish") {
      pulse(x, y, span(s, 59, 60.5))
      pulse(x, y, span(s, 66.2, 67.7))
    }
  }

  function drawLamb(x: number, y: number, scale: number, turn: number, slices: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    ctx.fillStyle = ember
    if (slices === 0) {
      ctx.beginPath()
      ctx.roundRect(-16 * scale, -6 * scale, 32 * scale, 12 * scale, 5 * scale)
      ctx.fill()
    } else {
      for (let index = 0; index < 5; index++) {
        const cut = index < slices
        ctx.beginPath()
        ctx.roundRect(
          (-16 + index * 6.6) * scale + (cut ? index * 1.2 * scale : 0),
          (cut ? -7 + index * 1.4 : -6) * scale,
          5.2 * scale,
          12 * scale,
          2 * scale,
        )
        ctx.fill()
      }
    }
    ctx.restore()
  }

  function drawHake(x: number, y: number, scale: number, turn: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    ctx.fillStyle = chalk
    ctx.beginPath()
    ctx.ellipse(0, 0, 15 * scale, 7 * scale, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = ember
    ctx.beginPath()
    ctx.ellipse(0, -1.5 * scale, 11 * scale, 3.5 * scale, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  function drawRisotto(x: number, y: number, scale: number, parmesan: boolean) {
    const alpha = ctx.globalAlpha
    ctx.fillStyle = ember
    ctx.globalAlpha = alpha * 0.6
    ring(x, y, 14 * scale)
    ctx.fill()
    ctx.globalAlpha = alpha
    if (!parmesan) return
    ctx.fillStyle = chalk
    for (const [dx, dy] of [
      [-5, -3],
      [4, -5],
      [6, 4],
      [-3, 6],
      [0, 0],
    ]) {
      ctx.fillRect(x + dx * scale, y + dy * scale, 2.2 * scale, 2.2 * scale)
    }
  }
}
