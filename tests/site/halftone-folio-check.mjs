// Halftone Folio template: its pages in both themes and two widths with axe, then the site itself:
// the loader (full once, short after), the hero drawing its dots, the island over the hero and after
// it, section links that move focus, the chrome letters lighting up, the services tabs and their
// keyboard, copying the email, the projects page and its filters, phones (menu dialog, no sideways
// scroll), reduced motion, software rendering and the no-WebGL fallback.
// Usage: BASE_URL=http://localhost:3211 node tests/site/halftone-folio-check.mjs   (PAGES=0 skips the page sweep)
import { chromium } from "playwright"
import fs from "node:fs"
import path from "node:path"

const BASE = process.env.BASE_URL ?? "http://localhost:3211"
const VIEW = process.env.VIEW ?? "/view/halftone-folio"
const AXE = fs.readFileSync(path.join(import.meta.dirname, "../../node_modules/axe-core/axe.min.js"), "utf8")
const OUT = path.join(import.meta.dirname, "shots", "halftone-folio")
fs.mkdirSync(OUT, { recursive: true })
let pass = 0
let fail = 0
const ok = (cond, label) => (cond ? pass++ : (fail++, console.log("FAIL", label)))
// Screenshots are for looking at afterwards; never fail a run on a slow one.
const snap = (p, file, opts = {}) =>
  p.screenshot({ path: file, timeout: 120000, ...opts }).catch(() => console.log("(no screenshot)", path.basename(file)))

const EMAIL = "hello@stderr.example"
const SECTIONS = ["About", "Why me", "Work", "Services", "Contact"]

// The main run uses the machine's graphics card, the way most visitors see the page (Direct3D on
// Windows; GPU=swiftshader forces software). A later section checks software rendering on its own.
const SOFTWARE = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
const gpu = process.env.GPU ?? (process.platform === "win32" ? "d3d11" : "swiftshader")
const args = gpu === "swiftshader" ? SOFTWARE : [`--use-angle=${gpu}`, "--enable-gpu", "--ignore-gpu-blocklist"]
const b = await chromium.launch({ args })
const chip = await (async () => {
  const p = await b.newPage()
  const name = await p.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2")
    const info = gl?.getExtension("WEBGL_debug_renderer_info")
    return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "none"
  })
  await p.close()
  return name
})()
const hardware = !/swiftshader|llvmpipe|software|none/i.test(chip)
console.log(`graphics: ${chip}`)
const open = async (url, { init, ...opts } = {}, browser = b) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts })
  if (init) await ctx.addInitScript(init)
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
  const res = await p.goto(`${BASE}${url}`, { waitUntil: "load", timeout: 120000 })
  return { ctx, p, errors, status: res.status() }
}
const axe = async (p) => {
  await p.evaluate(AXE)
  return p.evaluate(async () =>
    (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] })).violations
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
// How long the loader itself ran, from its first tick to leaving the page. Hydrating can take
// a while on a slow machine; that's not the loader's doing, so it isn't counted.
const timeLoader = () => {
  let start = 0
  const watch = new MutationObserver(() => {
    const loader = document.querySelector("[data-loader]")
    if (loader && !start && loader.getAttribute("aria-label") !== "Loading, 0%") start = performance.now()
    if (!loader && start) {
      window.__loaderMs = Math.round(performance.now() - start)
      watch.disconnect()
    }
  })
  watch.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-label"] })
}
const loaderMs = (p) => p.evaluate(() => window.__loaderMs ?? -1)
// The page is usable once the loader has gone.
const loaded = (p) => p.waitForSelector("[data-loader]", { state: "detached", timeout: 90000 })
// How many pixels of a canvas have ink on them.
const inked = (p, selector) =>
  p.evaluate((selector) => {
    const c = document.querySelector(selector)
    if (!c) return -1
    const copy = document.createElement("canvas")
    copy.width = c.width
    copy.height = c.height
    const x = copy.getContext("2d")
    x.drawImage(c, 0, 0)
    const d = x.getImageData(0, 0, c.width, c.height).data
    let n = 0
    for (let i = 3; i < d.length; i += 16) if (d[i] > 128) n++
    return n
  }, selector)
