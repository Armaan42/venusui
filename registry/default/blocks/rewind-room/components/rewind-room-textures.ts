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
export function tvFrontCanvas() {
  const { el, ctx } = canvas(624, 496)
  const body = ctx.createLinearGradient(0, 0, 0, 496)
  body.addColorStop(0, "#2a2826")
  body.addColorStop(1, "#1b1a19")
  ctx.fillStyle = body
  ctx.fillRect(0, 0, 624, 496)
  // Recess around the screen (the tube itself is a separate curved surface in front).
  ctx.fillStyle = "#0b0b0c"
  ctx.beginPath()
  ctx.roundRect(52, 34, 520, 352, 30)
  ctx.fill()
  ctx.strokeStyle = "rgba(255,255,255,0.08)"
  ctx.lineWidth = 3
  ctx.stroke()
  // Lower panel.
  ctx.fillStyle = "#121212"
  ctx.fillRect(40, 404, 544, 74)
  ctx.fillStyle = "#050505"
  ctx.fillRect(150, 418, 230, 18)
  ctx.fillStyle = "#8b8a86"
  ctx.font = `600 11px ${SANS}`
  ctx.fillText("VIDEO", 150, 452)
  ctx.fillText("POWER", 56, 470)
  ctx.fillText("CH", 410, 452)
  ctx.fillText("VOL", 410, 470)
  ctx.fillStyle = "#2f2e2c"
  ctx.beginPath()
  ctx.arc(80, 436, 16, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = "#e0352b"
  ctx.beginPath()
  ctx.arc(120, 436, 3.5, 0, Math.PI * 2)
  ctx.fill()
  for (const [x, y] of [
    [440, 444],
    [470, 444],
    [440, 462],
    [470, 462],
  ]) {
    ctx.fillStyle = "#34332f"
    ctx.fillRect(x, y - 7, 22, 12)
  }
  // Speaker grille.
  ctx.fillStyle = "#0a0a0a"
  for (let y = 416; y < 474; y += 7) for (let x = 512; x < 572; x += 7) ctx.fillRect(x, y, 3, 3)
  ctx.fillStyle = "#6e6d69"
  ctx.font = `600 12px ${SANS}`
  ctx.fillText("CT-14", 290, 470)
  return el
}

/** A VCR front: brushed grey, a tape slot, a green clock blinking 12:00 like they always did. */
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
