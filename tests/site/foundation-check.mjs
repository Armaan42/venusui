import { chromium } from "playwright"
import path from "node:path"

const BASE = process.env.BASE_URL ?? "http://localhost:3210"
const OUT = path.join(import.meta.dirname, "shots")
let pass = 0
let fail = 0
const ok = (c, m) => (c ? pass++ : (fail++, console.log("FAIL", m)))
const b = await chromium.launch()

async function open(width, { stored, query = "", scheme = "light" } = {}) {
  const ctx = await b.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, hasTouch: width < 500 })
  if (stored) await ctx.addInitScript((m) => window === window.top && !sessionStorage.s && (localStorage.setItem("theme", m), (sessionStorage.s = 1)), stored)
  const p = await ctx.newPage()
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  await p.goto(`${BASE}/${query}`, { waitUntil: "networkidle" })
  return { ctx, p, errors }
}
const isDark = (p) => p.evaluate(() => document.documentElement.classList.contains("dark"))

// 1. Default theme: a first visit is light, even when the OS prefers dark.
{
  const { ctx, p, errors } = await open(1440, { scheme: "dark" })
  ok(!(await isDark(p)), "first visit is light")
  // No flash: the server HTML has no dark class.
  const html = await (await p.request.get(`${BASE}/`)).text()
  ok(!/<html[^>]*class="[^"]*\bdark\b/.test(html), "server renders light")
  await p.getByRole("button", { name: "Switch between dark and light theme" }).first().click()
  ok(await isDark(p), "toggle switches to dark")
  await p.reload({ waitUntil: "networkidle" })
  ok(await isDark(p), "dark choice remembered after reload")
  ok(errors.length === 0, `no errors ${errors}`)
  await ctx.close()
}
{
  const { ctx, p } = await open(1440, { query: "?theme=dark" })
  ok(await isDark(p), "?theme=dark forces dark")
  await ctx.close()
}

