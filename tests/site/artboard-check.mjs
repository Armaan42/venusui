// Artboard template: layout and axe at five widths, then the page itself: the resizable headline by
// keyboard and mouse, measurement lines, the collaborators' cursors, the Layers panel, the five small
// products, case studies, comments, restoring a version, copying the email, the résumé, the phone
// menu and reduced motion.
// Usage: BASE_URL=http://localhost:3211 node tests/site/artboard-check.mjs   (DEV=1 against next dev)
import { chromium } from "playwright"
import fs from "node:fs"
import path from "node:path"

const BASE = process.env.BASE_URL ?? "http://localhost:3211"
const VIEW = "/view/artboard"
const AXE = fs.readFileSync(path.join(import.meta.dirname, "../../node_modules/axe-core/axe.min.js"), "utf8")
const OUT = path.join(import.meta.dirname, "shots", "artboard")
fs.mkdirSync(OUT, { recursive: true })
let pass = 0
let fail = 0
const ok = (cond, label) => (cond ? pass++ : (fail++, console.log("FAIL", label)))
const snap = (p, file, opts = {}) =>
  p.screenshot({ path: path.join(OUT, file), timeout: 120000, ...opts }).catch(() => console.log("(no screenshot)", file))

const b = await chromium.launch()
const open = async ({ width = 1440, height = 900, ...opts } = {}) => {
  const ctx = await b.newContext({ viewport: { width, height }, ...opts })
  const p = await ctx.newPage()
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  p.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !m.text().includes("favicon") &&
      !(process.env.DEV && m.text().includes("encountered URL data")) &&
      errors.push(
        m.text().includes("hydrated")
          ? m
              .text()
              .split("\n")
              .filter((l) => /^\s*[+-]\s/.test(l))
              .join(" ")
              .slice(0, 300) || m.text().slice(0, 200)
          : m.text().slice(0, 200),
      ),
  )
  const res = await p.goto(`${BASE}${VIEW}`, { waitUntil: "load", timeout: 120000 })
  await p.locator("h1").waitFor()
  // The clock only fills in once React has hydrated, even where it is hidden.
  await p.waitForFunction(() => document.querySelector("[data-clock]")?.textContent)
  return { ctx, p, errors, status: res.status() }
}
const axe = async (p) => {
  await p.evaluate(AXE)
  return p.evaluate(async () => {
    const r = await window.axe.run(document, { resultTypes: ["violations"] })
    return r.violations.map((v) => `${v.id}: ${v.nodes.length} (${v.nodes[0]?.target})`)
  })
}
const until = async (p, fn, arg, timeout = 5000) =>
  p
    .waitForFunction(fn, arg, { timeout })
    .then(() => true)
    .catch(() => false)

/* ------------------------------------------------------- layout, every width */
for (const [width, height] of [
  [1440, 900],
  [1280, 800],
  [1024, 768],
  [768, 1024],
  [390, 844],
]) {
  const { ctx, p, errors, status } = await open({ width, height })
  ok(status === 200, `${width}: status ${status}`)
  const layout = await p.evaluate(() => {
    const box = document.querySelector("[data-headline-box]").getBoundingClientRect()
    const h1 = document.querySelector("h1")
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      headlineFits: h1.scrollWidth <= Math.ceil(box.width) + 1,
      layers: getComputedStyle(document.querySelector("nav[aria-label=Layers]")).display !== "none",
      menu: [...document.querySelectorAll("button")].some((x) => x.textContent === "Menu" && x.offsetParent),
      cursors: getComputedStyle(document.querySelector("[data-collaborators]")).display !== "none",
      frames: document.querySelectorAll("[data-project]").length,
    }
  })
  ok(layout.overflow <= 0, `${width}: no sideways scroll (${layout.overflow}px)`)
  ok(layout.headlineFits, `${width}: headline fits its selection box`)
  ok(layout.layers === width >= 1280, `${width}: Layers panel only on wide screens (${layout.layers})`)
  ok(layout.menu === width < 768, `${width}: Menu button only on phones (${layout.menu})`)
  ok(layout.cursors === width >= 768, `${width}: cursors hidden on phones (${layout.cursors})`)
  ok(layout.frames === 5, `${width}: five project frames`)
  const violations = await axe(p)
  ok(violations.length === 0, `${width}: axe ${violations.join(" | ")}`)
  await snap(p, `top-${width}.png`)
  if (width === 1440 || width === 390) await snap(p, `full-${width}.png`, { fullPage: true })
  ok(errors.length === 0, `${width}: no errors ${JSON.stringify(errors)}`)
  await ctx.close()
}

