// Scroll Story, the Night Bus block and the Dinner Rush template: every page in both themes at two
// widths with axe, then the story itself (scrubbing, the beats, the screen-reader list), plating the
// hake, the header links, the bus stop picker, the story in a box and reduced motion.
// Usage: BASE_URL=http://localhost:3211 node tests/site/dinner-rush-check.mjs
import { chromium } from "playwright"
import fs from "node:fs"
import path from "node:path"

const BASE = process.env.BASE_URL ?? "http://localhost:3211"
const AXE = fs.readFileSync(path.join(import.meta.dirname, "../../node_modules/axe-core/axe.min.js"), "utf8")
const OUT = path.join(import.meta.dirname, "shots", "dinner-rush")
fs.mkdirSync(OUT, { recursive: true })
let pass = 0
let fail = 0
const ok = (cond, label) => (cond ? pass++ : (fail++, console.log("FAIL", label)))

const b = await chromium.launch()
const open = async (url, opts = {}) => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, ...opts })
  const p = await ctx.newPage()
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  p.on("console", (m) => m.type() === "error" && !m.text().includes("favicon") && errors.push(m.text().slice(0, 200)))
  const res = await p.goto(`${BASE}${url}`, { waitUntil: "load", timeout: 60000 })
  await p.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {})
  await p.waitForTimeout(600)
  return { ctx, p, errors, status: res.status() }
}
const axe = async (p) => {
  await p.evaluate(AXE)
  return p.evaluate(async () =>
    (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] })).violations
      .filter((v) => ["serious", "critical"].includes(v.impact))
      .map(
        (v) =>
          `${v.id}: ${v.nodes
            .slice(0, 2)
            .map((n) => n.target.join(" "))
            .join(" | ")}`,
      ),
  )
}
/** Scrolls the page's story to a fraction of the way through and waits for the scene to settle. */
const scrub = async (p, fraction) => {
  await p.evaluate((f) => {
    const s = document.querySelector("[data-slot=scroll-story]")
    scrollTo(0, s.getBoundingClientRect().top + scrollY + (s.offsetHeight - innerHeight) * f)
  }, fraction)
  await p.waitForTimeout(1300)
}
const canvasHash = (p, selector = "[data-slot=scroll-story] canvas") =>
  p.evaluate((sel) => {
    const data = document.querySelector(sel).toDataURL()
    let h = 0
    for (let i = 0; i < data.length; i += 7) h = (h * 31 + data.charCodeAt(i)) | 0
    return h
  }, selector)
const visibleBeat = (p) =>
  p.evaluate(() => {
    const beats = [...document.querySelectorAll("[data-story-beat]")]
    const shown = beats.find((node) => Number(node.style.opacity) > 0.95)
    return shown ? shown.textContent.trim() : ""
  })

/* ----------------------------------------------------------- every page */
for (const url of ["/view/scroll-story", "/view/scroll-story/recipe-folds", "/view/scroll-story-01", "/view/dinner-rush"])
  for (const theme of ["light", "dark"])
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ]) {
      const tag = `${url} ${theme} ${width}`
      const { ctx, p, errors, status } = await open(`${url}?theme=${theme}`, { viewport: { width, height } })
      ok(status === 200, `${tag} status ${status}`)
      ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${tag} overflow`)
      const v = await axe(p)
      ok(v.length === 0, `${tag} axe ${v.join(" ;; ").slice(0, 400)}`)
      if (url.includes("dinner-rush") || url.endsWith("-01")) {
        await scrub(p, 0.5)
        const mid = await axe(p)
        ok(mid.length === 0, `${tag} axe mid-story ${mid.join(" ;; ").slice(0, 400)}`)
        ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${tag} overflow mid-story`)
        await p.screenshot({ path: path.join(OUT, `${url.split("/").pop()}-${theme}-${width}-mid.png`) })
      }
      ok(errors.length === 0, `${tag} console ${errors.join(" | ").slice(0, 300)}`)
      await ctx.close()
    }

