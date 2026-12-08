// Batch 6 (Command Menu, Context Menu, Tree View, Color Picker, Resizable Panels, Mention Input,
// Time Picker, Notification Inbox): every page in both themes and two widths, then each component's
// keyboard, pointer and screen-reader behaviour.
// Usage: BASE_URL=http://localhost:3211 node tests/site/batch6-check.mjs   (PAGES=0 skips the page sweep)
import { chromium } from "playwright"
import fs from "node:fs"
import path from "node:path"

const BASE = process.env.BASE_URL ?? "http://localhost:3211"
const AXE = fs.readFileSync(path.join(import.meta.dirname, "../../node_modules/axe-core/axe.min.js"), "utf8")
const OUT = path.join(import.meta.dirname, "shots", "batch6")
fs.mkdirSync(OUT, { recursive: true })
let pass = 0
let fail = 0
const ok = (cond, label) => (cond ? pass++ : (fail++, console.log("FAIL", label)))
const only = process.env.ONLY?.split(",")
const run = (name) => !only || only.includes(name)

const COMPONENTS = {
  "command-menu": "task-app",
  "context-menu": "file-manager",
  "tree-view": "api-docs",
  "color-picker": "brand-settings",
  "resizable-panels": "email-client",
  "mention-input": "task-comments",
  "time-picker": "meeting-scheduler",
  "notification-inbox": "dashboard-header",
}

const b = await chromium.launch()
const open = async (url, opts = {}) => {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 }, ...opts })
  const p = await ctx.newPage()
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  // On the dev server Next.js logs a notice for every preview page; the production build doesn't.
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
const focused = (p) => p.evaluate(() => document.activeElement?.textContent?.trim().slice(0, 60) ?? "")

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
          if (width === 1440) await p.screenshot({ path: path.join(OUT, `${name}${url.includes(example) ? "-usage" : ""}-${theme}.png`) })
          await ctx.close()
        }
    const d = await open(`/components/${name}`)
    ok(d.status === 200 && (await d.p.locator("h1").innerText()).length > 0, `/components/${name} docs page`)
    const v = await axe(d.p)
    ok(v.length === 0, `/components/${name} docs axe ${v.join(" ;; ").slice(0, 300)}`)
    ok(d.errors.length === 0, `/components/${name} docs console ${d.errors.join(" | ")}`)
    await d.ctx.close()
  }