/* ------------------------------------------------------------------- desktop */
{
  const { ctx, p, errors } = await open({ permissions: ["clipboard-read", "clipboard-write"] })
  const clock = await p.locator("[data-clock]").textContent()
  ok(/^\d{1,2}:\d{2} (am|pm) in Vancouver$/.test(clock), `clock reads "${clock}"`)
  ok(
    /^\d+ × \d+$/.test(
      await p
        .locator("#top")
        .getByText(/^\d+ × \d+$/)
        .first()
        .textContent(),
    ),
    "the Intro frame label shows its size",
  )
  ok((await p.locator("h1").textContent()) === "I make software that feels good to poke at.", "headline")

  // Ama shows off the corner handle once: the headline grows and comes back.
  const grew = await until(
    p,
    () => Number(document.querySelector("[data-headline-box]").style.getPropertyValue("--ab-scale")) > 1.05,
    null,
    6000,
  )
  ok(grew, "a collaborator demonstrates resizing the headline")
  const settled = await until(
    p,
    () => Number(document.querySelector("[data-headline-box]").style.getPropertyValue("--ab-scale")) === 1,
    null,
    6000,
  )
  ok(settled, "the demonstration puts the headline back")
  const cursorAt = () => p.evaluate(() => [...document.querySelectorAll("[data-collaborators] > div")].map((c) => c.style.transform).join())
  const c1 = await cursorAt()
  await p.waitForTimeout(1500)
  ok(c1 !== (await cursorAt()), "the cursors move")
  ok((await p.locator("[data-collaborators]").getAttribute("aria-hidden")) === "true", "cursors are hidden from screen readers")

  // Size slider by keyboard.
  const size = p.locator("[data-handle=se]")
  const fontSize = () => p.evaluate(() => parseFloat(getComputedStyle(document.querySelector("h1")).fontSize))
  const before = await fontSize()
  await size.focus()
  for (let i = 0; i < 4; i++) await p.keyboard.press("ArrowUp")
  ok((await size.getAttribute("aria-valuenow")) === "120", `size slider at 120 (${await size.getAttribute("aria-valuenow")})`)
  ok((await fontSize()) > before * 1.15, "the headline got bigger")
  ok(/^\d+ × \d+$/.test(await p.locator("[data-size-badge]").textContent()), "the size badge shows width × height")
  await p.keyboard.press("Home")
  ok((await size.getAttribute("aria-valuenow")) === "60", "Home makes it smallest")
  await p.getByRole("button", { name: "Reset size" }).click()
  ok((await size.getAttribute("aria-valuenow")) === "100", "Reset size puts it back")
  ok((await p.getByRole("button", { name: "Reset size" }).count()) === 0, "Reset size goes away once reset")

  // Width slider by keyboard.
  const wide = p.locator("[data-handle=e]")
  const boxWidth = () => p.evaluate(() => Math.round(document.querySelector("[data-headline-box]").getBoundingClientRect().width))
  const w0 = await boxWidth()
  await wide.focus()
  for (let i = 0; i < 6; i++) await p.keyboard.press("ArrowLeft")
  const w1 = await boxWidth()
  ok(w1 < w0 - 80, `width slider narrows the headline (${w0} → ${w1})`)
  ok(Math.abs(Number(await wide.getAttribute("aria-valuenow")) - w1) <= 1, "width slider reports the width")
  ok(
    await p.evaluate(() => document.querySelector("h1").scrollWidth <= document.querySelector("[data-headline-box]").clientWidth + 1),
    "narrow headline still wraps inside its box",
  )
  await p.getByRole("button", { name: "Reset size" }).click()

  // Dragging a corner.
  const corner = await size.boundingBox()
  await p.mouse.move(corner.x + 4, corner.y + 4)
  await p.mouse.down()
  await p.mouse.move(corner.x + 90, corner.y + 90, { steps: 8 })
  await p.mouse.up()
  ok(Number(await size.getAttribute("aria-valuenow")) > 110, `dragging the corner scales up (${await size.getAttribute("aria-valuenow")})`)
  const side = await wide.boundingBox()
  const wBefore = await boxWidth()
  await p.mouse.move(side.x + 4, side.y + 4)
  await p.mouse.down()
  await p.mouse.move(side.x - 120, side.y + 4, { steps: 8 })
  await p.mouse.up()
  ok((await boxWidth()) < wBefore - 100, "dragging the side narrows it")
  await p.getByRole("button", { name: "Reset size" }).click()

  // Measurements on hover.
  await p.locator("#top p").first().hover()
  const yLine = await p
    .locator("[data-redline=y]")
    .textContent()
    .catch(() => "")
  ok(Number(yLine) > 0, `hovering the bio measures the gap above it (${yLine})`)
  await p.locator("#top img").hover()
  const xLine = await p
    .locator("[data-redline=x]")
    .textContent()
    .catch(() => "")
  ok(Number(xLine) > 0, `hovering the portrait measures the gap beside it (${xLine})`)
  await p.mouse.move(5, 500)
  ok((await p.locator("[data-redline]").count()) === 0, "measurements go away")

  // Layers panel.
  const layers = p.getByRole("navigation", { name: "Layers" })
  ok((await layers.locator("[aria-current=true]").textContent()).trim() === "Intro", "Layers starts on Intro")
  await layers.getByRole("link", { name: "History" }).click()
  ok(await until(p, () => document.activeElement?.id === "history-title"), "Layers link moves focus to the History heading")
  ok(
    await until(p, () => document.querySelector("nav[aria-label=Layers] [aria-current=true]")?.textContent.trim() === "History"),
    "Layers highlights History",
  )
  await layers.getByRole("link", { name: "Railbird" }).click()
  ok(await until(p, () => document.activeElement?.textContent === "Railbird"), "Layers project link focuses that project")
  ok(
    await until(p, () => Math.abs(document.getElementById("work-railbird").getBoundingClientRect().top - 80) < 30),
    "and scrolls it under the top bar",
  )

  // Top bar links.
  await p.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Comments" }).click()
  ok(await until(p, () => document.activeElement?.id === "comments-title"), "top bar link moves focus to Comments")

  // Quillcount approvals.
  const quill = p.locator("[data-project=quillcount]")
  await quill.scrollIntoViewIfNeeded()
  await quill.getByRole("button", { name: "Approve" }).click()
  ok(
    await until(p, () => document.querySelector("[data-project=quillcount]").textContent.includes("Approved $86.40 for Priya.")),
    "Approve clears the first expense",
  )
  ok(await until(p, () => document.querySelector("[data-project=quillcount]").textContent.includes("3 of 4 left")), "queue counts down")
  ok((await quill.locator("[aria-live=polite]").count()) === 1, "status speaks once used")
  await quill.getByRole("button", { name: "Ask why" }).click()
  ok(
    await until(p, () => document.querySelector("[data-project=quillcount]").textContent.includes("Asked Marcus about the train fare.")),
    "Ask why asks",
  )
  const left = (n) => until(p, (n) => document.querySelector("[data-project=quillcount]").textContent.includes(`${n} of 4 left`), n)
  await left(2)
  await quill.getByRole("button", { name: "Approve" }).click()
  await left(1)
  await quill.getByRole("button", { name: "Approve" }).click()
  ok(await until(p, () => document.querySelector("[data-project=quillcount]").textContent.includes("All clear.")), "queue empties")
  ok((await quill.textContent()).includes("$428.89"), "cleared total adds up the approved ones")
  await quill.getByRole("button", { name: "Start over" }).click()
  ok((await quill.textContent()).includes("4 of 4 left"), "Start over refills the queue")

  // Hushnote voice note.
  const voice = p.locator("[data-project=hushnote]")
  await voice.scrollIntoViewIfNeeded()
  await voice.getByRole("button", { name: "Play voice note" }).click()
  ok(await until(p, () => document.querySelector("[data-project=hushnote] input[type=range]").value > 8), "playing moves the position")
  ok((await voice.getByRole("button", { name: "Pause voice note" }).count()) === 1, "play turns into pause")
  await voice.getByRole("button", { name: /Playback speed/ }).click()
  ok(
    (await voice.getByRole("button", { name: /Playback speed/ }).getAttribute("aria-label")) === "Playback speed 1.5 times",
    "speed cycles to 1.5×",
  )
  await voice.getByRole("button", { name: "Pause voice note" }).click()
  await voice.getByRole("slider", { name: "Position in voice note" }).focus()
  await p.keyboard.press("End")
  ok((await voice.getByRole("slider").getAttribute("aria-valuetext")) === "0:14 of 0:14", "the position slider seeks by keyboard")
  ok(
    await p.evaluate(() => [...document.querySelectorAll("[data-project=hushnote] p span")].at(-1).className.includes("e8ecfe")),
    "the transcript follows to the last word",
  )

  // Pocketgarden.
  const plant = p.locator("[data-project=pocketgarden]")
  await plant.scrollIntoViewIfNeeded()
  await plant.getByRole("slider").focus()
  await p.keyboard.press("Home")
  ok((await plant.textContent()).includes("Water it today"), "dry soil means water today")
  ok((await plant.getByRole("slider").getAttribute("aria-valuetext")) === "Dry", "the soil slider says how it feels")
  await plant.getByRole("button", { name: "I watered it" }).click()
  ok(
    await until(p, () => document.querySelector("[data-project=pocketgarden]").textContent.includes("Water in 8 days")),
    "watering pushes the next date out",
  )

  // Railbird.
  const trains = p.locator("[data-project=railbird]")
  await trains.scrollIntoViewIfNeeded()
  ok((await trains.textContent()).includes("Board car 6."), "fastest trip boards car 6")
  await trains.getByText("Fewest changes").click()
  ok((await trains.textContent()).includes("Board car 4."), "fewest changes picks the direct train")
  await trains.getByText("8:04 – 8:51").click()
  ok((await trains.textContent()).includes("Board car 2."), "choosing a trip moves the car")
  await trains.getByRole("radio", { name: "Fastest" }).focus()
  await p.keyboard.press("ArrowRight")
  ok(await trains.getByRole("radio", { name: "Fewest changes" }).isChecked(), "the sort works with arrow keys")

  // Slipware booking.
  const booking = p.locator("[data-project=slipware]")
  await booking.scrollIntoViewIfNeeded()
  await booking.getByRole("button", { name: "Thursday 6 pm" }).click()
  ok((await booking.getByRole("button", { name: "Thursday 6 pm" }).getAttribute("aria-pressed")) === "true", "booking a slot presses it")
  ok((await booking.textContent()).includes("You’re on wheel 2, Thursday at 6 pm."), "booking confirms the slot")
  await booking.getByRole("button", { name: "Monday 10 am" }).click()
  ok(
    (await booking.getByRole("button", { name: "Thursday 6 pm" }).getAttribute("aria-pressed")) === "false",
    "booking another slot moves it",
  )
  await booking.getByRole("button", { name: "Monday 10 am" }).click()
  ok((await booking.textContent()).includes("Pick an open slot."), "pressing your slot again cancels it")
  ok((await booking.getByText("Taken").count()) === 8, "taken slots are named for screen readers")

  // Case studies.
  const trigger = p.getByRole("button", { name: "Read the case study about Quillcount" })
  await trigger.click()
  const dialog = p.getByRole("dialog")
  ok(await dialog.isVisible(), "case study opens")
  ok((await dialog.getByRole("heading", { level: 2 }).textContent()) === "Quillcount, 2026", "case study title")
  ok((await dialog.getByRole("heading", { level: 3 }).count()) === 3, "problem, work and result")
  await dialog.getByRole("button", { name: "Next: Hushnote" }).click()
  ok((await dialog.getByRole("heading", { level: 2 }).textContent()) === "Hushnote, 2025", "Next goes to the next case")
  await p.keyboard.press("Escape")
  ok(await until(p, () => !document.querySelector("dialog[open]")), "Escape closes it")
  ok(await until(p, () => document.activeElement?.textContent.includes("Read the case study")), "focus goes back to the button")

  // Comments.
  const pins = p.locator("#comments li")
  ok((await pins.count()) >= 4, "four comment threads")
  const plus = p.locator("#comments").getByRole("button", { name: "+1 14" })
  await plus.click()
  const plus15 = p.locator("#comments").getByRole("button", { name: "+1 15" })
  ok((await plus15.getAttribute("aria-pressed")) === "true", "+1 counts and stays pressed")
  await plus15.click()
  ok(
    (await p.locator("#comments").getByRole("button", { name: "+1 14" }).getAttribute("aria-pressed")) === "false",
    "+1 again takes it back",
  )
  ok((await p.locator("#comments").textContent()).includes("Snacks are a design tool."), "Juno's reply shows")

  // Version history.
  const history = p.locator("#history")
  await history.getByRole("button", { name: /^v3/ }).click()
  ok((await history.locator("[data-version] h3").textContent()) === "Front-end developer", "choosing v3 shows it")
  await history.getByRole("button", { name: "Restore this version" }).click()
  ok(
    await until(p, () => document.querySelector("h1").textContent === "I make websites load slightly faster."),
    "Restore puts the old headline back",
  )
  ok(await until(p, () => document.activeElement?.tagName === "H1"), "and moves focus to it")
  ok(await until(p, () => scrollY < 40), "and scrolls to the top")
  ok((await p.getByRole("status").textContent()).includes("Restored v3 from 2018 – 2021."), "the notice says what was restored")
  ok((await history.getByText("On the page", { exact: true }).count()) === 1, "history marks v3 as on the page")
  await p.getByRole("button", { name: "Back to v6" }).click()
  ok((await p.locator("h1").textContent()) === "I make software that feels good to poke at.", "Back puts the current headline back")
  ok((await p.getByRole("status").textContent()) === "", "the notice goes away")

  // Contact.
  const contact = p.locator("#contact")
  await contact.getByRole("button", { name: "Copy email" }).click()
  ok(await until(p, () => document.querySelector("#contact").textContent.includes("Copied the address.")), "Copy email confirms")
  ok((await p.evaluate(() => navigator.clipboard.readText())) === "hello@junomarlowe.example", "the address is on the clipboard")
  ok(
    (await contact.getByRole("link", { name: "hello@junomarlowe.example" }).getAttribute("href")) === "mailto:hello@junomarlowe.example",
    "email link",
  )

  // Résumé from the top bar.
  await p.getByRole("banner").getByRole("button", { name: "Résumé" }).click()
  ok((await p.getByRole("dialog").getByRole("heading", { level: 2 }).textContent()) === "Juno Marlowe, résumé", "Résumé opens")
  ok((await p.getByRole("dialog").textContent()).includes("Lead product designer, Quillcount"), "résumé lists the experience")
  ok((await axe(p)).length === 0, "axe with the résumé open")
  await p.getByRole("dialog").getByRole("button", { name: "Close" }).click()
  ok(await until(p, () => !document.querySelector("dialog[open]")), "Close closes it")

  ok(errors.length === 0, `desktop: no errors ${JSON.stringify(errors)}`)
  await ctx.close()
}

