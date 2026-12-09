// Apsis template: its pages in both themes and two widths with axe, then the site itself: the black
// hole drawing live and the scroll descent driving it, the product menu and section links that move
// focus, the console, dispatch, checkpoint and recorder demos by mouse and keyboard, the billing
// toggle, the questions, the customer carousel, phones (menu dialog, no sideways scroll), the pricing
// and about pages, reduced motion, software rendering and the no-WebGL fallback.
// Usage: BASE_URL=http://localhost:3211 node tests/site/apsis-check.mjs   (PAGES=0 skips the page sweep)
import { chromium } from "playwright"
import fs from "node:fs"
import path from "node:path"

const BASE = process.env.BASE_URL ?? "http://localhost:3211"
const VIEW = "/view/apsis"
const AXE = fs.readFileSync(path.join(import.meta.dirname, "../../node_modules/axe-core/axe.min.js"), "utf8")
const OUT = path.join(import.meta.dirname, "shots", "apsis")
fs.mkdirSync(OUT, { recursive: true })
let pass = 0
let fail = 0
const ok = (cond, label) => (cond ? pass++ : (fail++, console.log("FAIL", label)))
// Screenshots are for looking at afterwards; never fail a run on a slow one.
const snap = (p, file, opts = {}) =>
  p.screenshot({ path: file, timeout: 120000, ...opts }).catch(() => console.log("(no screenshot)", path.basename(file)))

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
const holes = (p) => p.evaluate(() => [...document.querySelectorAll("[data-hole]")].map((h) => h.dataset.hole))
const heroHole = (p) => p.evaluate(() => document.querySelector("#top [data-hole]")?.dataset.hole)
const scrollToId = (p, id, offset = 0) =>
  p.evaluate(([id, offset]) => scrollTo(0, document.getElementById(id).getBoundingClientRect().top + scrollY + offset), [id, offset])