for (const docs of ["/components/scroll-story", "/blocks/scroll-story-01", "/templates/dinner-rush"]) {
  const { ctx, p, status, errors } = await open(docs)
  ok(status === 200 && (await p.locator("h1").first().innerText()).length > 0, `${docs} docs page`)
  // Code-block comment colour is fixed site-wide in PR #107 (platform-fixes), which has its own check.
  const v = (await axe(p))
    .map((x) => x.replace(/(^color-contrast: |\s\|\s)\.line:nth-child\(\d+\) > span/g, "$1"))
    .filter((x) => x !== "color-contrast: ")
  ok(v.length === 0, `${docs} axe ${v.join(" ;; ").slice(0, 300)}`)
  ok(errors.length === 0, `${docs} console ${errors.join(" | ").slice(0, 300)}`)
  await ctx.close()
}

/* ------------------------------------------------------- dinner rush story */
{
  const { ctx, p, errors } = await open("/view/dinner-rush")
  ok((await p.locator("h1").innerText()) === "Six cooks, four plates, ninety seconds.", "rush h1")
  ok((await p.locator("[data-slot=scroll-story] ol.sr-only li").count()) === 7, "rush: seven moments for screen readers")
  ok((await p.locator("[data-slot=scroll-story] ol.sr-only li").first().innerText()).startsWith("20:14:00"), "rush: list has times")
  ok((await p.locator("[data-story-beat]").first().getAttribute("aria-hidden")) === null, "rush: beats sit in an aria-hidden box")
  ok(
    (await p
      .locator("[data-story-beat]")
      .first()
      .evaluate((n) => n.parentElement.getAttribute("aria-hidden"))) === "true",
    "rush: visible beats hidden from AT",
  )
  ok((await p.locator("canvas").getAttribute("aria-hidden")) === "true", "rush: canvas is decoration")
  ok((await visibleBeat(p)) === "", "rush: no beat before scrolling")
  ok((await p.locator("[data-story-progress]").innerText()) === "20:14:00", "rush: the corner clock starts at 20:14:00")
  ok(Number(await p.locator("[data-story-intro]").evaluate((n) => n.style.opacity || "1")) === 1, "rush: intro shown at the top")

  const start = await canvasHash(p)
  const seen = []
  // Three seconds into each of the seven moments: 0, 8, 20, 41, 58, 72 and 84 s of service.
  for (const f of [3, 11, 23, 44, 61, 75, 87].map((s) => 0.06 + (s / 90) * 0.88)) {
    await scrub(p, f)
    seen.push(await visibleBeat(p))
  }
  ok(Number(await p.locator("[data-story-intro]").evaluate((n) => n.style.opacity)) === 0, "rush: intro faded once scrolling")
  ok(new Set(seen.filter(Boolean)).size === 7, `rush: all seven beats show in turn (${seen.map((s) => s.slice(0, 8)).join(" / ")})`)
  ok(seen[0].startsWith("20:14:00") && seen[6].startsWith("20:15:24"), "rush: beats in order with their times")
  ok((await canvasHash(p)) !== start, "rush: the kitchen changes with scroll")
  await scrub(p, 1)
  ok((await p.locator("[data-story-progress]").innerText()) === "20:15:30", "rush: the corner clock ends at 20:15:30")
  // Scrubbing back gives the same frame as before: the scene is a function of the scroll position.
  await scrub(p, 0.3)
  const a = await canvasHash(p)
  await scrub(p, 0.8)
  await scrub(p, 0.3)
  ok((await canvasHash(p)) === a, "rush: scrubbing back draws the same frame")
  await scrub(p, 0)
  ok((await canvasHash(p)) === start, "rush: back at the top it's the start again")

  // Header links.
  await p.getByRole("link", { name: "Plate one" }).click()
  await p.waitForTimeout(600)
  const top = await p.locator("#plate-it").evaluate((n) => n.getBoundingClientRect().top)
  ok(top >= 50 && top <= 60, `rush: Plate one lands below the header (${top})`)
  await p.getByRole("link", { name: "Book a table" }).click()
  await p.waitForTimeout(600)
  ok(await p.locator("#book").evaluate((n) => n.getBoundingClientRect().top < innerHeight), "rush: Book a table scrolls to the footer")
  ok((await p.locator('a[href^="mailto:"]').getAttribute("href")).endsWith(".example"), "rush: email is .example")

  /* plating */
  const part = (name) => p.getByRole("group", { name: "Parts of the dish" }).getByRole("button", { name })
  const status = p.locator("#plate-it [role=status]")
  ok((await p.locator("#plate-it svg[role=img]").getAttribute("aria-label")) === "An empty plate", "plate: starts empty")
  await part("Herb oil").click()
  ok((await status.innerText()).startsWith("Not yet. The purée goes down first"), "plate: wrong part explains why")
  ok((await part("Herb oil").getAttribute("aria-pressed")) === "false", "plate: wrong part not placed")
  await p.waitForTimeout(350)
  ok(
    Number((await p.locator("#plate-it span[aria-hidden]").first().innerText()).replace(" s", "")) > 0,
    "plate: clock runs after the first pick",
  )
  await part("Pea purée").click()
  ok((await part("Pea purée").getAttribute("aria-pressed")) === "true", "plate: purée on")
  ok((await p.locator("#plate-it svg[role=img]").getAttribute("aria-label")).includes("splashes"), "plate: rim splashed after purée")
  await part("Pea purée").focus()
  await p.keyboard.press("Enter")
  ok((await status.innerText()).startsWith("Pea purée: on. 1 of 5"), "plate: picking a placed part again changes nothing")
  for (const name of ["Charred leeks", "Hake, skin up"]) await part(name).click()
  await part("Wipe the rim").click()
  ok((await status.innerText()).startsWith("Not yet. Herb oil"), "plate: wiping too early explains why")
  await part("Herb oil").focus()
  await p.keyboard.press("Space")
  await part("Wipe the rim").click()
  const result = await status.innerText()
  ok(/^Plated in \d+\.\d seconds, with two slips\. Sauté does it in about nine/.test(result), `plate: result (${result})`)
  ok((await p.locator("#plate-it svg[role=img]").getAttribute("aria-label")).endsWith("the rim is clean"), "plate: clean rim at the end")
  const frozen = await p.locator("#plate-it span[aria-hidden]").first().innerText()
  await p.waitForTimeout(400)
  ok((await p.locator("#plate-it span[aria-hidden]").first().innerText()) === frozen, "plate: clock stops when plated")
  await p.getByRole("button", { name: "Plate another" }).click()
  ok((await p.evaluate(() => document.activeElement?.textContent)) === "Herb oil", "plate: Plate another focuses the first part")
  ok((await p.locator('#plate-it [aria-pressed="true"]').count()) === 0 && (await status.innerText()) === "", "plate: reset")
  for (const name of ["Pea purée", "Charred leeks", "Hake, skin up", "Herb oil", "Wipe the rim"]) await part(name).click()
  ok((await status.innerText()).includes("without a slip") && (await status.innerText()).includes("keep up"), "plate: clean run")
  ok(errors.length === 0, `rush console ${errors.join(" | ").slice(0, 300)}`)
  await ctx.close()
}

