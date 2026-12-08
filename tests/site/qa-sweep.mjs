import { chromium } from "playwright"
import path from "node:path"
import { mkdirSync } from "node:fs"

// Phase 4 sweep. Usage: node qa-sweep.mjs   (BASE_URL defaults to localhost:3210)
//   SKIP_A=1 skip the every-page pass · SKIP_B=1 skip the theme × width pass
const BASE = process.env.BASE_URL ?? "http://localhost:3210"
const OUT = path.join(import.meta.dirname, "shots", "qa")
mkdirSync(OUT, { recursive: true })
let pass = 0
let fail = 0
const failures = []
const ok = (c, m) => (c ? pass++ : (fail++, failures.push(m), console.log("FAIL", m)))

const b = await chromium.launch()

// ------------------------------------------------------------------ sitemap
const sitemapRes = await fetch(`${BASE}/sitemap.xml`)
ok(sitemapRes.status === 200, `sitemap.xml → ${sitemapRes.status}`)
const sitemapXml = await sitemapRes.text()
const sitemapUrls = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
const paths = sitemapUrls.map((u) => new URL(u).pathname)
ok(sitemapUrls.every((u) => u.startsWith("https://venusui.com/")), "sitemap uses the production origin")
ok(new Set(paths).size === paths.length, "sitemap has no duplicates")
ok(paths.length > 150, `sitemap lists ${paths.length} pages`)
const robots = await (await fetch(`${BASE}/robots.txt`)).text()
ok(/Sitemap: https:\/\/venusui\.com\/sitemap\.xml/.test(robots) && /Allow: \//.test(robots), "robots.txt points at sitemap")

const registry = await (await fetch(`${BASE}/r/registry.json`)).json()
const pageItems = registry.items.filter((i) => !["registry:hook", "registry:lib"].includes(i.type))
const viewPaths = pageItems.map((i) => `/view/${i.name}`)
ok(pageItems.length === paths.filter((p) => /^\/(components|blocks|templates)\/[^/]+$/.test(p) && !p.includes("/category/")).length,
  `every page item (${pageItems.length}) has a sitemap entry`)

// ------------------------------------------------------------------ helpers
async function audit(p, { isView }) {
  return p.evaluate((isView) => {
    const nameOf = (el) =>
      (el.getAttribute("aria-label") ||
        (el.getAttribute("aria-labelledby") || "").split(" ").map((id) => document.getElementById(id)?.textContent ?? "").join(" ") ||
        el.innerText ||
        el.getAttribute("title") ||
        [...el.querySelectorAll("img[alt], svg title")].map((n) => n.getAttribute("alt") ?? n.textContent).join(" ") ||
        (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.textContent) ||
        el.closest("label")?.innerText ||
        el.getAttribute("placeholder") ||
        ""
      ).trim()
    const visible = (el) => {
      return el.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: false }) && !el.closest("[aria-hidden=true], [inert]")
    }
    const unnamed = [...document.querySelectorAll("a[href], button, [role=button], input:not([type=hidden]), select, textarea, [role=switch], [role=tab], [role=slider]")]
      .filter((el) => visible(el) && !nameOf(el))
      .map((el) => el.outerHTML.slice(0, 140))
    const ids = [...document.querySelectorAll("[id]")].map((el) => el.id)
    const dupIds = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))]
    const brokenImgs = [...document.images].filter((img) => img.complete && img.naturalWidth === 0 && img.loading !== "lazy" && img.currentSrc).map((img) => img.currentSrc)
    const links = [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"))
    return {
      h1: document.querySelectorAll("h1").length,
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.content ?? "",
      canonical: document.querySelector('link[rel="canonical"]')?.href ?? "",
      overflow: document.documentElement.scrollWidth - innerWidth,
      unnamed,
      dupIds,
      brokenImgs,
      links,
      dark: document.documentElement.classList.contains("dark"),
      lang: document.documentElement.lang,
    }
  }, isView)
}

async function newPage(mode, width) {
  const ctx = await b.newContext({ viewport: { width, height: width < 500 ? 800 : 900 }, hasTouch: width < 500, deviceScaleFactor: 1 })
  await ctx.addInitScript((m) => window === window.top && !sessionStorage.s && (localStorage.setItem("theme", m), (sessionStorage.s = 1)), mode)
  const p = await ctx.newPage()
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  return { ctx, p, errors }
}