const scrollToId = (p, id, offset = 0) =>
  p.evaluate(([id, offset]) => scrollTo(0, document.getElementById(id).getBoundingClientRect().top + scrollY + offset), [id, offset])
const focusedId = (p) => p.evaluate(() => document.activeElement?.id ?? "")
const sectionTop = (p, id) => p.evaluate((id) => Math.round(document.getElementById(id).getBoundingClientRect().top), id)
const island = (p) => p.locator("div.fixed nav[aria-label=Sections]")

// --- Pages
if (process.env.PAGES !== "0")
  for (const theme of ["light", "dark"])
    for (const width of [1440, 390])
      for (const url of [
        `/view/halftone-folio?theme=${theme}`,
        `/view/halftone-folio?page=projects&theme=${theme}`,
        `/templates/halftone-folio?theme=${theme}`,
      ]) {
        const tag = `${url} ${width}`
        const { ctx, p, errors, status } = await open(url, { viewport: { width, height: 860 } })
        ok(status === 200, `${tag} status ${status}`)
        if (url.startsWith("/view")) await loaded(p)
        await p.waitForTimeout(1500)
        ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${tag} overflow`)
        const v = await axe(p)
        ok(v.length === 0, `${tag} axe ${v.join(", ")}`)
        ok(errors.length === 0, `${tag} errors ${errors.join(" | ")}`)
        await snap(p, path.join(OUT, `${theme}-${width}-${url.includes("projects") ? "projects" : url.split("/")[1]}.png`))
        await ctx.close()
      }

// --- Home, on a desktop screen
{
  const { ctx, p, errors } = await open(VIEW)
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE })
  // The loader counts up, says so, and keeps the page inert until it's done.
  const status = p.getByRole("status", { name: /^Loading, \d+%$/ })
  ok(await status.isVisible().catch(() => false), "loader announces its percentage")
  ok(await p.locator("main[inert]").count(), "page is inert while loading")
  const started = Date.now()
  await loaded(p)
  ok(Date.now() - started > 800, "the first load plays the whole count")
  ok((await p.locator("main[inert]").count()) === 0, "page is live after loading")

  // The hero: a real heading, and the dots drawn.
  ok((await p.locator("h1").innerText()).includes("I build the websites designers draw"), "hero heading")
  ok((await p.locator("h1 em").count()) === 2, "two emphasised phrases in italic")
  await p.waitForTimeout(2500)
  const hero = "#top canvas"
  ok((await p.locator(hero).getAttribute("aria-hidden")) === "true", "hero dots hidden from screen readers")
  const quiet = await inked(p, hero)
  ok(quiet > 2000, `hero draws the name in dots (${quiet})`)
  // The pointer swells the dots under it.
  const box = await p.locator(hero).boundingBox()
  await p.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.9)
  await p.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.85, { steps: 4 })
  await p.waitForTimeout(900)
  const swollen = await inked(p, hero)
  ok(swollen > quiet * 1.04, `dots swell under the pointer (${quiet} → ${swollen})`)
  await p.mouse.move(5, 890)
  await snap(p, path.join(OUT, "hero.png"))

  // Over the hero the island lists the sections; after it, it shows where you are.
  const links = island(p).getByRole("link")
  ok((await links.allInnerTexts()).join("|") === SECTIONS.join("|"), "island lists the sections")
  await scrollToId(p, "why", 40)
  await p.waitForTimeout(1200)
  const name = island(p).getByRole("button", { name: /STDERR, Why me\. Open the menu/ })
  ok(await name.isVisible(), "island shrinks to the name and the current section")
  // The links keep their own size while folded; it's the list around them that closes to nothing.
  ok(
    (await island(p)
      .locator("ul")
      .evaluate((list) => list.getBoundingClientRect().width)) < 2,
    "the section links fold away",
  )
  await p.mouse.move(720, 34)
  await p.waitForTimeout(800)
  ok((await links.nth(2).boundingBox())?.width > 20, "hovering the island opens the links")

  // Section links glide to their section and move focus there.
  await links.nth(2).click()
  await p.waitForTimeout(1800)
  ok(Math.abs(await sectionTop(p, "work")) < 4, `Work link scrolls to Work (${await sectionTop(p, "work")})`)
  ok((await focusedId(p)) === "work", "focus moves to the Work section")
  ok(p.url().endsWith("#work"), "the address shows the section")
  await p.mouse.move(5, 600)

  // The chrome letters: drawn in 3D, dark low on the screen, lit as they come up.
  if (!hardware) console.log("(no graphics card: the 3D letter checks expect the flat letters instead)")
  await scrollToId(p, "about", -860)
  await p.waitForTimeout(600)
  await scrollToId(p, "about", -640)
  const chrome = p.locator("[data-chrome]")
  const want = hardware ? "ready" : "flat"
  await p.waitForFunction((want) => document.querySelector("[data-chrome]")?.dataset.chrome === want, want, { timeout: 90000 })
  ok(true, `chrome letters are ${want}`)
  if (hardware) {
    ok(
      (await chrome.getAttribute("data-lit")) !== "full",
      `low on the screen the letters aren't fully lit (${await chrome.getAttribute("data-lit")})`,
    )
    await snap(p, path.join(OUT, "chrome-dark.png"))
    await scrollToId(p, "about", -40)
    await p.waitForFunction(() => document.querySelector("[data-chrome]")?.dataset.lit === "full", null, { timeout: 30000 })
    ok(true, "the letters light up as they scroll into view")
    await snap(p, path.join(OUT, "chrome-lit.png"))
  }
  ok((await p.locator("#about h2").innerText()).includes("Ida Varga"), "about has a heading")
  ok((await p.locator("#about li").count()) === 4, "four jobs in the experience list")

  // The two facts roll up to their numbers.
  await scrollToId(p, "why", 300)
  await p.waitForTimeout(2200)
  ok((await p.locator("#why .sr-only").allInnerTexts()).join(",") === "7,38", "facts read as their numbers")

  // Work: three live previews, links out, and the two buttons.
  await scrollToId(p, "work", 200)
  await p.waitForTimeout(1500)
  ok((await p.locator("#work article").count()) === 3, "three featured projects")
  ok((await p.locator("#work article h3 a").first().getAttribute("href"))?.startsWith("https://"), "project titles link to the project")
  ok((await inked(p, "#work article canvas")) > 200, "the ink experiment draws itself")
  const all = p.getByRole("link", { name: "See all projects" })
  ok((await all.getAttribute("href"))?.includes("page=projects"), "See all projects goes to the projects page")
  await snap(p, path.join(OUT, "work.png"))

  // Services: tabs that rearrange the icon, with arrow keys.
  await scrollToId(p, "services")
  await p.waitForTimeout(1200)
  const tabs = p.getByRole("tab")
  ok((await tabs.count()) === 2, "two service tabs")
  ok((await tabs.first().getAttribute("aria-selected")) === "true", "first tab selected")
  const before = await p.getByRole("tabpanel").innerText()
  const iconBefore = await inked(p, "#services canvas")
  await tabs.nth(1).click()
  await p.waitForTimeout(1600)
  ok((await tabs.nth(1).getAttribute("aria-selected")) === "true", "clicking a tab selects it")
  const after = await p.getByRole("tabpanel").innerText()
  ok(after !== before && /CONTENT SET UP FOR EDITING/i.test(after), "the panel lists the other service")
  const iconAfter = await inked(p, "#services canvas")
  ok(Math.abs(iconAfter - iconBefore) > 150, `the icon rearranges (${iconBefore} → ${iconAfter})`)
  await snap(p, path.join(OUT, "services.png"))
  await p.keyboard.press("ArrowUp")
  ok((await tabs.first().getAttribute("aria-selected")) === "true", "arrow keys move between tabs")
  ok((await p.evaluate(() => document.activeElement?.getAttribute("role"))) === "tab", "focus follows the arrow keys")

  // Contact: the wave, Say hello, and copying the email.
  await scrollToId(p, "contact", 200)
  await p.waitForTimeout(1500)
  ok((await inked(p, "#contact canvas")) > 300, "the wave is drawn")
  ok((await p.getByRole("link", { name: /Say hello/ }).getAttribute("href")) === `mailto:${EMAIL}`, "Say hello writes an email")
  const copy = p.locator("#contact").getByRole("button", { name: "Copy" })
  await copy.click()
  await p.waitForTimeout(300)
  ok((await p.evaluate(() => navigator.clipboard.readText())) === EMAIL, "Copy puts the email on the clipboard")
  // The clipboard answers in its own time, and the button's name changes with its text.
  const copied = p.locator("#contact").getByRole("button", { name: "Copied" })
  ok(
    await copied.waitFor({ timeout: 3000 }).then(
      () => true,
      () => false,
    ),
    "and says so",
  )
  await snap(p, path.join(OUT, "contact.png"))

  // Back to top lands on the hero.
  await p.getByRole("link", { name: /Back to top/ }).click()
  await p.waitForTimeout(1800)
  ok((await p.evaluate(() => scrollY)) < 4, "Back to top scrolls up")
  ok((await focusedId(p)) === "top", "and moves focus to the top")

  // A reload in the same visit only blinks the loader past.
  await ctx.addInitScript(timeLoader)
  await p.reload({ waitUntil: "load" })
  await loaded(p)
  const again = await loaderMs(p)
  ok(again > 0 && again < 1000, `the loader only blinks past the second time (${again}ms)`)
  ok(errors.length === 0, `desktop errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- The projects page
{
  const { ctx, p, errors } = await open(`${VIEW}?page=projects`)
  // The preview picks its page from the address once it hydrates, which a busy machine can slow down.
  const heading = await p
    .locator("h1", { hasText: "All projects" })
    .waitFor({ timeout: 30000 })
    .then(
      () => true,
      () => false,
    )
  ok(heading, "projects heading")
  await p.waitForTimeout(800)
  ok((await p.locator("main article").count()) === 6, "six projects")
  const filter = (name) => p.getByRole("group", { name: "Show" }).getByRole("button", { name })
  ok((await filter("All").getAttribute("aria-pressed")) === "true", "All is pressed")
  await filter("Experiments").click()
  await p.waitForTimeout(500)
  ok((await p.locator("main article").count()) === 2, "Experiments shows two")
  ok((await filter("Experiments").getAttribute("aria-pressed")) === "true", "the filter shows as pressed")
  ok((await p.locator("[aria-live=polite]").innerText()).includes("2 projects"), "the count is announced")
  await filter("Interfaces").click()
  await p.waitForTimeout(400)
  ok((await p.locator("main article h2").allInnerTexts()).join() === "Tidewell", "Interfaces shows Tidewell")
  await filter("All").click()
  await p.waitForTimeout(400)
  ok((await p.locator("main article").count()) === 6, "All brings them back")
  ok((await p.getByRole("link", { name: /View project Ink Trap/ }).count()) === 1, "View project links name their project")
  const home = p.getByRole("link", { name: "← Back to home" }).first()
  ok(!(await home.getAttribute("href"))?.includes("projects"), "back to home leaves the projects page")
  await snap(p, path.join(OUT, "projects.png"), { fullPage: true })
  ok(errors.length === 0, `projects errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Phones: the menu dialog, and nothing wider than the screen.
{
  const { p, ctx, errors } = await open(VIEW, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await loaded(p)
  await p.waitForTimeout(1500)
  ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "no sideways scroll on a phone")
  ok((await inked(p, "#top canvas")) > 600, "the hero draws on a phone")
  await snap(p, path.join(OUT, "phone-hero.png"))
  await p.getByRole("button", { name: "Menu" }).tap()
  await p.waitForTimeout(800)
  const menu = p.getByRole("dialog", { name: "Menu" })
  ok(await menu.isVisible(), "Menu opens the menu")
  ok((await menu.getByRole("link").allInnerTexts()).slice(0, 5).join("|") === SECTIONS.join("|"), "the menu lists the sections")
  ok((await p.evaluate(() => document.activeElement?.textContent)) === "About", "focus starts on the first section")
  await snap(p, path.join(OUT, "phone-menu.png"))
  await p.keyboard.press("Escape")
  await p.waitForTimeout(400)
  ok(!(await menu.isVisible()), "Escape closes the menu")
  await p.getByRole("button", { name: "Menu" }).tap()
  await p.waitForTimeout(600)
  await menu.getByRole("link", { name: "Services" }).tap()
  await p.waitForTimeout(2000)
  ok(!(await menu.isVisible()), "choosing a section closes the menu")
  ok(Math.abs(await sectionTop(p, "services")) < 4, "and scrolls to it")
  ok((await focusedId(p)) === "services", "and moves focus there")
  // After the hero, the island is the way back to the menu.
  const pillButton = island(p).getByRole("button", { name: /Services\. Open the menu/ })
  ok(await pillButton.isVisible(), "the island shows the section on a phone")
  await pillButton.tap()
  await p.waitForTimeout(600)
  ok(await menu.isVisible(), "tapping the island opens the menu")
  await menu.getByRole("button", { name: "Close" }).tap()
  await p.waitForTimeout(400)
  for (const id of ["about", "work", "services", "contact"]) {
    await scrollToId(p, id)
    await p.waitForTimeout(900)
    ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${id} fits a phone`)
    await snap(p, path.join(OUT, `phone-${id}.png`))
  }
  ok(errors.length === 0, `phone errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Reduced motion: a short loader and the name already typed.
{
  const { p, ctx, errors } = await open(VIEW, { reducedMotion: "reduce", init: timeLoader })
  await loaded(p)
  const short = await loaderMs(p)
  ok(short > 0 && short < 1500, `reduced motion keeps the loader short (${short}ms)`)
  await p.waitForTimeout(400)
  const early = await inked(p, "#top canvas")
  await p.waitForTimeout(1500)
  const later = await inked(p, "#top canvas")
  ok(early > 2000 && Math.abs(later - early) < early * 0.02, `the name is there at once and holds still (${early} → ${later})`)
  ok(errors.length === 0, `reduced motion errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- No WebGL: the chrome letters fall back to flat silver type.
{
  const plain = await chromium.launch({ args: ["--disable-webgl", "--disable-3d-apis"] })
  const { p, ctx, errors } = await open(VIEW, {}, plain)
  await loaded(p)
  await scrollToId(p, "about", -100)
  await p.waitForFunction(() => document.querySelector("[data-chrome]")?.dataset.chrome === "flat", null, { timeout: 30000 })
  ok(true, "without WebGL the letters fall back")
  ok((await p.locator("[data-chrome] span").evaluate((el) => getComputedStyle(el).opacity)) === "1", "the flat letters show")
  const v = await axe(p)
  ok(v.length === 0, `no-WebGL axe ${v.join(", ")}`)
  ok(errors.length === 0, `no-WebGL errors ${errors.join(" | ")}`)
  await ctx.close()
  await plain.close()
}

// --- Software rendering (no graphics card): flat letters, and the page keeps painting. Drawn in
// software, the 3D letters' first frame took seconds and froze the page, glides included.
{
  const soft = await chromium.launch({ args: SOFTWARE })
  const { p, ctx, errors } = await open(VIEW, {}, soft)
  await loaded(p)
  await scrollToId(p, "about", -300)
  await p.waitForFunction(() => document.querySelector("[data-chrome]")?.dataset.chrome === "flat", null, { timeout: 30000 })
  ok(true, "software rendering shows the flat letters")
  await scrollToId(p, "contact", 200)
  await p.waitForTimeout(1500)
  await p.evaluate(() => {
    window.__longest = 0
    let last = performance.now()
    const tick = (now) => {
      window.__longest = Math.max(window.__longest, now - last)
      last = now
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  await p.getByRole("link", { name: /Back to top/ }).click()
  await p.waitForTimeout(2500)
  ok((await p.evaluate(() => scrollY)) < 4, `in software, Back to top still lands at the top (${await p.evaluate(() => scrollY)})`)
  const longest = Math.round(await p.evaluate(() => window.__longest))
  ok(longest < 1000, `in software, the page never stops painting for a second (${longest}ms)`)
  const shot = Date.now()
  await snap(p, path.join(OUT, "software-top.png"))
  ok(Date.now() - shot < 20000, `in software, a screenshot doesn't stall (${Date.now() - shot}ms)`)
  ok(errors.length === 0, `software errors ${errors.join(" | ")}`)
  await ctx.close()
  await soft.close()
}

await b.close()
console.log(`${pass}/${pass + fail} passed`)
process.exit(fail ? 1 : 0)
