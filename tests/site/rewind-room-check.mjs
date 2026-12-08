// Rewind Room template: its pages in both themes and two widths with axe, then the room itself:
// the intro, every object's button, memory cards and focus, the TV and its VCR buttons, the tapes,
// the lamp, the phone, sound, the memory log, saved progress, panning on phones, reduced motion and
// the no-WebGL fallback.
// Usage: BASE_URL=http://localhost:3211 node tests/site/rewind-room-check.mjs   (PAGES=0 skips the page sweep)
import { chromium } from "playwright"
import fs from "node:fs"
import path from "node:path"

const BASE = process.env.BASE_URL ?? "http://localhost:3211"
const AXE = fs.readFileSync(path.join(import.meta.dirname, "../../node_modules/axe-core/axe.min.js"), "utf8")
const OUT = path.join(import.meta.dirname, "shots", "rewind-room")
fs.mkdirSync(OUT, { recursive: true })
let pass = 0
let fail = 0
const ok = (cond, label) => (cond ? pass++ : (fail++, console.log("FAIL", label)))

const OBJECTS = [
  "Television",
  "Stack of tapes",
  "Telephone",
  "Floor lamp",
  "Framed print",
  "Pothos plant",
  "Film camera",
  "Sketchbooks",
  "Coffee mug",
  "Record player",
  "Postcard",
  "Headphones",
]

// Headless Chromium draws WebGL in software only with these.
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] })
const open = async (url, opts = {}, init) => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, ...opts })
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
  const res = await p.goto(`${BASE}${url}`, { waitUntil: "load", timeout: 90000 })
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
// Starts each context with no saved progress, but keeps it across reloads.
const CLEAR_ONCE = () => {
  if (!sessionStorage.getItem("cleared")) {
    localStorage.clear()
    sessionStorage.setItem("cleared", "1")
  }
}
const hotspot = (p, name) => p.getByRole("button", { name: new RegExp(`^${name}(, found)?$`) })
// The room is ready once the intro has faded and the buttons over the objects are live.
const ready = async (p) => {
  await p.waitForFunction(
    () => {
      const tv = [...document.querySelectorAll("button")].find((el) => el.getAttribute("aria-label")?.startsWith("Television"))
      return tv && tv.offsetWidth > 40 && !tv.closest("[inert]")
    },
    null,
    { timeout: 60000 },
  )
  await p.waitForTimeout(400)
}
const focusedLabel = (p) =>
  p.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent?.trim().slice(0, 60))
const counter = (p) => p.getByRole("button", { name: /memories found/i }).innerText()
const card = (p) => p.locator("section[aria-labelledby]")
const title = (p) => p.locator("#rr-memory-title, #rr-tv-title").innerText()

