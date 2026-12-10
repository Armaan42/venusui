// Batch 9 components (Line Chart, Scatter Plot, Hover Card, Histogram, Stacked Bar Chart, Sankey Diagram, Tooltip,
// Transfer List, Currency Input, JSON Viewer) and blocks (Blog, Article, Careers, Integrations, Plan Comparison, Sign-up,
// Settings, Billing, Help Centre, Status): every page in both themes and two widths, then each one's keyboard, pointer and
// screen-reader behaviour.
// Usage: BASE_URL=http://localhost:3211 node tests/site/batch9-check.mjs   (PAGES=0 skips the page sweep, ONLY=a,b limits it)
import { chromium } from "playwright"
import fs from "node:fs"
import path from "node:path"

const BASE = process.env.BASE_URL ?? "http://localhost:3211"
const AXE = fs.readFileSync(path.join(import.meta.dirname, "../../node_modules/axe-core/axe.min.js"), "utf8")
const OUT = path.join(import.meta.dirname, "shots", "batch9")
fs.mkdirSync(OUT, { recursive: true })
let pass = 0
let fail = 0
const ok = (cond, label) => (cond ? pass++ : (fail++, console.log("FAIL", label)))
const only = process.env.ONLY?.split(",")
const run = (name) => !only || only.includes(name)

// Components with their usage example; blocks have none and are documented under /blocks.
const COMPONENTS = {
  "line-chart": "savings-goal",
  "scatter-plot": "flat-hunting",
  "hover-card": "release-notes",
  histogram: "order-values",
  "stacked-bar-chart": "support-tickets",
  "sankey-diagram": "household-budget",
  tooltip: "metric-definitions",
  "transfer-list": "export-columns",
  "currency-input": "invoice-lines",
  "json-viewer": "webhook-log",
  "blog-01": null,
  "article-01": null,
  "careers-01": null,
  "integrations-01": null,
  "comparison-01": null,
  "signup-01": null,
  "settings-01": null,
  "billing-01": null,
  "help-01": null,
  "status-01": null,
}

