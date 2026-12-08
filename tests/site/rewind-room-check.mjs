// Rewind Room template: its pages in both themes and two widths with axe, then the room itself:
// the intro, every object's button, the hover tag, notes and polaroids with their circled letters,
// the name filling in, the gold card, the notebook, the pager, the TV's buttons, the tape shelf,
// a site playing on the TV, leaning in, the lamp, saved progress, phones (panning and tap snapping),
// reduced motion and the no-WebGL fallback.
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
// Screenshots are for looking at afterwards. On a slow software renderer a frame
// can take longer than Playwright's default, so give them time and never fail on one.
const snap = (p, file) => p.screenshot({ path: file, timeout: 120000 }).catch(() => console.log("(no screenshot)", path.basename(file)))

// Memories in the order they're found below: the last one has no letter, so the ending line shows.
const MEMORIES = [
  ["Stack of tapes", "Tapes", "o"],
  ["Telephone", "One number", "a"],
  ["Framed print", "First sale", "i"],
  ["Pothos plant", "Survivor", "n"],
  ["Film camera", "Grandad's camera", "d"],
  ["Sketchbooks", "Pencil first", "q"],
  ["Coffee mug", "The lopsided mug", "v"],
  ["Record player", "Timing", "i"],
  ["Postcard", "Minus nineteen", "s"],
  ["Headphones", "Half the picture", "t"],
  ["Armchair", "Thinking chair", null],
  ["Video recorder", "12:00", null],
]
const OBJECTS = ["Television", "Floor lamp", ...MEMORIES.map(([name]) => name)]
const TV_BUTTONS = [
  "Screen: see this project's tape",
  "Power: turn the TV off",
  "Tape door: take the tape out",
  "Stop: turn the TV off",
  "Rewind: previous channel",
  "Play: see this project's tape",
  "Fast-forward: next channel",
  "Eject: take the tape out",
  "Channel up",
  "Channel down",
]

// Headless Chromium draws WebGL in software only with these.
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] })
const open = async (url, opts = {}, init) => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, ...opts })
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
const target = (p, name) => p.getByRole("button", { name: new RegExp(`^${name}(, found|, showing .*)?$`) })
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
// Waits for the camera to come to rest.
const settle = async (p) => {
  await p.waitForTimeout(150)
  await p.waitForSelector("[data-camera=still]", { timeout: 30000 })
  await p.waitForTimeout(150)
}
const focusedLabel = (p) =>
  p.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent?.trim().slice(0, 80))
const counter = (p) => p.getByRole("button", { name: /memories found/i }).innerText()
const announced = async (p) => (await p.locator("#rr-thought").textContent()).trim()
const deck = async (p) => (await p.locator('nav[aria-label="Video recorder"] [role=status]').textContent()).trim()
const dialog = (p, name) => p.getByRole("dialog", { name })
const caption = (p) => p.locator("footer button").filter({ hasText: "see the tape" }).innerText()
// The average colour of a small square of the page.
const sample = async (p, x, y) => {
  const shot = await p.screenshot({ clip: { x, y, width: 8, height: 8 } })
  return p.evaluate(async (b64) => {
    const img = new Image()
    img.src = `data:image/png;base64,${b64}`
    await img.decode()
    const c = document.createElement("canvas")
    c.width = c.height = 8
    const x = c.getContext("2d")
    x.drawImage(img, 0, 0)
    const d = x.getImageData(0, 0, 8, 8).data
    let r = 0
    let g = 0
    let bl = 0
    for (let i = 0; i < d.length; i += 4) {
      r += d[i]
      g += d[i + 1]
      bl += d[i + 2]
    }
    return { r: r / 64, g: g / 64, b: bl / 64 }
  }, shot.toString("base64"))
}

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
        await snap(p, path.join(OUT, `${theme}-${width}-${url.split("/")[1]}.png`))
        await ctx.close()
      }

