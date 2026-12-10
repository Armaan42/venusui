// The Pit Stop template: the page in both themes at two widths with axe, the docs page, then the
// story (scrubbing, the lines, the screen-reader list, the stop clock), the corner game in each
// outcome and by keyboard, the header links and reduced motion.
// Usage: BASE_URL=http://localhost:3211 node tests/site/pit-stop-check.mjs
import { chromium } from "playwright"
import fs from "node:fs"
import path from "node:path"

const BASE = process.env.BASE_URL ?? "http://localhost:3211"
const AXE = fs.readFileSync(path.join(import.meta.dirname, "../../node_modules/axe-core/axe.min.js"), "utf8")
const OUT = path.join(import.meta.dirname, "shots", "pit-stop")
fs.mkdirSync(OUT, { recursive: true })
let pass = 0
let fail = 0
const ok = (cond, label) => (cond ? pass++ : (fail++, console.log("FAIL", label)))

// The story is drawn with WebGL; headless Chromium renders it in software.
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] })
const open = async (url, opts = {}, init) => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, ...opts })
  const p = await ctx.newPage()
  if (init) await p.addInitScript(init)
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
const scrub = async (p, fraction, wait = 1800) => {
  await p.evaluate((f) => {
    const s = document.querySelector("[data-slot=scroll-story]")
    scrollTo(0, s.getBoundingClientRect().top + scrollY + (s.offsetHeight - innerHeight) * f)
  }, fraction)
  await p.waitForTimeout(wait)
}
const canvasHash = (p) =>
  p.evaluate(() => {
    const data = document.querySelector("[data-slot=scroll-story] canvas").toDataURL()
    let h = 0
    for (let i = 0; i < data.length; i += 7) h = (h * 31 + data.charCodeAt(i)) | 0
    return h
  })
const visibleBeat = (p) =>
  p.evaluate(() => {
    const shown = [...document.querySelectorAll("[data-story-beat]")].find((node) => Number(node.style.opacity) > 0.95)
    return shown ? shown.textContent.trim() : ""
  })
const beatRanges = (p) =>
  p.locator("[data-story-beat]").evaluateAll((nodes) => nodes.map((n) => [Number(n.dataset.from), Number(n.dataset.to)]))

/* ------------------------------------------------------------ the page */
for (const theme of ["light", "dark"])
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const tag = `pit-stop ${theme} ${width}`
    const { ctx, p, errors, status } = await open(`/view/pit-stop?theme=${theme}`, { viewport: { width, height } })
    ok(status === 200, `${tag} status ${status}`)
    ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${tag} overflow`)
    const v = await axe(p)
    ok(v.length === 0, `${tag} axe ${v.join(" ;; ").slice(0, 400)}`)
    for (const at of [0.42, 0.75]) {
      await scrub(p, at)
      const mid = await axe(p)
      ok(mid.length === 0, `${tag} axe at ${at} ${mid.join(" ;; ").slice(0, 400)}`)
      ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${tag} overflow at ${at}`)
      await p.screenshot({ path: path.join(OUT, `${theme}-${width}-${at}.png`) })
    }
    ok(errors.length === 0, `${tag} console ${errors.join(" | ").slice(0, 300)}`)
    await ctx.close()
  }

{
  const { ctx, p, status, errors } = await open("/templates/pit-stop")
  ok(status === 200 && (await p.locator("h1").first().innerText()).length > 0, "docs page")
  // Code-block comment colour is fixed site-wide in PR #107 (platform-fixes), which has its own check.
  const v = (await axe(p))
    .map((x) => x.replace(/(^color-contrast: |\s\|\s)\.line:nth-child\(\d+\) > span/g, "$1"))
    .filter((x) => x !== "color-contrast: ")
  ok(v.length === 0, `docs axe ${v.join(" ;; ").slice(0, 300)}`)
  ok(errors.length === 0, `docs console ${errors.join(" | ").slice(0, 300)}`)
  await ctx.close()
}