const b = await chromium.launch()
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
        for (const url of [`/view/${name}?theme=${theme}`, ...(example ? [`/view/${name}/${example}?theme=${theme}`] : [])]) {
          const tag = `${url} ${width}`
          const { ctx, p, errors, status } = await open(url, { viewport: { width, height: 860 } })
          ok(status === 200, `${tag} status ${status}`)
          ok((await p.evaluate(() => document.documentElement.classList.contains("dark"))) === (theme === "dark"), `${tag} theme`)
          ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${tag} overflow`)
          const v = await axe(p)
          ok(v.length === 0, `${tag} axe ${v.join(" ;; ").slice(0, 400)}`)
          ok(errors.length === 0, `${tag} console ${errors.join(" | ").slice(0, 300)}`)
          if (width === 1440 || (example && url.includes(example)))
            await p.screenshot({ path: path.join(OUT, `${name}${example && url.includes(example) ? "-usage" : ""}-${theme}-${width}.png`) })
          await ctx.close()
        }
    const docs = example === null ? `/blocks/${name}` : `/components/${name}`
    const d = await open(docs)
    ok(d.status === 200 && (await d.p.locator("h1").innerText()).length > 0, `${docs} docs page`)
    // Code-block comment colour is fixed site-wide in PR #107 (platform-fixes), which has its own check.
    const v = (await axe(d.p))
      .map((x) => x.replace(/(^color-contrast: |\s\|\s)\.line:nth-child\(\d+\) > span/g, "$1"))
      .filter((x) => x !== "color-contrast: ")
    ok(v.length === 0, `${docs} docs axe ${v.join(" ;; ").slice(0, 300)}`)
    ok(d.errors.length === 0, `${docs} docs console ${d.errors.join(" | ")}`)
    await d.ctx.close()
  }

const live = (root) => root.locator("[aria-live]").first().innerText()

// --- Line Chart
if (run("line-chart")) {
  const { ctx, p, errors } = await open("/view/line-chart")
  const root = p.locator("[data-slot=line-chart]")
  await root.locator("[role=group]").focus()
  await p.keyboard.press("Home")
  await p.waitForTimeout(120)
  ok(/^W1:/.test(await live(root)), `line: Home reads the first week (${await live(root)})`)
  await p.keyboard.press("ArrowRight")
  await p.waitForTimeout(120)
  ok(/^W2:/.test(await live(root)), "line: ArrowRight reads the next week")
  await p.keyboard.press("End")
  await p.waitForTimeout(120)
  ok(/^W12:/.test(await live(root)), "line: End reads the last week")
  const toggle = root.getByRole("button", { name: "Harbour Street" })
  await toggle.click()
  ok((await toggle.getAttribute("aria-pressed")) === "false", "line: legend hides a series")
  await root.getByRole("button", { name: "Market Square" }).click()
  ok(
    (await root.getByRole("button", { name: "Market Square" }).getAttribute("aria-pressed")) === "true",
    "line: the last series can't be hidden",
  )
  ok((await root.locator("table tbody tr").count()) === 12, "line: table has a row per week")
  ok(errors.length === 0, `line: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Scatter Plot
if (run("scatter-plot")) {
  const { ctx, p, errors } = await open("/view/scatter-plot")
  const root = p.locator("[data-slot=scatter-plot]")
  await root.locator("[role=group]").first().focus()
  await p.keyboard.press("Home")
  await p.waitForTimeout(120)
  ok(/Welcome series/.test(await live(root)), `scatter: Home reads the leftmost point (${await live(root)})`)
  await p.keyboard.press("End")
  await p.waitForTimeout(120)
  ok(/Video teaser/.test(await live(root)), "scatter: End reads the rightmost point")
  ok(/r = /.test(await root.innerText()), "scatter: trend line is described")
  ok((await root.locator("table tbody tr").count()) === 10, "scatter: table has a row per point")
  ok(errors.length === 0, `scatter: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Hover Card
if (run("hover-card")) {
  const { ctx, p, errors } = await open("/view/hover-card")
  const link = p.getByRole("link", { name: "Priya Natarajan" })
  const card = p.getByRole("group", { name: "Preview" })
  await link.focus()
  await p.waitForTimeout(800)
  ok(await card.isVisible(), "hover card: opens on focus")
  ok((await link.getAttribute("aria-describedby")) === (await card.getAttribute("id")), "hover card: trigger is described by the card")
  await p.keyboard.press("Tab")
  ok((await focusedLabel(p)) === "View profile", `hover card: Tab moves into the card (${await focusedLabel(p)})`)
  ok(await card.isVisible(), "hover card: stays open while focus is inside")
  await p.keyboard.press("Escape")
  await p.waitForTimeout(100)
  ok(!(await card.isVisible()), "hover card: Escape closes it")
  await p.mouse.move(5, 5)
  await link.hover()
  await p.waitForTimeout(250)
  ok(!(await card.isVisible()), "hover card: waits before opening")
  await p.waitForTimeout(500)
  ok(await card.isVisible(), "hover card: opens on hover")
  const box = await card.boundingBox()
  await p.mouse.move(box.x + 20, box.y + 20, { steps: 4 })
  await p.waitForTimeout(400)
  ok(await card.isVisible(), "hover card: stays open with the pointer on it")
  await p.mouse.move(5, 5)
  await p.waitForTimeout(400)
  ok(!(await card.isVisible()), "hover card: closes after the pointer leaves")
  ok(errors.length === 0, `hover card: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Histogram
if (run("histogram")) {
  const { ctx, p, errors } = await open("/view/histogram")
  const root = p.locator("[data-slot=histogram]")
  await root.locator("[role=group]").focus()
  await p.keyboard.press("Home")
  await p.waitForTimeout(120)
  const first = await live(root)
  ok(/h to .*h: \d+ \(\d+%\)/.test(first), `histogram: Home reads the first bar (${first})`)
  await p.keyboard.press("End")
  await p.waitForTimeout(120)
  ok((await live(root)) !== first, "histogram: End reads the last bar")
  const rows = await root.locator("table tbody tr").count()
  ok(rows >= 4 && rows <= 14, `histogram: sensible number of bars (${rows})`)
  const counts = await root.locator("table tbody td").allInnerTexts()
  ok(counts.reduce((a, c) => a + Number(c), 0) === 120, "histogram: every value is counted once")
  ok(/Median: \d/.test(await root.innerText()) && /48h promise/.test(await root.innerText()), "histogram: median and marker are labelled")
  ok(errors.length === 0, `histogram: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Stacked Bar Chart
if (run("stacked-bar-chart")) {
  const { ctx, p, errors } = await open("/view/stacked-bar-chart")
  const root = p.locator("[data-slot=stacked-bar-chart]")
  await root.locator("[role=group]").focus()
  await p.keyboard.press("End")
  await p.waitForTimeout(120)
  ok(
    /^Dec: Search 560, Referral 470, Social 300, Direct 240\. Total 1,570\.$/.test(await live(root)),
    `stacked: End reads December (${await live(root)})`,
  )
  ok(
    (await root.locator("svg text").evaluateAll((els) => els.map((e) => e.textContent))).includes("1,570"),
    "stacked: totals are written above bars",
  )
  await p.getByRole("radio", { name: "Share" }).click()
  await p.waitForTimeout(150)
  const ticks = await root.locator("svg text").evaluateAll((els) => els.map((e) => e.textContent))
  ok(ticks.includes("100%") && !ticks.includes("1,570"), "stacked: percent mode shows shares and drops totals")
  await root.locator("[role=group]").focus()
  await p.keyboard.press("Home")
  await p.waitForTimeout(120)
  ok(/Search 42% \(420\)/.test(await live(root)), `stacked: percent readout gives share and amount (${await live(root)})`)
  const social = root.getByRole("button", { name: "Social" })
  await social.click()
  ok((await social.getAttribute("aria-pressed")) === "false", "stacked: legend hides a part")
  ok((await root.locator("table tbody tr").count()) === 6, "stacked: table has a row per month")
  ok(errors.length === 0, `stacked: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Sankey Diagram
if (run("sankey-diagram")) {
  const { ctx, p, errors } = await open("/view/sankey-diagram")
  const root = p.locator("[data-slot=sankey-diagram]")
  await root.locator("[role=group]").focus()
  await p.keyboard.press("Home")
  await p.waitForTimeout(120)
  ok(/^Search, 5,200\. Out to Product page 5,200\.$/.test(await live(root)), `sankey: Home reads the first source (${await live(root)})`)
  await p.keyboard.press("ArrowRight")
  await p.waitForTimeout(120)
  const product = await live(root)
  ok(/^Product page, 10,000\. In from .* Out to /.test(product), `sankey: ArrowRight moves to the next stage (${product})`)
  await p.keyboard.press("ArrowRight")
  await p.waitForTimeout(120)
  ok(/^(Basket|Left|Bought|Abandoned),/.test(await live(root)), `sankey: ArrowRight again reaches the next column (${await live(root)})`)
  await p.keyboard.press("ArrowDown")
  await p.waitForTimeout(120)
  ok((await live(root)) !== product, "sankey: ArrowDown moves within the column")
  ok((await root.locator("table tbody tr").count()) === 7, "sankey: table has a row per flow")
  const ends = await p.evaluate(() => {
    const rects = [...document.querySelectorAll("[data-slot=sankey-diagram] svg g > rect")].map((r) => +r.getAttribute("x"))
    return Math.max(...rects)
  })
  const width = await root.locator("[role=group]").evaluate((el) => el.offsetWidth)
  ok(Math.abs(ends + 12 - width) < 2, "sankey: end stages sit in the last column")
  ok(errors.length === 0, `sankey: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Tooltip
if (run("tooltip")) {
  const { ctx, p, errors } = await open("/view/tooltip")
  const bold = p.getByRole("button", { name: "Bold" })
  const tipId = (await bold.getAttribute("aria-describedby")).split(" ").pop()
  const tip = p.locator(`[id="${tipId}"]`)
  ok((await tip.getAttribute("role")) === "tooltip" && (await tip.isHidden()), "tooltip: described while hidden")
  ok((await bold.evaluate((el) => el.closest("[data-slot]")?.getAttribute("data-slot"))) === "tooltip", "tooltip: wraps the trigger")
  await p.mouse.click(5, 5)
  await p.keyboard.press("Tab")
  await p.waitForTimeout(100)
  ok((await focusedLabel(p)) === "Bold" && (await tip.isVisible()), "tooltip: keyboard focus shows it at once")
  ok(/Bold\s+Ctrl B/.test(await tip.innerText()), "tooltip: shows its content")
  await p.keyboard.press("Escape")
  await p.waitForTimeout(80)
  ok(await tip.isHidden(), "tooltip: Escape hides it")
  ok((await focusedLabel(p)) === "Bold", "tooltip: Escape keeps focus on the trigger")
  await p.keyboard.press("Tab")
  await p.mouse.move(5, 5)
  const italic = p.getByRole("button", { name: "Italic" })
  const italicTip = p.locator(`[id="${(await italic.getAttribute("aria-describedby")).split(" ").pop()}"]`)
  await p.keyboard.press("Shift+Tab")
  await p.locator("body").evaluate(() => document.activeElement.blur())
  await p.waitForTimeout(400)
  const underline = p.getByRole("button", { name: "Underline" })
  await underline.hover()
  await p.waitForTimeout(200)
  const underlineTip = p.locator(`[id="${(await underline.getAttribute("aria-describedby")).split(" ").pop()}"]`)
  ok(await underlineTip.isHidden(), "tooltip: hover waits before showing")
  await p.waitForTimeout(500)
  ok(await underlineTip.isVisible(), "tooltip: hover shows it")
  const box = await underlineTip.boundingBox()
  const trigger = await underline.boundingBox()
  ok(box.y + box.height <= trigger.y, "tooltip: sits above the trigger")
  await italic.hover()
  await p.waitForTimeout(150)
  ok((await italicTip.isVisible()) && (await underlineTip.isHidden()), "tooltip: moving to a neighbour switches at once")
  ok(errors.length === 0, `tooltip: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Transfer List
if (run("transfer-list")) {
  const { ctx, p, errors } = await open("/view/transfer-list")
  const everyone = p.getByRole("listbox", { name: "Everyone" })
  const project = p.getByRole("listbox", { name: "On this project" })
  ok((await project.getByRole("option").count()) === 2, "transfer: starts with the chosen ids")
  await everyone.getByRole("option", { name: /Priya Natarajan/ }).click()
  ok((await everyone.getByRole("option", { name: /Priya Natarajan/ }).getAttribute("aria-selected")) === "true", "transfer: click selects")
  await p.getByRole("button", { name: "Move selected to On this project" }).click()
  ok((await project.getByRole("option", { name: /Priya Natarajan/ }).count()) === 1, "transfer: move selected")
  ok(
    /Moved 1 to On this project/.test(await p.locator("[data-slot=transfer-list] [role=status]").innerText()),
    "transfer: move is announced",
  )
  await project.focus()
  await p.keyboard.press("Home")
  await p.keyboard.press(" ")
  await p.keyboard.press("Enter")
  await p.waitForTimeout(100)
  ok((await project.getByRole("option").count()) === 2, "transfer: Space selects and Enter moves back")
  await p.getByRole("button", { name: "Move all to On this project" }).click()
  ok((await project.getByRole("option").count()) === 6, "transfer: move all stops at the limit")
  ok(/up to 6/.test(await p.locator("[data-slot=transfer-list] [role=status]").innerText()), "transfer: limit is announced")
  ok((await everyone.getByRole("option", { name: /Grace Lin/ }).count()) === 1, "transfer: disabled items stay put")
  await p.getByRole("searchbox", { name: "Search everyone" }).fill("grace")
  ok((await everyone.getByRole("option").count()) === 1, "transfer: search filters a side")
  await project.getByRole("option").first().dblclick()
  ok((await project.getByRole("option").count()) === 5, "transfer: double-click moves an item")
  ok(errors.length === 0, `transfer: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Currency Input
if (run("currency-input")) {
  const { ctx, p, errors } = await open("/view/currency-input")
  const input = p.getByRole("textbox", { name: "Budget" })
  ok((await input.inputValue()) === "1,250.00", `currency: formats the starting amount (${await input.inputValue()})`)
  await input.fill("2.5k")
  await p.keyboard.press("Tab")
  ok((await input.inputValue()) === "2,500.00", `currency: reads shorthand (${await input.inputValue()})`)
  ok(/Saved as £2,500\.00/.test(await p.locator("body").innerText()), "currency: reports the number")
  await input.fill("lots")
  await p.keyboard.press("Tab")
  ok((await input.getAttribute("aria-invalid")) === "true", "currency: flags text that isn't an amount")
  ok(/Enter an amount, like 1,250\.00/.test(await p.locator("[data-slot=currency-input]").innerText()), "currency: explains the error")
  await input.fill("50")
  await p.keyboard.press("Enter")
  ok(/Enter at least £100\.00/.test(await p.locator("[data-slot=currency-input]").innerText()), "currency: checks the minimum")
  await input.fill("1000")
  await p.keyboard.press("Enter")
  await p.keyboard.press("ArrowUp")
  ok((await input.inputValue()) === "1,050.00", `currency: ArrowUp adds a step (${await input.inputValue()})`)
  await p.keyboard.press("Shift+ArrowDown")
  ok((await input.inputValue()) === "550.00", "currency: Shift moves ten steps")
  await p.getByRole("combobox", { name: "Currency" }).selectOption("JPY")
  ok(
    (await input.inputValue()) === "550" && /¥/.test(await p.locator("[data-slot=currency-input]").innerText()),
    "currency: yen has no decimals",
  )
  ok(errors.length === 0, `currency: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- JSON Viewer
if (run("json-viewer")) {
  const { ctx, p, errors } = await open("/view/json-viewer")
  const tree = p.getByRole("tree", { name: "Order response" })
  const items = tree.getByRole("treeitem")
  ok((await items.count()) === 10, `json: opens one level (${await items.count()})`)
  await items.first().focus()
  await p.keyboard.press("ArrowDown")
  ok(/^id: "ord_7Hk2pQ", string$/.test(await focusedLabel(p)), `json: ArrowDown reads the next row (${await focusedLabel(p)})`)
  await p.keyboard.press("End")
  ok(/^shipping: object, 3 keys$/.test(await focusedLabel(p)), `json: End reaches the last row (${await focusedLabel(p)})`)
  await p.keyboard.press("ArrowRight")
  ok((await tree.getByRole("treeitem", { name: /^shipping/ }).getAttribute("aria-expanded")) === "true", "json: ArrowRight opens")
  await p.keyboard.press("ArrowRight")
  ok(/^method: "tracked-48", string$/.test(await focusedLabel(p)), "json: ArrowRight again goes in")
  await p.keyboard.press("ArrowLeft")
  ok(/^shipping/.test(await focusedLabel(p)), "json: ArrowLeft goes up")
  ok(/data\.shipping$/.test(await p.locator("[data-slot=json-viewer] code").innerText()), "json: shows the path of the current row")
  await p.getByRole("button", { name: "Expand all" }).click()
  ok((await items.count()) === 33, `json: expand all (${await items.count()})`)
  await p.getByRole("button", { name: "Collapse all" }).click()
  ok((await items.count()) === 1, "json: collapse all")
  ok(errors.length === 0, `json: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Blog
if (run("blog-01")) {
  const { ctx, p, errors } = await open("/view/blog-01")
  const grid = p.locator("section ul").last()
  ok((await grid.locator("article").count()) === 6, "blog: six posts")
  await p.getByRole("button", { name: "Stories" }).click()
  ok((await grid.locator("article").count()) === 2, "blog: topic filter")
  ok((await p.getByRole("status").innerText()) === "2 posts in Stories", "blog: count is announced")
  ok((await p.getByRole("button", { name: "Stories" }).getAttribute("aria-pressed")) === "true", "blog: filter is pressed")
  ok(
    (await p.locator("img").evaluateAll((imgs) => imgs.filter((i) => !i.complete || i.naturalWidth === 0).length)) === 0,
    "blog: photos load",
  )
  ok(errors.length === 0, `blog: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Article
if (run("article-01")) {
  const { ctx, p, errors } = await open("/view/article-01")
  ok((await p.getByRole("navigation", { name: "On this page" }).getByRole("link").count()) === 5, "article: contents list")
  await p.evaluate(() => document.getElementById("crossing-below").scrollIntoView({ block: "start" }))
  await p.waitForTimeout(400)
  const current = await p.locator("a[aria-current=location]:visible").innerText()
  ok(current === "Crossing below the pool", `article: contents follow the reading position (${current})`)
  const author = p.getByRole("link", { name: "Ines Okafor" }).first()
  await author.focus()
  await p.waitForTimeout(800)
  ok(await p.getByRole("group", { name: "Preview" }).isVisible(), "article: author card opens on focus")
  ok(errors.length === 0, `article: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Careers
if (run("careers-01")) {
  const { ctx, p, errors } = await open("/view/careers-01")
  const status = p.getByRole("status")
  ok((await status.innerText()) === "8 roles", "careers: all roles")
  await p.getByRole("checkbox", { name: "Remote only" }).check()
  ok((await status.innerText()) === "4 roles", `careers: remote filter (${await status.innerText()})`)
  await p.getByRole("combobox", { name: "Location" }).selectOption("London")
  ok((await status.innerText()) === "0 roles" && (await p.getByText("No roles match these filters.").isVisible()), "careers: empty state")
  await p.getByRole("button", { name: "Show all roles" }).click()
  ok((await status.innerText()) === "8 roles", "careers: clear filters")
  ok(errors.length === 0, `careers: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Integrations
if (run("integrations-01")) {
  const { ctx, p, errors } = await open("/view/integrations-01")
  await p.getByRole("searchbox", { name: "Search integrations" }).fill("pay")
  ok(
    (await p.locator("ul li h3").allInnerTexts()).join() === "Yarrowpay",
    `integrations: search (${(await p.locator("ul li h3").allInnerTexts()).join()})`,
  )
  const connect = p.getByRole("button", { name: "Connect Yarrowpay" })
  await connect.click()
  ok(
    (await connect.getAttribute("aria-pressed")) === "true" && /Connected/.test(await connect.innerText()),
    "integrations: connect toggles",
  )
  ok(/3 connected/.test(await p.locator("header").innerText()), "integrations: connected count")
  await p.getByRole("searchbox", { name: "Search integrations" }).fill("")
  await p.getByRole("button", { name: /^Files/ }).click()
  ok((await p.locator("ul li h3").count()) === 2, "integrations: category filter")
  ok(errors.length === 0, `integrations: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Plan comparison
if (run("comparison-01")) {
  const { ctx, p, errors } = await open("/view/comparison-01")
  const team = p.locator("th[scope=col]", { hasText: /^Team/ })
  ok(/£10/.test(await team.innerText()), "comparison: yearly price by default")
  await p.getByRole("radio", { name: "Monthly" }).click()
  ok(/£12/.test(await team.innerText()), "comparison: monthly price")
  ok((await p.getByRole("rowheader").count()) === 12, "comparison: a row header per feature")
  await ctx.close()
  const m = await open("/view/comparison-01", { viewport: { width: 390, height: 860 } })
  ok(!(await m.p.locator("th[scope=col]", { hasText: /^Clinic/ }).isVisible()), "comparison: phones show one plan")
  await m.p.getByRole("button", { name: "Clinic" }).click()
  ok(await m.p.locator("th[scope=col]", { hasText: /^Clinic/ }).isVisible(), "comparison: plan tabs switch the column")
  ok(errors.length === 0 && m.errors.length === 0, `comparison: no errors ${[...errors, ...m.errors].join(" | ")}`)
  await m.ctx.close()
}

// --- Sign-up
if (run("signup-01")) {
  const { ctx, p, errors } = await open("/view/signup-01")
  await p.getByLabel("Full name").fill("Dana Ito")
  await p.getByLabel("Work email").fill("dana@example.com")
  await p.getByLabel("Password", { exact: true }).fill("tidewell-river-42")
  await p.getByRole("button", { name: "Create account" }).click()
  ok((await p.locator("section [role=alert]").innerText()) === "Accept the terms to continue.", "signup: terms are required")
  ok((await p.getByRole("checkbox").getAttribute("aria-invalid")) === "true", "signup: terms checkbox is marked invalid")
  await p.getByRole("checkbox").check()
  await p.getByRole("button", { name: "Create account" }).click()
  ok(/isn’t connected/.test(await p.getByRole("status").last().innerText()), "signup: says when it isn't connected")
  ok(errors.length === 0, `signup: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Settings
if (run("settings-01")) {
  const { ctx, p, errors } = await open("/view/settings-01")
  const save = p.getByRole("button", { name: "Save profile" })
  ok(await save.isDisabled(), "settings: nothing to save at first")
  await p.getByLabel("Job title").fill("Clinic director")
  await save.click()
  ok((await p.getByRole("status").last().innerText()) === "Profile saved.", "settings: saves the profile")
  await p.getByRole("tab", { name: "Profile" }).focus()
  await p.keyboard.press("ArrowDown")
  ok((await p.getByRole("tab", { name: "Notifications" }).getAttribute("aria-selected")) === "true", "settings: arrow keys switch tabs")
  ok((await focusedLabel(p)) === "Notifications", "settings: focus follows the tab")
  ok((await p.getByRole("switch").count()) === 5, "settings: notification switches")
  ok(await p.getByText("From", { exact: true }).isVisible(), "settings: quiet hours times")
  await p.getByRole("switch", { name: "Pause push notifications" }).click()
  ok(!(await p.getByText("From", { exact: true }).isVisible()), "settings: quiet hours hide when off")
  await p.getByRole("tab", { name: "Security" }).click()
  await p.getByRole("button", { name: "Sign out everywhere else" }).click()
  ok((await p.getByRole("button", { name: /^Sign out of/ }).count()) === 0, "settings: signs out other devices")
  ok(errors.length === 0, `settings: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Billing
if (run("billing-01")) {
  const { ctx, p, errors } = await open("/view/billing-01")
  ok((await p.getByRole("meter").count()) === 3, "billing: three usage meters")
  ok(
    (await p.getByRole("meter", { name: "Text reminders" }).getAttribute("aria-valuetext")) === "1,240 of 2,000",
    "billing: meters say their values",
  )
  ok((await p.getByRole("region", { name: "Invoices" }).locator("tbody tr").count()) === 5, "billing: invoices")
  ok((await p.locator("[data-slot=line-chart]").count()) === 1, "billing: usage chart")
  ok(errors.length === 0, `billing: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Help centre
if (run("help-01")) {
  const { ctx, p, errors } = await open("/view/help-01")
  await p.getByRole("button", { name: /Search articles and topics/ }).click()
  await p.waitForTimeout(200)
  await p.keyboard.type("refund")
  await p.waitForTimeout(200)
  ok((await p.getByRole("option", { name: /Refund a patient/ }).count()) === 1, "help: search finds the article")
  await p.keyboard.press("Enter")
  await p.waitForTimeout(300)
  ok(p.url().endsWith("#help/refund-a-patient"), `help: Enter opens it (${p.url()})`)
  await p.locator("body").press("Control+k")
  await p.waitForTimeout(200)
  ok(await p.getByRole("dialog").isVisible(), "help: Ctrl K opens the search")
  ok((await p.getByRole("link", { name: /^(Bookings and calendars|Payments and invoices)$/ }).count()) === 2, "help: topic links")
  ok(errors.length === 0, `help: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Status
if (run("status-01")) {
  const { ctx, p, errors } = await open("/view/status-01")
  const strip = p.getByRole("group", { name: /^Parcel tracking updates, last 90 days/ })
  await strip.focus()
  await p.waitForTimeout(120)
  const readout = strip.locator("xpath=..").locator("[aria-live]")
  ok(/^10 Dec 2026: 99\.\d\d% uptime\./.test(await readout.innerText()), `status: focus reads today (${await readout.innerText()})`)
  await p.keyboard.press("Home")
  await p.waitForTimeout(120)
  ok(/^12 Sept? 2026:/.test(await readout.innerText()), `status: Home reads 90 days ago (${await readout.innerText()})`)
  await p.keyboard.press("PageDown")
  await p.waitForTimeout(120)
  ok(/^19 Sept? 2026:/.test(await readout.innerText()), "status: PageDown jumps a week")
  ok(/19 Sept? 2026/.test(await strip.locator("xpath=..").innerText()), "status: day tooltip is shown")
  ok((await p.getByRole("group", { name: / last 90 days/ }).count()) === 6, "status: a strip per service")
  ok(/delayed/.test(await p.locator("h2").first().innerText()), "status: banner names the problem")
  ok(errors.length === 0, `status: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

await b.close()
console.log(`${pass}/${pass + fail} passed`)
process.exit(fail ? 1 : 0)