const focusedId = (p) => p.evaluate(() => document.activeElement?.id ?? "")
const sectionTop = (p, id) => p.evaluate((id) => Math.round(document.getElementById(id).getBoundingClientRect().top), id)
const altitude = (p) => p.evaluate(() => Number(document.querySelector("#top [class*=tabular-nums]")?.textContent))
// Longest gap between two frames from now on, read back later.
const watchFrames = (p) =>
  p.evaluate(() => {
    window.__longest = 0
    window.__slow = 0
    let last = performance.now()
    const tick = (now) => {
      window.__longest = Math.max(window.__longest, now - last)
      if (now - last > 50) window.__slow++
      last = now
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
const longest = async (p) => Math.round(await p.evaluate(() => window.__longest))
// Polls a check until it holds, for up to `ms`.
const until = async (fn, ms = 8000) => {
  const end = Date.now() + ms
  while (Date.now() < end) {
    if (await fn()) return true
    await new Promise((r) => setTimeout(r, 150))
  }
  return false
}

// --- Pages
if (process.env.PAGES !== "0")
  for (const theme of ["light", "dark"])
    for (const width of [1440, 390])
      for (const url of [
        `${VIEW}?theme=${theme}`,
        `${VIEW}?page=pricing&theme=${theme}`,
        `${VIEW}?page=about&theme=${theme}`,
        `/templates/apsis?theme=${theme}`,
      ]) {
        const tag = `${url} ${width}`
        const { ctx, p, errors, status } = await open(url, { viewport: { width, height: 860 } })
        ok(status === 200, `${tag} status ${status}`)
        await p.waitForTimeout(1500)
        ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${tag} overflow`)
        // Every part of the page laid out at least once, then back to the top for axe.
        if (url.startsWith("/view")) {
          const h = await p.evaluate(() => document.documentElement.scrollHeight)
          for (let y = 0; y < h; y += 700) await p.evaluate((y) => scrollTo(0, y), y)
          await p.waitForTimeout(400)
          ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${tag} overflow further down`)
          await p.evaluate(() => scrollTo(0, 0))
          await p.waitForTimeout(400)
        }
        const v = await axe(p)
        ok(v.length === 0, `${tag} axe ${v.join(", ")}`)
        ok(errors.length === 0, `${tag} errors ${errors.join(" | ")}`)
        const name = url.includes("pricing") ? "pricing" : url.includes("about") ? "about" : url.split("/")[1]
        await snap(p, path.join(OUT, `${theme}-${width}-${name}.png`))
        await ctx.close()
      }

// --- Home, on a desktop screen
{
  const { ctx, p, errors } = await open(VIEW)
  ok((await p.locator("h1").innerText()).includes("Everything falls into place."), "hero heading")
  ok((await p.locator("h1").count()) === 1, "one h1")

  // The black hole draws live on a graphics card, and scrolling down the hero flies into it.
  const drawn = await until(async () => ["live", "still"].includes(await heroHole(p)), 20000)
  ok(drawn, `the hero black hole draws (${await heroHole(p)})`)
  if (hardware) ok((await heroHole(p)) === "live", "on a graphics card the black hole moves")
  ok((await altitude(p)) === 24, `altitude starts at 24 (${await altitude(p)})`)
  await snap(p, path.join(OUT, "hero-0.png"))
  const heroHeight = await p.evaluate(() => document.getElementById("top").offsetHeight - innerHeight)
  // A steady scroll down the hero, timed without screenshots in the way. A fresh browser's graphics
  // process hitches on its first scroll (first blur, first resize), so a short scroll warms it up first.
  await p.waitForTimeout(2000)
  for (let i = 0; i < 6; i++) await p.mouse.wheel(0, 80)
  await p.waitForTimeout(600)
  await p.evaluate(() => scrollTo(0, 0))
  await p.waitForTimeout(1000)
  await watchFrames(p)
  for (let y = 0; y <= heroHeight; y += 60) {
    await p.mouse.wheel(0, 60)
    await p.waitForTimeout(35)
  }
  await p.waitForTimeout(400)
  // Guards against stalls, not a smoothness score: the first scroll after load can hitch while the browser warms up.
  if (hardware) {
    const slow = await p.evaluate(() => window.__slow)
    ok((await longest(p)) < 500 && slow < 6, `the descent keeps painting (${await longest(p)}ms longest frame, ${slow} over 50ms)`)
  }
  const near = await altitude(p)
  ok(near < 8, `scrolling down the hero brings the camera in (${near})`)
  ok(
    Number(await p.evaluate(() => getComputedStyle(document.querySelector("#top [class*=justify-between]")).opacity)) < 0.05,
    "hero copy fades",
  )
  for (const [i, share] of [0.25, 0.55, 0.85].entries()) {
    await p.evaluate((y) => scrollTo(0, y), Math.round(heroHeight * share))
    await p.waitForTimeout(700)
    await snap(p, path.join(OUT, `hero-${i + 1}.png`))
  }
  await p.evaluate(() => scrollTo(0, 0))
  await p.waitForTimeout(500)
  ok(
    await until(async () => (await altitude(p)) === 24, 3000),
    `back at the top, the altitude resets (${await altitude(p)} at ${await p.evaluate(() => scrollY)})`,
  )
  // Scrolled well past and back, the hero keeps its canvas.
  await scrollToId(p, "pricing")
  await p.waitForTimeout(600)
  const frames = await p.evaluate(() => {
    const c = document.querySelector("#top canvas")
    return c ? c.width : 0
  })
  ok(frames > 0, "the hero keeps its canvas while off screen")

  // The product menu opens, closes on Escape, and its links glide to sections and take focus.
  await p.evaluate(() => scrollTo(0, 0))
  const product = p.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Product" })
  await product.click()
  ok((await product.getAttribute("aria-expanded")) === "true", "product menu opens")
  await p.keyboard.press("Escape")
  ok((await product.getAttribute("aria-expanded")) === "false", "Escape closes the product menu")
  ok(await product.evaluate((el) => el === document.activeElement), "focus returns to Product")
  await product.click()
  await p
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: /Checkpoints/ })
    .click()
  await p.waitForTimeout(1900)
  ok((await focusedId(p)) === "checkpoints", `section link moves focus (${await focusedId(p)})`)
  const top = await sectionTop(p, "checkpoints")
  ok(Math.abs(top - 64) <= 4, `section lands under the bar (${top})`)
  ok((await product.getAttribute("aria-expanded")) === "false", "product menu closes after a link")
  await product.click()
  await p.locator("h1").click({ force: true })
  ok((await product.getAttribute("aria-expanded")) === "false", "clicking away closes the product menu")

  // The console: an example plays out; a typed question picks the nearest one.
  await scrollToId(p, "apsis-console", -200)
  const log = p.getByRole("log")
  ok(await until(async () => (await log.innerText()).includes("Queued 148 tickets"), 15000), "the console plays the first example")
  await p.getByRole("group", { name: "Examples" }).getByRole("button", { name: "Slow checkout" }).click()
  ok((await p.getByRole("button", { name: "Slow checkout" }).getAttribute("aria-pressed")) === "true", "the chosen example is pressed")
  ok(await until(async () => (await log.innerText()).includes("Likely cause"), 15000), "an example button plays its run")
  ok((await log.getAttribute("aria-live")) === "polite", "the console speaks up once touched")
  await p.locator("#apsis-ask").fill("can you do the release notes")
  await p.keyboard.press("Enter")
  ok(await until(async () => (await log.innerText()).includes("can you do the release notes"), 8000), "a typed question shows up")
  ok(await until(async () => (await log.innerText()).includes("Draft ready"), 15000), "a typed question gets the closest answer")
  ok((await p.locator("#apsis-ask").inputValue()) === "", "the box clears after sending")

  // Dispatch: a task from a source goes to an agent that takes that kind of work.
  await scrollToId(p, "dispatch", 100)
  const status = p.locator("#dispatch [role=status]")
  const repo = p.getByRole("button", { name: "Send a task from Repo" })
  let routed = ""
  for (let i = 0; i < 4 && !routed; i++) {
    await repo.click()
    await until(async () => /(Flaky test|Review pull request|Bump the image).*(Coder|Ops)$/.test(await status.innerText()), 2500)
    const text = await status.innerText()
    if (/(Flaky test|Review pull request|Bump the image).*(Coder|Ops)$/.test(text)) routed = text
  }
  ok(routed, `a repo task goes to Coder or Ops (${await status.innerText()})`)
  await p.getByRole("button", { name: "Send a task from Inbox" }).focus()
  await p.waitForTimeout(1600)
  await p.keyboard.press("Enter")
  ok(
    await until(async () => /(Refund|parcel|billing).*(Support|Ops)$/.test(await status.innerText()), 5000),
    `the keyboard sends work too (${await status.innerText()})`,
  )
  ok((await p.getByRole("meter").count()) === 5, "five agent load meters")

  // Checkpoints: a short press does nothing, holding approves, Decline declines, and it runs again.
  await scrollToId(p, "checkpoints", 100)
  const hold = p.getByRole("button", { name: "Hold to approve" })
  ok(await until(() => hold.isEnabled(), 6000), "the approval waits for the safe calls first")
  const box = await hold.boundingBox()
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await p.mouse.down()
  await p.waitForTimeout(250)
  await p.mouse.up()
  await p.waitForTimeout(200)
  ok(await hold.isVisible(), "a short press doesn't approve")
  await p.mouse.down()
  await p.waitForTimeout(1500)
  await p.mouse.up()
  const verdict = p.locator("#checkpoints [role=status]")
  ok(await until(async () => /Approved by you after 00:\d\d/.test(await verdict.innerText().catch(() => ""))), "holding approves")
  await p.getByRole("button", { name: "Run again" }).click()
  ok(await until(() => hold.isEnabled(), 6000), "Run again starts over")
  await hold.focus()
  await p.keyboard.down("Space")
  await p.waitForTimeout(1500)
  await p.keyboard.up("Space")
  ok(await until(async () => /Approved/.test(await verdict.innerText().catch(() => ""))), "holding Space approves")
  await p.getByRole("button", { name: "Run again" }).click()
  await until(() => hold.isEnabled(), 6000)
  await p.getByRole("button", { name: "Decline" }).click()
  ok(await until(async () => /Declined/.test(await verdict.innerText().catch(() => ""))), "Decline declines")

  // The recorder: drag or key through the run; Replay plays it from the start.
  await scrollToId(p, "recorder", 100)
  const scrub = p.locator("#apsis-scrub")
  await p.waitForTimeout(3600)
  await scrub.focus()
  await p.keyboard.press("Home")
  ok(
    (await scrub.getAttribute("aria-valuetext")).startsWith("0.00 seconds, plan"),
    `Home goes to the start (${await scrub.getAttribute("aria-valuetext")})`,
  )
  await p.keyboard.press("End")
  ok(/^2\.04 seconds, send_reply/.test(await scrub.getAttribute("aria-valuetext")), "End goes to the last step")
  await p.getByRole("button", { name: "Replay" }).click()
  await p.waitForTimeout(900)
  const mid = Number(await scrub.inputValue())
  ok(mid > 0.1 && mid < 1.9, `Replay plays from the start (${mid})`)
  await p.waitForTimeout(3000)
  ok(Number(await scrub.inputValue()) > 2, "Replay finishes")

  // The carousel: next and previous, and a counter.
  const carousel = p.getByRole("region", { name: "What customers say" })
  await carousel.scrollIntoViewIfNeeded()
  ok((await carousel.getAttribute("aria-roledescription")) === "carousel", "a labelled carousel")
  await p.getByRole("button", { name: "Next customer" }).click()
  ok(await until(async () => (await carousel.innerText()).includes("Elin Strand")), "Next shows the second customer")
  ok((await carousel.innerText()).includes("02 / 04"), "the counter follows")
  await p.getByRole("button", { name: "Previous customer" }).click()
  await p.getByRole("button", { name: "Previous customer" }).click()
  ok(await until(async () => (await carousel.innerText()).includes("Leila Haddad")), "Previous wraps round to the last")

  // The numbers count up to their values once seen.
  await scrollToId(p, "apsis-numbers", -100)
  ok(
    await until(
      async () => (await p.locator("section[aria-labelledby=apsis-numbers] [aria-hidden]").allInnerTexts()).join(" ").includes("9.4M"),
      6000,
    ),
    "numbers count up",
  )

  // Billing: yearly by default, monthly on request.
  await scrollToId(p, "apsis-pricing", -100)
  const billing = p.getByRole("group", { name: "Billing" }).first()
  ok((await billing.getByRole("button", { name: /Yearly/ }).getAttribute("aria-pressed")) === "true", "yearly is the default")
  ok((await p.locator("#pricing").innerText()).includes("$29"), "yearly price")
  await billing.getByRole("button", { name: "Monthly" }).click()
  ok((await p.locator("#pricing").innerText()).includes("$36"), "monthly price")
  ok((await billing.getByRole("button", { name: "Monthly" }).getAttribute("aria-pressed")) === "true", "Monthly is pressed")

  // Questions open and close.
  const question = p.getByRole("button", { name: "How does Apsis decide which agent gets a task?" })
  await question.click()
  ok((await question.getAttribute("aria-expanded")) === "true", "a question opens")
  const answer = p.locator(`#${await question.getAttribute("aria-controls")}`)
  ok(await answer.isVisible(), "its answer shows")
  await question.press("Enter")
  ok((await question.getAttribute("aria-expanded")) === "false", "Enter closes it again")

  // The closing streaks draw, and Back to top glides all the way up.
  await scrollToId(p, "apsis-closing", -200)
  await p.waitForTimeout(800)
  await snap(p, path.join(OUT, "closing.png"))
  await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await p.waitForTimeout(1200)
  await snap(p, path.join(OUT, "footer.png"))
  ok((await holes(p)).length === 2, "a black hole in the hero and the footer")
  await p.getByRole("link", { name: /Back to top/ }).click()
  await p.waitForTimeout(2200)
  ok((await p.evaluate(() => scrollY)) < 4, `Back to top lands at the top (${await p.evaluate(() => scrollY)})`)
  ok((await focusedId(p)) === "top", "and focuses the hero")
  ok(errors.length === 0, `home errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Pricing and about pages
{
  const { ctx, p, errors } = await open(`${VIEW}?page=pricing`)
  // ?page= is read once the page is running, so the right page arrives a moment after load.
  ok(await until(async () => (await p.locator("h1").innerText()).includes("Priced per seat")), "pricing heading")
  ok((await p.locator("header a[aria-current=page]").innerText()) === "Pricing", "Pricing is the current page")
  const table = p.getByRole("region", { name: /Plan comparison/ })
  ok((await table.getAttribute("tabindex")) === "0", "the wide table can be scrolled by keyboard")
  ok((await table.locator("th[scope=col]").count()) === 4, "the table has column headers")
  ok((await table.locator("th[scope=row]").count()) > 10, "and row headers")
  const widths = await table
    .locator("thead th")
    .evaluateAll((cells) => cells.slice(1).map((c) => Math.round(c.getBoundingClientRect().width)))
  ok(Math.max(...widths) - Math.min(...widths) <= 2, `plan columns are even (${widths})`)
  ok(errors.length === 0, `pricing errors ${errors.join(" | ")}`)
  await p.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "About" }).click()
  await p.waitForURL(/page=about/)
  ok(await until(async () => (await p.locator("h1").innerText()).includes("We build the pull")), "About opens from the bar")
  ok((await p.locator("dl dt").count()) === 4, "four company facts")
  ok((await p.locator("img[alt]").count()) >= 4, "the crew have photos with alt text")
  ok(await p.locator("img").evaluateAll((imgs) => imgs.every((img) => img.alt.trim().length > 0)), "every photo is described")
  await p.locator("#apsis-careers").scrollIntoViewIfNeeded()
  ok((await p.locator("section[aria-labelledby=apsis-careers] li a").count()) >= 4, "open roles are links")
  ok(errors.length === 0, `about errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Phones: the menu dialog, section links from it, and nothing wider than the screen.
{
  const { ctx, p, errors } = await open(VIEW, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const opener = p.getByRole("button", { name: "Open the menu" })
  await opener.click()
  const dialog = p.getByRole("dialog", { name: "Menu" })
  ok(await dialog.isVisible(), "the menu opens as a dialog")
  ok(await p.evaluate(() => document.activeElement?.closest("dialog") !== null), "focus moves into the menu")
  await p.keyboard.press("Escape")
  ok(!(await dialog.isVisible()), "Escape closes the menu")
  ok(await opener.evaluate((el) => el === document.activeElement), "focus returns to the menu button")
  await opener.click()
  await dialog.getByRole("link", { name: "Flight recorder" }).click()
  await p.waitForTimeout(2000)
  ok(!(await dialog.isVisible()), "a section link closes the menu")
  ok((await focusedId(p)) === "recorder", `and moves focus to the section (${await focusedId(p)})`)
  ok(Math.abs((await sectionTop(p, "recorder")) - 64) <= 4, `which lands under the bar (${await sectionTop(p, "recorder")})`)
  const card = await p.locator("#apsis-scrub").evaluate((el) => el.closest("[class*=rounded-xl]").getBoundingClientRect().right)
  ok(card <= 390, `the recorder fits the screen (${Math.round(card)})`)
  await opener.click()
  await dialog.getByRole("link", { name: "Pricing" }).click()
  await p.waitForURL(/page=pricing/)
  ok(await until(async () => (await p.locator("h1").innerText()).includes("Priced per seat")), "the menu opens other pages")
  ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "no sideways scroll on the pricing page")
  ok(errors.length === 0, `phone errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Reduced motion: no descent, everything readable straight away.
{
  const { p, ctx, errors } = await open(VIEW, { reducedMotion: "reduce" })
  const short = await until(async () => (await p.evaluate(() => document.getElementById("top").offsetHeight)) <= 900)
  ok(short, `the hero is one screen tall (${await p.evaluate(() => document.getElementById("top").offsetHeight)})`)
  ok(await until(async () => ["live", "still"].includes(await heroHole(p)), 20000), "the black hole still draws")
  const lit = await p.evaluate(() =>
    [...document.querySelectorAll("[style*='--lit']")].map((el) => el.style.getPropertyValue("--lit")).filter((value) => value !== ""),
  )
  ok(lit.length >= 4 && lit.every((value) => value === "1"), `every heading is lit (${lit})`)
  await scrollToId(p, "apsis-console", -200)
  ok(
    await until(async () => (await p.getByRole("log").innerText()).includes("Queued 148 tickets"), 3000),
    "the console shows its answer at once",
  )
  await scrollToId(p, "checkpoints", 100)
  ok(await until(() => p.getByRole("button", { name: "Hold to approve" }).isEnabled(), 2000), "the checkpoint is ready at once")
  ok(errors.length === 0, `reduced errors ${errors.join(" | ")}`)
  await snap(p, path.join(OUT, "reduced.png"))
  await ctx.close()
}

// --- No WebGL: both black holes fall back to the drawn one.
{
  const plain = await chromium.launch({ args: ["--disable-webgl", "--disable-3d-apis"] })
  const { p, ctx, errors } = await open(VIEW, {}, plain)
  await p.waitForTimeout(1500)
  await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await p.waitForTimeout(800)
  const states = await holes(p)
  ok(states.length === 2 && states.every((s) => s === "flat"), `without WebGL the black holes are flat (${states})`)
  ok(errors.length === 0, `no-WebGL errors ${errors.join(" | ")}`)
  await p.evaluate(() => scrollTo(0, 0))
  await snap(p, path.join(OUT, "no-webgl.png"))
  await ctx.close()
  await plain.close()
}

// --- Software rendering (no graphics card): a still black hole, and the page keeps painting.
{
  const soft = await chromium.launch({ args: SOFTWARE })
  const { p, ctx, errors } = await open(VIEW, {}, soft)
  ok(await until(async () => (await heroHole(p)) === "still", 30000), `in software the black hole is a still (${await heroHole(p)})`)
  await watchFrames(p)
  const heroHeight = await p.evaluate(() => document.getElementById("top").offsetHeight - innerHeight)
  for (let y = 0; y <= heroHeight; y += 150) {
    await p.evaluate((y) => scrollTo(0, y), y)
    await p.waitForTimeout(60)
  }
  ok((await altitude(p)) < 8, "in software, the descent still runs")
  await scrollToId(p, "apsis-closing", -200)
  await p.waitForTimeout(1500)
  await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await p.waitForTimeout(1500)
  ok((await holes(p))[1] === "flat", `the footer black hole is the drawn one (${await holes(p)})`)
  await p.getByRole("link", { name: /Back to top/ }).click()
  await p.waitForTimeout(2500)
  ok((await p.evaluate(() => scrollY)) < 4, `in software, Back to top still lands at the top (${await p.evaluate(() => scrollY)})`)
  const worst = await longest(p)
  ok(worst < 1000, `in software, the page never stops painting for a second (${worst}ms)`)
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