/* ------------------------------------------------------------- the stop */
{
  // Software WebGL is slow, so the eased scrub takes many seconds to settle here; with reduced motion
  // the story follows the scroll exactly, which is what these checks are about. Easing is checked below.
  const { ctx, p, errors } = await open("/view/pit-stop", { reducedMotion: "reduce" })
  ok((await p.locator("h1").innerText()) === "Seventeen people, four wheels, 2.3 seconds.", "stop h1")
  const list = p.locator("[data-slot=scroll-story] ol.sr-only li")
  ok((await list.count()) === 8, "stop: eight lines for screen readers")
  ok(/^Coming in\.\s+Lap 31\./.test(await list.first().innerText()), "stop: first line is the car coming in")
  ok(/^0\.00 seconds\.\s+It stops/.test(await list.nth(1).innerText()), "stop: lines have the second of the stop")
  ok(
    (await list.last().innerText()).startsWith("2.30. The car is back in the lane"),
    "stop: list ends with the car gone, the time said once",
  )
  ok(
    (await p
      .locator("[data-story-beat]")
      .first()
      .evaluate((n) => n.parentElement.getAttribute("aria-hidden"))) === "true",
    "stop: visible lines hidden from AT",
  )
  ok(
    await p
      .locator("[data-slot=scroll-story] canvas")
      .first()
      .evaluate((n) => n.closest("[aria-hidden=true]") !== null),
    "stop: the 3D scene is decoration",
  )
  ok(
    await p
      .locator("[data-slot=scroll-story] canvas")
      .first()
      .evaluate((n) => !!n.getContext("webgl2") || !!n.getContext("webgl")),
    "stop: the scene is WebGL",
  )
  ok((await visibleBeat(p)) === "", "stop: no line before scrolling")
  const clock = p.locator("[data-story-progress]")
  ok((await clock.innerText()) === "0.00", "stop: clock starts at 0.00")
  const start = await canvasHash(p)

  const ranges = await beatRanges(p)
  ok(
    ranges.every(([from, to], i) => to > from + 0.04 && (i === 0 || from >= ranges[i - 1][0])),
    `stop: every line has room (${ranges.map(([a, z]) => (z - a).toFixed(3)).join(" ")})`,
  )
  const seen = []
  const clocks = []
  const frames = []
  for (const [from, to] of ranges) {
    await scrub(p, (from + Math.min(to, 1)) / 2)
    seen.push(await visibleBeat(p))
    clocks.push(Number(await clock.innerText()))
    frames.push(await canvasHash(p))
  }
  ok(new Set(seen.filter(Boolean)).size === 8, `stop: all eight lines show in turn (${seen.map((s) => s.slice(0, 14)).join(" / ")})`)
  ok(seen[0].includes("Lap 31") && seen[2].includes("Four guns") && seen[6].endsWith("Green light."), "stop: lines in order")
  ok(
    clocks.every((c, i) => i === 0 || c >= clocks[i - 1]) && clocks[0] === 0 && clocks[5] > 1,
    `stop: clock runs forward (${clocks.join(", ")})`,
  )
  ok(new Set(frames).size === frames.length, "stop: the drawing is different at every line")
  ok(frames[0] !== start, "stop: the drawing changes with scroll")
  await scrub(p, ranges[6][0] + 0.004)
  const green = Number(await clock.innerText())
  ok(green > 2.05 && green < 2.16, `stop: green light at about 2.10 s (${green})`)
  await scrub(p, 1)
  ok((await clock.innerText()) === "2.30", "stop: clock ends at 2.30")
  // Slow motion: the stop takes up most of the story, though the car is moving for longer than it stands still.
  const stopped = ranges[7][0] - ranges[1][0]
  ok(stopped > 0.5, `stop: the 2.3 seconds stopped fill most of the scroll (${stopped.toFixed(2)})`)
  // Scrubbing back gives the same frame: the drawing is a function of the scroll position.
  await scrub(p, 0.45)
  const a = await canvasHash(p)
  await scrub(p, 0.9)
  await scrub(p, 0.45)
  ok((await canvasHash(p)) === a, "stop: scrubbing back draws the same frame")
  await scrub(p, 0)
  ok((await canvasHash(p)) === start, "stop: back at the top it's the start again")

  await p.getByRole("link", { name: "Take a corner" }).click()
  await p.waitForTimeout(600)
  const top = await p.locator("#take-a-corner").evaluate((n) => n.getBoundingClientRect().top)
  ok(top >= 50 && top <= 60, `stop: Take a corner lands below the header (${top})`)
  await p.getByRole("link", { name: "Join the crew" }).click()
  await p.waitForTimeout(600)
  ok(await p.locator("#join").evaluate((n) => n.getBoundingClientRect().top < innerHeight), "stop: Join the crew scrolls to the footer")
  ok((await p.locator('a[href^="mailto:"]').getAttribute("href")).endsWith(".example"), "stop: email is .example")
  ok(errors.length === 0, `stop console ${errors.join(" | ").slice(0, 300)}`)
  await ctx.close()
}

/* ------------------------------------------------------------ easing */
{
  const { ctx, p, errors } = await open("/view/pit-stop")
  const clock = p.locator("[data-story-progress]")
  await scrub(p, 0.6, 300)
  const early = Number(await clock.innerText())
  await p
    .waitForFunction(() => document.querySelector("[data-story-progress]").textContent === "1.18", null, { timeout: 60000 })
    .catch(() => {})
  const settled = await clock.innerText()
  ok(early < 1.18 && settled === "1.18", `easing: the stop eases to where you scrolled (${early} then ${settled})`)
  ok(errors.length === 0, `easing console ${errors.join(" | ").slice(0, 300)}`)
  await ctx.close()
}

