import { SERVICE_SECONDS, START_CLOCK, STORY_FROM, STORY_TO } from "@/registry/default/blocks/dinner-rush/components/dinner-rush-data"
import { easeInOut, fitScene, mix, span, type ScrollStoryFrame } from "@/registry/default/ui/scroll-story"

export const palette = {
  paper: "#f2ede4",
  ink: "#1f1c18",
  muted: "#6b655c",
  line: "#d6cdbd",
  accent: "#c2410c",
}

/**
 * The kitchen seen from above, in a 1000 × 600 drawing: the stations along the back wall, the hot
 * cupboard on the right and the pass at the front, with the dining room below it.
 */
const W = 1000
const H = 600
const COUNTER = { top: 80, bottom: 160 }
const STATIONS = [
  { name: "Grill", x: 170 },
  { name: "Sauté", x: 380 },
  { name: "Stove", x: 590 },
  { name: "Garnish", x: 800 },
]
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
    [90, 500, 660],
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

export function drawKitchen(ctx: CanvasRenderingContext2D, { progress, width, height, style }: ScrollStoryFrame) {
  const narrow = width < 1024
  const box = narrow
    ? { x: 12, y: 120, width: width - 24, height: Math.max(160, height - 410) }
    : { x: width * 0.36, y: 88, width: width * 0.64 - 48, height: height - 150 }
  const fit = fitScene(box, W, H)
  const k = Math.max(fit.scale, 0.55)
  const X = (x: number) => fit.x + x * fit.scale
  const Y = (y: number) => fit.y + y * fit.scale
  const S = (size: number) => size * k
  const font = (weight: number, size: number) => `${weight} ${size}px ${style.fontFamily}`
  const s = secondsAt(progress)
  const done = (at: number) => s >= at
  const { ink, muted, line, paper, accent } = palette

  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  ctx.textBaseline = "alphabetic"

  // Back counter, split into stations.
  ctx.lineWidth = 2
  ctx.strokeStyle = ink
  ctx.strokeRect(X(70), Y(COUNTER.top), (W - 140) * fit.scale, (COUNTER.bottom - COUNTER.top) * fit.scale)
  ctx.strokeStyle = line
  for (const split of [275, 485, 695]) {
    ctx.beginPath()
    ctx.moveTo(X(split), Y(COUNTER.top) + 1)
    ctx.lineTo(X(split), Y(COUNTER.bottom) - 1)
    ctx.stroke()
  }
  ctx.fillStyle = muted
  ctx.textAlign = "center"
  ctx.font = font(500, narrow ? 10 : 12)
  for (const station of STATIONS) ctx.fillText(station.name, X(station.x), Y(COUNTER.top) - S(10))

  // Hot cupboard, with the stack of plates going down as Theo takes four.
  ctx.strokeStyle = ink
  ctx.strokeRect(X(940), Y(260), 40 * fit.scale, 140 * fit.scale)
  ctx.fillStyle = muted
  ctx.save()
  ctx.translate(X(960), Y(250))
  ctx.textAlign = "center"
  ctx.fillText("Plates", 0, -S(2))
  ctx.restore()
  const taken = done(8.5) ? 4 : 0
  for (let index = 0; index < 8 - taken; index++) {
    ctx.strokeStyle = line
    ctx.beginPath()
    ctx.moveTo(X(946), Y(388 - index * 14))
    ctx.lineTo(X(974), Y(388 - index * 14))
    ctx.stroke()
  }

  // The pass, its lamps, the printer and the spike.
  ctx.strokeStyle = ink
  ctx.lineWidth = 2
  ctx.strokeRect(X(PASS.left), Y(PASS.top), (PASS.right - PASS.left) * fit.scale, (PASS.bottom - PASS.top) * fit.scale)
  // Warm light from the lamps over the pass.
  ctx.fillStyle = accent
  ctx.globalAlpha = 0.1
  for (const plate of PLATES) ctx.fillRect(X(plate.x - 42), Y(PASS.top) + 1, 84 * fit.scale, (PASS.bottom - PASS.top) * fit.scale - 2)
  ctx.globalAlpha = 1
  ctx.fillStyle = ink
  ctx.fillRect(X(206), Y(PASS.top + 2), 34 * fit.scale, 36 * fit.scale)
  ctx.strokeStyle = ink
  ctx.beginPath()
  ctx.moveTo(X(800), Y(PASS.bottom - 4))
  ctx.lineTo(X(800), Y(PASS.top - 30))
  ctx.stroke()
  ctx.fillStyle = muted
  ctx.textAlign = "left"
  ctx.fillText("Pass", X(PASS.left), Y(PASS.bottom) + S(20))

  // The ticket: printed, read by Ines, pinned to the rail, then spiked at the end.
  const printed = span(s, 0, 2)
  if (printed > 0) {
    let tx = 223
    let ty = PASS.bottom + 2
    const toRail = easeInOut(span(s, 3, 4.5))
    tx = mix(tx, 300, toRail)
    ty = mix(ty, PASS.top - 40, toRail)
    const toSpike = easeInOut(span(s, 86, 89))
    tx = mix(tx, 800, toSpike)
    ty = mix(ty, PASS.top - 22, toSpike)
    const tall = 46 * printed
    ctx.fillStyle = paper
    ctx.strokeStyle = accent
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.rect(X(tx - 13), Y(ty), 26 * fit.scale, tall * fit.scale)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = accent
    for (let row = 0; row < 4 && (row + 1) * 9 < tall; row++)
      ctx.fillRect(X(tx - 8), Y(ty + 8 + row * 9), (row === 0 ? 16 : 12) * fit.scale, 2.5 * k)
  }

  // Ines calls the ticket; each station answers.
  const call = span(s, 4.5, 8)
  const fadeCall = 1 - span(s, 9, 11)
  if (call > 0 && fadeCall > 0) {
    const from = place(PEOPLE.ines, s)
    ctx.strokeStyle = accent
    ctx.lineWidth = 1.5
    ctx.setLineDash([S(4), S(6)])
    ctx.globalAlpha = fadeCall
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
  const heard = Math.min(span(s, 7.5, 8.5), 1 - span(s, 12, 14))
  if (heard > 0) {
    ctx.globalAlpha = heard
    ctx.fillStyle = ink
    ctx.font = font(500, narrow ? 10 : 12)
    ctx.textAlign = "center"
    for (const who of ["grill", "saute", "stove", "garnish"]) {
      const at = place(PEOPLE[who], s)
      ctx.fillText("Heard", X(at.x), Y(at.y) + S(30))
    }
    const theo = place(PEOPLE.commis, s)
    ctx.fillText("Heard", X(theo.x), Y(theo.y) + S(30))
    ctx.globalAlpha = 1
  }

  // Food waiting at the stations until it's picked up.
  if (!done(PICKED_UP.lamb)) {
    const sliced = Math.floor(span(s, 20, 27) * 5)
    drawLamb(X(170), Y(120), S(1), 0, sliced)
  }
  ctx.strokeStyle = ink
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(X(380), Y(120), S(24), 0, Math.PI * 2)
  ctx.stroke()
  if (!done(PICKED_UP.hake)) {
    drawHake(X(372), Y(112), S(0.8), -0.3)
    drawHake(X(388), Y(128), S(0.8), -0.3)
  }
  ctx.beginPath()
  ctx.arc(X(590), Y(120), S(24), 0, Math.PI * 2)
  ctx.stroke()
  if (!done(PICKED_UP.risotto)) drawRisotto(X(590), Y(120), S(0.9), false)

  // Plates on the pass, then carried off by the runner.
  const away = easeInOut(span(s, 86, 89.5))
  PLATES.forEach((plate, index) => {
    const down = span(s, PLATE_DOWN[index] - 0.6, PLATE_DOWN[index])
    if (down <= 0 || away >= 1) return
    const px = X(mix(plate.x, 500 + (index - 1.5) * 18, away))
    const py = Y(mix(PLATE_Y, 640, away))
    const radius = S(26) * (0.7 + 0.3 * down)
    ctx.globalAlpha = down * (1 - span(s, 89, 89.5))
    ctx.fillStyle = paper
    ctx.strokeStyle = ink
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(px, py, radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    if (done(FOOD_DOWN[index])) {
      const turn = plate.turn * (1 - easeInOut(span(s, CHECKED[index] - 1.2, CHECKED[index])))
      if (plate.dish === "lamb") drawLamb(px, py, S(0.9), turn, 5)
      else if (plate.dish === "hake") drawHake(px, py, S(1), turn)
      else drawRisotto(px, py, S(1), done(GARNISH_DOWN[index]))
      if (done(GARNISH_DOWN[index]) && plate.dish !== "risotto") {
        ctx.fillStyle = plate.dish === "lamb" ? ink : accent
        for (const angle of [0.4, 1.9, 3.3, 4.8]) {
          ctx.beginPath()
          ctx.arc(px + Math.cos(angle + turn) * S(17), py + Math.sin(angle + turn) * S(17), S(2), 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }
    const checked = span(s, CHECKED[index], CHECKED[index] + 0.4)
    if (checked > 0 && away <= 0) {
      ctx.strokeStyle = accent
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.moveTo(px - S(6), py + S(38))
      ctx.lineTo(px - S(1), py + S(43))
      ctx.lineTo(px + S(8), py + S(33) + S(10) * (1 - checked))
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  })

  // People. Cooks carry what they're taking to the pass.
  const people = Object.entries(PEOPLE)
  for (const [who, keys] of people) {
    // The runner only comes into the drawing when he comes for the plates.
    const seen = who === "runner" ? span(s, 79.5, 81) * (1 - span(s, 89, 90)) : 1
    if (seen <= 0) continue
    ctx.globalAlpha = seen
    const at = place(keys, s)
    const x = X(at.x)
    const y = Y(at.y)
    if (who === "grill" && done(PICKED_UP.lamb) && !done(FOOD_DOWN[0])) drawLamb(x + S(18), y - S(6), S(0.7), 0, 5)
    if (who === "saute" && done(PICKED_UP.hake) && !done(FOOD_DOWN[2])) {
      drawHake(x + S(18), y - S(10), S(0.7), 0)
      if (!done(FOOD_DOWN[1])) drawHake(x + S(18), y + S(4), S(0.7), 0)
    }
    if (who === "stove" && done(PICKED_UP.risotto) && !done(FOOD_DOWN[3])) drawRisotto(x + S(18), y - S(4), S(0.6), false)
    if (who === "commis" && done(8.5) && !done(PLATE_DOWN[0])) {
      const left = PLATE_DOWN.filter((time) => !done(time)).length
      ctx.strokeStyle = ink
      ctx.lineWidth = 1.5
      for (let index = 0; index < left; index++) {
        ctx.beginPath()
        ctx.arc(x + S(20), y - S(4) - index * S(3), S(11), 0, Math.PI * 2)
        ctx.stroke()
      }
    }
    ctx.fillStyle = who === "runner" ? paper : ink
    ctx.strokeStyle = ink
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(x, y, S(11), 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.globalAlpha = 1
    if (who === "ines" || who === "commis") {
      ctx.fillStyle = muted
      ctx.font = font(500, narrow ? 10 : 12)
      // Ines's name to her right, Theo's to his left, away from the cupboard.
      ctx.textAlign = who === "ines" ? "left" : "right"
      ctx.fillText(who === "ines" ? "Ines" : "Theo", x + (who === "ines" ? S(18) : -S(18)), y + S(4))
    }
    if (who === "garnish") {
      const behind = Math.max(Math.min(span(s, 59, 59.5), 1 - span(s, 61, 61.5)), Math.min(span(s, 66, 66.5), 1 - span(s, 67.5, 68)))
      if (behind > 0) {
        ctx.globalAlpha = behind
        ctx.fillStyle = accent
        ctx.font = font(600, narrow ? 11 : 13)
        ctx.textAlign = "center"
        ctx.fillText("Behind", x, y - S(20))
        ctx.globalAlpha = 1
      }
    }
  }

  // The clock and the table.
  const clock = narrow ? { x: width - 16, y: 96 } : { x: X(W), y: Y(28) }
  ctx.fillStyle = ink
  ctx.textAlign = "right"
  ctx.font = font(600, narrow ? 20 : 28)
  ctx.fillText(clockAt(s), clock.x, clock.y)
  ctx.fillStyle = muted
  ctx.font = font(500, narrow ? 11 : 13)
  ctx.fillText("Table 12, four mains", clock.x, clock.y + (narrow ? 17 : 22))

  function drawLamb(x: number, y: number, scale: number, turn: number, slices: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    ctx.fillStyle = accent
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
    ctx.fillStyle = paper
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.ellipse(0, 0, 15 * scale, 7 * scale, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.ellipse(0, -1.5 * scale, 11 * scale, 3.5 * scale, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  function drawRisotto(x: number, y: number, scale: number, parmesan: boolean) {
    ctx.fillStyle = accent
    ctx.globalAlpha *= 0.55
    ctx.beginPath()
    ctx.arc(x, y, 14 * scale, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha /= 0.55
    if (!parmesan) return
    ctx.fillStyle = ink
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
