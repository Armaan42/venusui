/**
 * Every surface in the room that needs a picture is painted on a canvas here,
 * so the template ships with no image files: the wood walls and floor, the
 * rug, a framed print, tape labels, the TV and VCR fronts, a postcard, a
 * record label, a telephone dial and book spines.
 */

/** A small seeded random, so the room looks the same on every visit. */
export function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function canvas(width: number, height: number) {
  const el = document.createElement("canvas")
  el.width = width
  el.height = height
  const ctx = el.getContext("2d")!
  return { el, ctx }
}

export const SANS = '"Inter", "Helvetica Neue", Helvetica, Arial, sans-serif'

function hsl(h: number, s: number, l: number, a = 1) {
  return `hsla(${h}, ${s}%, ${l}%, ${a})`
}

/** Vertical tongue-and-groove planks for the walls, with grain and the odd knot. */
export function planksCanvas() {
  const { el, ctx } = canvas(1024, 1024)
  const random = seeded(7)
  const plank = 128
  for (let i = 0; i < 1024 / plank; i++) {
    const x = i * plank
    const light = 21 + random() * 6
    const hue = 20 + random() * 6
    const base = ctx.createLinearGradient(x, 0, x + plank, 0)
    base.addColorStop(0, hsl(hue, 38, light - 3))
    base.addColorStop(0.5, hsl(hue, 40, light + 1))
    base.addColorStop(1, hsl(hue, 38, light - 2))
    ctx.fillStyle = base
    ctx.fillRect(x, 0, plank, 1024)
    // Grain: long wavering lines down the board.
    for (let g = 0; g < 46; g++) {
      const gx = x + 6 + random() * (plank - 12)
      const wobble = 1 + random() * 3
      const phase = random() * 6
      ctx.strokeStyle = random() > 0.5 ? hsl(hue, 45, light - 8, 0.35) : hsl(hue + 4, 40, light + 6, 0.18)
      ctx.lineWidth = 0.6 + random() * 1.6
      ctx.beginPath()
      for (let y = 0; y <= 1024; y += 16) {
        const px = gx + Math.sin(y / (60 + g * 3) + phase) * wobble
        if (y === 0) ctx.moveTo(px, y)
        else ctx.lineTo(px, y)
      }
      ctx.stroke()
    }
    if (random() > 0.55) {
      const kx = x + 25 + random() * (plank - 50)
      const ky = random() * 1024
      for (let r = 14; r > 2; r -= 3) {
        ctx.strokeStyle = hsl(hue, 45, light - 10, 0.4)
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.ellipse(kx, ky, r * 0.7, r * 1.8, 0, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
    // The groove: a dark slot with a faint lit edge on its right.
    ctx.fillStyle = "rgba(10, 5, 2, 0.85)"
    ctx.fillRect(x, 0, 4, 1024)
    ctx.fillStyle = hsl(hue, 40, light + 10, 0.35)
    ctx.fillRect(x + 4, 0, 1.5, 1024)
  }
  return el
}

/** Dark floorboards running across the room. */
export function floorCanvas() {
  const { el, ctx } = canvas(1024, 1024)
  const random = seeded(19)
  const board = 96
  for (let row = 0; row < 1024 / board; row++) {
    let x = -random() * 300
    while (x < 1024) {
      const length = 260 + random() * 360
      const light = 12 + random() * 5
      ctx.fillStyle = hsl(22, 34, light)
      ctx.fillRect(x, row * board, length, board)
      for (let g = 0; g < 14; g++) {
        ctx.strokeStyle = hsl(22, 40, light - 5, 0.4)
        ctx.lineWidth = 1
        const gy = row * board + 6 + random() * (board - 12)
        ctx.beginPath()
        ctx.moveTo(x, gy)
        ctx.bezierCurveTo(x + length * 0.3, gy + random() * 6 - 3, x + length * 0.7, gy + random() * 6 - 3, x + length, gy)
        ctx.stroke()
      }
      ctx.fillStyle = "rgba(0,0,0,0.75)"
      ctx.fillRect(x + length - 2, row * board, 2, board)
      x += length
    }
    ctx.fillStyle = "rgba(0,0,0,0.8)"
    ctx.fillRect(0, row * board, 1024, 3)
  }
  return el
}

/** A worn wool rug: madder-red field, indigo border, ochre stepped diamonds. */
export function rugCanvas() {
  const { el, ctx } = canvas(1024, 640)
  const random = seeded(41)
  const W = 1024
  const H = 640
  ctx.fillStyle = "#5c1c1a"
  ctx.fillRect(0, 0, W, H)
  const frame = (inset: number, color: string, width: number) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.strokeRect(inset, inset, W - inset * 2, H - inset * 2)
  }
  ctx.fillStyle = "#1d2338"
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = "#5c1c1a"
  ctx.fillRect(70, 70, W - 140, H - 140)
  frame(20, "#b2833a", 4)
  frame(58, "#b2833a", 3)
  // Border motif: small ochre steps along the indigo band.
  ctx.fillStyle = "#a8763a"
  for (let x = 40; x < W - 40; x += 36) {
    ctx.fillRect(x, 34, 14, 14)
    ctx.fillRect(x, H - 48, 14, 14)
  }
  for (let y = 76; y < H - 76; y += 36) {
    ctx.fillRect(34, y, 14, 14)
    ctx.fillRect(W - 48, y, 14, 14)
  }
  // Three stepped medallions down the middle.
  const diamond = (cx: number, cy: number, r: number) => {
    const rings = ["#b2833a", "#1d2338", "#c9b48a", "#7a2420", "#1d2338"]
    rings.forEach((color, i) => {
      const s = r - i * (r / rings.length)
      ctx.fillStyle = color
      ctx.beginPath()
      for (let k = 0; k < 4; k++) {
        const steps = 5
        for (let j = 0; j < steps; j++) {
          const t = j / steps
          const ax = [cx, cx + s, cx, cx - s][k]
          const ay = [cy - s * 0.62, cy, cy + s * 0.62, cy][k]
          const bx = [cx + s, cx, cx - s, cx][k]
          const by = [cy, cy + s * 0.62, cy, cy - s * 0.62][k]
          const px = ax + (bx - ax) * t
          const py = ay + (by - ay) * t
          ctx.lineTo(px, py)
          ctx.lineTo(px + (bx - ax) / steps, py)
        }
      }
      ctx.closePath()
      ctx.fill()
    })
  }
  diamond(W * 0.27, H / 2, 150)
  diamond(W * 0.5, H / 2, 120)
  diamond(W * 0.73, H / 2, 150)
  // Wear: pale speckle and a few darker patches where feet go.
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = random() > 0.5 ? "rgba(255,235,200,0.05)" : "rgba(0,0,0,0.08)"
    ctx.fillRect(random() * W, random() * H, 2, 2)
  }
  const worn = ctx.createRadialGradient(W * 0.45, H * 0.6, 20, W * 0.45, H * 0.6, 340)
  worn.addColorStop(0, "rgba(210,170,130,0.14)")
  worn.addColorStop(1, "rgba(210,170,130,0)")
  ctx.fillStyle = worn
  ctx.fillRect(0, 0, W, H)
  return el
}

/** The first poster: three shapes and a lot of orange, on off-white paper. */
export function printCanvas() {
  const { el, ctx } = canvas(420, 520)
  ctx.fillStyle = "#e9dfcb"
  ctx.fillRect(0, 0, 420, 520)
  ctx.fillStyle = "#e0662b"
  ctx.beginPath()
  ctx.arc(210, 210, 120, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = "#1f2a4a"
  ctx.beginPath()
  ctx.arc(210, 330, 120, Math.PI, 0)
  ctx.fill()
  ctx.fillStyle = "#161412"
  ctx.fillRect(282, 96, 44, 44)
  ctx.globalCompositeOperation = "multiply"
  ctx.fillStyle = "rgba(224,102,43,0.65)"
  ctx.beginPath()
  ctx.arc(210, 210, 120, 0, Math.PI)
  ctx.fill()
  ctx.globalCompositeOperation = "source-over"
  ctx.fillStyle = "#3b3530"
  ctx.font = `500 15px ${SANS}`
  ctx.fillText("Three shapes, orange", 46, 470)
  ctx.fillText("4/30", 340, 470)
  // Paper tooth.
  const random = seeded(3)
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = `rgba(80,60,40,${random() * 0.06})`
    ctx.fillRect(random() * 420, random() * 520, 1, 1)
  }
  return el
}

/** A tape's spine: black shell, a white sticker with a handwritten title and its number. */
export function tapeSpineCanvas(title: string, channel: number, hand: string, accent: string) {
  const { el, ctx } = canvas(512, 72)
  ctx.fillStyle = "#151417"
  ctx.fillRect(0, 0, 512, 72)
  ctx.fillStyle = "#f1ece0"
  ctx.fillRect(34, 10, 444, 52)
  ctx.fillStyle = accent
  ctx.fillRect(34, 10, 10, 52)
  ctx.fillStyle = "#26211c"
  ctx.font = `600 38px ${hand}`
  ctx.textBaseline = "middle"
  ctx.fillText(title, 58, 38, 360)
  ctx.font = `600 22px ${SANS}`
  ctx.textAlign = "right"
  ctx.fillText(`0${channel}`, 468, 38)
  return el
}

/** The front of the TV: dark plastic with a recess for the tube, speaker grille and buttons below. */
/** The TV's front panel, in pixels on its 624×496 texture. The scene lays a button over each part. */
export const TV_FRONT = { width: 624, height: 496 }
export type TvPart = "power" | "slot" | "stop" | "rew" | "play" | "ff" | "eject" | "chup" | "chdown"
export const TV_PARTS: Record<TvPart, [x: number, y: number, w: number, h: number]> = {
  power: [56, 424, 44, 44],
  slot: [140, 398, 250, 32],
  stop: [140, 440, 46, 28],
  rew: [191, 440, 46, 28],
  play: [242, 440, 46, 28],
  ff: [293, 440, 46, 28],
  eject: [344, 440, 46, 28],
  chup: [410, 400, 56, 28],
  chdown: [410, 436, 56, 28],
}

export function tvFrontCanvas() {
  const { el, ctx } = canvas(TV_FRONT.width, TV_FRONT.height)
  const body = ctx.createLinearGradient(0, 0, 0, 496)
  body.addColorStop(0, "#2a2826")
  body.addColorStop(1, "#1b1a19")
  ctx.fillStyle = body
  ctx.fillRect(0, 0, 624, 496)
  // Recess around the screen (the tube itself is a separate curved surface in front).
  ctx.fillStyle = "#0b0b0c"
  ctx.beginPath()
  ctx.roundRect(52, 30, 520, 356, 30)
  ctx.fill()
  ctx.strokeStyle = "rgba(255,255,255,0.08)"
  ctx.lineWidth = 3
  ctx.stroke()
  // Lower panel.
  ctx.fillStyle = "#151514"
  ctx.beginPath()
  ctx.roundRect(36, 390, 552, 94, 8)
  ctx.fill()
  const key = (x: number, y: number, w: number, h: number, color = "#33322f") => {
    ctx.fillStyle = "#070707"
    ctx.beginPath()
    ctx.roundRect(x - 1, y + 1, w + 2, h + 2, 5)
    ctx.fill()
    const face = ctx.createLinearGradient(0, y, 0, y + h)
    face.addColorStop(0, color)
    face.addColorStop(1, "#1f1e1c")
    ctx.fillStyle = face
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, 4)
    ctx.fill()
  }
  const label = (text: string, x: number, y: number, align: CanvasTextAlign = "center") => {
    ctx.fillStyle = "#9a9893"
    ctx.font = `600 9px ${SANS}`
    ctx.textAlign = align
    ctx.fillText(text, x, y)
    ctx.textAlign = "left"
  }
  const glyph = (x: number, y: number, draw: (cx: number, cy: number) => void) => {
    ctx.fillStyle = "#d8d5cd"
    ctx.beginPath()
    draw(x, y)
    ctx.fill()
  }
  const tri = (cx: number, cy: number, dir: 1 | -1, size = 5) => {
    ctx.moveTo(cx - size * dir, cy - size)
    ctx.lineTo(cx + size * dir, cy)
    ctx.lineTo(cx - size * dir, cy + size)
    ctx.closePath()
  }
  // Power: a round button with its light.
  const [px, py, pw] = TV_PARTS.power
  ctx.fillStyle = "#070707"
  ctx.beginPath()
  ctx.arc(px + pw / 2, py + pw / 2, pw / 2, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = "#34332f"
  ctx.beginPath()
  ctx.arc(px + pw / 2, py + pw / 2, pw / 2 - 4, 0, Math.PI * 2)
  ctx.fill()
  label("POWER", px + pw / 2, 418)
  ctx.fillStyle = "#e0352b"
  ctx.beginPath()
  ctx.arc(116, 410, 3.5, 0, Math.PI * 2)
  ctx.fill()
  // The tape door.
  const [sx, sy, sw, sh] = TV_PARTS.slot
  ctx.fillStyle = "#050505"
  ctx.beginPath()
  ctx.roundRect(sx, sy, sw, sh, 4)
  ctx.fill()
  ctx.fillStyle = "#1d1c1a"
  ctx.fillRect(sx + 8, sy + 6, sw - 16, sh - 12)
  ctx.fillStyle = "#56544f"
  ctx.font = `700 10px ${SANS}`
  ctx.textAlign = "center"
  ctx.fillText("VIDEO CASSETTE", sx + sw / 2, sy + sh / 2 + 4)
  ctx.textAlign = "left"
  // Transport keys, each with its symbol and name.
  const transport: [Exclude<TvPart, "power" | "slot" | "chup" | "chdown">, string, (cx: number, cy: number) => void][] = [
    ["stop", "STOP", (cx, cy) => ctx.rect(cx - 4.5, cy - 4.5, 9, 9)],
    [
      "rew",
      "REW",
      (cx, cy) => {
        tri(cx - 3, cy, -1, 4.5)
        tri(cx + 5, cy, -1, 4.5)
      },
    ],
    ["play", "PLAY", (cx, cy) => tri(cx + 1, cy, 1, 5.5)],
    [
      "ff",
      "FF",
      (cx, cy) => {
        tri(cx - 5, cy, 1, 4.5)
        tri(cx + 3, cy, 1, 4.5)
      },
    ],
    [
      "eject",
      "EJECT",
      (cx, cy) => {
        ctx.moveTo(cx - 6, cy + 1)
        ctx.lineTo(cx, cy - 6)
        ctx.lineTo(cx + 6, cy + 1)
        ctx.closePath()
        ctx.rect(cx - 6, cy + 3, 12, 3)
      },
    ],
  ]
  for (const [part, name, draw] of transport) {
    const [x, y, w, h] = TV_PARTS[part]
    key(x, y, w, h)
    glyph(x + w / 2, y + h / 2, draw)
    label(name, x + w / 2, 480)
  }
  // Channel up and down.
  for (const part of ["chup", "chdown"] as const) {
    const [x, y, w, h] = TV_PARTS[part]
    key(x, y, w, h)
    ctx.fillStyle = "#d8d5cd"
    ctx.font = `700 10px ${SANS}`
    ctx.fillText("CH", x + 10, y + h / 2 + 4)
    const cx = x + w - 15
    const cy = y + h / 2
    ctx.beginPath()
    if (part === "chup") {
      ctx.moveTo(cx - 5, cy + 3)
      ctx.lineTo(cx, cy - 4)
      ctx.lineTo(cx + 5, cy + 3)
    } else {
      ctx.moveTo(cx - 5, cy - 3)
      ctx.lineTo(cx, cy + 4)
      ctx.lineTo(cx + 5, cy - 3)
    }
    ctx.closePath()
    ctx.fill()
  }
  // Speaker grille and the model name.
  ctx.fillStyle = "#0a0a0a"
  for (let y = 404; y < 474; y += 7) for (let x = 490; x < 574; x += 7) ctx.fillRect(x, y, 3, 3)
  ctx.fillStyle = "#6e6d69"
  ctx.font = `600 12px ${SANS}`
  ctx.textAlign = "center"
  ctx.fillText("CT-14 · TV/VIDEO", 312, 21)
  ctx.textAlign = "left"
  return el
}

export function vcrCanvas() {
  const { el, ctx } = canvas(512, 112)
  const face = ctx.createLinearGradient(0, 0, 0, 112)
  face.addColorStop(0, "#3a3937")
  face.addColorStop(1, "#262524")
  ctx.fillStyle = face
  ctx.fillRect(0, 0, 512, 112)
  for (let y = 0; y < 112; y += 2) {
    ctx.fillStyle = `rgba(255,255,255,${y % 4 ? 0.015 : 0.03})`
    ctx.fillRect(0, y, 512, 1)
  }
  ctx.fillStyle = "#0b0b0b"
  ctx.fillRect(40, 30, 210, 30)
  ctx.fillStyle = "#101a12"
  ctx.fillRect(300, 26, 120, 40)
  ctx.fillStyle = "#59f28a"
  ctx.font = `600 26px ${SANS}`
  ctx.fillText("12:00", 318, 56)
  ctx.fillStyle = "#1b1a19"
  for (let i = 0; i < 5; i++) ctx.fillRect(40 + i * 44, 76, 34, 14)
  ctx.fillStyle = "#c33a2c"
  ctx.fillRect(40 + 4 * 44, 76, 34, 14)
  return el
}

/** A postcard of the northern lights over a dark fjord. */
export function postcardCanvas() {
  const { el, ctx } = canvas(384, 256)
  const sky = ctx.createLinearGradient(0, 0, 0, 256)
  sky.addColorStop(0, "#08142b")
  sky.addColorStop(1, "#173a4a")
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 384, 256)
  const random = seeded(23)
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.3 + random() * 0.6})`
    ctx.fillRect(random() * 384, random() * 140, 1.5, 1.5)
  }
  // Aurora: soft green curtains.
  for (let band = 0; band < 3; band++) {
    ctx.beginPath()
    for (let x = 0; x <= 384; x += 8) {
      const y = 70 + band * 22 + Math.sin(x / 50 + band) * 18
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.lineWidth = 26 - band * 6
    ctx.strokeStyle = `rgba(${band === 2 ? "180,120,255" : "90,240,170"},${0.35 - band * 0.08})`
    ctx.filter = "blur(6px)"
    ctx.stroke()
    ctx.filter = "none"
  }
  ctx.fillStyle = "#0a1016"
  ctx.beginPath()
  ctx.moveTo(0, 256)
  ctx.lineTo(0, 190)
  ctx.lineTo(70, 150)
  ctx.lineTo(120, 176)
  ctx.lineTo(200, 128)
  ctx.lineTo(280, 182)
  ctx.lineTo(330, 160)
  ctx.lineTo(384, 186)
  ctx.lineTo(384, 256)
  ctx.fill()
  ctx.fillStyle = "#dfe8ee"
  ctx.beginPath()
  ctx.moveTo(200, 128)
  ctx.lineTo(220, 141)
  ctx.lineTo(206, 140)
  ctx.lineTo(190, 135)
  ctx.fill()
  ctx.strokeStyle = "#efe7d6"
  ctx.lineWidth = 12
  ctx.strokeRect(0, 0, 384, 256)
  ctx.fillStyle = "#efe7d6"
  ctx.font = `700 22px ${SANS}`
  ctx.fillText("TROMSØ", 22, 236)
  return el
}

/** A record's centre label. */
export function recordLabelCanvas() {
  const { el, ctx } = canvas(256, 256)
  ctx.fillStyle = "#111"
  ctx.fillRect(0, 0, 256, 256)
  for (let r = 126; r > 60; r -= 3) {
    ctx.strokeStyle = r % 2 ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.02)"
    ctx.beginPath()
    ctx.arc(128, 128, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = "#e2483d"
  ctx.beginPath()
  ctx.arc(128, 128, 48, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = "#f3e8d8"
  ctx.font = `700 13px ${SANS}`
  ctx.textAlign = "center"
  ctx.fillText("SIDE B", 128, 112)
  ctx.fillStyle = "#111"
  ctx.beginPath()
  ctx.arc(128, 128, 4, 0, Math.PI * 2)
  ctx.fill()
  return el
}

/** A rotary dial: cream face, ten finger holes, the numbers under them. */
export function dialCanvas() {
  const { el, ctx } = canvas(256, 256)
  ctx.fillStyle = "#b8452d"
  ctx.fillRect(0, 0, 256, 256)
  ctx.fillStyle = "#efe6d4"
  ctx.beginPath()
  ctx.arc(128, 128, 118, 0, Math.PI * 2)
  ctx.fill()
  ctx.font = `700 18px ${SANS}`
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 3 - i * ((Math.PI * 1.6) / 9)
    const x = 128 + Math.cos(a) * 86
    const y = 128 - Math.sin(a) * 86
    ctx.fillStyle = "#2a2522"
    ctx.beginPath()
    ctx.arc(x, y, 19, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = "#efe6d4"
    ctx.fillText(String((i + 1) % 10), x, y)
  }
  ctx.fillStyle = "#f6efe2"
  ctx.beginPath()
  ctx.arc(128, 128, 40, 0, Math.PI * 2)
  ctx.fill()
  return el
}

/** A cloth book spine with a pale band near the top. */
export function spineCanvas(color: string, band: string, random: () => number) {
  const { el, ctx } = canvas(64, 256)
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 64, 256)
  const sheen = ctx.createLinearGradient(0, 0, 64, 0)
  sheen.addColorStop(0, "rgba(0,0,0,0.35)")
  sheen.addColorStop(0.45, "rgba(255,255,255,0.08)")
  sheen.addColorStop(1, "rgba(0,0,0,0.4)")
  ctx.fillStyle = sheen
  ctx.fillRect(0, 0, 64, 256)
  ctx.fillStyle = band
  const y = 24 + random() * 30
  ctx.fillRect(0, y, 64, 6 + random() * 10)
  ctx.fillRect(14, 120 + random() * 60, 36, 4)
  return el
}

/** A soft warm pool of light, added on top of the wall behind the lamp. */
export function glowCanvas(color: string) {
  const { el, ctx } = canvas(256, 256)
  const glow = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  glow.addColorStop(0, color)
  glow.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 256, 256)
  return el
}

/** Pothos leaf: a heart shape with a midrib, for the trailing plant. */
export function leafCanvas() {
  const { el, ctx } = canvas(128, 128)
  ctx.fillStyle = "#3f7a3a"
  ctx.beginPath()
  ctx.moveTo(64, 120)
  ctx.bezierCurveTo(8, 90, 0, 30, 40, 14)
  ctx.bezierCurveTo(54, 8, 62, 20, 64, 28)
  ctx.bezierCurveTo(66, 20, 74, 8, 88, 14)
  ctx.bezierCurveTo(128, 30, 120, 90, 64, 120)
  ctx.fill()
  ctx.strokeStyle = "rgba(220,240,170,0.35)"
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(64, 28)
  ctx.quadraticCurveTo(60, 80, 64, 118)
  ctx.stroke()
  ctx.fillStyle = "rgba(230,240,160,0.18)"
  ctx.beginPath()
  ctx.ellipse(46, 56, 10, 22, -0.4, 0, Math.PI * 2)
  ctx.fill()
  return el
}

/** The photo in the camera's polaroid: the river at dusk, boats going home. */
export function harbourPhotoCanvas() {
  const { el, ctx } = canvas(480, 480)
  const sky = ctx.createLinearGradient(0, 0, 0, 300)
  sky.addColorStop(0, "#2b3a5c")
  sky.addColorStop(0.55, "#c9725a")
  sky.addColorStop(1, "#f0b273")
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 480, 300)
  // The sun, low and soft.
  const sun = ctx.createRadialGradient(330, 270, 4, 330, 270, 120)
  sun.addColorStop(0, "rgba(255,230,180,0.95)")
  sun.addColorStop(0.15, "rgba(255,200,140,0.6)")
  sun.addColorStop(1, "rgba(255,180,120,0)")
  ctx.fillStyle = sun
  ctx.fillRect(0, 120, 480, 180)
  // The far bank: a hill of houses.
  ctx.fillStyle = "#3a2a36"
  ctx.beginPath()
  ctx.moveTo(0, 290)
  const random = seeded(41)
  for (let x = 0; x <= 480; x += 16) ctx.lineTo(x, 262 + Math.sin(x / 70) * 14 - random() * 12)
  ctx.lineTo(480, 300)
  ctx.lineTo(0, 300)
  ctx.fill()
  ctx.fillStyle = "rgba(255,214,150,0.85)"
  for (let i = 0; i < 34; i++) ctx.fillRect(random() * 470, 262 + random() * 30, 2, 2)
  // Water, with the sun's road on it.
  const water = ctx.createLinearGradient(0, 300, 0, 480)
  water.addColorStop(0, "#9a5a52")
  water.addColorStop(1, "#1c2236")
  ctx.fillStyle = water
  ctx.fillRect(0, 300, 480, 180)
  for (let y = 304; y < 480; y += 6) {
    const w = 30 + (y - 300) * 0.5
    ctx.fillStyle = `rgba(255,214,160,${0.5 - (y - 300) / 420})`
    ctx.fillRect(330 - w / 2 + Math.sin(y) * 8, y, w, 2)
  }
  // Two boats heading home.
  const boat = (x: number, y: number, s: number) => {
    ctx.fillStyle = "#14141c"
    ctx.beginPath()
    ctx.moveTo(x - 40 * s, y)
    ctx.lineTo(x + 44 * s, y)
    ctx.lineTo(x + 32 * s, y + 12 * s)
    ctx.lineTo(x - 34 * s, y + 12 * s)
    ctx.fill()
    ctx.fillRect(x - 16 * s, y - 16 * s, 30 * s, 16 * s)
    ctx.fillRect(x - 2 * s, y - 30 * s, 3 * s, 14 * s)
  }
  boat(150, 360, 1.2)
  boat(390, 322, 0.6)
  // Film grain and a warm cast.
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = `rgba(${random() > 0.5 ? "255,240,220" : "20,10,0"},${random() * 0.08})`
    ctx.fillRect(random() * 480, random() * 480, 1.5, 1.5)
  }
  ctx.fillStyle = "rgba(255,170,90,0.08)"
  ctx.fillRect(0, 0, 480, 480)
  return el
}
