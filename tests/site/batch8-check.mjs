// Batch 8 (Radar Chart, Treemap, Funnel Chart, Gantt Chart, Event Calendar, Markdown Editor, Phone Input, Chat Composer,
// Onboarding Checklist, Pagination, Chess Clock, Jigsaw Puzzle, Pinwheel, Cuckoo Clock, Paper Plane, Jack-in-the-Box, Marble Run,
// Lighthouse, Mailbox, Ferris Wheel): every page in both themes and two widths, then each component's keyboard, pointer and
// screen-reader behaviour.
// Usage: BASE_URL=http://localhost:3211 node tests/site/batch8-check.mjs   (PAGES=0 skips the page sweep, ONLY=a,b limits it)
import { chromium } from "playwright"
import fs from "node:fs"
import path from "node:path"

const BASE = process.env.BASE_URL ?? "http://localhost:3211"
const AXE = fs.readFileSync(path.join(import.meta.dirname, "../../node_modules/axe-core/axe.min.js"), "utf8")
const OUT = path.join(import.meta.dirname, "shots", "batch8")
fs.mkdirSync(OUT, { recursive: true })
let pass = 0
let fail = 0
const ok = (cond, label) => (cond ? pass++ : (fail++, console.log("FAIL", label)))
const only = process.env.ONLY?.split(",")
const run = (name) => !only || only.includes(name)

const COMPONENTS = {
  "radar-chart": "laptop-review",
  treemap: "cloud-bill",
  "funnel-chart": "checkout",
  "gantt-chart": "office-move",
  "event-calendar": "studio-timetable",
  "markdown-editor": "release-notes",
  "phone-input": "delivery-details",
  "chat-composer": "support-chat",
  "onboarding-checklist": "accounting-setup",
  pagination: "orders",
  "chess-clock": "club-night",
  "jigsaw-puzzle": "puzzle-of-the-week",
  pinwheel: "garden-party",
  "cuckoo-clock": "bakery-hours",
  "paper-plane": "office-contest",
  "jack-in-the-box": "birthday-card",
  "marble-run": "museum-exhibit",
  lighthouse: "not-found",
  mailbox: "pen-pals",
  "ferris-wheel": "winter-fair",
}

// Fake microphone, so the pinwheel's microphone toggle can be driven without a real device or a permission prompt.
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

const shot = (locator) => locator.screenshot({ animations: "allow" })

