import { chromium } from "playwright"
import path from "node:path"

const BASE = process.env.BASE_URL ?? "http://localhost:3210"
const OUT = path.join(import.meta.dirname, "shots")
let pass = 0
let fail = 0
const ok = (c, m) => (c ? pass++ : (fail++, console.log("FAIL", m)))
const b = await chromium.launch()

async function open(url, mode, w) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, hasTouch: w < 500 })
  await ctx.addInitScript((m) => window === window.top && !sessionStorage.s && (localStorage.setItem("theme", m), (sessionStorage.s = 1)), mode)
  const p = await ctx.newPage()
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  // Lazy preview iframes can keep "networkidle" from ever firing; wait for load, then let the network settle for a while.
  await p.goto(`${BASE}${url}`, { waitUntil: "load", timeout: 60000 })
  await p.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {})
  return { ctx, p, errors }
}
// Card titles only: live demos inside previews can contain h3s of their own.
const titles = (p) => p.locator("main h3:not([data-slot=component-preview] h3)").allInnerTexts()

for (const [mode, w] of [["light", 1440], ["dark", 1440], ["light", 390]]) {
  const tag = `${mode}-${w}`
  const { ctx, p, errors } = await open("/components", mode, w)
  const toolbar = p.getByRole("toolbar", { name: "Find components" })
  ok((await toolbar.getByRole("combobox", { name: "Price" }).count()) === 0, `${tag} price filter hidden (nothing is pro)`)
  ok((await toolbar.getByRole("combobox", { name: "Category" }).count()) === 1, `${tag} category filter`)
  const search = toolbar.getByRole("searchbox", { name: "Search components" })

  // "/" focuses search (desktop keyboard).
  if (w > 500) {
    await p.getByRole("heading", { level: 1 }).click()
    await p.keyboard.press("/")
    ok(await search.evaluate((el) => el === document.activeElement), `${tag} "/" focuses search`)
    ok((await search.inputValue()) === "", `${tag} "/" not typed into search`)
  }

  // Keyword search: packages the item uses.
  await search.fill("three")
  await p.waitForTimeout(300)
  let t = await titles(p)
  ok(t.some((x) => /Globe/.test(x)) && t.length >= 3, `${tag} "three" finds three.js items (${t.length}: ${t.slice(0, 4)})`)
  // Multi-word, title-first ranking.
  await search.fill("glow button")
  await p.waitForTimeout(300)
  t = await titles(p)
  ok(t[0] === "Glow Border Button", `${tag} multi-word ranks title match first (${t.slice(0, 3)})`)
  await search.fill("card")
  await p.waitForTimeout(300)
  t = await titles(p)
  ok(t.slice(0, 5).every((x) => /card/i.test(x)), `${tag} "card": title matches first (${t.slice(0, 5)})`)
  // Category name search ("Text animations" category of typewriter).
  await search.fill("text animations")
  await p.waitForTimeout(300)
  t = await titles(p)
  ok(t.includes("Typewriter"), `${tag} category-name search finds Typewriter`)
  // Escape clears.
  await search.focus()
  await p.keyboard.press("Escape")
  ok((await search.inputValue()) === "", `${tag} Escape clears search`)

  // Empty state.
  await search.fill("zzqqxx")
  await p.waitForTimeout(300)
  ok(await p.getByText("No components match “zzqqxx”.").isVisible(), `${tag} empty state message`)
  const suggestions = p.getByRole("navigation", { name: "Browse by category" }).getByRole("link")
  ok((await suggestions.count()) >= 6, `${tag} empty state suggests categories (${await suggestions.count()})`)
  await p.screenshot({ path: path.join(OUT, `disc-empty-${tag}.png`) })
  await p.getByRole("button", { name: "Clear search" }).click()
  ok((await search.inputValue()) === "", `${tag} clear search`)

  // Cards show a category chip.
  await search.fill("shimmer")
  await p.waitForTimeout(400)
  const card = p.locator("main article").first()
  ok(/Buttons/.test(await card.innerText()), `${tag} card shows category`)
  await search.fill("")
  await p.waitForTimeout(500)
  await p.evaluate(() => scrollTo(0, 0))
  await p.screenshot({ path: path.join(OUT, `disc-components-${tag}.png`) })

  ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${tag} no overflow`)
  ok(errors.length === 0, `${tag} components no errors ${errors.slice(0, 2)}`)
  await ctx.close()

  // Blocks listing.
  {
    const { ctx, p, errors } = await open("/blocks", mode, w)
    const s = p.getByRole("searchbox", { name: "Search blocks" })
    await s.fill("pricing")
    await p.waitForTimeout(400)
    const bt = await titles(p)
    ok(bt.length >= 3 && bt.every(Boolean), `${tag} blocks "pricing" (${bt.length})`)
    ok(/Pricing/.test(await p.locator("main a.group[href^='/blocks/']").first().innerText()), `${tag} block card shows category`)
    await p.screenshot({ path: path.join(OUT, `disc-blocks-${tag}.png`) })
    ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${tag} blocks no overflow`)
    ok(errors.length === 0, `${tag} blocks no errors ${errors.slice(0, 2)}`)
    await ctx.close()
  }

  // Detail pages: GitHub source link.
  for (const [url, file] of [
    ["/components/shimmer-button", "registry/default/ui/shimmer-button.tsx"],
    ["/blocks/pricing-01", "registry/default/blocks/pricing-01/components/pricing-01.tsx"],
    ["/templates/saas-landing", "registry/default/blocks/saas-landing/components/saas-landing.tsx"],
  ]) {
    const { ctx, p, errors } = await open(url, mode, w)
    const link = p.getByRole("link", { name: "View source" }).first()
    ok((await link.getAttribute("href")) === `https://github.com/Armaan42/venusui/blob/main/${file}`, `${tag} ${url} source link`)
    ok(await link.isVisible(), `${tag} ${url} source link visible`)
    if (url.includes("shimmer") && w === 1440) await p.screenshot({ path: path.join(OUT, `disc-detail-${tag}.png`) })
    ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${tag} ${url} no overflow`)
    ok(errors.length === 0, `${tag} ${url} no errors ${errors.slice(0, 2)}`)
    await ctx.close()
  }
}

// The GitHub links resolve (files are on main).
for (const file of ["registry/default/ui/shimmer-button.tsx", "registry/default/blocks/saas-landing/components/saas-landing.tsx"]) {
  const res = await fetch(`https://github.com/Armaan42/venusui/blob/main/${file}`, { method: "HEAD" })
  ok(res.status === 200, `GitHub ${file} → ${res.status}`)
}

await b.close()
console.log(`${pass}/${pass + fail} passed`)
