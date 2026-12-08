import type { Project } from "./rewind-room-data"
import { SANS } from "./rewind-room-textures"

/**
 * The picture on the TV, painted on a canvas every frame: a blue screen, the
 * static of a channel search, and a short looping film for each tape, with
 * the on-screen display of an old VCR drawn in its own 5×7 pixel font.
 */

export type TapeMode = "idle" | "search" | "play" | "pause" | "rew" | "ff" | "eject" | "off"

export type ScreenState = {
  mode: TapeMode
  project: Project | null
  /** Seconds into the tape, for the counter. */
  position: number
}

// 5×7 glyphs, one string per row. ">" is play, "<" rewind, "|" pause, "^" eject.
const GLYPHS: Record<string, string> = {
  A: "01110 10001 10001 11111 10001 10001 10001",
  B: "11110 10001 10001 11110 10001 10001 11110",
  C: "01110 10001 10000 10000 10000 10001 01110",
  D: "11110 10001 10001 10001 10001 10001 11110",
  E: "11111 10000 10000 11110 10000 10000 11111",
  F: "11111 10000 10000 11110 10000 10000 10000",
  G: "01110 10001 10000 10111 10001 10001 01111",
  H: "10001 10001 10001 11111 10001 10001 10001",
  I: "01110 00100 00100 00100 00100 00100 01110",
  J: "00111 00010 00010 00010 00010 10010 01100",
  K: "10001 10010 10100 11000 10100 10010 10001",
  L: "10000 10000 10000 10000 10000 10000 11111",
  M: "10001 11011 10101 10101 10001 10001 10001",
  N: "10001 10001 11001 10101 10011 10001 10001",
  O: "01110 10001 10001 10001 10001 10001 01110",
  P: "11110 10001 10001 11110 10000 10000 10000",
  Q: "01110 10001 10001 10001 10101 10010 01101",
  R: "11110 10001 10001 11110 10100 10010 10001",
  S: "01111 10000 10000 01110 00001 00001 11110",
  T: "11111 00100 00100 00100 00100 00100 00100",
  U: "10001 10001 10001 10001 10001 10001 01110",
  V: "10001 10001 10001 10001 10001 01010 00100",
  W: "10001 10001 10001 10101 10101 10101 01010",
  X: "10001 10001 01010 00100 01010 10001 10001",
  Y: "10001 10001 01010 00100 00100 00100 00100",
  Z: "11111 00001 00010 00100 01000 10000 11111",
  "0": "01110 10001 10011 10101 11001 10001 01110",
  "1": "00100 01100 00100 00100 00100 00100 01110",
  "2": "01110 10001 00001 00010 00100 01000 11111",
  "3": "11111 00010 00100 00010 00001 10001 01110",
  "4": "00010 00110 01010 10010 11111 00010 00010",
  "5": "11111 10000 11110 00001 00001 10001 01110",
  "6": "00110 01000 10000 11110 10001 10001 01110",
  "7": "11111 00001 00010 00100 01000 01000 01000",
  "8": "01110 10001 10001 01110 10001 10001 01110",
  "9": "01110 10001 10001 01111 00001 00010 01100",
  ":": "00000 01100 01100 00000 01100 01100 00000",
  ".": "00000 00000 00000 00000 00000 01100 01100",
  "-": "00000 00000 00000 11111 00000 00000 00000",
  "/": "00001 00001 00010 00100 01000 10000 10000",
  "!": "00100 00100 00100 00100 00100 00000 00100",
  "?": "01110 10001 00001 00010 00100 00000 00100",
  "'": "00100 00100 01000 00000 00000 00000 00000",
  ",": "00000 00000 00000 00000 01100 00100 01000",
  "&": "01100 10010 10100 01000 10101 10010 01101",
  ">": "10000 11000 11100 11110 11100 11000 10000",
  "<": "00001 00011 00111 01111 00111 00011 00001",
  "|": "11011 11011 11011 11011 11011 11011 11011",
  "^": "00100 01110 11111 00000 11111 11111 00000",
  _: "00000 00000 00000 00000 00000 00000 11111",
}
const ROWS = Object.fromEntries(Object.entries(GLYPHS).map(([key, rows]) => [key, rows.split(" ")]))

