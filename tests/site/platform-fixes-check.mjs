// Regression checks for the platform bug hunt of 2026-12-09:
// 1. SaaS Landing doesn't scroll sideways at tablet widths (header at 768px, features glow at 820px).
// 2. The destructive (red) button and badge meet AA in light and dark.
// 3. Code comments in light code blocks meet AA.
// 4. Interaction Shelf logs no three.js shadow-map warning.
// Usage: BASE_URL=http://localhost:3211 node tests/site/platform-fixes-check.mjs
import { chromium } from "playwright"
import fs from "node:fs"
import path from "node:path"

const BASE = process.env.BASE_URL ?? "http://localhost:3211"
const AXE = fs.readFileSync(path.join(import.meta.dirname, "../../node_modules/axe-core/axe.min.js"), "utf8")
let pass = 0
let fail = 0
const ok = (cond, label) => (cond ? pass++ : (fail++, console.log("FAIL", label)))
const b = await chromium.launch()
const open = async (url, { width = 1440, mode = "light", browser = b } = {}) => {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width < 500 })
  await ctx.addInitScript((m) => window === window.top && localStorage.setItem("theme", m), mode)
  const p = await ctx.newPage()
  const logs = []
  p.on("pageerror", (e) => logs.push(`error ${e.message}`))
  p.on("console", (m) => ["error", "warning"].includes(m.type()) && logs.push(`${m.type()} ${m.text().slice(0, 200)}`))
  await p.goto(`${BASE}${url}`, { waitUntil: "load", timeout: 60000 })
  await p.waitForTimeout(1200)
  return { ctx, p, logs }
}
// WCAG contrast of an element's text against a solid background colour, both as computed rgb().
const contrastOf = (p, selector) =>
  p.evaluate((selector) => {
    const el = document.querySelector(selector)
    if (!el) return -1
    // Paint a colour on a canvas to read it as sRGB, whatever CSS colour syntax it uses.
    const rgb = (css) => {
      const c = document.createElement("canvas")
      c.width = c.height = 1
      const x = c.getContext("2d", { willReadFrequently: true })
      x.fillStyle = "#000"
      x.fillRect(0, 0, 1, 1)
      x.fillStyle = css
      x.fillRect(0, 0, 1, 1)
      return [...x.getImageData(0, 0, 1, 1).data]
    }
    const lum = ([r, g, b]) =>
      [r, g, b]
        .map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
        .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0)
    // The button's background is translucent: blend it over the page behind it.
    const page = rgb(getComputedStyle(document.body).backgroundColor)
    const bgRaw = getComputedStyle(el).backgroundColor
    const c = document.createElement("canvas")
    c.width = c.height = 1
    const x = c.getContext("2d", { willReadFrequently: true })
    x.fillStyle = `rgb(${page[0]},${page[1]},${page[2]})`
    x.fillRect(0, 0, 1, 1)
    x.fillStyle = bgRaw
    x.fillRect(0, 0, 1, 1)
    const bg = [...x.getImageData(0, 0, 1, 1).data]
    const fg = rgb(getComputedStyle(el).color)
    const [l1, l2] = [lum(fg), lum(bg)].sort((a, b) => b - a)
    return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100
  }, selector)
const axeContrast = async (p) => {
  await p.evaluate(AXE)
  return p.evaluate(async () =>
    (await axe.run(document, { iframes: false, runOnly: ["color-contrast"] })).violations.flatMap((v) =>
      v.nodes.map((n) => n.target.join(" ")),
    ),
  )
}

// --- 1. SaaS Landing at tablet (and other) widths
for (const width of [390, 768, 800, 820, 900, 1024, 1280]) {
  const { ctx, p, logs } = await open("/view/saas-landing", { width })
  const h = await p.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < h; y += 700) await p.evaluate((y) => scrollTo(0, y), y)
  await p.waitForTimeout(500)
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  ok(overflow <= 0, `saas-landing ${width}: sideways scroll ${overflow}px`)
  // The header's pieces stay on screen and don't overlap.
  const boxes = await p.evaluate(() =>
    [...document.querySelectorAll("header > div > *")]
      .filter((e) => e.checkVisibility())
      .map((e) => {
        const r = e.getBoundingClientRect()
        return { left: Math.round(r.left), right: Math.round(r.right), tag: e.tagName }
      }),
  )
  ok(
    boxes.every((x) => x.right <= width && x.left >= 0),
    `saas-landing ${width}: header fits (${JSON.stringify(boxes)})`,
  )
  ok(
    boxes.every((x, i) => i === 0 || x.left >= boxes[i - 1].right),
    `saas-landing ${width}: header items don't overlap (${JSON.stringify(boxes)})`,
  )
  ok(logs.filter((l) => l.startsWith("error")).length === 0, `saas-landing ${width}: errors ${logs}`)
  await ctx.close()
}

// --- 2. The destructive button and badge
for (const mode of ["light", "dark"]) {
  for (const width of [1440, 390]) {
    const { ctx, p } = await open("/themes", { width, mode })
    await p
      .getByRole("button", { name: "Delete" })
      .first()
      .evaluate((el) => el.setAttribute("data-probe", ""))
    const ratio = await contrastOf(p, "[data-probe]")
    ok(ratio >= 4.5, `/themes ${mode}-${width}: Delete button contrast ${ratio}`)
    const v = await axeContrast(p)
    ok(v.length === 0, `/themes ${mode}-${width}: axe contrast ${v.slice(0, 3)}`)
    await ctx.close()
  }
}

// --- 3. Code comments in light and dark code blocks
for (const mode of ["light", "dark"]) {
  for (const url of [
    "/docs/theming",
    "/components/marquee-3d",
    "/components/film-strip",
    "/blocks/contact-01",
    "/templates/saas-landing",
  ]) {
    const { ctx, p } = await open(url, { mode })
    const v = await axeContrast(p)
    ok(v.length === 0, `${url} ${mode}: axe contrast ${v.slice(0, 3)}`)
    if (mode === "light") {
      const grey = await p.evaluate(() =>
        [...document.querySelectorAll(".shiki span")].some((s) => getComputedStyle(s).color === "rgb(110, 119, 129)"),
      )
      ok(!grey, `${url}: the old comment grey #6e7781 is still used`)
    }
    await ctx.close()
  }
}

// --- 4. Interaction Shelf: no shadow-map warning (needs WebGL, so software rendering)
{
  const soft = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] })
  const { ctx, p, logs } = await open("/view/interaction-shelf", { browser: soft })
  await p.waitForTimeout(6000)
  ok(!logs.some((l) => /PCFSoftShadowMap|shadow/i.test(l)), `interaction-shelf shadow warning: ${logs.filter((l) => /shadow/i.test(l))}`)
  ok(logs.filter((l) => l.startsWith("error")).length === 0, `interaction-shelf errors ${logs.filter((l) => l.startsWith("error"))}`)
  await ctx.close()
  await soft.close()
}

await b.close()
console.log(`${pass}/${pass + fail} passed`)
process.exit(fail ? 1 : 0)
