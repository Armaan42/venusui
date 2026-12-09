// Batch 7 (Bar Chart, Activity Heatmap, Diff Viewer, Image Cropper, Inline Edit, Emoji Reactions, Voice Recorder,
// Stopwatch, Kaleidoscope, Domino Run, Zipper Pouch, Padlock, Rain on Glass, Film Projector, Barometer): every page
// in both themes and two widths, then each component's keyboard, pointer and screen-reader behaviour.
// Usage: BASE_URL=http://localhost:3211 node tests/site/batch7-check.mjs   (PAGES=0 skips the page sweep, ONLY=a,b limits it)
import { chromium } from "playwright"
import fs from "node:fs"
import path from "node:path"

const BASE = process.env.BASE_URL ?? "http://localhost:3211"
const AXE = fs.readFileSync(path.join(import.meta.dirname, "../../node_modules/axe-core/axe.min.js"), "utf8")
const OUT = path.join(import.meta.dirname, "shots", "batch7")
fs.mkdirSync(OUT, { recursive: true })
let pass = 0
let fail = 0
const ok = (cond, label) => (cond ? pass++ : (fail++, console.log("FAIL", label)))
const only = process.env.ONLY?.split(",")
const run = (name) => !only || only.includes(name)

const COMPONENTS = {
  "bar-chart": "support-tickets",
  "activity-heatmap": "habit-tracker",
  "diff-viewer": "config-review",
  "image-cropper": "profile-photo",
  "inline-edit": "project-settings",
  "emoji-reactions": "team-update",
  "voice-recorder": "support-message",
  stopwatch: "interval-training",
  kaleidoscope: "flower-shop",
  "domino-run": "referral",
  "zipper-pouch": "gift-card",
  padlock: "private-folder",
  "rain-on-glass": "cafe-hero",
  "film-projector": "travel-memories",
  barometer: "weather-station",
}

// Fake microphone, so the voice recorder can be driven without a real device or a permission prompt.
const b = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
})
const open = async (url, opts = {}) => {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 }, ...opts })
  const p = await ctx.newPage()
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  p.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !m.text().includes("favicon") &&
      !(process.env.DEV && m.text().includes("encountered URL data")) &&
      errors.push(m.text().slice(0, 200)),
  )
  const res = await p.goto(`${BASE}${url}`, { waitUntil: "load", timeout: 60000 })
  await p.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {})
  await p.waitForTimeout(600)
  return { ctx, p, errors, status: res.status() }
}
const axe = async (p, include) => {
  await p.evaluate(AXE)
  return p.evaluate(
    async (include) =>
      (await axe.run(include ? { include: [[include]] } : document, { runOnly: ["wcag2a", "wcag2aa"] })).violations
        .filter((v) => ["serious", "critical"].includes(v.impact))
        .map(
          (v) =>
            `${v.id}: ${v.nodes
              .slice(0, 2)
              .map((n) => n.target.join(" "))
              .join(" | ")}`,
        ),
    include,
  )
}
const focusedLabel = (p) =>
  p.evaluate(() => {
    const el = document.activeElement
    return (el?.getAttribute("aria-label") || el?.textContent || "").trim().slice(0, 80)
  })