// 2. Hero copy and links.
for (const [mode, w] of [["light", 1440], ["dark", 1440], ["light", 390], ["light", 820]]) {
  const tag = `${mode}-${w}`
  const { ctx, p, errors } = await open(w, { stored: mode })
  ok((await p.getByRole("heading", { level: 1 }).innerText()).replace(/\s+/g, " ").trim() === "Components you can almost touch.", `${tag} headline`)
  ok((await p.getByRole("link", { name: "Browse components" }).first().getAttribute("href")) === "/components", `${tag} primary CTA`)
  ok((await p.getByRole("link", { name: "See templates" }).first().getAttribute("href")) === "/templates", `${tag} secondary CTA`)
  const desk = p.getByRole("region", { name: "Live components to try" })
  ok((await desk.getByRole("link", { name: /↗|Themes|Instant|Matchbox|Postage|Light|Vinyl/ }).count()) >= 6, `${tag} desk shows 6 objects with links`)
  ok((await desk.getByRole("button", { name: "Open box" }).count()) === 1, `${tag} desk components are live`)
  ok(await p.getByRole("region", { name: "Why VenusUI" }).isVisible(), `${tag} feature strip`)

  // Header: desktop links vs. menu button.
  const mainNav = p.getByRole("navigation", { name: "Main" })
  const menuButton = p.getByRole("button", { name: "Open menu" })
  if (w >= 768) {
    ok((await mainNav.getByRole("link").allTextContents()).join("|") === "Components|Blocks|Templates|Themes|Icons|Docs", `${tag} main nav`)
    ok(!(await menuButton.isVisible()), `${tag} menu button hidden`)
  } else {
    ok(!(await mainNav.isVisible()), `${tag} main nav hidden`)
    await menuButton.click()
    const menu = p.getByRole("dialog", { name: "Menu" })
    ok(await menu.isVisible(), `${tag} menu opens`)
    const links = await menu.getByRole("navigation", { name: "Site menu" }).getByRole("link").allTextContents()
    ok(["Components", "Blocks", "Templates", "Themes", "Docs"].every((t) => links.some((l) => l.startsWith(t))), `${tag} menu has all sections (${links.slice(0, 6)})`)
    ok(links.some((l) => /Source code/.test(l)), `${tag} menu has the source link`)
    await shot(p, `found-menu-${tag}`)
    await p.keyboard.press("Escape")
    // The menu animates closed, so give it a moment.
    const closed = (m) => m.waitFor({ state: "hidden", timeout: 1500 }).then(() => true, () => false)
    ok(await closed(menu), `${tag} Escape closes menu`)
    await menuButton.click()
    await p.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: /^Templates/ }).click()
    await p.waitForURL("**/templates")
    ok(await closed(p.getByRole("dialog", { name: "Menu" })), `${tag} link navigates and closes menu`)
    await p.goto(`${BASE}/`, { waitUntil: "networkidle" })
  }

  // Header fits without overflow at this width.
  ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${tag} no overflow`)
  const header = await p.locator("header").first().evaluate((h) => h.scrollWidth - h.clientWidth)
  ok(header <= 0, `${tag} header fits (${header})`)
  await shot(p, `found-hero-${tag}`)

  // FAQ: 11 questions, first open, others toggle.
  const faq = p.getByRole("region", { name: "Questions, answered" }).or(p.locator("section[aria-labelledby=faq]"))
  await faq.scrollIntoViewIfNeeded()
  const triggers = faq.getByRole("button")
  ok((await triggers.count()) === 11, `${tag} 11 FAQ questions (${await triggers.count()})`)
  ok((await triggers.first().getAttribute("aria-expanded")) === "true", `${tag} first FAQ open`)
  const figma = faq.getByRole("button", { name: "Do templates include design files?" })
  await figma.click()
  ok((await figma.getAttribute("aria-expanded")) === "true", `${tag} FAQ toggles`)
  await shot(p, `found-faq-${tag}`, true)

  // Footer links all resolve.
  const footer = p.locator("footer")
  await footer.scrollIntoViewIfNeeded()
  await p.waitForTimeout(300)
  await shot(p, `found-footer-${tag}`)
  if (w === 1440 && mode === "light") {
    const hrefs = await footer.getByRole("link").evaluateAll((as) => as.map((a) => a.getAttribute("href")))
    for (const href of [...new Set(hrefs)]) {
      if (href.startsWith("http")) continue
      const res = await p.request.get(`${BASE}${href}`)
      ok(res.status() === 200, `footer ${href} → ${res.status()}`)
    }
    ok(hrefs.length >= 16, `footer has ${hrefs.length} links`)
  }

  // The hero-08 preview follows the theme. It mounts lazily, so scroll the page through first.
  await p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 100))
    }
  })
  const hero08 = p.locator("iframe[title='hero-08 preview']")
  await hero08.scrollIntoViewIfNeeded({ timeout: 10000 }).catch(() => {})
  await p.waitForTimeout(800)
  const src = await hero08.getAttribute("src", { timeout: 2000 }).catch(() => null)
  ok(!!src && src.endsWith(`theme=${mode}`), `${tag} hero-08 preview follows theme (${src})`)

  ok(errors.length === 0, `${tag} no console errors ${errors.slice(0, 2)}`)
  await ctx.close()
}

async function shot(p, name, element = false) {
  if (element) {
    await p.locator("section[aria-labelledby=faq]").screenshot({ path: path.join(OUT, `${name}.png`) })
  } else {
    await p.screenshot({ path: path.join(OUT, `${name}.png`) })
  }
}

// 3. Docs page header and preview iframe theme in the default (light) state.
{
  const { ctx, p, errors } = await open(1440)
  await p.goto(`${BASE}/components/shimmer-button`, { waitUntil: "networkidle" })
  const src = await p.locator("iframe").first().getAttribute("src")
  ok(src.includes("theme=light"), `detail preview iframe light by default (${src})`)
  ok(errors.length === 0, `detail no errors ${errors}`)
  await ctx.close()
}

await b.close()
console.log(`${pass}/${pass + fail} passed`)