// ------------------------------------------------------------------ pass A: every page
const internalLinks = new Set()
const titles = new Map()
if (!process.env.SKIP_A) {
  const queue = [...paths.map((x) => [x, false]), ...viewPaths.map((x) => [x, true])]
  if (process.env.ONLY) queue.splice(0, queue.length, ...queue.filter(([x]) => process.env.ONLY.split(",").includes(x)))
  const worker = async () => {
    const { ctx, p, errors } = await newPage("light", 1440)
    for (let job; (job = queue.shift()); ) {
      const [url, isView] = job
      errors.length = 0
      const res = await p.goto(`${BASE}${url}`, { waitUntil: "load", timeout: 60000 }).catch((e) => (errors.push(String(e)), null))
      await p.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {})
      ok(res?.status() === 200, `${url} status ${res?.status()}`)
      await p.waitForTimeout(isView ? 600 : 200)
      const a = await audit(p, { isView })
      ok(errors.length === 0, `${url} console errors: ${errors.slice(0, 2).join(" | ")}`)
      ok(a.overflow <= 0, `${url} horizontal overflow ${a.overflow}px`)
      ok(a.dupIds.length === 0, `${url} duplicate ids ${a.dupIds.slice(0, 5)}`)
      ok(a.brokenImgs.length === 0, `${url} broken images ${a.brokenImgs.slice(0, 3)}`)
      ok(a.unnamed.length === 0, `${url} unnamed controls: ${a.unnamed.slice(0, 2).join(" ;; ")}`)
      ok(a.lang === "en", `${url} html lang`)
      if (!isView) {
        ok(a.h1 === 1, `${url} has ${a.h1} h1`)
        ok(a.title.length > 0 && a.description.length > 30, `${url} title/description`)
        titles.set(a.title, [...(titles.get(a.title) ?? []), url])
        for (const href of a.links) if (href.startsWith("/") && !href.startsWith("//")) internalLinks.add(href.split("#")[0] || "/")
      }
    }
    await ctx.close()
  }
  await Promise.all(Array.from({ length: 4 }, worker))
  const dupTitles = [...titles].filter(([, urls]) => urls.length > 1)
  ok(dupTitles.length === 0, `duplicate titles: ${dupTitles.slice(0, 3).map(([t, u]) => `${t} (${u.join(", ")})`).join(" ;; ")}`)

  // Internal links resolve.
  const linkList = [...internalLinks]
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let href; (href = linkList.shift()); ) {
        const res = await fetch(`${BASE}${href}`, { redirect: "manual" })
        // /account redirects signed-out visitors to /sign-in on purpose.
        ok(res.status === 200 || res.status === 308 || (href === "/account" && res.status === 307), `link ${href} → ${res.status}`)
      }
    })
  )
  console.log(`pass A: ${paths.length} pages + ${viewPaths.length} previews, ${internalLinks.size} unique internal links`)
}

// 404 page.
{
  const res = await fetch(`${BASE}/components/does-not-exist`)
  ok(res.status === 404, `unknown item → ${res.status}`)
  const res2 = await fetch(`${BASE}/nope`)
  ok(res2.status === 404, `unknown path → ${res2.status}`)
}

// ------------------------------------------------------------------ pass B: themes × widths
const SAMPLE = [
  ["/", "home"],
  ["/components", "components"],
  ["/components/category/buttons", "category"],
  ["/components/shimmer-button", "component"],
  ["/blocks", "blocks"],
  ["/blocks/pricing-01", "block"],
  ["/templates", "templates"],
  ["/templates/saas-landing", "template"],
  ["/themes", "themes"],
  ["/docs", "docs"],
  ["/docs/installation/nextjs", "guide"],
  ["/nope", "404"],
]
const slowIdle = new Set()
if (!process.env.SKIP_B) {
  for (const mode of ["light", "dark"]) {
    for (const width of [1440, 820, 390]) {
      const { ctx, p, errors } = await newPage(mode, width)
      for (const [url, tag] of SAMPLE) {
        errors.length = 0
        // Wait for load, then for the network to go quiet. A page whose live preview keeps Chromium's
        // idle signal from firing (nothing loading, only running animations) is noted, not fatal.
        await p.goto(`${BASE}${url}`, { waitUntil: "load", timeout: 60000 })
        await p.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => slowIdle.add(`${mode}-${width} ${url}`))
        // Scroll through so lazy previews mount, then back to top.
        const total = await p.evaluate(() => document.body.scrollHeight)
        for (let y = 0; y < total; y += 700) {
          await p.evaluate((top) => scrollTo(0, top), y)
          await p.waitForTimeout(120)
        }
        await p.waitForTimeout(800)
        const a = await audit(p, { isView: false })
        const id = `${mode}-${width} ${url}`
        ok(a.dark === (mode === "dark"), `${id} theme class`)
        ok(a.overflow <= 0, `${id} overflow ${a.overflow}px`)
        ok(url === "/nope" ? true : errors.length === 0, `${id} errors ${errors.slice(0, 2).join(" | ")}`)
        ok(a.unnamed.length === 0, `${id} unnamed: ${a.unnamed.slice(0, 2).join(" ;; ")}`)
        // Preview iframes follow the page theme.
        // A frame with ?theme= is pinned on purpose (collage accent tiles); others follow the page.
        const frames = p.frames().filter((f) => f.url().includes("/view/"))
        for (const f of frames.slice(0, 8)) {
          const forced = new URL(f.url()).searchParams.get("theme")
          const dark = await f.evaluate(() => document.documentElement.classList.contains("dark")).catch(() => null)
          if (dark !== null) ok(dark === ((forced ?? mode) === "dark"), `${id} iframe ${new URL(f.url()).pathname} theme (${forced ?? "follows page"})`)
        }
        // Header controls fit.
        const header = await p.evaluate(() => {
          const h = document.querySelector("header")
          return h ? { w: h.scrollWidth - h.clientWidth, h: h.getBoundingClientRect().height } : null
        })
        ok(header && header.w <= 0 && header.h <= 72, `${id} header fits (${JSON.stringify(header)})`)
        await p.evaluate(() => scrollTo(0, 0))
        await p.waitForTimeout(300)
        await p.screenshot({ path: path.join(OUT, `${tag}-${mode}-${width}.png`), fullPage: width !== 1440 || url !== "/" ? true : false })
      }
      await ctx.close()
    }
  }
}

await b.close()
if (slowIdle.size) console.log("network never went idle (noted, not failed):", [...slowIdle].join(", "))
console.log(`${pass}/${pass + fail} passed`)
if (failures.length) console.log(`\n${failures.length} failures`)