// --- Pages
if (process.env.PAGES !== "0")
  for (const theme of ["light", "dark"])
    for (const width of [1440, 390])
      for (const url of [`/view/rewind-room?theme=${theme}`, `/templates/rewind-room?theme=${theme}`]) {
        const tag = `${url} ${width}`
        const { ctx, p, errors, status } = await open(url, { viewport: { width, height: 860 } })
        ok(status === 200, `${tag} status ${status}`)
        if (url.startsWith("/view")) await ready(p)
        else await p.waitForTimeout(1500)
        ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${tag} overflow`)
        const v = await axe(p)
        ok(v.length === 0, `${tag} axe ${v.join(", ")}`)
        ok(errors.length === 0, `${tag} errors ${errors.join(" | ")}`)
        await p.screenshot({ path: path.join(OUT, `${theme}-${width}-${url.split("/")[1]}.png`) })
        await ctx.close()
      }

// --- The room, on a desktop screen
{
  const { ctx, p, errors } = await open("/view/rewind-room", {}, CLEAR_ONCE)
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE })
  await ready(p)
  ok((await p.locator("h1").innerText()).includes("Noa Lindqvist"), "heading names the room's owner")
  ok((await p.locator("canvas").getAttribute("aria-hidden")) === "true", "3D canvas hidden from screen readers")

  // Every object has a button over it, on screen and big enough to hit.
  for (const name of OBJECTS) {
    const box = await hotspot(p, name).boundingBox()
    ok(
      box && box.width >= 32 && box.height >= 32 && box.x >= -5 && box.x + box.width <= 1445 && box.y >= 0 && box.y + box.height <= 900,
      `${name} button on screen ${JSON.stringify(box)}`,
    )
  }
  ok((await counter(p)).includes("0/12"), "starts at 0/12")
  ok((await p.locator("p[aria-live]").innerText()).includes("check the TV"), "first hint points at the TV")

  // Clock shows Lisbon time.
  const clock = await p.locator("time").innerText()
  const lisbon = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Lisbon",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date())
  ok(clock.startsWith(lisbon.slice(0, 2)), `clock shows Lisbon hour ${clock} vs ${lisbon}`)

  // Hover shows the object's name and isn't a click.
  await hotspot(p, "Film camera").hover()
  // Software WebGL in headless Chromium renders slowly, so the label's fade needs a moment.
  await p.waitForTimeout(2500)
  ok(
    (await hotspot(p, "Film camera")
      .locator("span")
      .first()
      .evaluate((el) => getComputedStyle(el).opacity)) === "1",
    "hover label shows",
  )
  ok((await counter(p)).includes("0/12"), "hover doesn't count as found")

  // TV: opens with the first tape playing, VCR buttons work.
  await hotspot(p, "Television").click()
  await p.waitForTimeout(2200)
  ok((await title(p)) === "Harbour Line", `TV opens on tape 1 (${await title(p)})`)
  ok(
    (await p
      .getByRole("status")
      .filter({ hasText: /Playing/ })
      .count()) === 1,
    "playing is announced",
  )
  ok((await counter(p)).includes("1/12"), "TV counts as found")
  ok(await p.evaluate(() => !!document.activeElement?.closest("section")), "focus moved into the TV card")
  ok(
    await p
      .locator("[inert]")
      .filter({ has: p.getByRole("button", { name: /^Television/ }) })
      .count(),
    "room buttons inert while open",
  )
  await p.getByRole("button", { name: "Fast-forward to the next tape" }).click()
  ok((await p.getByRole("status").filter({ hasText: "Fast-forwarding" }).count()) === 1, "winding announced")
  await p.waitForTimeout(2100)
  ok((await title(p)) === "Saltbox Bakery", `FF goes to tape 2 (${await title(p)})`)
  await p.getByRole("button", { name: "Rewind to the previous tape" }).click()
  await p.waitForTimeout(2100)
  ok((await title(p)) === "Harbour Line", "REW goes back to tape 1")
  await p.getByRole("button", { name: "Rewind to the previous tape" }).click()
  await p.waitForTimeout(2100)
  ok((await title(p)) === "Low Tide Records", "REW from tape 1 wraps to tape 5")
  await p.getByRole("button", { name: "Pause" }).click()
  ok((await p.getByRole("button", { name: "Play", exact: true }).count()) === 1, "pause turns into play")
  ok((await p.getByRole("status").filter({ hasText: "paused" }).count()) === 1, "pause announced")
  await p.getByRole("button", { name: "Play", exact: true }).click()
  await p.getByRole("button", { name: "Eject the tape" }).click()
  await p.waitForTimeout(1000)
  ok((await title(p)) === "Pick a tape", "eject empties the deck")
  ok(
    await p
      .getByRole("button", { name: "Pause" })
      .or(p.getByRole("button", { name: "Play", exact: true }))
      .isDisabled(),
    "play disabled with no tape",
  )
  await p.getByRole("button", { name: "Play Night Signals" }).click()
  await p.waitForTimeout(1200)
  ok((await title(p)) === "Night Signals", "a tape can be put back in")
  await p.screenshot({ path: path.join(OUT, "tv.png") })
  // Rapid presses: only the last one wins.
  await p.getByRole("button", { name: "Fast-forward to the next tape" }).click()
  await p.waitForTimeout(100)
  await p.getByRole("button", { name: "Eject the tape" }).click()
  await p.waitForTimeout(2200)
  ok((await title(p)) === "Pick a tape", "eject during fast-forward isn't undone by the wind")
  await p.keyboard.press("Escape")
  await p.waitForTimeout(400)
  ok((await card(p).count()) === 0, "Escape closes the TV")
  ok((await focusedLabel(p))?.startsWith("Television"), `focus back on the TV button (${await focusedLabel(p)})`)
  await p.waitForTimeout(1200)

  // Tapes: pick one and it plays on the TV.
  await hotspot(p, "Stack of tapes").click()
  await p.waitForTimeout(1500)
  ok((await title(p)) === "The tapes", "tape stack opens")
  ok((await card(p).locator("li button").count()) === 5, "five tapes listed")
  await p.getByRole("button", { name: "Play Paper Orbit" }).click()
  await p.waitForTimeout(1500)
  ok((await title(p)) === "Paper Orbit", "picked tape plays on the TV")
  await p.getByRole("button", { name: /Back to the room/ }).click()
  await p.waitForTimeout(1300)

  // Lamp: turns itself off the first time, then the button switches it.
  await hotspot(p, "Floor lamp").click()
  await p.waitForTimeout(1800)
  ok((await p.getByRole("button", { name: "Turn the lamp back on" }).count()) === 1, "lamp goes off on first visit")
  await p.screenshot({ path: path.join(OUT, "lamp-off.png") })
  await p.getByRole("button", { name: "Turn the lamp back on" }).click()
  ok((await p.getByRole("button", { name: "Turn the lamp off" }).count()) === 1, "lamp switch toggles")
  await p.keyboard.press("Escape")
  await p.waitForTimeout(1300)

  // Contacts in the top bar opens the phone.
  await p.getByRole("button", { name: "Contacts" }).click()
  await p.waitForTimeout(1500)
  ok((await title(p)) === "The telephone", "Contacts opens the telephone")
  ok((await p.getByRole("link", { name: "Write to me" }).getAttribute("href")) === "mailto:hello@noalindqvist.example", "mail link")
  await p.getByRole("button", { name: "Copy address" }).click()
  await p.waitForTimeout(300)
  ok((await p.evaluate(() => navigator.clipboard.readText())) === "hello@noalindqvist.example", "address copied")
  ok((await p.getByRole("status").filter({ hasText: "Address copied" }).count()) === 1, "copy announced")
  await p.getByRole("button", { name: "Esc — back to the room" }).click()
  await p.waitForTimeout(400)
  ok((await focusedLabel(p)) === "Contacts", `focus back on Contacts (${await focusedLabel(p)})`)
  await p.waitForTimeout(1000)

  // Headphones turn the sound on, and the top switch agrees.
  await hotspot(p, "Headphones").click()
  await p.waitForTimeout(1500)
  await p.getByRole("button", { name: "Turn the sound on" }).click()
  ok((await p.getByRole("button", { name: "Sound", exact: true }).getAttribute("aria-pressed")) === "true", "sound on from the headphones")
  await p.getByRole("button", { name: "Sound", exact: true }).click()
  ok((await p.getByRole("button", { name: "Turn the sound on" }).count()) === 1, "sound off from the top bar")
  await p.keyboard.press("Escape")
  await p.waitForTimeout(1300)

  // Keyboard only: Tab to an object, Enter opens it, Escape comes back to it.
  await p.getByRole("button", { name: /^Framed print/ }).focus()
  await p.keyboard.press("Enter")
  await p.waitForTimeout(1500)
  ok((await title(p)) === "The first poster", "Enter opens a memory")
  ok((await p.locator("p[aria-live]").innerText()).includes("Forty euros"), "the thought appears")
  await p.keyboard.press("Tab")
  ok(await p.evaluate(() => !!document.activeElement?.closest("section")), "Tab stays in the card, not the room behind")
  await p.keyboard.press("Escape")
  await p.waitForTimeout(400)
  ok((await focusedLabel(p))?.startsWith("Framed print"), "focus back on the print")
  ok((await hotspot(p, "Framed print").getAttribute("aria-label")).endsWith(", found"), "found objects say so")
  await p.waitForTimeout(1000)

  // Memory log.
  await p.getByRole("button", { name: /memories found/i }).click()
  const log = p.getByRole("dialog", { name: "Memories" })
  ok(await log.isVisible(), "memory log opens")
  ok((await log.locator("li").count()) === 12, "log lists all twelve")
  ok(
    (await log.getByText("Not found yet").count()) === 12 - 6,
    `log shows the unfound ones (${await log.getByText("Not found yet").count()})`,
  )
  const v = await axe(p)
  ok(v.length === 0, `log axe ${v.join(", ")}`)
  await p.keyboard.press("Escape")
  ok(!(await log.isVisible()), "Escape closes the log")
  ok((await focusedLabel(p))?.includes("memories found"), "focus back on the counter")
  await p.getByRole("button", { name: /memories found/i }).click()
  await log.getByRole("button", { name: "Show me memory 6" }).click()
  await p.waitForTimeout(1500)
  ok(!(await log.isVisible()) && (await title(p)) === "The plant", "Show me goes to the plant")
  await p.keyboard.press("Escape")
  await p.waitForTimeout(1300)

  // Find the rest; the last line changes.
  for (const name of ["Film camera", "Sketchbooks", "Coffee mug", "Record player", "Postcard"]) {
    await hotspot(p, name).click()
    await p.waitForTimeout(1400)
    await p.keyboard.press("Escape")
    await p.waitForTimeout(1300)
  }
  ok((await counter(p)).includes("12/12"), `all found (${await counter(p)})`)
  await p.waitForTimeout(5500)
  ok((await p.locator("p[aria-live]").innerText()).includes("That's everything"), "ending line after the last memory")

  // Progress survives a reload, and can be cleared.
  await p.reload({ waitUntil: "load" })
  await ready(p)
  ok((await counter(p)).includes("12/12"), "progress kept after reload")
  await p.getByRole("button", { name: /memories found/i }).click()
  await log.getByRole("button", { name: "Forget them all and start again" }).click()
  ok((await counter(p)).includes("0/12"), "progress cleared")
  await p.keyboard.press("Escape")

  // The TV screen really is drawn: sample its middle.
  await p.waitForTimeout(1500)
  const box = await hotspot(p, "Television").boundingBox()
  await p.screenshot({ path: path.join(OUT, "tv-sample.png"), clip: box })
  const shot = await p.screenshot({ clip: { x: box.x + box.width * 0.45, y: box.y + box.height * 0.68, width: 8, height: 8 } })
  const px = await p.evaluate(async (b64) => {
    const img = new Image()
    img.src = `data:image/png;base64,${b64}`
    await img.decode()
    const c = document.createElement("canvas")
    c.width = c.height = 8
    const x = c.getContext("2d")
    x.drawImage(img, 0, 0)
    const d = x.getImageData(0, 0, 8, 8).data
    let r = 0
    let bl = 0
    for (let i = 0; i < d.length; i += 4) {
      r += d[i]
      bl += d[i + 2]
    }
    return { r: r / 64, b: bl / 64 }
  }, shot.toString("base64"))
  ok(px.b > px.r + 40, `TV shows a blue screen ${JSON.stringify(px)}`)
  ok(errors.length === 0, `room errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Phone: the room pans to whatever has keyboard focus, and cards sit below.
{
  const { ctx, p, errors } = await open(
    "/view/rewind-room",
    { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    CLEAR_ONCE,
  )
  await ready(p)
  const mug = hotspot(p, "Coffee mug")
  ok(((await mug.boundingBox()).x ?? 0) < 0, "mug starts off screen on a phone")
  await mug.focus()
  await p.waitForTimeout(1800)
  const box = await mug.boundingBox()
  ok(box.x >= 0 && box.x + box.width <= 390, `focus pans the mug into view ${JSON.stringify(box)}`)
  // Focus on something off screen mustn't scroll the room sideways; the camera pans instead.
  ok(
    (await p.evaluate(() => [...document.querySelectorAll("*")].filter((el) => el.scrollLeft || el.scrollTop).length + scrollX)) === 0,
    "nothing scrolled by focus",
  )
  await p.keyboard.press("Enter")
  await p.waitForTimeout(1600)
  const sheet = await card(p).boundingBox()
  ok(sheet && sheet.y > 844 * 0.35 && sheet.x >= 0 && sheet.x + sheet.width <= 390, `card sits low on a phone ${JSON.stringify(sheet)}`)
  await p.screenshot({ path: path.join(OUT, "phone-mug.png") })
  await p.keyboard.press("Escape")
  await p.waitForTimeout(1300)
  await hotspot(p, "Television").tap()
  await p.waitForTimeout(2200)
  ok((await p.getByRole("group", { name: "Video recorder" }).count()) === 1, "VCR buttons inside the card on a phone")
  const header = await p.locator("header").boundingBox()
  ok(header.height < 70, `top bar on one line (${header.height})`)
  await p.screenshot({ path: path.join(OUT, "phone-tv.png") })
  ok(errors.length === 0, `phone errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Reduced motion: no waiting on the camera.
{
  const { ctx, p, errors } = await open("/view/rewind-room", { reducedMotion: "reduce" }, CLEAR_ONCE)
  await ready(p)
  await hotspot(p, "Postcard").click()
  await p.waitForTimeout(150)
  ok((await title(p)) === "The postcard", "card opens straight away")
  ok(errors.length === 0, `reduced motion errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- No WebGL: a message, and the memories are still reachable.
{
  const { ctx, p, errors } = await open("/view/rewind-room", {}, () => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return /webgl/.test(type) ? null : original.call(this, type, ...rest)
    }
  })
  await p.waitForTimeout(4000)
  ok(await p.getByRole("heading", { name: "The room needs WebGL to draw" }).isVisible(), "no-WebGL message")
  await p.getByRole("button", { name: "Open the memories" }).click()
  ok(await p.getByRole("dialog", { name: "Memories" }).isVisible(), "memory log opens without WebGL")
  const v = await axe(p)
  ok(v.length === 0, `no-WebGL axe ${v.join(", ")}`)
  ok(errors.filter((e) => !/WebGL/i.test(e)).length === 0, `no-WebGL errors ${errors.join(" | ")}`)
  await ctx.close()
}

await b.close()
console.log(`${pass}/${pass + fail} passed`)
process.exit(fail ? 1 : 0)
