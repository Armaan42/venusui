"use client"

import * as React from "react"
import { Check, Copy, Volume2, VolumeX, X } from "lucide-react"

import { cn } from "@/lib/utils"

import { memories, person, projects, type Memory, type MemoryId } from "./rewind-room-data"
import { RoomScene, type Framing, type RoomHandle } from "./rewind-room-scene"
import type { TapeMode } from "./rewind-room-screen"
import { createRoomSound } from "./rewind-room-sound"
import { TapeDeck, TapeList } from "./rewind-room-tv"

// ---------------------------------------------------------------- stores

const FOUND_KEY = "rewind-room:found"
const foundListeners = new Set<() => void>()
let foundFallback = "[]"
function readFound() {
  try {
    return window.localStorage.getItem(FOUND_KEY) ?? "[]"
  } catch {
    return foundFallback
  }
}
function writeFound(ids: MemoryId[]) {
  const value = JSON.stringify(ids)
  foundFallback = value
  try {
    window.localStorage.setItem(FOUND_KEY, value)
  } catch {
    // Private mode or storage turned off: keep it for this visit only.
  }
  foundListeners.forEach((listener) => listener())
}
function subscribeFound(listener: () => void) {
  foundListeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    foundListeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}
function parseFound(raw: string): MemoryId[] {
  try {
    const ids = JSON.parse(raw)
    return Array.isArray(ids) ? ids.filter((id): id is MemoryId => memories.some((memory) => memory.id === id)) : []
  } catch {
    return []
  }
}

function subscribeSecond(listener: () => void) {
  const timer = window.setInterval(listener, 1000)
  return () => window.clearInterval(timer)
}