/** Draws text in the VCR font. `size` is the width of one pixel of the font. */
export function pixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color = "#f4f4ff",
  align: "left" | "right" = "left",
) {
  const plain = text.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase()
  const advance = size * 6
  const cx = align === "right" ? x - plain.length * advance + size : x
  ctx.fillStyle = "rgba(0,0,0,0.45)"
  const draw = (offset: number) => {
    let px = cx
    for (const ch of plain) {
      const rows = ROWS[ch]
      if (rows)
        rows.forEach((row, r) => {
          for (let c = 0; c < 5; c++) if (row[c] === "1") ctx.fillRect(px + c * size + offset, y + r * size + offset, size, size)
        })
      px += advance
    }
  }
  draw(Math.max(1, size / 3))
  ctx.fillStyle = color
  draw(0)
}

function counter(seconds: number) {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`
}

/** One looping film per tape, drawn at the size of the screen. t is in seconds. */
const films: Record<Project["film"], (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, p: Project) => void> = {
  harbour(ctx, w, h, t, p) {
    const [bg, ink, accent] = p.palette
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    // The river: a wide band with drifting wave lines.
    ctx.fillStyle = "#14455b"
    ctx.beginPath()
    ctx.moveTo(0, h * 0.42)
    ctx.bezierCurveTo(w * 0.3, h * 0.3, w * 0.6, h * 0.62, w, h * 0.46)
    ctx.lineTo(w, h * 0.78)
    ctx.bezierCurveTo(w * 0.6, h * 0.92, w * 0.3, h * 0.6, 0, h * 0.74)
    ctx.fill()
    ctx.strokeStyle = "rgba(233,241,238,0.25)"
    ctx.lineWidth = 2
    for (let i = 0; i < 7; i++) {
      ctx.beginPath()
      for (let x = 0; x <= w; x += 12) {
        const y = h * (0.5 + i * 0.035) + Math.sin(x / 30 + t * 1.6 + i) * 3 + (x / w) * 10
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    // Two piers and the crossing between them.
    const a = { x: w * 0.18, y: h * 0.47 }
    const b = { x: w * 0.8, y: h * 0.74 }
    ctx.setLineDash([6, 8])
    ctx.strokeStyle = ink
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.quadraticCurveTo(w * 0.5, h * 0.48, b.x, b.y)
    ctx.stroke()
    ctx.setLineDash([])
    for (const pier of [a, b]) {
      ctx.fillStyle = ink
      ctx.beginPath()
      ctx.arc(pier.x, pier.y, 8, 0, Math.PI * 2)
      ctx.fill()
    }
    const k = (Math.sin(t * 0.5) + 1) / 2
    const bx = (1 - k) * (1 - k) * a.x + 2 * (1 - k) * k * (w * 0.5) + k * k * b.x
    const by = (1 - k) * (1 - k) * a.y + 2 * (1 - k) * k * (h * 0.48) + k * k * b.y
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.arc(bx, by, 11, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = accent
    ctx.globalAlpha = 0.35
    ctx.beginPath()
    ctx.arc(bx, by, 11 + ((t * 18) % 22), 0, Math.PI * 2)
    ctx.stroke()
    ctx.globalAlpha = 1
    ctx.fillStyle = ink
    ctx.font = `800 ${h * 0.1}px ${SANS}`
    ctx.fillText(p.title, w * 0.08, h * 0.24)
    const left = 252 - Math.floor(t % 252)
    ctx.font = `600 ${h * 0.05}px ${SANS}`
    ctx.fillStyle = accent
    ctx.fillText(`Next ferry ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`, w * 0.08, h * 0.32)
  },
  oven(ctx, w, h, t, p) {
    const [bg, ink, accent] = p.palette
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    const rise = 1 + Math.sin(t * 0.9) * 0.06
    // A round loaf with scored top, rising and settling.
    ctx.save()
    ctx.translate(w * 0.68, h * 0.62)
    ctx.scale(rise, 1 / rise + 0.04)
    ctx.fillStyle = "#c9803f"
    ctx.beginPath()
    ctx.ellipse(0, 0, w * 0.2, h * 0.2, 0, Math.PI, 0)
    ctx.lineTo(w * 0.2, h * 0.04)
    ctx.lineTo(-w * 0.2, h * 0.04)
    ctx.fill()
    ctx.strokeStyle = "#f3d9a8"
    ctx.lineWidth = 5
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath()
      ctx.moveTo(i * w * 0.07 - w * 0.03, -h * 0.13)
      ctx.lineTo(i * w * 0.07 + w * 0.03, -h * 0.05)
      ctx.stroke()
    }
    ctx.restore()
    // Steam.
    ctx.strokeStyle = "rgba(59,36,24,0.25)"
    ctx.lineWidth = 3
    for (let i = 0; i < 3; i++) {
      ctx.beginPath()
      for (let y = 0; y < h * 0.18; y += 6) {
        const x = w * (0.62 + i * 0.06) + Math.sin(y / 10 + t * 3 + i) * 5
        const yy = h * 0.36 - y - ((t * 20) % 12)
        if (y === 0) ctx.moveTo(x, yy)
        else ctx.lineTo(x, yy)
      }
      ctx.stroke()
    }
    ctx.fillStyle = ink
    ctx.font = `800 ${h * 0.1}px ${SANS}`
    ctx.fillText("Saltbox", w * 0.08, h * 0.3)
    ctx.fillText("Bakery", w * 0.08, h * 0.41)
    const left = 720 - Math.floor((t * 4) % 720)
    ctx.fillStyle = accent
    ctx.font = `700 ${h * 0.05}px ${SANS}`
    ctx.fillText(`Next tray in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`, w * 0.08, h * 0.52)
    ctx.fillStyle = ink
    ctx.font = `500 ${h * 0.042}px ${SANS}`
    ctx.fillText("Sourdough · 6 left", w * 0.08, h * 0.62)
    ctx.fillText("Rye · 2 left", w * 0.08, h * 0.69)
  },
  signal(ctx, w, h, t, p) {
    const [bg, ink, accent] = p.palette
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    // Three call waveforms, each drawing across the screen.
    for (let line = 0; line < 3; line++) {
      const y0 = h * (0.42 + line * 0.13)
      const reveal = ((t * 0.35 + line * 0.3) % 1.4) * w
      ctx.strokeStyle = line === 1 ? accent : ink
      ctx.globalAlpha = line === 1 ? 1 : 0.55
      ctx.lineWidth = 2
      ctx.beginPath()
      for (let x = 0; x < Math.min(w, reveal); x += 3) {
        const env = Math.sin((x / w) * Math.PI) * (0.4 + 0.6 * Math.abs(Math.sin(x / 37 + line)))
        const y = y0 + Math.sin(x / 4 + line * 2 + t * 6) * h * 0.045 * env * Math.sin(x / 13 + line)
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = ink
    ctx.font = `300 ${h * 0.11}px ${SANS}`
    ctx.fillText("Night Signals", w * 0.08, h * 0.24)
    ctx.font = `600 ${h * 0.04}px ${SANS}`
    ctx.fillStyle = accent
    ctx.fillText("CALLER 03 · 02:14 AM", w * 0.08, h * 0.31)
  },
  orbit(ctx, w, h, t, p) {
    const [bg, ink, accent] = p.palette
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    const cx = w * 0.62
    const cy = h * 0.56
    ctx.strokeStyle = "rgba(251,238,221,0.2)"
    ctx.lineWidth = 2
    const planets = [
      { r: w * 0.13, size: 14, speed: 0.9, color: "#e97b54" },
      { r: w * 0.22, size: 22, speed: 0.55, color: "#7ec4cf" },
      { r: w * 0.31, size: 17, speed: 0.35, color: "#c6a6ff" },
    ]
    for (const planet of planets) {
      ctx.beginPath()
      ctx.ellipse(cx, cy, planet.r, planet.r * 0.42, 0, 0, Math.PI * 2)
      ctx.stroke()
    }
    // Paper-cut sun: an offset shadow, then the disc.
    ctx.fillStyle = "rgba(0,0,0,0.3)"
    ctx.beginPath()
    ctx.arc(cx + 5, cy + 6, 34, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.arc(cx, cy, 34, 0, Math.PI * 2)
    ctx.fill()
    for (const planet of planets) {
      const a = t * planet.speed
      const x = cx + Math.cos(a) * planet.r
      const y = cy + Math.sin(a) * planet.r * 0.42
      ctx.fillStyle = "rgba(0,0,0,0.3)"
      ctx.beginPath()
      ctx.arc(x + 3, y + 4, planet.size, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = planet.color
      ctx.beginPath()
      ctx.arc(x, y, planet.size, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = ink
    ctx.font = `800 ${h * 0.1}px ${SANS}`
    ctx.fillText("Paper Orbit", w * 0.08, h * 0.24)
    ctx.font = `500 ${h * 0.045}px ${SANS}`
    ctx.fillText("Drag a planet to spin it", w * 0.08, h * 0.32)
  },
  vinyl(ctx, w, h, t, p) {
    const [bg, ink, accent] = p.palette
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    const cx = w * 0.66
    const cy = h * 0.58
    const r = h * 0.3
    ctx.fillStyle = "#141311"
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = "rgba(255,255,255,0.08)"
    for (let g = r - 6; g > r * 0.4; g -= 5) {
      ctx.beginPath()
      ctx.arc(cx, cy, g, 0, Math.PI * 2)
      ctx.stroke()
    }
    // A glint that turns with the record.
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(t * 3.5)
    ctx.fillStyle = "rgba(255,255,255,0.12)"
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.arc(0, 0, r, -0.2, 0.2)
    ctx.fill()
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = bg
    ctx.fillRect(-r * 0.18, -2, r * 0.36, 4)
    ctx.restore()
    // Level bars.
    for (let i = 0; i < 8; i++) {
      const level = (Math.sin(t * 7 + i * 1.3) + Math.sin(t * 3.1 + i)) * 0.25 + 0.55
      ctx.fillStyle = i % 3 === 0 ? accent : ink
      ctx.fillRect(w * 0.08 + i * 16, h * 0.86 - level * h * 0.32, 10, level * h * 0.32)
    }
    ctx.fillStyle = ink
    ctx.font = `800 ${h * 0.1}px ${SANS}`
    ctx.fillText("Low Tide", w * 0.08, h * 0.24)
    ctx.font = `500 ${h * 0.045}px ${SANS}`
    ctx.fillText("LT-014 · Out Friday", w * 0.08, h * 0.32)
  },
}

/**
 * Keeps the TV's canvas and paints it on demand. `paint` is cheap enough to
 * call every frame; it holds a scratch canvas for the film so the VHS damage
 * can slice and shift it.
 */
export function createScreen(width = 640, height = 480) {
  const el = document.createElement("canvas")
  el.width = width
  el.height = height
  const ctx = el.getContext("2d")!
  const film = document.createElement("canvas")
  film.width = width
  film.height = height
  const fctx = film.getContext("2d")!
  const noise = document.createElement("canvas")
  noise.width = width / 4
  noise.height = height / 4
  const nctx = noise.getContext("2d")!
  const noiseData = nctx.createImageData(noise.width, noise.height)
  let frozenAt = 0

  const staticNoise = (amount: number, tint = 0) => {
    const d = noiseData.data
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() * 255
      d[i] = v * (1 - tint * 0.4)
      d[i + 1] = v * (1 - tint * 0.3)
      d[i + 2] = v
      d[i + 3] = amount * 255
    }
    nctx.putImageData(noiseData, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(noise, 0, 0, width, height)
    ctx.imageSmoothingEnabled = true
  }

  const scanlines = () => {
    ctx.fillStyle = "rgba(0,0,0,0.16)"
    for (let y = 0; y < height; y += 3) ctx.fillRect(0, y, width, 1)
  }

  const osd = (state: ScreenState, now: number) => {
    const s = 4
    const blink = Math.floor(now * 2) % 2 === 0
    const label = {
      idle: "VIDEO 1",
      search: "AUTO SEARCH..",
      play: "PLAY >",
      pause: "PAUSE |",
      rew: "< < REW",
      ff: "FF > >",
      eject: "EJECT ^",
      off: "",
    }[state.mode]
    if (state.mode !== "pause" || blink) pixelText(ctx, label, 36, 34, s)
    pixelText(ctx, "SP", width - 36, 34, s, "#f4f4ff", "right")
    const ch = state.project ? `CH0${state.project.channel}` : "CH00"
    pixelText(ctx, ch, 36, height - 66, s)
    if (state.project && state.mode !== "search" && state.mode !== "eject")
      pixelText(ctx, counter(state.position), width - 36, height - 66, s, "#f4f4ff", "right")
    else pixelText(ctx, "--------", width - 36, height - 66, s, "#f4f4ff", "right")
  }

  /** Paints one frame. `now` is in seconds and drives the noise and the film. */
  const paint = (state: ScreenState, now: number) => {
    if (state.mode === "off") {
      ctx.fillStyle = "#0b0d10"
      ctx.fillRect(0, 0, width, height)
      return
    }
    if (state.mode === "idle" || !state.project) {
      ctx.fillStyle = "#2440c8"
      ctx.fillRect(0, 0, width, height)
      staticNoise(0.08)
      scanlines()
      osd({ ...state, mode: state.mode === "search" ? "search" : state.mode === "eject" ? "eject" : "idle" }, now)
      return
    }
    if (state.mode === "search" || state.mode === "eject") {
      ctx.fillStyle = "#111"
      ctx.fillRect(0, 0, width, height)
      staticNoise(0.9)
      scanlines()
      osd(state, now)
      return
    }
    // Film time: paused tapes hold their frame (with a shiver); rewind and fast-forward race.
    if (state.mode !== "pause") frozenAt = state.position
    films[state.project.film](fctx, width, height, frozenAt, state.project)
    const fast = state.mode === "rew" || state.mode === "ff"
    // VHS damage: shift thin bands sideways, harder while winding.
    const band = 6
    for (let y = 0; y < height; y += band) {
      const wave = Math.sin(y / 18 + now * 9) * (fast ? 10 : 1.2)
      const kick = Math.random() < (fast ? 0.12 : 0.01) ? (Math.random() - 0.5) * (fast ? 60 : 14) : 0
      const jitter = state.mode === "pause" ? (Math.random() - 0.5) * 3 : 0
      ctx.drawImage(film, 0, y, width, band, wave + kick + jitter, y, width, band)
    }
    // A tracking band rolling up the picture.
    const roll = (((fast ? now * 1.8 : now * 0.12) % 1.2) - 0.1) * height
    const tracking = ctx.createLinearGradient(0, height - roll - 30, 0, height - roll + 30)
    tracking.addColorStop(0, "rgba(255,255,255,0)")
    tracking.addColorStop(0.5, `rgba(255,255,255,${fast ? 0.35 : 0.08})`)
    tracking.addColorStop(1, "rgba(255,255,255,0)")
    ctx.fillStyle = tracking
    ctx.fillRect(0, height - roll - 30, width, 60)
    staticNoise(fast ? 0.35 : state.mode === "pause" ? 0.16 : 0.07)
    scanlines()
    osd(state, now)
  }

  return { canvas: el, paint }
}