/* ------------------------------------------------- reduced motion, phones */
{
  const { ctx, p } = await open("/view/dinner-rush", { reducedMotion: "reduce", viewport: { width: 390, height: 844 } })
  await p.evaluate(() => {
    const s = document.querySelector("[data-slot=scroll-story]")
    scrollTo(0, s.getBoundingClientRect().top + scrollY + (s.offsetHeight - innerHeight) * 0.35)
  })
  await p.waitForTimeout(150)
  ok((await visibleBeat(p)).startsWith("20:14:20"), "reduced motion: the story follows the scroll at once")
  ok(
    (await p
      .locator("[data-story-beat]")
      .nth(2)
      .evaluate((n) => n.style.translate)) === "",
    "reduced motion: beats don't slide",
  )
  ok(
    (await p
      .locator("#plate-it svg g")
      .first()
      .evaluate((n) => getComputedStyle(n).transitionProperty)) === "none",
    "reduced motion: plate layers don't animate",
  )
  await p.screenshot({ path: path.join(OUT, "rush-reduced-390.png") })
  await ctx.close()
}

/* -------------------------------------------------------- night bus block */
{
  const { ctx, p, errors } = await open("/view/scroll-story-01")
  ok((await p.locator("[data-slot=scroll-story] ol.sr-only li").count()) === 7, "bus: seven stops for screen readers")
  await p.keyboard.press("Tab")
  ok((await p.evaluate(() => document.activeElement?.textContent)) === "Skip the story", "bus: skip link first")
  const box = await p.evaluate(() => document.activeElement.getBoundingClientRect().top)
  ok(box >= 0, "bus: skip link visible on focus")
  await p.keyboard.press("Enter")
  await p.waitForTimeout(500)
  // The picker is the last thing on the page, so it scrolls into view rather than to the very top.
  ok(
    (await p.evaluate(() => document.activeElement?.id)) === "n7-stops" &&
      (await p.locator("#n7-stops").evaluate((n) => n.getBoundingClientRect().bottom <= innerHeight + 1)),
    "bus: skip lands on the stop picker",
  )
  await scrub(p, 0)
  const counter = p.locator("[data-story-progress]")
  ok((await counter.innerText()) === "0%", "bus: progress at 0%")
  await scrub(p, 0.5)
  const half = Number((await counter.innerText()).replace("%", ""))
  ok(half >= 48 && half <= 52, `bus: progress about half (${half})`)
  ok((await visibleBeat(p)).startsWith("St Anne's Hospital, 00:25"), `bus: beat at half way (${await visibleBeat(p)})`)
  await p.getByRole("button", { name: "Rookery Lane" }).click()
  ok((await p.getByRole("button", { name: "Rookery Lane" }).getAttribute("aria-pressed")) === "true", "bus: stop picked")
  ok((await p.locator("#n7-stops [role=status]").innerText()).startsWith("Rookery Lane: you'd be off at 00:37, 25 minutes"), "bus: answer")
  ok(errors.length === 0, `bus console ${errors.join(" | ").slice(0, 300)}`)
  await ctx.close()
}

/* ------------------------------------------------ story inside a scroll box */
{
  const { ctx, p, errors } = await open("/view/scroll-story")
  const box = p.getByLabel("Pour-over story, scrolls inside")
  const counter = p.locator("[data-story-progress]")
  ok((await counter.innerText()) === "0%", "box: starts at 0%")
  const before = await canvasHash(p)
  await box.focus()
  for (let i = 0; i < 6; i++) await p.keyboard.press("PageDown")
  await p.waitForTimeout(1400)
  ok(Number((await counter.innerText()).replace("%", "")) > 30, `box: keyboard scrolling moves the story (${await counter.innerText()})`)
  ok((await canvasHash(p)) !== before, "box: the scene redraws")
  ok((await p.evaluate(() => scrollY)) === 0, "box: the page itself doesn't scroll")
  await box.evaluate((n) => n.scrollTo(0, n.scrollHeight))
  await p.waitForTimeout(1400)
  ok((await counter.innerText()) === "100%", "box: 100% at the bottom")
  ok((await visibleBeat(p)).startsWith("3:00"), "box: last beat at the end")
  ok(errors.length === 0, `box console ${errors.join(" | ").slice(0, 300)}`)
  await ctx.close()
}

await b.close()
console.log(`${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