function useMedia(query: string) {
  return React.useSyncExternalStore(
    (listener) => {
      const list = window.matchMedia(query)
      list.addEventListener("change", listener)
      return () => list.removeEventListener("change", listener)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

const HUD =
  "font-mono text-[11px] font-semibold uppercase tracking-[0.14em] [text-shadow:1px_0_rgba(255,70,70,0.45),-1px_0_rgba(70,200,255,0.45)]"
const HAND = "[font-family:var(--rr-hand)]"

/**
 * A creative's portfolio as a room on an old videotape. Click the things in
 * the room to find twelve memories, put a tape in the TV to watch the work,
 * and pick up the phone to get in touch. Progress is remembered in the
 * browser. The room is `rewind-room-scene.tsx`; the TV's controls are in
 * `rewind-room-tv.tsx`; every word is in `rewind-room-data.ts`.
 */
export function RewindRoom({ className }: { className?: string }) {
  const handleRef = React.useRef<RoomHandle | null>(null)
  const hotspots = React.useRef(new Map<MemoryId, HTMLElement>())
  const rootRef = React.useRef<HTMLDivElement>(null)
  const fontProbe = React.useRef<HTMLSpanElement>(null)
  const cardRef = React.useRef<HTMLDivElement>(null)
  const logRef = React.useRef<HTMLDialogElement>(null)
  const returnFocus = React.useRef<HTMLElement | null>(null)
  const timers = React.useRef<number[]>([])
  const thoughtKey = React.useRef(0)

  const [hand, setHand] = React.useState<string | null>(null)
  const [status, setStatus] = React.useState<"loading" | "ready" | "failed">("loading")
  const [introDone, setIntroDone] = React.useState(false)
  const [open, setOpen] = React.useState<MemoryId | null>(null)
  const [lampOn, setLampOn] = React.useState(true)
  const [soundOn, setSoundOn] = React.useState(false)
  const [tape, setTape] = React.useState<{ index: number | null; mode: TapeMode }>({ index: null, mode: "idle" })
  const [thought, setThought] = React.useState<{ text: string; key: number } | null>(null)
  const [word, setWord] = React.useState(0)
  const [copied, setCopied] = React.useState(false)
  const [sound] = React.useState(createRoomSound)

  const narrow = useMedia("(max-width: 767px)")
  const foundRaw = React.useSyncExternalStore(subscribeFound, readFound, () => "[]")
  const found = React.useMemo(() => parseFound(foundRaw), [foundRaw])
  const clock = React.useSyncExternalStore(
    subscribeSecond,
    () =>
      new Intl.DateTimeFormat("en-GB", {
        timeZone: person.timeZone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }).format(new Date()),
    () => "--:--:--",
  )

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }
  React.useEffect(() => {
    const list = timers.current
    return () => {
      list.forEach((timer) => window.clearTimeout(timer))
      sound.dispose()
    }
  }, [sound])

  // The tape labels are painted with the handwriting font, so wait for it before building the room.
  React.useEffect(() => {
    const family = fontProbe.current ? getComputedStyle(fontProbe.current).fontFamily : "cursive"
    let live = true
    const done = () => live && setHand(family)
    if (document.fonts?.load) document.fonts.load(`40px ${family}`).then(done, done)
    else done()
    return () => {
      live = false
    }
  }, [])

  // The status line cycles through what Noa's open for.
  React.useEffect(() => {
    const timer = window.setInterval(() => setWord((w) => (w + 1) % person.openFor.length), 3200)
    return () => window.clearInterval(timer)
  }, [])

  // A thought stays a few seconds, then the room nudges you towards something you haven't found.
  const nextHint = memories.find((memory) => !found.includes(memory.id))
  React.useEffect(() => {
    if (!thought) return
    const timer = window.setTimeout(() => setThought(null), 5200)
    return () => window.clearTimeout(timer)
  }, [thought])
  const allFound = found.length === memories.length
  const bottomLine = thought?.text ?? (allFound ? "That's everything. Give me a call?" : (nextHint?.hint ?? ""))

  // Keep the TV's picture in step with the deck.
  React.useEffect(() => {
    handleRef.current?.setScreen({ mode: tape.mode, project: tape.index === null ? null : projects[tape.index] })
  }, [tape, status])

  React.useEffect(() => {
    handleRef.current?.setLamp(lampOn)
  }, [lampOn, status])

  // Move focus into what just opened, and back to the object when it closes.
  React.useEffect(() => {
    if (open) cardRef.current?.focus({ preventScroll: true })
  }, [open])

  const onReady = React.useCallback((ok: boolean) => {
    if (!ok) {
      setStatus("failed")
      setIntroDone(true)
      return
    }
    setStatus("ready")
    handleRef.current?.intro().then(() => setIntroDone(true))
  }, [])

  const framingFor = (id: MemoryId): Framing => {
    if (narrow) return "card-below"
    if (id === "tv") return "card-right"
    return handleRef.current?.side(id) === "right" ? "card-left" : "card-right"
  }
  const [framing, setFraming] = React.useState<Framing>("card-right")

  const playTape = (index: number) => {
    sound.tape()
    setTape({ index, mode: "search" })
    sound.static(0.6)
    later(() => setTape((t) => (t.index === index && t.mode === "search" ? { index, mode: "play" } : t)), 700)
  }

  const openMemory = (id: MemoryId, from?: HTMLElement | null) => {
    if (open === id) return
    returnFocus.current = from ?? (document.activeElement as HTMLElement | null)
    sound.click()
    const memory = memories.find((m) => m.id === id)!
    const firstTime = !found.includes(id)
    if (firstTime) writeFound([...found, id])
    const nextFraming = framingFor(id)
    setFraming(nextFraming)
    setOpen(id)
    thoughtKey.current += 1
    setThought({ text: memory.thought, key: thoughtKey.current })
    handleRef.current?.highlight(null)
    handleRef.current?.focus(id, nextFraming)
    if (id === "tv" && tape.index === null) later(() => playTape(0), 600)
    if (id === "lamp" && firstTime)
      later(() => {
        sound.switchLamp()
        setLampOn(false)
      }, 1100)
  }

  const close = React.useCallback(() => {
    setOpen(null)
    handleRef.current?.focus(null)
  }, [])

  // Back to where you came from, once the room's buttons are no longer inert.
  React.useEffect(() => {
    if (open) return
    const target = returnFocus.current
    returnFocus.current = null
    if (target?.isConnected) target.focus({ preventScroll: true })
  }, [open])

  React.useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !logRef.current?.open) {
        event.preventDefault()
        close()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, close])

  const toggleSound = () => {
    const next = !soundOn
    sound.setEnabled(next)
    setSoundOn(next)
  }
  const toggleLamp = () => {
    sound.switchLamp()
    setLampOn((on) => !on)
  }
  const copyEmail = () => {
    navigator.clipboard?.writeText(person.email).then(
      () => {
        setCopied(true)
        later(() => setCopied(false), 2000)
      },
      () => {},
    )
  }

  const openLog = () => logRef.current?.showModal()
  const goFromLog = (id: MemoryId) => {
    logRef.current?.close()
    openMemory(id, hotspots.current.get(id))
  }

  const memory = open ? memories.find((m) => m.id === open)! : null
  const index = memory ? memories.indexOf(memory) + 1 : 0

  return (
    <div
      ref={rootRef}
      className={cn("relative h-dvh min-h-[480px] w-full overflow-clip bg-[#070504] text-[#f3ead8] select-none", className)}
      style={{ "--rr-hand": 'var(--font-hand, "Segoe Print", "Bradley Hand", "Chalkboard SE", cursive)' } as React.CSSProperties}
    >
      <span ref={fontProbe} aria-hidden className={cn("pointer-events-none absolute opacity-0", HAND)}>
        a
      </span>
      <h1 className="sr-only">
        {person.name}: {person.roles.join(" and ").toLowerCase()}. A room of twelve memories to find.
      </h1>

      {hand && <RoomScene handleRef={handleRef} hotspots={hotspots} hand={hand} onReady={onReady} />}

      {/* One button over each object. */}
      <div className="pointer-events-none absolute inset-0 overflow-clip" inert={!!open || !introDone || status === "failed"}>
        {memories.map((m) => {
          const isFound = found.includes(m.id)
          return (
            <button
              key={m.id}
              ref={(el) => {
                if (el) hotspots.current.set(m.id, el)
                else hotspots.current.delete(m.id)
              }}
              type="button"
              aria-label={isFound ? `${m.object}, found` : m.object}
              onClick={(event) => openMemory(m.id, event.currentTarget)}
              onPointerEnter={() => handleRef.current?.highlight(m.id)}
              onPointerLeave={() => handleRef.current?.highlight(null)}
              onFocus={() => {
                handleRef.current?.highlight(m.id)
                handleRef.current?.reveal(m.id)
              }}
              onBlur={() => handleRef.current?.highlight(null)}
              className="group pointer-events-auto absolute top-0 left-0 cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
            >
              <span
                aria-hidden
                className={cn(
                  "absolute bottom-full left-1/2 mb-1 -translate-x-1/2 rounded bg-black/70 px-2 py-0.5 text-lg leading-tight whitespace-nowrap text-[#fff3dd] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100",
                  HAND,
                )}
              >
                {m.object}
                {isFound && <span className="ml-1 text-[#ffcf8a]">✓</span>}
              </span>
            </button>
          )
        })}
      </div>

      {/* Scanlines over the whole picture, the interface included. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(to_bottom,rgba(0,0,0,0.14)_0px,rgba(0,0,0,0.14)_1px,transparent_1px,transparent_3px)] mix-blend-multiply"
      />

      {/* ------------------------------------------------ top bar */}
      <header className={cn("pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-4 sm:p-5", HUD)}>
        <p aria-hidden className="text-xs tracking-[0.2em] whitespace-nowrap normal-case sm:text-base sm:tracking-[0.3em]">
          {person.initials}
        </p>
        <div className="absolute left-1/2 hidden -translate-x-1/2 sm:block">
          {open ? (
            <button
              type="button"
              onClick={close}
              className="pointer-events-auto rounded px-2 py-1 uppercase hover:text-white focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none"
            >
              Esc — back to the room
            </button>
          ) : (
            <p className="flex items-center gap-2 px-2 py-1">
              <span aria-hidden className="size-1.5 rounded-full bg-[#7be08f] shadow-[0_0_8px_#7be08f]" />
              <span className="sr-only">Open for new {person.openFor.join(", ")}</span>
              <span aria-hidden>
                Open for new{" "}
                <span key={word} className="inline-block motion-safe:animate-[rr-flick_0.5s_steps(4)]">
                  {person.openFor[word]}
                </span>
              </span>
            </p>
          )}
        </div>
        <nav aria-label="Room" className="pointer-events-auto -mr-2 flex items-center sm:gap-3">
          <button
            type="button"
            onClick={(event) => openMemory("phone", event.currentTarget)}
            className="rounded px-2 py-1 uppercase hover:text-white focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none"
          >
            Contacts
          </button>
          <button
            type="button"
            aria-pressed={soundOn}
            onClick={toggleSound}
            className="flex items-center gap-1.5 rounded px-2 py-1 whitespace-nowrap uppercase hover:text-white focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none"
          >
            {soundOn ? <Volume2 aria-hidden className="size-4" /> : <VolumeX aria-hidden className="size-4" />}
            <span className="sr-only">Sound</span>
            <span aria-hidden>Sound {soundOn ? "on" : "off"}</span>
          </button>
        </nav>
      </header>

      {/* Clock, running down the left edge. */}
      <p
        className={cn(
          "pointer-events-none absolute top-1/2 left-4 origin-left -translate-y-1/2 -rotate-90 sm:left-6",
          open && narrow && "hidden",
          HUD,
        )}
      >
        <span className="sr-only">Time in Lisbon: </span>
        <span aria-hidden>{person.city} </span>
        <time suppressHydrationWarning>{clock}</time>
      </p>

      {/* ------------------------------------------------ bottom bar */}
      <footer className={cn("pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-5", HUD)}>
        <p className="hidden leading-snug sm:block">
          {person.roles[0]}
          <br />
          {person.roles[1]}
        </p>
        <button
          type="button"
          onClick={openLog}
          className="pointer-events-auto ml-auto rounded px-2 py-1 uppercase hover:text-white focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none"
        >
          <span className="text-[#ffcf8a]">{found.length}</span>/{memories.length} memories found <span aria-hidden>↗</span>
        </button>
      </footer>

      {/* The thought or hint, handwritten, bottom centre. */}
      {!(open === "tv" && narrow) && (
        <p
          aria-live="polite"
          className={cn(
            "pointer-events-none absolute inset-x-0 text-center text-2xl text-[#fff3dd] [text-shadow:0_2px_12px_rgba(0,0,0,0.9)] sm:text-3xl",
            open && narrow ? "top-16" : open === "tv" ? "bottom-36" : "bottom-14 sm:bottom-5",
            HAND,
          )}
        >
          {introDone && (
            <span key={thought?.key ?? bottomLine} className="inline-block px-4 motion-safe:animate-[rr-write_0.9s_ease-out]">
              {bottomLine}
            </span>
          )}
        </p>
      )}

      {/* ------------------------------------------------ the TV */}
      {open === "tv" && (
        <TapeDeck
          ref={cardRef}
          narrow={narrow}
          tape={tape}
          onPlayTape={playTape}
          onTape={(next) => setTape(next)}
          later={later}
          sound={sound}
          onClose={close}
        />
      )}

      {/* ------------------------------------------------ a memory */}
      {memory && open !== "tv" && (
        <section
          ref={cardRef}
          tabIndex={-1}
          aria-labelledby="rr-memory-title"
          className={cn(
            "absolute z-10 overflow-y-auto rounded-xl border border-white/10 bg-[#120d0a]/88 p-5 shadow-2xl backdrop-blur-md outline-none motion-safe:animate-[rr-card_0.5s_ease-out] sm:p-6",
            framing === "card-below"
              ? "inset-x-3 bottom-14 max-h-[48dvh]"
              : cn("top-1/2 max-h-[72dvh] w-[min(400px,36vw)] -translate-y-1/2", framing === "card-right" ? "right-[5vw]" : "left-[7vw]"),
          )}
        >
          <p className={cn(HUD, "text-[#ffcf8a]")}>
            Memory {String(index).padStart(2, "0")} / {memories.length}
          </p>
          <h2 id="rr-memory-title" className="mt-2 text-2xl font-semibold tracking-tight text-white">
            {memory.title}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#e8dcc6]">{memory.story}</p>
          <MemoryExtras
            memory={memory}
            lampOn={lampOn}
            soundOn={soundOn}
            copied={copied}
            onLamp={toggleLamp}
            onSound={toggleSound}
            onCopy={copyEmail}
            onPlay={(i) => {
              // Straight from the tape stack to the TV, with that tape playing.
              const nextFraming = framingFor("tv")
              setFraming(nextFraming)
              setOpen("tv")
              if (!found.includes("tv")) writeFound([...found, "tv"])
              handleRef.current?.focus("tv", nextFraming)
              playTape(i)
            }}
          />
          <button
            type="button"
            onClick={close}
            className={cn(
              "mt-5 inline-flex items-center gap-2 rounded-md border border-white/15 px-3 py-2 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none",
              HUD,
            )}
          >
            <span aria-hidden>←</span> Back to the room
          </button>
        </section>
      )}

      {/* ------------------------------------------------ memory log */}
      <dialog
        ref={logRef}
        aria-labelledby="rr-log-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) logRef.current?.close()
        }}
        className="m-auto max-h-[85dvh] w-[min(560px,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-white/10 bg-[#120d0a] p-0 text-start text-[#f3ead8] shadow-2xl backdrop:bg-black/70"
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="rr-log-title" className="text-xl font-semibold text-white">
                Memories
              </h2>
              <p className="mt-1 text-sm text-[#cfc2ab]">
                {found.length} of {memories.length} found. Click things in the room to find the rest.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => logRef.current?.close()}
              className="rounded-md p-1.5 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <ol className="mt-5 divide-y divide-white/10 border-y border-white/10">
            {memories.map((m, i) => {
              const isFound = found.includes(m.id)
              return (
                <li key={m.id} className="flex items-center gap-4 py-3">
                  <span className={cn(HUD, "w-6 shrink-0 text-[#a99c86] [text-shadow:none]")}>{String(i + 1).padStart(2, "0")}</span>
                  <div className="min-w-0 flex-1">
                    {isFound ? (
                      <>
                        <p className="font-medium text-white">{m.title}</p>
                        <p className={cn("text-lg leading-tight text-[#e8dcc6]", HAND)}>{m.thought}</p>
                      </>
                    ) : (
                      <>
                        <p className="font-medium text-[#cfc2ab]">Not found yet</p>
                        <p className="text-sm text-[#a99c86]">{m.hint}</p>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => goFromLog(m.id)}
                    className="shrink-0 rounded-md border border-white/15 px-2.5 py-1.5 text-sm hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none"
                  >
                    {isFound ? "Visit" : "Show me"}
                    <span className="sr-only"> {isFound ? m.title.toLowerCase() : `memory ${i + 1}`}</span>
                  </button>
                </li>
              )
            })}
          </ol>
          {found.length > 0 && (
            <button
              type="button"
              onClick={() => writeFound([])}
              className="mt-4 text-sm text-[#cfc2ab] underline underline-offset-4 hover:text-white focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none"
            >
              Forget them all and start again
            </button>
          )}
        </div>
      </dialog>

      {/* ------------------------------------------------ intro */}
      <div
        aria-hidden={introDone}
        className={cn(
          "absolute inset-0 z-20 bg-black transition-opacity duration-700",
          status === "ready" ? "pointer-events-none opacity-0" : status === "failed" ? "pointer-events-none opacity-0" : "opacity-100",
          introDone && "invisible",
        )}
      >
        <p role="status" className={cn("absolute bottom-6 left-6 text-sm", HUD)}>
          Auto search<span className="motion-safe:animate-pulse">..</span>
        </p>
        <p className={cn("absolute top-6 right-6 text-sm", HUD)}>CH 0{(word % 5) + 1}</p>
      </div>

      {status === "failed" && (
        <div className="absolute inset-x-4 top-1/2 z-10 mx-auto max-w-md -translate-y-1/2 rounded-xl border border-white/10 bg-[#120d0a] p-6 text-center">
          <h2 className="text-lg font-semibold text-white">The room needs WebGL to draw</h2>
          <p className="mt-2 text-sm text-[#cfc2ab]">Your browser has it turned off. Every memory and every tape is still here.</p>
          <button
            type="button"
            onClick={openLog}
            className="mt-4 rounded-md bg-[#ffcf8a] px-4 py-2 text-sm font-semibold text-[#1a120c] focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          >
            Open the memories
          </button>
        </div>
      )}
    </div>
  )
}