// --- Command Menu
if (run("command-menu")) {
  const { ctx, p, errors } = await open("/view/command-menu")
  const dialog = p.locator("dialog[aria-label='Command menu']")
  const input = dialog.getByRole("combobox")
  await p.keyboard.press("Control+k")
  await p.waitForTimeout(250)
  ok(await dialog.evaluate((d) => d.open && d.matches(":modal")), "cmd: Ctrl+K opens a modal dialog")
  ok(await input.evaluate((el) => el === document.activeElement), "cmd: focus in the search box")
  ok((await dialog.getByRole("option").count()) === 9, "cmd: every item listed with no query")
  const v = await axe(p, "dialog")
  ok(v.length === 0, `cmd: axe with menu open ${v.join(" ;; ")}`)
  await input.fill("invoice")
  ok((await dialog.getByRole("option").allInnerTexts()).join("|") === "Billing", "cmd: keywords find items (invoice → Billing)")
  await input.fill("se")
  const names = (await dialog.getByRole("option").allInnerTexts()).map((t) => t.split("\n")[0])
  ok(names[0] === "Settings", `cmd: label starting with the query ranks first (${names})`)
  ok((await dialog.locator("mark").first().innerText()).toLowerCase() === "se", "cmd: match highlighted")
  ok(
    (await dialog.locator("[aria-live]").innerText()) === `${names.length} ${names.length === 1 ? "result" : "results"}`,
    "cmd: result count announced",
  )
  await input.fill("s")
  const firstId = await input.getAttribute("aria-activedescendant")
  ok(!!firstId && (await p.locator(`[id="${firstId}"]`).getAttribute("aria-selected")) === "true", "cmd: active option is the one selected")
  await input.press("ArrowDown")
  ok((await input.getAttribute("aria-activedescendant")) !== firstId, "cmd: ArrowDown moves")
  await input.press("ArrowUp")
  ok((await input.getAttribute("aria-activedescendant")) === firstId, "cmd: ArrowUp moves back")
  await input.fill("zzqq")
  ok((await dialog.getByText("No results").count()) === 1, "cmd: empty state")
  await input.fill("bill")
  await input.press("Enter")
  await p.waitForTimeout(200)
  ok(!(await dialog.evaluate((d) => d.open)), "cmd: Enter chooses and closes")
  ok((await p.locator("p[aria-live]").innerText()).includes("Billing"), "cmd: chosen item reported")
  await p.keyboard.press("Control+k")
  await p.waitForTimeout(200)
  ok((await input.inputValue()) === "", "cmd: reopening starts fresh")
  await p.keyboard.press("Escape")
  await p.waitForTimeout(200)
  ok(!(await dialog.evaluate((d) => d.open)), "cmd: Escape closes")
  await p.getByRole("button", { name: /Search or jump/ }).click()
  await p.waitForTimeout(200)
  await p.mouse.click(10, 10)
  await p.waitForTimeout(200)
  ok(!(await dialog.evaluate((d) => d.open)), "cmd: click outside closes")
  ok((await focused(p)).startsWith("Search or jump"), `cmd: focus returns to the button (${await focused(p)})`)
  ok(errors.length === 0, `cmd: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Context Menu
if (run("context-menu")) {
  const { ctx, p, errors } = await open("/view/context-menu")
  const area = p.locator("div[aria-haspopup=menu]")
  const box = await area.boundingBox()
  await p.mouse.click(box.x + 40, box.y + 40, { button: "right" })
  await p.waitForTimeout(200)
  const menu = p.getByRole("menu", { name: "Photo actions" })
  const mb = await menu.boundingBox()
  ok(Math.abs(mb.x - (box.x + 40)) < 3 && Math.abs(mb.y - (box.y + 40)) < 3, "ctx: opens at the pointer")
  ok(await menu.evaluate((el) => el === document.activeElement), "ctx: menu takes focus")
  const v = await axe(p, "[role=menu]")
  ok(v.length === 0, `ctx: axe with menu open ${v.join(" ;; ")}`)
  await p.keyboard.press("ArrowDown")
  ok((await focused(p)).startsWith("Rename"), `ctx: ArrowDown skips the label (${await focused(p)})`)
  await p.keyboard.press("d")
  ok((await focused(p)).startsWith("Duplicate"), "ctx: typing jumps (d → Duplicate)")
  await p.keyboard.press("d")
  ok((await focused(p)).startsWith("Download"), "ctx: typing again moves on (d → Download)")
  await p.keyboard.press("ArrowDown")
  await p.keyboard.press("ArrowRight")
  await p.waitForTimeout(150)
  const sub = p.getByRole("menu", { name: "Share" })
  ok(await sub.isVisible(), "ctx: ArrowRight opens the sub-menu")
  ok(
    (await focused(p)) === "Share" || (await sub.evaluate((el) => el.contains(document.activeElement))),
    "ctx: focus moves into the sub-menu",
  )
  await p.keyboard.press("ArrowDown")
  ok((await focused(p)).startsWith("Copy link"), `ctx: sub-menu items reachable (${await focused(p)})`)
  await p.keyboard.press("ArrowLeft")
  await p.waitForTimeout(100)
  ok((await sub.count()) === 0 && (await focused(p)).startsWith("Share"), "ctx: ArrowLeft closes it and returns to Share")
  await p.keyboard.press("End")
  ok((await focused(p)).startsWith("Move to bin"), "ctx: End jumps to the last item")
  const starred = menu.getByRole("menuitemcheckbox", { name: "Starred" })
  await starred.click()
  ok((await starred.getAttribute("aria-checked")) === "true" && (await menu.isVisible()), "ctx: checkbox toggles and the menu stays open")
  await menu.getByRole("menuitem", { name: /Rename/ }).click()
  await p.waitForTimeout(150)
  ok((await menu.count()) === 0, "ctx: choosing an item closes the menu")
  ok((await p.locator("p[aria-live]").innerText()).includes("Rename"), "ctx: the item's action ran")
  ok(await area.evaluate((el) => el === document.activeElement), "ctx: focus returns to the area")
  await area.focus()
  await p.keyboard.press("Shift+F10")
  await p.waitForTimeout(150)
  ok(await menu.isVisible(), "ctx: Shift+F10 opens it from the keyboard")
  await p.keyboard.press("Escape")
  await p.waitForTimeout(150)
  ok((await menu.count()) === 0 && (await area.evaluate((el) => el === document.activeElement)), "ctx: Escape closes and refocuses")
  await p.mouse.click(1270, 850, { button: "right" })
  await p.mouse.click(box.x + box.width - 5, box.y + box.height - 5, { button: "right" })
  await p.waitForTimeout(200)
  const edge = await menu.boundingBox()
  ok(edge.x + edge.width <= 1280 && edge.y + edge.height <= 860, "ctx: flips to stay on screen near an edge")
  await p.mouse.click(5, 5)
  await p.waitForTimeout(150)
  ok((await menu.count()) === 0, "ctx: click outside closes")
  ok(errors.length === 0, `ctx: no errors ${errors.join(" | ")}`)
  await ctx.close()

  const t = await open("/view/context-menu", { hasTouch: true, viewport: { width: 390, height: 800 } })
  const tb = await t.p.locator("div[aria-haspopup=menu]").boundingBox()
  const cdp = await t.ctx.newCDPSession(t.p)
  const at = { x: tb.x + 60, y: tb.y + 60 }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] })
  await t.p.waitForTimeout(650)
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
  await t.p.waitForTimeout(200)
  ok((await t.p.getByRole("menu").count()) === 1, "ctx: long press opens it on touch screens")
  const tm = await t.p
    .getByRole("menu")
    .boundingBox()
    .catch(() => null)
  ok(!!tm && tm.x >= 0 && tm.x + tm.width <= 390, "ctx: fits on a phone")
  await t.ctx.close()

  const u = await open("/view/context-menu/file-manager")
  const card = u.p.locator("div[aria-haspopup=menu]", { hasText: "Q4 plan.docx" })
  await card.click({ button: "right" })
  await u.p.getByRole("menuitem", { name: "Delete" }).click()
  await u.p.waitForTimeout(150)
  ok((await u.p.locator("div[aria-haspopup=menu]", { hasText: "Q4 plan.docx" }).count()) === 0, "ctx usage: Delete removes the file")
  await u.ctx.close()
}

// --- Tree View
if (run("tree-view")) {
  const { ctx, p, errors } = await open("/view/tree-view")
  const tree = p.getByRole("tree", { name: "Project files" })
  const item = (name) => tree.getByRole("treeitem", { name, exact: true }).first()
  ok((await item("page.tsx").getAttribute("aria-selected")) === "true", "tree: starts with the chosen file")
  ok((await tree.locator("[tabindex='0']").count()) === 1, "tree: one tab stop")
  await tree.locator("[tabindex='0']").focus()
  await p.keyboard.press("Home")
  ok((await focused(p)).startsWith("app"), "tree: Home goes to the first item")
  const app = tree.locator("[data-id=app]")
  ok((await app.getAttribute("aria-level")) === "1" && (await app.getAttribute("aria-setsize")) === "5", "tree: level and set size")
  await p.keyboard.press("ArrowLeft")
  ok((await app.getAttribute("aria-expanded")) === "false", "tree: ArrowLeft closes a folder")
  await p.waitForTimeout(300)
  ok(
    await tree
      .locator("[data-id='app/page.tsx']")
      .evaluate((el) => !!el.closest("[inert]") && el.closest("ul[role=group]").clientHeight === 0),
    "tree: its children close and can't be reached",
  )
  await p.keyboard.press("ArrowRight")
  ok((await app.getAttribute("aria-expanded")) === "true", "tree: ArrowRight opens it")
  await p.keyboard.press("ArrowRight")
  ok((await focused(p)).startsWith("layout.tsx"), `tree: ArrowRight again moves into it (${await focused(p)})`)
  await p.keyboard.press("ArrowLeft")
  ok((await focused(p)).startsWith("app"), "tree: ArrowLeft from a child goes to its parent")
  await p.keyboard.press("End")
  ok((await focused(p)).startsWith("README.md"), "tree: End goes to the last item")
  await p.keyboard.press("p")
  ok((await focused(p)).startsWith("page.tsx"), `tree: typing jumps to the next match from the top (${await focused(p)})`)
  await p.keyboard.press("p")
  ok((await focused(p)).startsWith("public"), `tree: the same letter again cycles on (${await focused(p)})`)
  await p.keyboard.press("Home")
  await p.keyboard.press("*")
  await p.waitForTimeout(250)
  ok((await tree.locator("[data-id=components]").getAttribute("aria-expanded")) === "true", "tree: * opens every folder at that level")
  await item("README.md").click()
  ok((await item("README.md").getAttribute("aria-selected")) === "true", "tree: click chooses a file")
  ok((await p.locator("p[aria-live]").innerText()) === "README.md", "tree: choice reported")
  await tree.locator("[data-id='components/sidebar.tsx']").focus()
  await p.keyboard.press("Enter")
  ok((await p.locator("p[aria-live]").innerText()) === "components/sidebar.tsx", "tree: Enter chooses")
  await tree.locator("[data-id=components]").focus()
  await p.keyboard.press("Enter")
  await p.waitForTimeout(250)
  ok(
    (await tree.locator("[data-id='components/ui']").evaluate((el) => !!el.closest("[inert]"))) === true,
    "tree: closed folder contents can't be reached",
  )
  ok(errors.length === 0, `tree: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Color Picker
if (run("color-picker")) {
  const { ctx, p, errors } = await open("/view/color-picker")
  const field = p.locator("[data-slot=color-picker]")
  const trigger = field.locator("> button")
  await trigger.click()
  const pop = field.getByRole("dialog")
  ok(await pop.isVisible(), "color: the pop-up opens")
  const v = await axe(p, "[data-slot=color-picker]")
  ok(v.length === 0, `color: axe with the pop-up open ${v.join(" ;; ")}`)
  const hex = pop.getByLabel("Hex code")
  await hex.fill("3b82f6")
  ok(
    (await trigger.innerText()).includes("#3B82F6") || (await trigger.innerText()).toLowerCase().includes("#3b82f6"),
    "color: typing a hex code sets it",
  )
  ok(
    (await p.locator("[role=group][aria-label='Accent colour'] input").inputValue()).toUpperCase() === "#3B82F6",
    "color: the other picker follows the same value",
  )
  await hex.fill("12")
  ok((await hex.getAttribute("aria-invalid")) === "true", "color: incomplete code marked invalid")
  await hex.press("Enter")
  ok((await trigger.innerText()).toUpperCase().includes("#3B82F6"), "color: an invalid code doesn't change the colour")
  const area = pop.getByRole("slider", { name: "Saturation and brightness" })
  const before = await area.getAttribute("aria-valuetext")
  await area.focus()
  await p.keyboard.press("Shift+ArrowLeft")
  const after = await area.getAttribute("aria-valuetext")
  ok(before !== after && /Saturation \d+%, brightness \d+%/.test(after), `color: arrow keys move in the area (${before} → ${after})`)
  const hue = pop.getByRole("slider", { name: "Hue" })
  await hue.focus()
  await p.keyboard.press("Home")
  ok((await hue.getAttribute("aria-valuenow")) === "0", "color: Home sets hue to 0")
  const swatch = pop.getByRole("button", { name: "#A855F7" })
  await swatch.click()
  ok(
    (await swatch.getAttribute("aria-pressed")) === "true" && (await trigger.innerText()).toUpperCase().includes("#A855F7"),
    "color: swatch picks and shows as chosen",
  )
  const contrast = await pop.locator("p.text-xs").last().innerText()
  ok(/text: \d+\.\d:1/.test(contrast), `color: contrast is reported (${contrast})`)
  const ab = await area.boundingBox()
  // Well inside: the corners are rounded.
  await p.mouse.click(ab.x + ab.width * 0.9, ab.y + ab.height * 0.1)
  const picked = (await area.getAttribute("aria-valuetext")).match(/\d+/g).map(Number)
  ok(Math.abs(picked[0] - 90) <= 1 && Math.abs(picked[1] - 90) <= 1, `color: clicking the area picks that spot (${picked})`)
  await p.keyboard.press("Escape")
  await p.waitForTimeout(100)
  ok(
    !(await pop.isVisible().catch(() => false)) && (await trigger.evaluate((el) => el === document.activeElement)),
    "color: Escape closes and refocuses",
  )
  ok(errors.length === 0, `color: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Resizable Panels
if (run("resizable-panels")) {
  const { ctx, p, errors } = await open("/view/resizable-panels")
  const side = p.getByRole("separator", { name: "Resize the sidebar" })
  ok((await side.getAttribute("aria-valuenow")) === "30", "panels: starts at the default size")
  await side.focus()
  await p.keyboard.press("ArrowRight")
  ok((await side.getAttribute("aria-valuenow")) === "32", "panels: ArrowRight grows by 2%")
  await p.keyboard.press("Shift+ArrowRight")
  ok((await side.getAttribute("aria-valuenow")) === "42", "panels: Shift moves by 10%")
  await p.keyboard.press("Home")
  ok((await side.getAttribute("aria-valuenow")) === "18", "panels: Home stops at the minimum")
  await p.keyboard.press("End")
  ok(
    (await side.getAttribute("aria-valuenow")) === "60" && (await side.getAttribute("aria-valuemax")) === "60",
    "panels: End stops at the other panel's minimum",
  )
  await p.keyboard.press("Enter")
  ok((await side.getAttribute("aria-valuenow")) === "30", "panels: Enter resets")
  const sb = await side.boundingBox()
  const total = (await p.locator("[data-slot=resizable-panels]").first().boundingBox()).width
  await p.mouse.move(sb.x + 1, sb.y + sb.height / 2)
  await p.mouse.down()
  await p.mouse.move(sb.x + 1 + total * 0.1, sb.y + sb.height / 2, { steps: 5 })
  await p.mouse.up()
  const dragged = Number(await side.getAttribute("aria-valuenow"))
  ok(dragged >= 39 && dragged <= 41, `panels: dragging moves the divider (${dragged})`)
  await side.dblclick()
  ok((await side.getAttribute("aria-valuenow")) === "30", "panels: double-click resets")
  const con = p.getByRole("separator", { name: "Resize the console" })
  ok((await con.getAttribute("aria-orientation")) === "horizontal", "panels: nested stacked divider")
  await con.focus()
  await p.keyboard.press("ArrowDown")
  ok((await con.getAttribute("aria-valuenow")) === "67", "panels: ArrowDown moves a stacked divider")
  ok(errors.length === 0, `panels: no errors ${errors.join(" | ")}`)
  await ctx.close()

  const u = await open("/view/resizable-panels/email-client")
  const first = u.p.getByRole("separator", { name: "Resize folders" })
  await first.focus()
  await u.p.keyboard.press("Shift+ArrowRight")
  ok((await first.getAttribute("aria-valuenow")) === "28", "panels usage: resized")
  await u.p.reload({ waitUntil: "load" })
  await u.p.waitForTimeout(600)
  ok(
    (await u.p.getByRole("separator", { name: "Resize folders" }).getAttribute("aria-valuenow")) === "28",
    "panels usage: sizes are remembered after reload",
  )
  await u.ctx.close()
}

// --- Mention Input
if (run("mention-input")) {
  const { ctx, p, errors } = await open("/view/mention-input")
  const box = p.getByRole("combobox", { name: "Comment" })
  await box.click()
  await p.keyboard.press("End")
  await p.keyboard.type("@ma")
  await p.waitForTimeout(150)
  const list = p.getByRole("listbox", { name: "People" })
  ok((await box.getAttribute("aria-expanded")) === "true" && (await list.isVisible()), "mention: @ opens suggestions")
  const names = await list.getByRole("option").evaluateAll((els) => els.map((el) => el.querySelector(".font-medium").textContent))
  ok(names[0] === "Marco Serrano" && names[1] === "Marta Novak", `mention: names starting with it come first (${names})`)
  const v = await axe(p, "main")
  ok(v.length === 0, `mention: axe with suggestions open ${v.join(" ;; ")}`)
  await p.keyboard.press("ArrowDown")
  const active = await box.getAttribute("aria-activedescendant")
  ok((await p.locator(`[id="${active}"] .font-medium`).innerText()) === "Marta Novak", "mention: ArrowDown moves")
  await p.keyboard.press("Enter")
  await p.waitForTimeout(150)
  ok((await box.inputValue()) === "Looks good to me. @Marta Novak ", `mention: Enter inserts the name (${await box.inputValue()})`)
  ok((await box.evaluate((el) => el.selectionStart)) === (await box.inputValue()).length, "mention: caret after the mention")
  ok((await list.count()) === 0, "mention: suggestions close")
  ok((await p.locator("mark").allInnerTexts()).join() === "@Marta Novak", "mention: the mention is highlighted")
  ok((await p.locator("p[aria-live]").last().innerText()).includes("Marta Novak"), "mention: reported as tagged")
  await p.keyboard.type("and @t")
  await p.keyboard.press("Tab")
  ok((await box.inputValue()).endsWith("@Tom Ashby "), "mention: Tab inserts too")
  await p.keyboard.type("@zzz")
  await p.waitForTimeout(100)
  ok((await list.innerText()).includes("No one called"), "mention: says when no one matches")
  await p.keyboard.press("Escape")
  ok((await list.count()) === 0 && (await box.inputValue()).endsWith("@zzz"), "mention: Escape closes without changing the text")
  ok(errors.length === 0, `mention: no errors ${errors.join(" | ")}`)
  await ctx.close()

  const u = await open("/view/mention-input/task-comments")
  const ub = u.p.getByRole("combobox", { name: "Add a comment" })
  await ub.click()
  await u.p.keyboard.type("@kof")
  await u.p.keyboard.press("Enter")
  await u.p.keyboard.type("can you check the FAQ wording?")
  await u.p.getByRole("button", { name: "Comment" }).click()
  await u.p.waitForTimeout(150)
  ok((await u.p.getByText("Notified Kofi Mensah").count()) === 1, "mention usage: posting notifies the tagged person")
  await u.ctx.close()
}

// --- Time Picker
if (run("time-picker")) {
  const { ctx, p, errors } = await open("/view/time-picker")
  const meeting = p.locator("[data-slot=time-picker]").first()
  const hour = meeting.getByRole("spinbutton", { name: "Hours" })
  const minute = meeting.getByRole("spinbutton", { name: "Minutes" })
  ok((await hour.innerText()) === "14" && (await minute.innerText()) === "30", "time: shows the value")
  await hour.focus()
  await p.keyboard.type("08")
  ok((await hour.innerText()) === "08", "time: typing sets the hour")
  ok(await minute.evaluate((el) => el === document.activeElement), "time: then moves to minutes")
  await p.keyboard.type("45")
  ok((await minute.innerText()) === "45", "time: typing sets the minutes")
  await p.keyboard.press("ArrowUp")
  ok((await minute.innerText()) === "46", "time: ArrowUp steps")
  await p.keyboard.press("PageDown")
  ok((await minute.innerText()) === "36", "time: PageDown moves 10 minutes")
  ok((await minute.getAttribute("aria-valuetext")) === "08:36", "time: reads the whole time")
  // Expected equivalents, worked out independently with Intl.
  const expected = await p.evaluate(() => {
    const parts = (ms, zone) => {
      const f = new Intl.DateTimeFormat("en-GB", {
        timeZone: zone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(ms)
      const g = (t) => f.find((x) => x.type === t).value
      return { date: `${g("year")}-${g("month")}-${g("day")}`, time: `${g("hour")}:${g("minute")}` }
    }
    const today = parts(Date.now(), "Europe/Lisbon").date
    // Find the instant that reads 08:36 in Lisbon today.
    let t = Date.parse(`${today}T08:36:00Z`)
    for (let i = 0; i < 3; i++) {
      const p = parts(t, "Europe/Lisbon")
      t -= Date.parse(`${p.date}T${p.time}:00Z`) - Date.parse(`${today}T08:36:00Z`)
    }
    return ["America/New_York", "Asia/Kolkata", "Asia/Tokyo"].map((z) => parts(t, z).time)
  })
  const shown = (await meeting.getByRole("list", { name: "The same time elsewhere" }).locator("li span.tabular-nums").allInnerTexts()).map(
    (s) => s.slice(0, 5),
  )
  ok(shown.join() === expected.join(), `time: other cities are right (${shown} vs ${expected})`)
  await meeting.getByRole("button", { name: "Choose from a list" }).click()
  await p.waitForTimeout(150)
  const list = meeting.getByRole("listbox")
  ok(await list.isVisible(), "time: the list opens")
  ok(await list.evaluate((el) => el.contains(document.activeElement)), "time: focus goes into the list")
  const v = await axe(p, "[data-slot=time-picker]")
  ok(v.length === 0, `time: axe with the list open ${v.join(" ;; ")}`)
  await list.getByRole("option", { name: "17:15" }).click()
  ok(
    (await hour.innerText()) === "17" && (await minute.innerText()) === "15" && !(await list.isVisible().catch(() => false)),
    "time: picking from the list sets it",
  )
  const reminder = p.locator("[data-slot=time-picker]").nth(1)
  const period = reminder.getByRole("spinbutton", { name: "AM or PM" })
  await period.focus()
  await p.keyboard.press("p")
  ok((await period.innerText()) === "PM" && (await period.getAttribute("aria-valuetext")) === "PM", "time: P switches to PM")
  await reminder.getByRole("spinbutton", { name: "Hours" }).focus()
  await p.keyboard.press("Backspace")
  ok((await reminder.getByRole("spinbutton", { name: "Hours" }).innerText()) === "--", "time: Backspace clears")
  ok(errors.length === 0, `time: no errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Notification Inbox
if (run("notification-inbox")) {
  const { ctx, p, errors } = await open("/view/notification-inbox")
  const bell = p.getByRole("button", { name: /^Notifications/ })
  ok((await bell.getAttribute("aria-label")) === "Notifications, 3 unread", "inbox: bell says how many are unread")
  await bell.click()
  await p.waitForTimeout(200)
  const panel = p.getByRole("dialog", { name: "Notifications" })
  ok(await panel.isVisible(), "inbox: opens")
  ok((await focused(p)).includes("Priya Raman mentioned you"), `inbox: focus on the newest (${await focused(p)})`)
  ok(/minutes? ago|just now/.test(await panel.locator("time").first().innerText()), "inbox: relative times")
  const v = await axe(p, "[role=dialog]")
  ok(v.length === 0, `inbox: axe with the panel open ${v.join(" ;; ")}`)
  ok(
    (await panel.getByRole("heading", { name: "Today" }).count()) === 1 &&
      (await panel.getByRole("heading", { name: "Earlier" }).count()) === 1,
    "inbox: grouped by day",
  )
  await panel.getByRole("button", { name: "Mark “Deploy finished” as read" }).click()
  ok((await bell.getAttribute("aria-label")) === "Notifications, 2 unread", "inbox: mark one as read")
  await panel.getByRole("tab", { name: /Unread/ }).click()
  ok((await panel.locator("[data-row]").count()) === 2, "inbox: Unread tab shows only unread")
  await panel.getByRole("button", { name: "Dismiss “Priya Raman mentioned you”" }).click()
  await p.waitForTimeout(400)
  ok((await panel.getByText("Priya Raman mentioned you").count()) === 0, "inbox: dismissed")
  ok(await panel.evaluate((el) => el.contains(document.activeElement)), "inbox: focus stays in the panel after dismissing")
  await panel.getByRole("button", { name: "Mark all as read" }).click()
  ok(
    (await bell.getAttribute("aria-label")) === "Notifications" && (await panel.getByText("You're all caught up").count()) === 1,
    "inbox: mark all as read",
  )
  await panel.getByRole("tab", { name: "All" }).click()
  await panel.getByRole("button", { name: "Mark “Card payment failed” as unread" }).click()
  ok((await bell.getAttribute("aria-label")) === "Notifications, 1 unread", "inbox: mark as unread")
  await p.keyboard.press("Escape")
  await p.waitForTimeout(150)
  ok(
    !(await panel.isVisible().catch(() => false)) && (await bell.evaluate((el) => el === document.activeElement)),
    "inbox: Escape closes and refocuses the bell",
  )
  ok(errors.length === 0, `inbox: no errors ${errors.join(" | ")}`)
  await ctx.close()
  const r = await open("/view/notification-inbox", { reducedMotion: "reduce" })
  const anim = await r.p.locator("button[aria-label^=Notifications] svg").evaluate((el) => getComputedStyle(el).animationName)
  ok(anim === "none", `inbox: no bell swing with reduced motion (${anim})`)
  await r.ctx.close()
}

await b.close()
console.log(`${pass}/${pass + fail} passed`)
process.exit(fail ? 1 : 0)