/* --------------------------------------------------------------------- phone */
{
  const { ctx, p, errors } = await open({ width: 390, height: 844, hasTouch: true, isMobile: true })
  await p.getByRole("button", { name: "Menu" }).click()
  const menu = p.getByRole("dialog")
  ok(await menu.isVisible(), "phone menu opens")
  await snap(p, "phone-menu.png")
  await menu.getByRole("link", { name: "History" }).click()
  ok(await until(p, () => !document.querySelector("dialog[open]")), "menu closes on a link")
  ok(await until(p, () => document.activeElement?.id === "history-title"), "and focuses the section")
  ok(
    await until(p, () => Math.abs(document.getElementById("history").getBoundingClientRect().top - 56) < 20),
    "with the section under the top bar",
  )
  await p.locator("[data-project=slipware]").scrollIntoViewIfNeeded()
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scroll after scrolling")
  ok(errors.length === 0, `phone: no errors ${JSON.stringify(errors)}`)
  await ctx.close()
}

/* ------------------------------------------------------------ reduced motion */
{
  const { ctx, p, errors } = await open({ reducedMotion: "reduce" })
  const cursorAt = () => p.evaluate(() => [...document.querySelectorAll("[data-collaborators] > div")].map((c) => c.style.transform).join())
  const c1 = await cursorAt()
  await p.waitForTimeout(2500)
  ok(c1 === (await cursorAt()) && !c1.includes("-200px"), "reduced motion: cursors stand still in place")
  ok(
    (await p.locator("[data-headline-box]").evaluate((el) => el.style.getPropertyValue("--ab-scale"))) === "1",
    "reduced motion: no resize demonstration",
  )
  const quill = p.locator("[data-project=quillcount]")
  await quill.scrollIntoViewIfNeeded()
  await quill.getByRole("button", { name: "Approve" }).click()
  ok((await quill.textContent()).includes("3 of 4 left"), "reduced motion: approving is instant")
  ok(errors.length === 0, `reduced motion: no errors ${JSON.stringify(errors)}`)
  await ctx.close()
}

await b.close()
console.log(`${pass}/${pass + fail} passed`)
process.exit(fail ? 1 : 0)