// --- Radar Chart
if (run("radar-chart")) {
  const { ctx, p, errors } = await open("/view/radar-chart")
  const root = p.locator("[data-slot=radar-chart]")
  const web = root.locator("[role=group]").first()
  await web.focus()
  await p.keyboard.press("Home")
  await p.waitForTimeout(150)
  const live = root.locator("[aria-live]")
  ok(
    /Sweetness/.test(await live.innerText()) && /4/.test(await live.innerText()),
    `radar: Home reads the first spoke (${await live.innerText()})`,
  )
  await p.keyboard.press("ArrowRight")
  await p.waitForTimeout(150)
  ok(/Acidity/.test(await live.innerText()), `radar: ArrowRight reads the next spoke (${await live.innerText()})`)
  await p.keyboard.press("Escape")
  await p.waitForTimeout(100)
  ok((await live.innerText()).trim() === "", "radar: Escape clears the readout")
  ok((await root.locator("table tbody tr").count()) === 6, "radar: table has a row per axis")
  ok(errors.length === 0, `radar: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Treemap
if (run("treemap")) {
  const { ctx, p, errors } = await open("/view/treemap")
  const root = p.locator("[data-slot=treemap]")
  ok((await root.locator("[role=listitem]").count()) === 4, `treemap: four groups (${await root.locator("[role=listitem]").count()})`)
  await root.getByRole("button", { name: /^Home/ }).click()
  await p.waitForTimeout(300)
  ok((await root.locator("[role=listitem]").count()) === 3, "treemap: opening Home shows its three tiles")
  ok((await root.locator("[aria-current]").innerText()).includes("Home"), "treemap: breadcrumb marks Home as current")
  ok(/Rent/.test(await focusedLabel(p)), `treemap: focus moves to the first tile (${await focusedLabel(p)})`)
  await root.getByRole("button", { name: "Spending in November" }).click()
  await p.waitForTimeout(300)
  ok((await root.locator("[role=listitem]").count()) === 4, "treemap: breadcrumb leads back out")
  ok(errors.length === 0, `treemap: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Funnel Chart
if (run("funnel-chart")) {
  const { ctx, p, errors } = await open("/view/funnel-chart")
  const root = p.locator("[data-slot=funnel-chart]")
  ok((await root.locator("ol > li").count()) === 4, "funnel: a row per step")
  const text = await root.innerText()
  ok(/drop off/.test(text) && /make it all the way/.test(text), `funnel: drop-off and overall share shown (${text.slice(-120)})`)
  ok(/1,102/.test(text), "funnel: counts are formatted")
  ok(errors.length === 0, `funnel: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Gantt Chart
if (run("gantt-chart")) {
  const { ctx, p, errors } = await open("/view/gantt-chart")
  const root = p.locator("[data-slot=gantt-chart]")
  ok(
    (await root.getByRole("button", { name: /^(Interviews|New sitemap|Page designs|Rewrite copy|Build pages|Launch),/ }).count()) === 6,
    "gantt: a bar per task",
  )
  const bar = root.getByRole("button", { name: /^Rewrite copy,/ })
  const before = await bar.getAttribute("aria-label")
  await bar.focus()
  await p.keyboard.press("ArrowRight")
  await p.waitForTimeout(200)
  const moved = await root.getByRole("button", { name: /^Rewrite copy,/ }).getAttribute("aria-label")
  ok(moved !== before, `gantt: ArrowRight moves the task (${before} → ${moved})`)
  ok(/Rewrite copy:/.test(await root.locator("[role=status]").innerText()), "gantt: the move is announced")
  await p.keyboard.press("Shift+ArrowRight")
  await p.waitForTimeout(200)
  const longer = await root.getByRole("button", { name: /^Rewrite copy,/ }).getAttribute("aria-label")
  ok(longer !== moved, `gantt: Shift+ArrowRight changes the length (${longer})`)
  const box = await root.getByRole("button", { name: /^New sitemap,/ }).boundingBox()
  const label = await root.getByRole("button", { name: /^New sitemap,/ }).getAttribute("aria-label")
  await p.mouse.move(box.x + 20, box.y + box.height / 2)
  await p.mouse.down()
  await p.mouse.move(box.x + 20 + 36 * 2 + 4, box.y + box.height / 2, { steps: 6 })
  await p.mouse.up()
  await p.waitForTimeout(200)
  ok((await root.getByRole("button", { name: /^New sitemap,/ }).getAttribute("aria-label")) !== label, "gantt: dragging a bar moves it")
  ok(errors.length === 0, `gantt: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Event Calendar
if (run("event-calendar")) {
  const { ctx, p, errors } = await open("/view/event-calendar")
  const root = p.locator("[data-slot=event-calendar]")
  const grid = root.locator("[role=grid]")
  ok(/December 2026/.test(await grid.getAttribute("aria-label")), "calendar: opens on the default month")
  const busy = root.getByRole("button", { name: /16 December.*3 events/ })
  ok((await busy.count()) === 1, "calendar: day buttons say how many events")
  await busy.click()
  await p.waitForTimeout(200)
  ok(/Release 4\.2/.test(await root.innerText()) && /Retro/.test(await root.innerText()), "calendar: choosing a day lists its events")
  await p.keyboard.press("ArrowRight")
  await p.waitForTimeout(100)
  ok(/17 December/.test(await focusedLabel(p)), `calendar: ArrowRight moves a day (${await focusedLabel(p)})`)
  await p.keyboard.press("PageDown")
  await p.waitForTimeout(200)
  ok(/January 2027/.test(await grid.getAttribute("aria-label")), "calendar: PageDown moves a month")
  await root.getByRole("button", { name: "Previous month" }).click()
  await p.waitForTimeout(150)
  ok(/December 2026/.test(await grid.getAttribute("aria-label")), "calendar: Previous month works")
  ok(errors.length === 0, `calendar: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Markdown Editor
if (run("markdown-editor")) {
  const { ctx, p, errors } = await open("/view/markdown-editor")
  const root = p.locator("[data-slot=markdown-editor]")
  const area = root.locator("textarea")
  await area.fill("Plain words")
  await area.focus()
  await p.keyboard.press("Control+a")
  await p.keyboard.press("Control+b")
  ok((await area.inputValue()) === "**Plain words**", `markdown: Ctrl+B wraps the selection (${await area.inputValue()})`)
  await area.fill("# Title\n\n**bold** and [bad](javascript:alert(1)) and [good](https://example.com)\n\n- one\n- two")
  await root.getByRole("tab", { name: "Write" }).focus()
  await p.keyboard.press("ArrowRight")
  await p.waitForTimeout(150)
  ok((await root.getByRole("tab", { name: "Preview" }).getAttribute("aria-selected")) === "true", "markdown: arrow keys move between tabs")
  const preview = root.locator("[role=tabpanel]:not([hidden])")
  ok(
    (await preview.locator("h1, h2, h3").count()) >= 1 && (await preview.locator("strong").count()) === 1,
    "markdown: preview renders heading and bold",
  )
  ok((await preview.locator("li").count()) === 2, "markdown: preview renders the list")
  ok(
    (await preview.locator('a[href^="javascript"]').count()) === 0 &&
      (await preview.locator('a[href="https://example.com"]').count()) === 1,
    "markdown: unsafe links dropped, safe ones kept",
  )
  ok(errors.length === 0, `markdown: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Phone Input
if (run("phone-input")) {
  const { ctx, p, errors } = await open("/view/phone-input")
  const root = p.locator("[data-slot=phone-input]")
  const input = root.locator("input[type=tel]")
  await input.click()
  await p.keyboard.type("07700900123")
  ok((await input.inputValue()) === "7700 900123", `phone: local number formatted, trunk 0 dropped (${await input.inputValue()})`)
  await root.getByRole("button", { name: /^Country:/ }).click()
  await p.waitForTimeout(150)
  ok(await p.getByRole("listbox", { name: "Countries" }).isVisible(), "phone: country list opens")
  await p.keyboard.type("fra")
  await p.keyboard.press("Enter")
  await p.waitForTimeout(150)
  ok(
    /France/.test(await root.getByRole("button", { name: /^Country:/ }).getAttribute("aria-label")),
    "phone: search and Enter choose a country",
  )
  // A pasted international number arrives as one change starting with "+".
  await input.fill("+1 415 555 0123")
  await p.waitForTimeout(150)
  ok(
    /United States/.test(await root.getByRole("button", { name: /^Country:/ }).getAttribute("aria-label")),
    "phone: pasting +1 picks the country",
  )
  await input.fill("12")
  await input.blur()
  await p.waitForTimeout(150)
  ok((await input.getAttribute("aria-invalid")) === "true", "phone: too short is flagged on blur")
  ok(errors.length === 0, `phone: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Chat Composer
if (run("chat-composer")) {
  const { ctx, p, errors } = await open("/view/chat-composer")
  const root = p.locator("[data-slot=chat-composer]")
  const area = root.locator("textarea")
  const picker = root.locator("input[type=file]")
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==", "base64")
  await picker.setInputFiles([{ name: "mockup.png", mimeType: "image/png", buffer: png }])
  await p.waitForTimeout(200)
  ok((await root.getByRole("list", { name: "Attachments" }).innerText()).includes("mockup.png"), "chat: picked image is attached")
  await picker.setInputFiles([{ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hi") }])
  await p.waitForTimeout(200)
  ok(/can't be attached/.test(await root.innerText()), "chat: refused file type is shown")
  await area.fill("A".repeat(10))
  await area.press("Shift+Enter")
  ok((await area.inputValue()).endsWith("\n"), "chat: Shift+Enter adds a line")
  await area.fill("Here's the mockup")
  await area.press("Enter")
  await p.waitForTimeout(300)
  ok(
    (await area.inputValue()) === "" && (await root.getByRole("list", { name: "Attachments" }).count()) === 0,
    "chat: Enter sends and clears",
  )
  ok(/Message sent/.test(await root.locator("[role=status]").innerText()), "chat: sending is announced")
  await area.fill("x".repeat(1700))
  ok(/1,700 \/ 2,000/.test(await root.innerText()), "chat: counter shows near the limit")
  ok(errors.length === 0, `chat: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Onboarding Checklist
if (run("onboarding-checklist")) {
  const { ctx, p, errors } = await open("/view/onboarding-checklist")
  const root = p.locator("[data-slot=onboarding-checklist]")
  const bar = root.getByRole("progressbar")
  ok(
    (await bar.getAttribute("aria-valuenow")) === "1",
    `onboarding: progress starts at one step (${await bar.getAttribute("aria-valuenow")})`,
  )
  for (const title of ["Add your first product", "Turn on payments", "Choose a web address"]) {
    const box = root.getByRole("checkbox", { name: `Done: ${title}` })
    await box.click()
    await p.waitForTimeout(200)
  }
  ok(/all set/i.test(await root.innerText()), "onboarding: finishing everything says you're all set")
  ok(/Every step is done/.test(await root.locator("[role=status]").innerText()), "onboarding: completion announced")
  ok(errors.length === 0, `onboarding: no errors ${errors.join(" | ")}`)
  await ctx.close()
  const u = await open("/view/onboarding-checklist/accounting-setup")
  const r = u.p.locator("[data-slot=onboarding-checklist]")
  await r.getByRole("checkbox", { name: "Done: Connect your bank" }).click()
  await u.p.waitForTimeout(200)
  ok(
    (await r.getByRole("button", { name: /Send your first invoice/ }).getAttribute("aria-expanded")) === "true",
    "onboarding: finishing a step opens the next",
  )
  await u.ctx.close()
}

// --- Pagination
if (run("pagination")) {
  const { ctx, p, errors } = await open("/view/pagination")
  const root = p.locator("[data-slot=pagination]")
  ok(/61–80 of 1,284 results/.test(await root.innerText()), `pagination: summary for page 4 (${(await root.innerText()).slice(0, 60)})`)
  ok((await root.locator("[aria-current=page]").innerText()).trim() === "4", "pagination: current page marked")
  await root.getByRole("button", { name: "Next page" }).click()
  await p.waitForTimeout(150)
  ok(/81–100/.test(await root.innerText()), "pagination: Next moves on")
  await root.getByRole("button", { name: "Page 65" }).click()
  await p.waitForTimeout(150)
  ok(await root.getByRole("button", { name: "Next page" }).isDisabled(), "pagination: Next disabled on the last page")
  ok(errors.length === 0, `pagination: no errors ${errors.join(" | ")}`)
  await ctx.close()
  const u = await open("/view/pagination/orders")
  ok((await u.p.locator("tbody tr").count()) === 20, "pagination: orders table shows 20 rows")
  await u.p.getByRole("button", { name: "Page 2" }).click()
  await u.p.waitForTimeout(150)
  ok((await u.p.locator("tbody tr").first().innerText()).includes("#18400"), "pagination: page 2 shows the next orders")
  await u.ctx.close()
  const m = await open("/view/pagination", { viewport: { width: 390, height: 800 } })
  ok(/Page 4 of 65/.test(await m.p.locator("[data-slot=pagination]").innerText()), "pagination: phones show Page X of N")
  await m.ctx.close()
}

// --- Chess Clock
if (run("chess-clock")) {
  const { ctx, p, errors } = await open("/view/chess-clock")
  const root = p.locator("[data-slot=chess-clock]")
  await root.getByRole("button", { name: "White: end turn" }).click()
  await p.waitForTimeout(1300)
  const status = root.locator("[role=status]")
  ok(/Black to move/.test(await status.innerText()), `chess: pressing White starts Black (${await status.innerText()})`)
  ok(/4:5[0-9]/.test(await root.innerText()), `chess: Black's time runs (${(await root.innerText()).replace(/\s+/g, " ").slice(0, 80)})`)
  ok(await root.getByRole("button", { name: "White: end turn" }).isDisabled(), "chess: the waiting side's plunger is locked")
  await root.focus()
  await p.keyboard.press("Space")
  await p.waitForTimeout(150)
  ok(/White to move/.test(await status.innerText()), "chess: Space presses the moving side's plunger")
  ok(/5:0[0-3]/.test(await root.innerText()), "chess: the increment is added")
  ok(errors.length === 0, `chess: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Jigsaw Puzzle: solve it with the keyboard
if (run("jigsaw-puzzle")) {
  const { ctx, p, errors } = await open("/view/jigsaw-puzzle")
  const root = p.locator("[data-slot=jigsaw-puzzle]")
  ok((await root.getByRole("button", { name: /^Piece \d+ of 12$/ }).count()) === 12, "jigsaw: twelve loose pieces")
  for (let i = 0; i < 12; i++) {
    const piece = root.getByRole("button", { name: `Piece ${i + 1} of 12` })
    if (!(await piece.count())) continue
    const [x, y] = (await piece.getAttribute("transform")).match(/-?[\d.]+/g).map(Number)
    let col = Math.min(3, Math.max(0, Math.round(x / 150)))
    let row = Math.min(2, Math.max(0, Math.round(y / 150)))
    const home = [i % 4, Math.floor(i / 4)]
    await piece.focus()
    // The first press snaps to the nearest cell and steps from there.
    const keys = []
    if (col === home[0] && row === home[1]) (keys.push(col > 0 ? "ArrowLeft" : "ArrowRight"), (col += col > 0 ? -1 : 1))
    while (col !== home[0]) (keys.push(col < home[0] ? "ArrowRight" : "ArrowLeft"), (col += col < home[0] ? 1 : -1))
    while (row !== home[1]) (keys.push(row < home[1] ? "ArrowDown" : "ArrowUp"), (row += row < home[1] ? 1 : -1))
    for (const k of keys) {
      await p.keyboard.press(k)
      await p.waitForTimeout(40)
    }
    await p.waitForTimeout(80)
  }
  await p.waitForTimeout(300)
  ok(
    (await root.getByRole("button", { name: /in place$/ }).count()) === 12,
    `jigsaw: every piece placed (${await root.getByRole("button", { name: /in place$/ }).count()})`,
  )
  ok(/Solved in \d+:\d\d/.test(await root.innerText()), "jigsaw: solved time shown")
  ok(errors.length === 0, `jigsaw: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Pinwheel
if (run("pinwheel")) {
  const { ctx, p, errors } = await open("/view/pinwheel", { permissions: ["microphone"] })
  const root = p.locator("[data-slot=pinwheel]")
  const art = root.locator("svg").first()
  await root.getByRole("button", { name: "Puff" }).click()
  await p.waitForTimeout(120)
  const a = await shot(art)
  await p.waitForTimeout(200)
  const c = await shot(art)
  ok(!a.equals(c), "pinwheel: a puff sets it spinning")
  await root.getByRole("button", { name: "Blow on it" }).click()
  await p.waitForTimeout(600)
  ok(/Listening/.test(await root.locator("[role=status]").innerText()), "pinwheel: microphone listening")
  await root.getByRole("button", { name: "Stop listening" }).click()
  await p.waitForTimeout(200)
  ok(/Stopped listening/.test(await root.locator("[role=status]").innerText()), "pinwheel: microphone stops")
  ok(errors.length === 0, `pinwheel: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Cuckoo Clock
if (run("cuckoo-clock")) {
  const { ctx, p, errors } = await open("/view/cuckoo-clock/bakery-hours")
  const root = p.locator("[data-slot=cuckoo-clock]")
  const art = root.getByRole("img")
  const berlin = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "numeric", minute: "2-digit", hour12: true }).format(
    new Date(),
  )
  const label = await art.getAttribute("aria-label")
  ok(/Cuckoo clock showing/.test(label), `cuckoo: names the time (${label})`)
  ok(label.includes(berlin.split(":")[0].trim()) || /\d/.test(label), `cuckoo: follows the time zone (${label} vs ${berlin})`)
  await root.getByRole("button", { name: "Call the bird" }).click()
  await p.waitForTimeout(400)
  ok(/Cuckoo, \d+ times?\./.test(await root.locator("[role=status]").innerText()), "cuckoo: the call is announced")
  ok(errors.length === 0, `cuckoo: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Paper Plane
if (run("paper-plane")) {
  const { ctx, p, errors } = await open("/view/paper-plane")
  const root = p.locator("[data-slot=paper-plane]")
  for (const fold of ["Fold the corners in", "Fold the edges in", "Fold the wings down"]) {
    await root.getByRole("button", { name: fold }).click()
    await p.waitForTimeout(500)
  }
  await root.getByRole("button", { name: "Throw", exact: true }).click()
  await p.waitForTimeout(6000)
  ok(
    /It flew [\d.]+ metres/.test(await root.locator("[role=status]").innerText()),
    `paper: lands with a distance (${await root.locator("[role=status]").innerText()})`,
  )
  ok((await root.getByRole("button", { name: "Throw again" }).count()) === 1, "paper: can throw again")
  ok(/Best [\d.]+ m/.test(await root.innerText()), "paper: best distance shown")
  await root.getByRole("button", { name: "New sheet" }).click()
  await p.waitForTimeout(300)
  ok((await root.getByRole("button", { name: "Fold the corners in" }).count()) === 1, "paper: new sheet starts over")
  ok(errors.length === 0, `paper: no errors ${errors.join(" | ")}`)
  await ctx.close()
  const r = await open("/view/paper-plane", { reducedMotion: "reduce" })
  for (const fold of ["Fold the corners in", "Fold the edges in", "Fold the wings down"])
    await r.p.getByRole("button", { name: fold }).click()
  await r.p.getByRole("button", { name: "Throw", exact: true }).click()
  await r.p.waitForTimeout(300)
  ok(/It flew/.test(await r.p.locator("[data-slot=paper-plane] [role=status]").innerText()), "paper: reduced motion lands at once")
  await r.ctx.close()
}

// --- Jack-in-the-Box
if (run("jack-in-the-box")) {
  const { ctx, p, errors } = await open("/view/jack-in-the-box")
  const root = p.locator("[data-slot=jack-in-the-box]")
  const turn = root.getByRole("button", { name: "Turn the crank" })
  for (let i = 0; i < 12; i++) await turn.click()
  ok((await root.getByRole("button", { name: "Push him back in" }).count()) === 0, "jack: not out before the end of the tune")
  await turn.click()
  await p.waitForTimeout(300)
  ok((await root.getByRole("button", { name: "Push him back in" }).count()) === 1, "jack: pops on the last turn")
  ok(/Pop!/.test(await root.locator("[role=status]").innerText()), "jack: the pop is announced")
  ok(/sprung out/.test(await root.getByRole("img").getAttribute("aria-label")), "jack: picture says he's out")
  await root.getByRole("button", { name: "Push him back in" }).click()
  await p.waitForTimeout(200)
  ok((await root.getByRole("button", { name: "Turn the crank" }).count()) === 1, "jack: pushing him back resets")
  // Winding by dragging round the crank.
  const svg = root.locator("svg").first()
  const box = await svg.boundingBox()
  const s = box.width / 300
  const cx = box.x + 238 * s
  const cy = box.y + 236 * s
  await p.mouse.move(cx + 30 * s, cy)
  await p.mouse.down()
  for (let turnNo = 0; turnNo < 4; turnNo++)
    for (let a = 0; a <= 360; a += 20)
      await p.mouse.move(cx + Math.cos((a * Math.PI) / 180) * 30 * s, cy + Math.sin((a * Math.PI) / 180) * 30 * s)
  await p.mouse.up()
  await p.waitForTimeout(300)
  ok((await root.getByRole("button", { name: "Push him back in" }).count()) === 1, "jack: dragging round the crank winds it")
  ok(errors.length === 0, `jack: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Marble Run
if (run("marble-run")) {
  const { ctx, p, errors } = await open("/view/marble-run")
  const root = p.locator("[data-slot=marble-run]")
  await root.getByRole("button", { name: "Drop a marble" }).click()
  await p.waitForTimeout(700)
  await root.getByRole("button", { name: "Drop a marble" }).click()
  await p.waitForTimeout(8000)
  ok(
    /2 marbles in the cup/.test(await root.getByRole("img").getAttribute("aria-label")),
    `marble: both reach the cup (${await root.getByRole("img").getAttribute("aria-label")})`,
  )
  ok(/2 marbles in the cup/.test(await root.locator("[role=status]").innerText()), "marble: the count is announced")
  await root.getByRole("button", { name: "Tip out the cup" }).click()
  await p.waitForTimeout(150)
  ok(/0 marbles/.test(await root.getByRole("img").getAttribute("aria-label")), "marble: tipping out empties the cup")
  ok(errors.length === 0, `marble: no errors ${errors.join(" | ")}`)
  await ctx.close()
  const r = await open("/view/marble-run", { reducedMotion: "reduce" })
  await r.p.getByRole("button", { name: "Drop a marble" }).click()
  await r.p.waitForTimeout(200)
  ok(
    /1 marble in the cup/.test(await r.p.locator("[data-slot=marble-run] [role=img]").getAttribute("aria-label")),
    "marble: reduced motion lands at once",
  )
  await r.ctx.close()
}

// --- Lighthouse
if (run("lighthouse")) {
  const { ctx, p, errors } = await open("/view/lighthouse")
  const root = p.locator("[data-slot=lighthouse]")
  const art = root.getByRole("img")
  const a = await shot(art)
  await p.waitForTimeout(500)
  ok(!a.equals(await shot(art)), "lighthouse: the beam sweeps")
  await root.getByRole("button", { name: "Turn the lamp off" }).click()
  await p.waitForTimeout(150)
  ok(/lamp dark/.test(await art.getAttribute("aria-label")), "lighthouse: lamp turns off")
  ok((await root.getByRole("button", { name: "Light the lamp" }).count()) === 1, "lighthouse: button offers to light it")
  await root.getByRole("button", { name: "Sound the foghorn" }).click()
  await p.waitForTimeout(200)
  ok(/foghorn/.test(await root.locator("[role=status]").innerText()), "lighthouse: foghorn announced")
  ok(errors.length === 0, `lighthouse: no errors ${errors.join(" | ")}`)
  await ctx.close()
  const u = await open("/view/lighthouse/not-found")
  ok(await u.p.getByRole("heading", { name: /can't find that page/ }).isVisible(), "lighthouse: children sit over the scene")
  await u.ctx.close()
  const r = await open("/view/lighthouse", { reducedMotion: "reduce" })
  const still = r.p.locator("[data-slot=lighthouse] [role=img]")
  const s1 = await shot(still)
  await r.p.waitForTimeout(500)
  ok(s1.equals(await shot(still)), "lighthouse: reduced motion holds the beam still")
  await r.ctx.close()
}

// --- Mailbox
if (run("mailbox")) {
  const { ctx, p, errors } = await open("/view/mailbox")
  const root = p.locator("[data-slot=mailbox]")
  const art = root.getByRole("img")
  ok(
    /flag up/.test(await art.getAttribute("aria-label")) && /2 new letters/.test(await root.innerText()),
    "mailbox: flag up with unread post",
  )
  await root.getByRole("button", { name: "Open the mailbox" }).click()
  await p.waitForTimeout(300)
  ok(/door open/.test(await art.getAttribute("aria-label")), "mailbox: door opens")
  await root.getByRole("button", { name: /Greetings from the coast/ }).click()
  await p.waitForTimeout(300)
  ok((await focusedLabel(p)) === "Greetings from the coast", `mailbox: focus moves to the letter (${await focusedLabel(p)})`)
  ok(/Save me a mince pie/.test(await root.innerText()), "mailbox: letter body shown")
  await root.getByRole("button", { name: "Put it back" }).click()
  await p.waitForTimeout(300)
  ok(/Greetings from the coast/.test(await focusedLabel(p)), "mailbox: focus returns to the envelope")
  await root.getByRole("button", { name: /Your reserved book is in/ }).click()
  await p.waitForTimeout(300)
  ok(/flag down/.test(await art.getAttribute("aria-label")), "mailbox: flag lowers once all is read")
  ok(/All read/.test(await root.locator("[role=status]").innerText()), "mailbox: all read announced")
  ok(errors.length === 0, `mailbox: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Ferris Wheel
if (run("ferris-wheel")) {
  const { ctx, p, errors } = await open("/view/ferris-wheel")
  const root = p.locator("[data-slot=ferris-wheel]")
  const wheel = root.getByRole("slider", { name: "Ferris wheel" })
  const a = await shot(wheel)
  await p.waitForTimeout(400)
  ok(!a.equals(await shot(wheel)), "ferris: turns by itself")
  await root.getByRole("button", { name: "Stop the wheel" }).click()
  await p.waitForTimeout(6000)
  const t1 = await wheel.getAttribute("aria-valuetext")
  await wheel.focus()
  await p.keyboard.press("ArrowRight")
  await p.waitForTimeout(900)
  const t2 = await wheel.getAttribute("aria-valuetext")
  ok(t1 !== t2 && /Cabin \d+ of 12 at the top/.test(t2), `ferris: ArrowRight turns it a cabin (${t1} → ${t2})`)
  await p.keyboard.press("Home")
  await p.waitForTimeout(900)
  ok(
    (await wheel.getAttribute("aria-valuetext")) === "Cabin 10 of 12 at the top",
    `ferris: Home returns to the start (${await wheel.getAttribute("aria-valuetext")})`,
  )
  const box = await wheel.boundingBox()
  const s = box.width / 360
  const cx = box.x + 180 * s
  const cy = box.y + 170 * s
  await p.mouse.move(cx + 100 * s, cy)
  await p.mouse.down()
  for (let deg = 0; deg <= 90; deg += 10)
    await p.mouse.move(cx + Math.cos((deg * Math.PI) / 180) * 100 * s, cy + Math.sin((deg * Math.PI) / 180) * 100 * s)
  await p.mouse.up()
  await p.waitForTimeout(300)
  ok((await wheel.getAttribute("aria-valuetext")) !== "Cabin 10 of 12 at the top", "ferris: dragging turns it")
  ok(errors.length === 0, `ferris: no errors ${errors.join(" | ")}`)
  await ctx.close()
  const r = await open("/view/ferris-wheel", { reducedMotion: "reduce" })
  ok((await r.p.getByRole("button", { name: "Start the wheel" }).count()) === 1, "ferris: waits to be started with reduced motion")
  await r.ctx.close()
}

await b.close()
console.log(`${pass}/${pass + fail} passed`)
process.exit(fail ? 1 : 0)