// --- The room, on a desktop screen
{
  const { ctx, p, errors } = await open("/view/rewind-room", {}, CLEAR_ONCE)
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE })
  await ready(p)
  ok((await p.locator("h1").innerText()).includes("Noa Lindqvist"), "heading names the room's owner")
  ok((await p.locator("canvas").first().getAttribute("aria-hidden")) === "true", "3D canvas hidden from screen readers")

  // Every object has a button over it, on screen and big enough to hit.
  for (const name of OBJECTS) {
    const box = await target(p, name).boundingBox()
    ok(
      box && box.width >= 32 && box.height >= 32 && box.x >= -5 && box.x + box.width <= 1445 && box.y >= 0 && box.y + box.height <= 900,
      `${name} button on screen ${JSON.stringify(box)}`,
    )
  }
  ok((await counter(p)).includes("0/12"), "starts at 0/12")
  ok(/open for new/i.test(await p.locator("header").innerText()), "status line in the top bar")
  ok((await p.locator("header p .sr-only").first().textContent()).includes("0 of 10 found"), "name starts with no letters found")

  // The TV starts on a blue screen.
  {
    const box = await target(p, "Television").boundingBox()
    await p.waitForTimeout(2000)
    const px = await sample(p, box.x + box.width * 0.45, box.y + box.height * 0.4)
    ok(px.b > px.r + 40, `TV shows a blue screen ${JSON.stringify(px)}`)
  }

  // Clock shows Lisbon time.
  const clock = await p.locator("time").innerText()
  const lisbon = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Lisbon", hour: "2-digit", hourCycle: "h23" }).format(new Date())
  ok(clock.startsWith(lisbon.slice(0, 2)), `clock shows Lisbon hour ${clock} vs ${lisbon}`)

  // Hovering shows the hand-drawn tag and the thought, and isn't a click.
  {
    const box = await target(p, "Film camera").boundingBox()
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 })
    await p.waitForTimeout(500)
    ok(await p.getByText(/Wind on\s+the film/).isVisible(), "hover shows the tag")
    ok(await p.getByText("Thirty-six frames. No screen.").isVisible(), "hover writes the thought")
    ok((await dialog(p, /Grandad's camera/).count()) === 0, "hover doesn't open the memory")
    await p.mouse.move(720, 120, { steps: 3 })
    await p.waitForTimeout(400)
    ok(!(await p.getByText(/Wind on\s+the film/).isVisible()), "tag goes when the pointer leaves")
  }

  // A note: it opens with its object on top and a circled letter, and takes focus.
  await target(p, "Pothos plant").click()
  await p.waitForTimeout(700)
  const note = dialog(p, "Survivor")
  ok(await note.isVisible(), "plant opens its note")
  ok(await p.evaluate(() => !!document.activeElement?.closest('[role="dialog"]')), "focus moves into the note")
  ok((await note.locator("span.font-semibold").innerText()) === "n", "the note circles its letter")
  ok((await p.locator("[inert] button[aria-label^='Television']").count()) === 1, "room is inert behind the note")
  const alpha = await note.locator("img").evaluate((img) => {
    const c = document.createElement("canvas")
    c.width = img.naturalWidth
    c.height = img.naturalHeight
    const x = c.getContext("2d")
    x.drawImage(img, 0, 0)
    return [x.getImageData(2, 2, 1, 1).data[3], img.naturalWidth]
  })
  ok(alpha[0] === 0 && alpha[1] > 100, `the object on the note is a cut-out ${alpha}`)
  await p.waitForTimeout(900)
  ok((await counter(p)).includes("1/12"), "the memory counts once the note has been open a moment")
  ok((await announced(p)).includes("A circled 'n'. 9 letters to go."), `letter announced: ${await announced(p)}`)
  ok((await p.locator("header p .sr-only").first().textContent()).includes("1 of 10 found"), "name has a letter")
  await snap(p, path.join(OUT, "note.png"))
  await p.keyboard.press("Escape")
  await p.waitForTimeout(400)
  ok((await dialog(p, "Survivor").count()) === 0, "Escape folds the note away")
  ok((await focusedLabel(p))?.startsWith("Pothos plant"), `focus returns to the plant (${await focusedLabel(p)})`)
  await p.waitForTimeout(900)
  ok((await p.locator("footer button img").count()) === 1, "its picture lands in the corner")

  // Closed straight away, a memory doesn't count.
  await target(p, "Coffee mug").click()
  await p.waitForTimeout(150)
  await p.keyboard.press("Escape")
  await p.waitForTimeout(1200)
  ok((await counter(p)).includes("1/12"), "a glance doesn't count")

  // A polaroid.
  await target(p, "Framed print").click()
  await p.waitForTimeout(700)
  ok(await dialog(p, "First sale").locator("img").isVisible(), "the print opens as a polaroid with its picture")
  await p.waitForTimeout(800)
  await snap(p, path.join(OUT, "polaroid.png"))
  await p.getByRole("button", { name: /Fold it back/ }).click()
  await p.waitForTimeout(1200)

  // Leaning in on an empty spot, and back.
  await settle(p)
  await p.mouse.click(720, 150)
  await p.waitForTimeout(600)
  ok(await p.getByRole("button", { name: "Esc — back to the room" }).isVisible(), "clicking the wall leans in")
  await p.waitForTimeout(1200)
  await snap(p, path.join(OUT, "lean.png"))
  await p.keyboard.press("Escape")
  await p.waitForTimeout(1300)
  await settle(p)
  ok(/open for new/i.test(await p.locator("header").innerText()), "Escape steps back")

  // The lamp.
  await target(p, "Floor lamp").click()
  ok((await target(p, "Floor lamp").getAttribute("aria-pressed")) === "false", "lamp switches off")
  await target(p, "Floor lamp").click()
  ok((await target(p, "Floor lamp").getAttribute("aria-pressed")) === "true", "and on again")

  // Contacts, on the pager.
  await p.getByRole("button", { name: "Contacts", exact: true }).click()
  const pager = dialog(p, "Contacts")
  ok(await pager.isVisible(), "Contacts opens the pager")
  ok(/incoming/i.test(await pager.innerText()), "it shows incoming messages first")
  await p.waitForTimeout(2300)
  ok((await pager.innerText()).includes("hello@noalindqvist.example"), "then the email")
  ok((await pager.locator("a").getAttribute("href")) === "mailto:hello@noalindqvist.example", "the screen links to it")
  await pager.getByRole("button", { name: "Next message" }).first().click()
  ok((await pager.innerText()).includes("2/3"), "the arrows step through messages")
  await pager.getByRole("button", { name: "Previous message" }).first().click()
  await pager.getByRole("button", { name: "Copy email" }).click()
  await p.waitForTimeout(200)
  ok(/copied/i.test(await pager.innerText()), "copy says so")
  ok((await p.evaluate(() => navigator.clipboard.readText())) === "hello@noalindqvist.example", "copy puts the email on the clipboard")
  await snap(p, path.join(OUT, "pager.png"))
  await p.keyboard.press("Escape")
  await p.waitForTimeout(300)
  ok((await focusedLabel(p)) === "Contacts", "focus returns to Contacts")

  // The TV: up close, with its own buttons.
  await target(p, "Television").click()
  await p.waitForTimeout(1600)
  await settle(p)
  ok((await caption(p)).includes("HARBOUR LINE"), `TV opens on the first channel (${await caption(p)})`)
  for (const name of TV_BUTTONS) {
    const box = await p.getByRole("button", { name, exact: true }).boundingBox()
    ok(box && box.width >= 32 && box.height >= 32 && box.x >= 0 && box.x + box.width <= 1440 && box.y + box.height <= 900, `${name} on screen`)
  }
  ok(await p.getByText("Push the buttons").isVisible(), "the sticky note's on the set")
  await snap(p, path.join(OUT, "tv.png"))
  const channel = async (button, expected) => {
    if (button.startsWith("Arrow")) await p.keyboard.press(button)
    else await p.getByRole("button", { name: button, exact: true }).click()
    await p.waitForTimeout(800)
    const now = await caption(p)
    ok(now.includes(expected), `${button} → ${expected} (${now})`)
  }
  await channel("Channel up", "02 / 05")
  await channel("Fast-forward: next channel", "03 / 05")
  await channel("Rewind: previous channel", "02 / 05")
  await channel("ArrowRight", "03 / 05")
  await channel("ArrowLeft", "02 / 05")
  await channel("Channel down", "01 / 05")
  await channel("Channel down", "05 / 05")
  await channel("Channel up", "01 / 05")
  await channel("Channel up", "02 / 05")
  {
    const box = await p.getByRole("button", { name: "Screen: see this project's tape" }).boundingBox()
    const px = await sample(p, box.x + box.width * 0.6, box.y + box.height * 0.5)
    ok(px.r + px.g + px.b > 200, `the channel's film is on the screen ${JSON.stringify(px)}`)
  }

  // The glass takes the tape out: its sleeve and the cassette.
  await p.getByRole("button", { name: "Screen: see this project's tape" }).click()
  await p.waitForTimeout(700)
  ok(await dialog(p, "Tape: Saltbox Bakery").isVisible(), "the screen ejects this channel's tape")
  ok((await focusedLabel(p))?.includes("Play the site"), "focus on the sticker")
  await p.keyboard.press("ArrowRight")
  ok(await dialog(p, "Tape: Night Signals").isVisible(), "arrow keys move between tapes")
  await p.getByRole("button", { name: "Prev", exact: true }).click()
  ok(await dialog(p, "Tape: Saltbox Bakery").isVisible(), "Prev goes back")
  await p.waitForTimeout(600)
  await snap(p, path.join(OUT, "tape.png"))
  await p.keyboard.press("Escape")
  await p.waitForTimeout(500)
  await settle(p)
  ok((await caption(p)).includes("SALTBOX BAKERY"), "putting the tape back leaves the TV on it")
  ok((await focusedLabel(p)) === "Screen: see this project's tape", `focus back on the screen (${await focusedLabel(p)})`)
  await p.getByRole("button", { name: "Eject: take the tape out" }).click()
  await p.waitForTimeout(500)
  ok(await dialog(p, "Tape: Saltbox Bakery").isVisible(), "Eject takes the tape out too")

  // Playing the site.
  await p.getByRole("button", { name: /Play the site/ }).click({ force: true })
  await p.waitForTimeout(400)
  ok((await deck(p)).includes("Loading Saltbox Bakery"), "the tape goes in")
  await p.waitForTimeout(1600)
  ok((await deck(p)).includes("Playing Saltbox Bakery"), "and plays")
  ok((await focusedLabel(p)) === "Pause", "focus on Pause")
  await p.mouse.move(700, 450)
  await p.keyboard.press("Escape").catch(() => {})
  await p.waitForTimeout(300)
  await settle(p)
  ok((await caption(p)).includes("SALTBOX"), "Escape stops the tape and goes back to the TV")
  await p.getByRole("button", { name: "Play: see this project's tape" }).click()
  await p.waitForTimeout(500)
  await p.getByRole("button", { name: /Play the site/ }).click({ force: true })
  await p.waitForTimeout(2200)
  await settle(p)
  await snap(p, path.join(OUT, "playing.png"))
  {
    const px = await sample(p, 700, 420)
    ok(px.r + px.g + px.b > 300, `the site fills the screen ${JSON.stringify(px)}`)
  }
  await p.locator("body").press("Space")
  ok((await deck(p)) === "Paused", "Space pauses")
  await p.locator("body").press("Space")
  ok((await deck(p)).includes("Playing"), "Space plays")
  await p.getByRole("button", { name: "Fast-forward", exact: true }).click()
  ok((await deck(p)) === "Fast-forwarding", "FF winds")
  await p.waitForTimeout(1100)
  ok((await deck(p)).includes("Playing"), "then plays on")
  await p.getByRole("button", { name: "Eject the tape" }).click()
  await p.waitForTimeout(1100)
  ok(await dialog(p, "Tape: Saltbox Bakery").isVisible(), "Eject brings the tape back out")
  await p.keyboard.press("Escape")
  await p.waitForTimeout(400)

  // Off: back to the room.
  await settle(p)
  await p.getByRole("button", { name: "Power: turn the TV off" }).click()
  await p.waitForTimeout(1800)
  await settle(p)
  ok((await focusedLabel(p)) === "Television", `power goes back to the room with focus on the TV (${await focusedLabel(p)})`)

  // The notebook: found ones can be read again; the rest are numbered blanks.
  await p.getByRole("button", { name: /memories found/i }).click()
  const book = p.getByRole("dialog", { name: "Memories" })
  ok(await book.isVisible(), "the corner opens the notebook")
  ok((await book.innerText()).includes("2 of 12"), "notebook counts what's found")
  ok((await book.getByRole("button", { name: /^Read / }).count()) === 2, "found memories can be opened")
  ok((await book.getByText("Memory 1, not found yet").count()) === 1, "unfound ones are numbered")
  await snap(p, path.join(OUT, "notebook.png"))
  await book.getByRole("button", { name: "Read Survivor" }).click()
  await p.waitForTimeout(500)
  ok(await dialog(p, "Survivor").isVisible(), "a note opens from the notebook")
  await p.keyboard.press("Escape")
  await p.waitForTimeout(1200)

  // Every memory, found: the name completes and the gold card arrives.
  for (const [name, title, letter] of MEMORIES) {
    await target(p, name).click()
    await p.waitForTimeout(400)
    ok(await dialog(p, title).isVisible(), `${name} opens "${title}"`)
    if (letter) ok((await dialog(p, title).locator("span.font-semibold").innerText()) === letter, `${name} circles '${letter}'`)
    await p.waitForTimeout(900)
    await p.keyboard.press("Escape")
    await p.waitForTimeout(500)
    if (letter === "t") {
      await p.waitForTimeout(800)
      ok(await dialog(p, "Noa Lindqvist").isVisible(), "the last letter brings the gold card")
      await snap(p, path.join(OUT, "golden.png"))
      const download = p.waitForEvent("download")
      await p.getByRole("button", { name: "Save contact" }).click()
      ok((await download).suggestedFilename() === "noa-lindqvist.vcf", "Save contact downloads a card")
      await p.keyboard.press("Escape")
      await p.waitForTimeout(400)
    }
  }
  ok((await counter(p)).includes("12/12"), "all twelve found")
  ok((await announced(p)).includes("That's everything"), `ending line after the last memory (${await announced(p)})`)
  const nameButton = p.getByRole("button", { name: /you found every letter/ })
  ok(await nameButton.isVisible(), "the whole name is a button")
  await nameButton.click()
  ok(await dialog(p, "Noa Lindqvist").isVisible(), "the name opens the gold card again")
  await p.keyboard.press("Escape")

  // Progress survives a reload, and can be cleared.
  await p.reload({ waitUntil: "load" })
  await ready(p)
  ok((await counter(p)).includes("12/12"), "progress kept after reload")
  ok(await p.getByRole("button", { name: /you found every letter/ }).isVisible(), "the name stays whole")
  await p.getByRole("button", { name: /memories found/i }).click()
  await p.getByRole("button", { name: "Forget them all and start again" }).click()
  ok((await counter(p)).includes("0/12"), "progress cleared")
  await p.keyboard.press("Escape")
  ok(errors.length === 0, `room errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Phone: the room pans to whatever has keyboard focus, and taps snap to what's nearby.
{
  const { ctx, p, errors } = await open("/view/rewind-room", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, CLEAR_ONCE)
  await ready(p)
  const header = await p.locator("header").boundingBox()
  ok(header.height < 70, `top bar on one line (${header.height})`)
  ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "no sideways scroll on a phone")
  const mug = target(p, "Coffee mug")
  ok(((await mug.boundingBox()).x ?? 0) < 0, "mug starts off screen on a phone")
  await mug.focus()
  await p.waitForTimeout(1800)
  const box = await mug.boundingBox()
  ok(box.x >= 0 && box.x + box.width <= 390, `focus pans the mug into view ${JSON.stringify(box)}`)
  ok(
    (await p.evaluate(() => [...document.querySelectorAll("*")].filter((el) => el.scrollLeft || el.scrollTop).length + scrollX)) === 0,
    "nothing scrolled by focus",
  )
  await p.keyboard.press("Enter")
  await p.waitForTimeout(1000)
  const sheet = await dialog(p, "The lopsided mug").boundingBox()
  ok(sheet && sheet.x >= 0 && sheet.x + sheet.width <= 390, `note fits a phone ${JSON.stringify(sheet)}`)
  await snap(p, path.join(OUT, "phone-note.png"))
  await p.keyboard.press("Escape")
  await p.waitForTimeout(1500)
  await settle(p)
  // A tap just beside the TV, on nothing, goes to the TV. Focus is still on the
  // mug (so the room is panned to it); let go of it so the TV comes back.
  await p.evaluate(() => document.activeElement?.blur())
  await p.waitForTimeout(1500)
  const near = await p.evaluate(() => {
    const tv = document.querySelector('[aria-label^="Television"]').getBoundingClientRect()
    const spots = [
      [tv.x + tv.width / 2, tv.bottom + 14],
      [tv.x + tv.width / 2, tv.top - 14],
      [tv.left - 14, tv.y + tv.height / 2],
      [tv.right + 14, tv.y + tv.height / 2],
    ]
    return spots.find(([x, y]) => x > 0 && x < innerWidth && document.elementFromPoint(x, y)?.tagName === "CANVAS") ?? null
  })
  ok(near, "there's empty room right beside the TV")
  await p.touchscreen.tap(near[0], near[1])
  await p.waitForTimeout(1600)
  await settle(p)
  ok((await p.locator("footer").innerText()).includes("HARBOUR LINE"), "a near miss still reaches the TV")
  await snap(p, path.join(OUT, "phone-tv.png"))
  await p.getByRole("button", { name: "Screen: see this project's tape" }).tap()
  await p.waitForTimeout(800)
  const sleeve = await dialog(p, "Tape: Harbour Line").boundingBox()
  ok(sleeve && sleeve.width <= 390, "the tape shelf fits a phone")
  await snap(p, path.join(OUT, "phone-tape.png"))
  ok(errors.length === 0, `phone errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- Reduced motion: things open at once and nothing flies about.
{
  const { ctx, p, errors } = await open("/view/rewind-room", { reducedMotion: "reduce" }, CLEAR_ONCE)
  await ready(p)
  await target(p, "Postcard").click()
  await p.waitForTimeout(150)
  ok(await dialog(p, "Minus nineteen").isVisible(), "polaroid opens straight away")
  await p.waitForTimeout(1200)
  await p.keyboard.press("Escape")
  await p.waitForTimeout(100)
  ok((await p.locator("img[aria-hidden=true][style*='position: fixed']").count()) === 0, "nothing flies to the corner")
  ok(errors.length === 0, `reduced motion errors ${errors.join(" | ")}`)
  await ctx.close()
}

// --- No WebGL: a message, and the memories are still readable.
{
  const { ctx, p, errors } = await open("/view/rewind-room", {}, () => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return /webgl/.test(type) ? null : original.call(this, type, ...rest)
    }
  })
  await p.waitForTimeout(4000)
  ok(await p.getByRole("heading", { name: "The room needs WebGL to draw" }).isVisible(), "no-WebGL message")
  await p.getByRole("button", { name: "Open the notebook" }).click()
  const book = p.getByRole("dialog", { name: "Memories" })
  ok(await book.isVisible(), "notebook opens without WebGL")
  ok((await book.getByRole("button", { name: /^Read memory/ }).count()) === 12, "every memory can be read")
  const v = await axe(p)
  ok(v.length === 0, `no-WebGL axe ${v.join(", ")}`)
  await book.getByRole("button", { name: /^Read memory 4/ }).click()
  ok(await dialog(p, "Survivor").isVisible(), "a note opens without WebGL")
  ok(errors.filter((e) => !/WebGL/i.test(e)).length === 0, `no-WebGL errors ${errors.join(" | ")}`)
  await ctx.close()
}

await b.close()
console.log(`${pass}/${pass + fail} passed`)
process.exit(fail ? 1 : 0)