// --- Every page
if (process.env.PAGES !== "0")
  for (const [name, example] of Object.entries(COMPONENTS)) {
    if (!run(name)) continue
    for (const theme of ["light", "dark"])
      for (const width of [1440, 390])
        for (const url of [`/view/${name}?theme=${theme}`, `/view/${name}/${example}?theme=${theme}`]) {
          const tag = `${url} ${width}`
          const { ctx, p, errors, status } = await open(url, { viewport: { width, height: 860 } })
          ok(status === 200, `${tag} status ${status}`)
          ok((await p.evaluate(() => document.documentElement.classList.contains("dark"))) === (theme === "dark"), `${tag} theme`)
          ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${tag} overflow`)
          const v = await axe(p)
          ok(v.length === 0, `${tag} axe ${v.join(" ;; ").slice(0, 400)}`)
          ok(errors.length === 0, `${tag} console ${errors.join(" | ").slice(0, 300)}`)
          if (width === 1440 || url.includes(example))
            await p.screenshot({ path: path.join(OUT, `${name}${url.includes(example) ? "-usage" : ""}-${theme}-${width}.png`) })
          await ctx.close()
        }
    const d = await open(`/components/${name}`)
    ok(d.status === 200 && (await d.p.locator("h1").innerText()).length > 0, `/components/${name} docs page`)
    const v = await axe(d.p)
    ok(v.length === 0, `/components/${name} docs axe ${v.join(" ;; ").slice(0, 300)}`)
    ok(d.errors.length === 0, `/components/${name} docs console ${d.errors.join(" | ")}`)
    await d.ctx.close()
  }

// --- Bar Chart
if (run("bar-chart")) {
  const { ctx, p, errors } = await open("/view/bar-chart")
  const chart = p.locator("[data-slot=bar-chart]")
  ok((await chart.locator("svg path[data-bar], svg path").count()) >= 12, "bar: bars drawn")
  const plot = chart.locator("[role=group]").first()
  await plot.focus()
  await p.keyboard.press("Home")
  await p.waitForTimeout(150)
  const live = chart.locator("[aria-live]")
  ok((await live.innerText()).startsWith("Jun"), `bar: Home reads the first group (${await live.innerText()})`)
  await p.keyboard.press("ArrowRight")
  await p.waitForTimeout(150)
  ok(
    (await live.innerText()).includes("Jul") && (await live.innerText()).includes("468"),
    `bar: ArrowRight reads Jul (${await live.innerText()})`,
  )
  await p.keyboard.press("End")
  await p.waitForTimeout(150)
  ok((await live.innerText()).startsWith("Nov"), "bar: End reads the last group")
  const rows = await chart.locator("table tbody tr").count()
  ok(rows === 6, `bar: table has a row per month (${rows})`)
  await p.keyboard.press("Escape")
  ok(errors.length === 0, `bar: no errors ${errors.join(" | ")}`)
  await ctx.close()
  const u = await open("/view/bar-chart/support-tickets")
  ok((await u.p.locator("table thead th").allInnerTexts()).includes("Total"), "bar: stacked table has a Total column")
  await u.ctx.close()
}

// --- Activity Heatmap
if (run("activity-heatmap")) {
  const { ctx, p, errors } = await open("/view/activity-heatmap")
  const grid = p.locator("[data-slot=activity-heatmap] [role=group]").first()
  await grid.focus()
  await p.keyboard.press("End")
  await p.waitForTimeout(150)
  const live = p.locator("[data-slot=activity-heatmap] [aria-live]")
  const first = await live.innerText()
  ok(/9 Dec 2026|Dec 9, 2026/.test(first), `heatmap: End reads the last day (${first})`)
  await p.keyboard.press("ArrowLeft")
  await p.waitForTimeout(150)
  const prev = await live.innerText()
  ok(prev !== first, `heatmap: arrow keys move (${prev})`)
  ok((await p.locator("[data-slot=activity-heatmap] table tbody tr").count()) >= 12, "heatmap: monthly totals table")
  ok(errors.length === 0, `heatmap: no errors ${errors.join(" | ")}`)
  await ctx.close()
  const m = await open("/view/activity-heatmap", { viewport: { width: 390, height: 860 } })
  const scrolled = await m.p
    .locator("[data-slot=activity-heatmap] > div")
    .first()
    .evaluate((el) => [el.scrollLeft, el.scrollWidth - el.clientWidth])
  ok(scrolled[1] > 0 && scrolled[0] >= scrolled[1] - 2, `heatmap: narrow screens start at the recent weeks (${scrolled})`)
  await m.ctx.close()
}

// --- Diff Viewer
if (run("diff-viewer")) {
  const { ctx, p, errors } = await open("/view/diff-viewer")
  const root = p.locator("[data-slot=diff-viewer]")
  ok((await root.locator("mark").count()) > 0, "diff: changed words highlighted")
  const text = await root.innerText()
  ok(
    text.includes("Added") || (await root.locator(".sr-only", { hasText: "Added" }).count()) > 0,
    "diff: added lines labelled for screen readers",
  )
  await root.getByRole("button", { name: "Split" }).click()
  await p.waitForTimeout(150)
  ok((await root.getByRole("button", { name: "Split" }).getAttribute("aria-pressed")) === "true", "diff: split view pressed")
  ok((await root.locator("table").count()) > 0, "diff: split view renders")
  const fold = root.getByRole("button", { name: /Show \d+ unchanged/ })
  if ((await fold.count()) > 0) {
    const before = await root.locator("tr").count()
    await fold.first().click()
    await p.waitForTimeout(150)
    ok((await root.locator("tr").count()) > before, "diff: folded lines expand")
  } else ok(true, "diff: nothing to fold")
  ok(errors.length === 0, `diff: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Image Cropper
if (run("image-cropper")) {
  const { ctx, p, errors } = await open("/view/image-cropper")
  const root = p.locator("[data-slot=image-cropper]")
  await p.waitForTimeout(800)
  const area = root.locator("[role=group]").first()
  const img = root.locator("img").first()
  await area.focus()
  const t0 = await img.evaluate((el) => el.style.transform || getComputedStyle(el).transform)
  await p.keyboard.press("+")
  await p.keyboard.press("+")
  await p.keyboard.press("ArrowLeft")
  await p.waitForTimeout(200)
  const t1 = await img.evaluate((el) => el.style.transform || getComputedStyle(el).transform)
  ok(t0 !== t1, "crop: keys zoom and move the photo")
  const zoom = root.locator("input[type=range]")
  ok(Number(await zoom.inputValue()) > 1, `crop: zoom slider follows (${await zoom.inputValue()})`)
  const box = await area.boundingBox()
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await p.mouse.down()
  await p.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 + 20, { steps: 5 })
  await p.mouse.up()
  ok((await img.evaluate((el) => el.style.transform || getComputedStyle(el).transform)) !== t1, "crop: dragging pans")
  const blob = await p.evaluate(
    () =>
      new Promise((resolve) => {
        const btn = [...document.querySelectorAll("[data-slot=image-cropper] button")].find((b) => /Crop/.test(b.textContent))
        const orig = URL.createObjectURL
        let made = false
        URL.createObjectURL = (b) => ((made = true), orig(b))
        btn.click()
        setTimeout(() => resolve(made || document.querySelector("[data-slot=image-cropper] [role=status]")?.textContent), 1500)
      }),
  )
  ok(!!blob, `crop: Crop produces a result (${blob})`)
  ok(errors.length === 0, `crop: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Inline Edit
if (run("inline-edit")) {
  const { ctx, p, errors } = await open("/view/inline-edit")
  const nameBtn = p.getByRole("button", { name: /^Project name: Orchard checkout/ })
  await nameBtn.click()
  const field = p.getByRole("textbox", { name: "Project name" })
  ok(await field.evaluate((el) => el === document.activeElement), "inline: field focused on edit")
  await field.fill("Orchard checkout v2")
  await field.press("Enter")
  await p.waitForTimeout(150)
  ok((await p.getByRole("button", { name: /^Project name: Orchard checkout v2/ }).count()) === 1, "inline: Enter saves")
  ok((await focusedLabel(p)).startsWith("Project name: Orchard checkout v2"), `inline: focus back on the text (${await focusedLabel(p)})`)
  await p.getByRole("button", { name: "Undo" }).first().click()
  await p.waitForTimeout(150)
  ok((await p.getByRole("button", { name: /^Project name: Orchard checkout\. Edit/ }).count()) === 1, "inline: Undo restores")
  await p.getByRole("button", { name: /^Project name:/ }).click()
  await field.fill("Something else")
  await field.press("Escape")
  await p.waitForTimeout(150)
  ok((await p.getByRole("button", { name: /^Project name: Orchard checkout\. Edit/ }).count()) === 1, "inline: Escape cancels")
  await p.getByRole("button", { name: /^Project name:/ }).click()
  await field.fill("   ")
  await field.press("Enter")
  await p.waitForTimeout(150)
  ok((await field.getAttribute("aria-invalid")) === "true", "inline: validation blocks an empty name")
  await field.press("Escape")
  await p.getByRole("button", { name: /^Description:/ }).click()
  const desc = p.getByRole("textbox", { name: "Description" })
  await desc.press("End")
  await desc.press("Enter")
  ok((await desc.count()) === 1, "inline: Enter adds a line in multiline")
  await desc.press("Control+Enter")
  await p.waitForTimeout(150)
  ok((await desc.count()) === 0, "inline: Ctrl+Enter saves multiline")
  ok(errors.length === 0, `inline: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Emoji Reactions
if (run("emoji-reactions")) {
  const { ctx, p, errors } = await open("/view/emoji-reactions")
  const root = p.locator("[data-slot=emoji-reactions]")
  const thumbs = root.getByRole("button", { name: /Thumbs up/ })
  ok((await thumbs.getAttribute("aria-pressed")) === "false", "react: not reacted to start")
  await thumbs.click()
  await p.waitForTimeout(300)
  ok(
    (await thumbs.getAttribute("aria-pressed")) === "true" && (await thumbs.innerText()).includes("8"),
    `react: toggle adds one (${await thumbs.innerText()})`,
  )
  await thumbs.click()
  await p.waitForTimeout(300)
  ok((await thumbs.innerText()).includes("7"), "react: toggle again removes it")
  await root.getByRole("button", { name: "Add reaction" }).click()
  await p.waitForTimeout(200)
  const picker = root.getByRole("group", { name: "Pick a reaction" })
  ok(await picker.isVisible(), "react: picker opens")
  const v = await axe(p, "[data-slot=emoji-reactions]")
  ok(v.length === 0, `react: axe with picker open ${v.join(" ;; ")}`)
  await p.keyboard.press("ArrowRight")
  await p.keyboard.press("Escape")
  await p.waitForTimeout(150)
  ok(!(await picker.isVisible().catch(() => false)), "react: Escape closes picker")
  ok((await focusedLabel(p)) === "Add reaction", `react: focus back on Add reaction (${await focusedLabel(p)})`)
  const before = await root.getByRole("button", { pressed: true }).count()
  await root.getByRole("button", { name: "Add reaction" }).click()
  await picker.getByRole("button", { pressed: false }).last().click()
  await p.waitForTimeout(300)
  ok((await root.getByRole("button", { pressed: true }).count()) === before + 1, "react: picking adds a new reaction")
  ok(errors.length === 0, `react: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Voice Recorder (fake microphone)
if (run("voice-recorder")) {
  const { ctx, p, errors } = await open("/view/voice-recorder", { permissions: ["microphone"] })
  const root = p.locator("[data-slot=voice-recorder]")
  await root.getByRole("button", { name: "Start recording" }).click()
  await p.waitForTimeout(2300)
  ok((await root.getByRole("button", { name: "Stop recording" }).count()) === 1, "voice: recording starts")
  ok(/0:0[12]/.test(await root.innerText()), `voice: timer runs (${(await root.innerText()).slice(0, 60)})`)
  await root.getByRole("button", { name: "Stop recording" }).click()
  await p.waitForTimeout(800)
  ok((await root.getByRole("button", { name: "Play recording" }).count()) === 1, "voice: playback offered after stopping")
  ok((await focusedLabel(p)) === "Play recording", `voice: focus moves to Play (${await focusedLabel(p)})`)
  await root.getByRole("button", { name: "Delete recording" }).click()
  await p.waitForTimeout(300)
  ok((await root.getByRole("button", { name: "Start recording" }).count()) === 1, "voice: delete returns to start")
  ok(errors.length === 0, `voice: no errors ${errors.join(" | ")}`)
  await ctx.close()
  const denied = await open("/view/voice-recorder", { permissions: [] })
  await denied.p.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("denied", "NotAllowedError"))
  })
  await denied.p.getByRole("button", { name: "Start recording" }).click()
  await denied.p.waitForTimeout(400)
  ok((await denied.p.getByRole("button", { name: "Try recording again" }).count()) === 1, "voice: blocked mic shows Try again")
  await denied.ctx.close()
}

// --- Stopwatch
if (run("stopwatch")) {
  const { ctx, p, errors } = await open("/view/stopwatch")
  const root = p.locator("[data-slot=stopwatch]")
  await root.focus()
  await p.keyboard.press("Space")
  await p.waitForTimeout(450)
  await p.keyboard.press("l")
  await p.waitForTimeout(250)
  await p.keyboard.press("l")
  await p.waitForTimeout(150)
  await p.keyboard.press("Space")
  const laps = root.getByRole("list", { name: "Laps" }).locator("li")
  ok((await laps.count()) === 2, `stopwatch: two laps (${await laps.count()})`)
  ok(/Fastest/.test(await root.innerText()) && /Slowest/.test(await root.innerText()), "stopwatch: fastest and slowest marked")
  const shown = await root.innerText()
  await p.waitForTimeout(300)
  ok((await root.innerText()) === shown, "stopwatch: stopped means stopped")
  await p.keyboard.press("r")
  await p.waitForTimeout(150)
  ok((await laps.count()) === 0 && /0:00\.00/.test(await root.innerText()), "stopwatch: R resets")
  await root.getByRole("button", { name: "Start" }).click()
  await p.waitForTimeout(300)
  ok((await root.getByRole("button", { name: "Stop" }).count()) === 1, "stopwatch: Start button runs it")
  ok(errors.length === 0, `stopwatch: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Kaleidoscope
if (run("kaleidoscope")) {
  const { ctx, p, errors } = await open("/view/kaleidoscope")
  const slider = p.getByRole("slider")
  await p.waitForTimeout(800)
  // The canvas holds a cross-origin photo, so compare screenshots rather than reading pixels.
  const painted = (await p.locator("[data-slot=kaleidoscope] canvas").screenshot()).length
  ok(painted > 20000, `kaleidoscope: photo painted (${painted} bytes)`)
  await slider.focus()
  await p.keyboard.press("ArrowRight")
  await p.keyboard.press("PageUp")
  ok((await slider.getAttribute("aria-valuenow")) === "35", `kaleidoscope: keys turn (${await slider.getAttribute("aria-valuenow")})`)
  ok(errors.length === 0, `kaleidoscope: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Domino Run
if (run("domino-run")) {
  const { ctx, p, errors } = await open("/view/domino-run")
  const root = p.locator("[data-slot=domino-run]")
  await root.getByRole("button", { name: "Push the first domino" }).click()
  await p.waitForTimeout(2600)
  ok(
    /All 12 dominoes are down/.test(await root.locator("[role=status]").innerText()),
    `domino: all fall (${await root.locator("[role=status]").innerText()})`,
  )
  await root.getByRole("button", { name: "Set them up" }).click()
  await p.waitForTimeout(2200)
  ok(await root.getByRole("button", { name: "Push the first domino" }).isEnabled(), "domino: set up again")
  ok(errors.length === 0, `domino: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Zipper Pouch
if (run("zipper-pouch")) {
  const { ctx, p, errors } = await open("/view/zipper-pouch")
  const zip = p.getByRole("slider", { name: /zip/ })
  ok((await p.getByText("HLDN-4K7Q-28MX").evaluate((el) => !!el.closest("[inert]"))) === true, "zip: contents inert while closed")
  await zip.focus()
  await p.keyboard.press("End")
  await p.waitForTimeout(700)
  ok((await p.getByText("HLDN-4K7Q-28MX").evaluate((el) => !!el.closest("[inert]"))) === false, "zip: End opens and frees the contents")
  ok(/open/.test(await p.locator("[data-slot=zipper-pouch] [role=status]").innerText()), "zip: opening announced")
  await p.keyboard.press("Home")
  await p.waitForTimeout(500)
  const box = await zip.boundingBox()
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await p.mouse.down()
  await p.mouse.move(box.x + 600, box.y + box.height / 2, { steps: 10 })
  await p.mouse.up()
  await p.waitForTimeout(500)
  ok(Number(await zip.getAttribute("aria-valuenow")) >= 99, `zip: dragging the pull opens it (${await zip.getAttribute("aria-valuenow")})`)
  ok(errors.length === 0, `zip: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Padlock
if (run("padlock")) {
  const { ctx, p, errors } = await open("/view/padlock")
  const root = p.locator("[data-slot=padlock]")
  await root.getByRole("button", { name: /Put the key in/ }).click()
  await p.waitForTimeout(500)
  ok(/Turn it/.test(await root.locator("[role=status]").innerText()), "padlock: key goes in")
  await root.getByRole("button", { name: "Turn the key" }).click()
  await p.waitForTimeout(800)
  ok(/open/.test(await root.locator("[role=status]").innerText()), "padlock: turning opens it")
  ok((await focusedLabel(p)) === "Lock it", `padlock: focus on Lock it (${await focusedLabel(p)})`)
  await p.keyboard.press("Enter")
  await p.waitForTimeout(800)
  ok(/locked/.test(await root.locator("[role=status]").innerText()), "padlock: locks again")
  ok((await focusedLabel(p)).startsWith("Put the key in"), `padlock: focus back on the key (${await focusedLabel(p)})`)
  ok(errors.length === 0, `padlock: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Rain on Glass
if (run("rain-on-glass")) {
  const { ctx, p, errors } = await open("/view/rain-on-glass")
  await p.waitForTimeout(1200)
  const shot = () => p.locator("[data-slot=rain-on-glass] canvas").screenshot()
  const a = await shot()
  ok(a.length > 20000, `rain: drops drawn (${a.length} bytes)`)
  await p.waitForTimeout(600)
  ok(!a.equals(await shot()), "rain: drops move")
  ok((await p.locator("[data-slot=rain-on-glass] img").first().getAttribute("alt")) !== "", "rain: photo keeps its alt")
  ok(errors.length === 0, `rain: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Film Projector
if (run("film-projector")) {
  const { ctx, p, errors } = await open("/view/film-projector")
  const root = p.locator("[data-slot=film-projector]")
  const counter = root.locator("p.tabular-nums")
  ok((await counter.innerText()).replace(/\s/g, "") === "1/4", "projector: starts on slide 1")
  await root.getByRole("button", { name: "Pause slideshow" }).click()
  await root.getByRole("button", { name: "Next slide" }).click()
  await p.waitForTimeout(200)
  ok((await counter.innerText()).replace(/\s/g, "") === "2/4", "projector: Next")
  ok(/Slide 2 of 4: The long valley/.test(await root.locator("[role=status]").innerText()), "projector: manual change announced")
  ok((await root.locator("img[alt]:not([alt=''])").count()) === 1, "projector: only the shown slide has alt text")
  await p.keyboard.press("ArrowLeft")
  await p.keyboard.press("ArrowLeft")
  await p.waitForTimeout(200)
  ok((await counter.innerText()).replace(/\s/g, "") === "4/4", "projector: arrow keys wrap around")
  await p.waitForTimeout(4500)
  ok((await counter.innerText()).replace(/\s/g, "") === "4/4", "projector: paused stays put")
  await root.getByRole("button", { name: "Play slideshow" }).click()
  await p.mouse.move(0, 0)
  await p.waitForTimeout(4400)
  ok((await counter.innerText()).replace(/\s/g, "") === "1/4", "projector: plays on its own")
  ok(errors.length === 0, `projector: no errors ${errors.join(" | ")}`)
  await ctx.close()
  const r = await open("/view/film-projector", { reducedMotion: "reduce" })
  ok((await r.p.getByRole("button", { name: "Play slideshow" }).count()) === 1, "projector: starts paused with reduced motion")
  await r.ctx.close()
}

// --- Barometer
if (run("barometer")) {
  const { ctx, p, errors } = await open("/view/barometer")
  const root = p.locator("[data-slot=barometer]")
  const hand = root.getByRole("slider")
  ok((await hand.getAttribute("aria-valuenow")) === "1012", "barometer: set-hand starts at the reference")
  ok(/1018 hPa · Fair/.test(await root.innerText()) && /Up 6 hPa/.test(await root.innerText()), "barometer: reading and change shown")
  await hand.focus()
  await p.keyboard.press("PageUp")
  await p.keyboard.press("ArrowLeft")
  ok((await hand.getAttribute("aria-valuenow")) === "1021", "barometer: keys move the set-hand")
  ok(/Down 3 hPa/.test(await root.innerText()), "barometer: change follows the hand")
  await root.getByRole("button", { name: "Tap the glass" }).click()
  await p.waitForTimeout(300)
  ok(
    /moved up 1\.6 hPa/.test(await root.locator("[role=status]").innerText()),
    `barometer: tap frees the needle (${await root.locator("[role=status]").innerText()})`,
  )
  const box = await hand.boundingBox()
  await p.mouse.click(box.x + box.width * 0.05, box.y + box.height / 2)
  ok(Number(await hand.getAttribute("aria-valuenow")) < 1000, "barometer: clicking the dial moves the hand")
  ok(errors.length === 0, `barometer: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

await b.close()
console.log(`${pass}/${pass + fail} passed`)
process.exit(fail ? 1 : 0)