/** The extra bit some memories carry: the tapes to play, the phone's details, a lamp or sound switch. */
function MemoryExtras({
  memory,
  lampOn,
  soundOn,
  copied,
  onLamp,
  onSound,
  onCopy,
  onPlay,
}: {
  memory: Memory
  lampOn: boolean
  soundOn: boolean
  copied: boolean
  onLamp: () => void
  onSound: () => void
  onCopy: () => void
  onPlay: (index: number) => void
}) {
  const action =
    "inline-flex items-center gap-2 rounded-md bg-[#ffcf8a] px-3 py-2 text-sm font-semibold text-[#1a120c] hover:bg-[#ffd9a3] focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
  if (memory.id === "tapes") return <TapeList onPlay={onPlay} />
  if (memory.id === "phone")
    return (
      <div className="mt-4 space-y-3 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <a href={`mailto:${person.email}`} className={action}>
            Write to me
          </a>
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex items-center gap-2 rounded-md border border-white/15 px-3 py-2 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none"
          >
            {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
            {copied ? "Copied" : "Copy address"}
          </button>
        </div>
        <p className="font-mono text-[13px] break-all text-white">{person.email}</p>
        <ul className="space-y-1 text-[#e8dcc6]">
          <li>{person.availability}</li>
          <li>{person.reply}</li>
          <li>{person.location}</li>
        </ul>
        <span role="status" className="sr-only">
          {copied ? "Address copied" : ""}
        </span>
      </div>
    )
  if (memory.id === "lamp")
    return (
      <button type="button" onClick={onLamp} className={cn(action, "mt-4")}>
        {lampOn ? "Turn the lamp off" : "Turn the lamp back on"}
      </button>
    )
  if (memory.id === "headphones")
    return (
      <button type="button" onClick={onSound} className={cn(action, "mt-4")}>
        {soundOn ? <VolumeX aria-hidden className="size-4" /> : <Volume2 aria-hidden className="size-4" />}
        {soundOn ? "Turn the sound off" : "Turn the sound on"}
      </button>
    )
  return null
}
