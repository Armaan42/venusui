// Scroll Story, the Night Bus block and the Changeover template: every page in both themes at two
// widths with axe, then the race (scrubbing, the lines, the screen-reader list, the race clock), the
// changeover game in each outcome, the header links, the bus stop picker, the story in a box and
// reduced motion.
// Usage: BASE_URL=http://localhost:3211 node tests/site/changeover-check.mjs
import { chromium } from "playwright"
import fs from "node:fs"
import path from "node:path"

const BASE = process.env.BASE_URL ?? "http://localhost:3211"
const AXE = fs.readFileSync(path.join(import.meta.dirname, "../../node_modules/axe-core/axe.min.js"), "utf8")
const OUT = path.join(import.meta.dirname, "shots", "changeover")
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
const scrub = async (p, fraction, wait = 1300) => {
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

/* ----------------------------------------------------------- every page */
for (const url of ["/view/scroll-story", "/view/scroll-story/recipe-folds", "/view/scroll-story-01", "/view/changeover"])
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
      if (url.includes("changeover") || url.endsWith("-01")) {
        await scrub(p, 0.5)
        const mid = await axe(p)
        ok(mid.length === 0, `${tag} axe mid-story ${mid.join(" ;; ").slice(0, 400)}`)
        ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${tag} overflow mid-story`)
        await p.screenshot({ path: path.join(OUT, `${url.split("/").pop()}-${theme}-${width}-mid.png`) })
      }
      ok(errors.length === 0, `${tag} console ${errors.join(" | ").slice(0, 300)}`)
      await ctx.close()
    }

for (const docs of ["/components/scroll-story", "/blocks/scroll-story-01", "/templates/changeover"]) {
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

/* ------------------------------------------------------------- the race */
{
  const { ctx, p, errors } = await open("/view/changeover")
  ok((await p.locator("h1").innerText()) === "Four runners, one baton, forty-six seconds.", "race h1")
  const list = p.locator("[data-slot=scroll-story] ol.sr-only li")
  ok((await list.count()) === 7, "race: seven lines for screen readers")
  ok((await list.first().innerText()).startsWith("0.00 seconds."), "race: list has race times")
  ok((await list.last().innerText()).includes("45.94. The baton never stopped."), "race: list ends at the finish")
  ok(
    (await p
      .locator("[data-story-beat]")
      .first()
      .evaluate((n) => n.parentElement.getAttribute("aria-hidden"))) === "true",
    "race: visible lines hidden from AT",
  )
  ok((await p.locator("[data-slot=scroll-story] canvas").getAttribute("aria-hidden")) === "true", "race: canvas is decoration")
  ok((await visibleBeat(p)) === "", "race: no line before scrolling")
  const clock = p.locator("[data-story-progress]")
  ok((await clock.innerText()) === "0.00", "race: clock starts at 0.00")
  const start = await canvasHash(p)

  // Each line, in the middle of its stretch of the story, in order.
  const ranges = await p
    .locator("[data-story-beat]")
    .evaluateAll((nodes) => nodes.map((n) => [Number(n.dataset.from), Number(n.dataset.to)]))
  ok(
    ranges.every(([from, to], i) => to > from + 0.04 && (i === 0 || from >= ranges[i - 1][0])),
    `race: every line has room (${ranges.map(([a, b]) => (b - a).toFixed(3)).join(" ")})`,
  )
  const seen = []
  const clocks = []
  for (const [from, to] of ranges) {
    await scrub(p, (from + Math.min(to, 1)) / 2)
    seen.push(await visibleBeat(p))
    clocks.push(Number(await clock.innerText()))
  }
  ok(new Set(seen.filter(Boolean)).size === 7, `race: all seven lines show in turn (${seen.map((s) => s.slice(0, 14)).join(" / ")})`)
  ok(seen[0].includes("The gun") && seen[3].includes("Hand!") && seen[6].includes("45.94"), "race: lines in order")
  ok(
    clocks.every((c, i) => i === 0 || c > clocks[i - 1]),
    `race: clock runs forward (${clocks.join(", ")})`,
  )
  ok((await canvasHash(p)) !== start, "race: the drawing changes with scroll")
  await scrub(p, ranges[3][0] + 0.004)
  const handClock = Number(await clock.innerText())
  ok(handClock > 11.5 && handClock < 13, `race: first hand-over at about 12 s (${handClock})`)
  await scrub(p, 1)
  ok((await clock.innerText()) === "45.94", "race: clock ends at 45.94")
  // Slow motion: the same scroll covers less race time around a changeover than on the straight.
  const timeAt = async (f) => (await scrub(p, f, 1500), Number(await clock.innerText()))
  const hand = ranges[3][0]
  const slow = (await timeAt(hand + 0.02)) - (await timeAt(hand - 0.02))
  const fast = (await timeAt(ranges[4][0] - 0.06)) - (await timeAt(ranges[4][0] - 0.1))
  ok(slow < fast / 2, `race: slow motion at the changeover (${slow.toFixed(2)} s vs ${fast.toFixed(2)} s)`)
  // Scrubbing back gives the same frame: the drawing is a function of the scroll position.
  await scrub(p, 0.3)
  const a = await canvasHash(p)
  await scrub(p, 0.8)
  await scrub(p, 0.3)
  ok((await canvasHash(p)) === a, "race: scrubbing back draws the same frame")
  await scrub(p, 0)
  ok((await canvasHash(p)) === start, "race: back at the top it's the start again")

  await p.getByRole("link", { name: "Take it" }).click()
  await p.waitForTimeout(600)
  const top = await p.locator("#take-it").evaluate((n) => n.getBoundingClientRect().top)
  ok(top >= 50 && top <= 60, `race: Take it lands below the header (${top})`)
  await p.getByRole("link", { name: "Join the club" }).click()
  await p.waitForTimeout(600)
  ok(await p.locator("#join").evaluate((n) => n.getBoundingClientRect().top < innerHeight), "race: Join the club scrolls to the footer")
  ok((await p.locator('a[href^="mailto:"]').getAttribute("href")).endsWith(".example"), "race: email is .example")
  ok(errors.length === 0, `race console ${errors.join(" | ").slice(0, 300)}`)
  await ctx.close()
}

/* -------------------------------------------------------- the changeover game */
{
  const { ctx, p, errors } = await open("/view/changeover")
  await p.locator("#take-it").scrollIntoViewIfNeeded()
  const button = p.locator("#take-it button")
  const status = p.locator("#take-it [role=status]")
  /** Presses Start, then Go after `goAfter` ms (or never), timed inside the page. */
  const play = async (goAfter) => {
    await p.evaluate((ms) => {
      const el = document.querySelector("#take-it button")
      el.click()
      if (ms !== null) setTimeout(() => el.click(), ms)
    }, goAfter)
    await p.waitForFunction(() => document.querySelector("#take-it button").textContent === "Run it again", null, { timeout: 15000 })
    return status.innerText()
  }
  ok((await button.innerText()) === "Start", "game: starts with Start")
  const mark = (-12 + 40) / 9.2
  const clean = await play(Math.round(mark * 1000))
  ok(/^Clean\. The pass came 1\d\.\d m into the zone/.test(clean), `game: on time is clean (${clean})`)
  await p.screenshot({ path: path.join(OUT, "game-clean.png") })
  const early = await play(Math.round((mark - 0.45) * 1000))
  ok(early.startsWith("Too early.") && early.includes("disqualification"), `game: far too early is a disqualification (${early})`)
  const late = await play(Math.round((mark + 0.29) * 1000))
  ok(late.startsWith("A touch late"), `game: late (${late})`)
  const never = await play(null)
  ok(never.startsWith("You didn't go."), `game: never going (${never})`)

  // By keyboard: the one button keeps focus from Start to Run it again.
  await button.focus()
  await p.keyboard.press("Space")
  ok((await button.innerText()) === "Go", "game: Space starts, the button becomes Go")
  ok((await status.innerText()).startsWith("Maya is coming."), "game: announces the start")
  await p.waitForTimeout(Math.round(mark * 1000) - 60)
  await p.keyboard.press("Enter")
  await p.waitForFunction(() => document.querySelector("#take-it button").textContent === "Run it again", null, { timeout: 15000 })
  ok((await p.evaluate(() => document.activeElement?.textContent)) === "Run it again", "game: focus stays on the button")
  ok(/^(Clean|A touch)/.test(await status.innerText()), `game: keyboard run gives a result (${await status.innerText()})`)
  ok(errors.length === 0, `game console ${errors.join(" | ").slice(0, 300)}`)
  await ctx.close()
}

/* ------------------------------------------------- reduced motion, phones */
{
  const { ctx, p } = await open("/view/changeover", { reducedMotion: "reduce", viewport: { width: 390, height: 844 } })
  const ranges = await p
    .locator("[data-story-beat]")
    .evaluateAll((nodes) => nodes.map((n) => [Number(n.dataset.from), Number(n.dataset.to)]))
  await scrub(p, (ranges[2][0] + ranges[2][1]) / 2, 150)
  ok((await visibleBeat(p)).includes("Maya crosses the tape"), "reduced motion: the story follows the scroll at once")
  ok(
    (await p
      .locator("[data-story-beat]")
      .nth(2)
      .evaluate((n) => n.style.translate)) === "",
    "reduced motion: lines don't slide",
  )
  await p.screenshot({ path: path.join(OUT, "race-reduced-390.png") })
  await ctx.close()
}

/* -------------------------------------------------------- night bus block */
{
  const { ctx, p, errors } = await open("/view/scroll-story-01")
  ok((await p.locator("[data-slot=scroll-story] ol.sr-only li").count()) === 7, "bus: seven stops for screen readers")
  await p.keyboard.press("Tab")
  ok((await p.evaluate(() => document.activeElement?.textContent)) === "Skip the story", "bus: skip link first")
  ok((await p.evaluate(() => document.activeElement.getBoundingClientRect().top)) >= 0, "bus: skip link visible on focus")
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
  ok((await visibleBeat(p)).startsWith("St Anne's Hospital, 00:25"), `bus: line at half way (${await visibleBeat(p)})`)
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
  ok((await visibleBeat(p)).startsWith("3:00"), "box: last line at the end")
  ok(errors.length === 0, `box console ${errors.join(" | ").slice(0, 300)}`)
  await ctx.close()
}

await b.close()
console.log(`${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