/* -------------------------------------------------------- the corner game */
{
  // Math.random() at 0.5 puts the car's stop 1.6 s after Start; the new wheel is on 0.82 s after Gun off.
  const { ctx, p, errors } = await open("/view/pit-stop", {}, () => (Math.random = () => 0.5))
  await p.locator("#take-a-corner").scrollIntoViewIfNeeded()
  const button = p.locator("#take-a-corner button")
  const status = p.locator("#take-a-corner [role=status]")
  const STOP = 1.6
  const SEATED = 0.82
  /** Presses Start, then the button again after each delay in ms (from Start), timed inside the page. */
  const play = async (...presses) => {
    await p.evaluate((list) => {
      const el = document.querySelector("#take-a-corner button")
      el.click()
      for (const ms of list) setTimeout(() => el.click(), ms)
    }, presses)
    await p.waitForFunction(() => document.querySelector("#take-a-corner button").textContent === "Again", null, { timeout: 15000 })
    return status.innerText()
  }
  const ms = (s) => Math.round(s * 1000)
  ok((await button.innerText()) === "Start", "game: starts with Start")
  const empty = await p.locator("#take-a-corner canvas").evaluate((c) => c.toDataURL())
  ok(empty.length > 5000, "game: the empty box is drawn before Start")

  const quick = await play(ms(STOP + 0.25), ms(STOP + 0.25 + SEATED + 0.25))
  ok(/^Quick\. Your corner was done in 1\.4\d s, against 1\.55 s/.test(quick), `game: quick (${quick})`)
  ok(/on the nut 0\.2\d s after the car stopped, and 0\.2\d s after the new wheel went on/.test(quick), `game: reaction times (${quick})`)
  await p.waitForTimeout(1600)
  await p.locator("#take-a-corner").screenshot({ path: path.join(OUT, "game-quick.png") })
  ok((await p.locator("#take-a-corner canvas").evaluate((c) => c.toDataURL())) !== empty, "game: the corner is drawn after a go")
  const good = await play(ms(STOP + 0.4), ms(STOP + 0.4 + SEATED + 0.35))
  ok(/^Good\. 1\.7\d s for your corner/.test(good), `game: good (${good})`)
  const slow = await play(ms(STOP + 0.6), ms(STOP + 0.6 + SEATED + 0.6))
  ok(/^Slow\. 2\.\d\d s for your corner/.test(slow), `game: slow (${slow})`)
  const early = await play(ms(1))
  ok(early.startsWith("Too early. The car was still rolling"), `game: too early (${early})`)
  const soon = await play(ms(STOP + 0.25), ms(STOP + 0.25 + 0.4))
  ok(soon.startsWith("Too soon. The new wheel wasn’t on the hub yet"), `game: too soon (${soon})`)
  await p.locator("#take-a-corner").screenshot({ path: path.join(OUT, "game-too-soon.png") })
  const never = await play()
  ok(never.startsWith("The car sat there"), `game: never pressing (${never})`)
  const half = await play(ms(STOP + 0.25))
  ok(half.startsWith("The new wheel sat on the hub with no nut on it"), `game: wheel never done up (${half})`)

  // By keyboard and by ear: the status says when to press, and the one button keeps focus throughout.
  await button.focus()
  await p.keyboard.press("Space")
  ok((await button.innerText()) === "Gun off", "game: Space starts, the button becomes Gun off")
  ok((await status.innerText()).startsWith("The car is coming."), "game: announces the car")
  await p.waitForFunction(() => document.querySelector("#take-a-corner [role=status]").textContent === "Stopped. Gun off!", null, {
    timeout: 15000,
  })
  await p.keyboard.press("Enter")
  ok((await button.innerText()) === "Gun on", "game: Enter takes the nut off, the button becomes Gun on")
  await p.waitForFunction(() => document.querySelector("#take-a-corner [role=status]").textContent === "New wheel’s on. Gun on!", null, {
    timeout: 15000,
  })
  await p.keyboard.press("Enter")
  ok((await p.evaluate(() => document.activeElement?.textContent)) === "Again", "game: focus stays on the button")
  ok(/^(Quick|Good|Slow)\./.test(await status.innerText()), `game: keyboard go gives a time (${await status.innerText()})`)
  ok(errors.length === 0, `game console ${errors.join(" | ").slice(0, 300)}`)
  await ctx.close()
}

/* ------------------------------------------------- reduced motion, phones */
{
  const { ctx, p } = await open("/view/pit-stop", { reducedMotion: "reduce", viewport: { width: 390, height: 844 } })
  const ranges = await beatRanges(p)
  await scrub(p, (ranges[3][0] + ranges[3][1]) / 2, 150)
  ok((await visibleBeat(p)).includes("The old wheels come off"), "reduced motion: the story follows the scroll at once")
  ok(
    (await p
      .locator("[data-story-beat]")
      .nth(3)
      .evaluate((n) => n.style.translate)) === "",
    "reduced motion: lines don't slide",
  )
  await p.screenshot({ path: path.join(OUT, "stop-reduced-390.png") })
  await ctx.close()
}

await b.close()
console.log(`${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
