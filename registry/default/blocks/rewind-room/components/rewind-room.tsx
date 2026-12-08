"use client"

import * as React from "react"
import { Volume2, VolumeX } from "lucide-react"

import { cn } from "@/lib/utils"

import {
  finalThoughts,
  LETTER_COUNT,
  memories,
  nameSlots,
  person,
  projects,
  splitLetter,
  thoughts,
  type Memory,
  type MemoryId,
} from "./rewind-room-data"
import { Notebook } from "./rewind-room-notebook"
import { Pager } from "./rewind-room-pager"
import { Badge, GoldenCard, HAND, HUD, MemoryNote } from "./rewind-room-paper"
import { RoomScene, type ObjectId, type RoomHandle, type RoomReady, type TargetId, type View } from "./rewind-room-scene"
import { filmStill, type TapeMode } from "./rewind-room-screen"
import { createRoomSound } from "./rewind-room-sound"
import { harbourPhotoCanvas, postcardCanvas, printCanvas, type TvPart } from "./rewind-room-textures"
import { ChannelCaption, PlayerBar, TapeShelf } from "./rewind-room-tv"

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

// ---------------------------------------------------------------- what the TV's buttons do

type TvAction = "next" | "prev" | "tape" | "off" | "eject"
const TV_BUTTONS: {
  part: TvPart | "glass"
  action: TvAction
  label: string
}[] = [
  { part: "glass", action: "tape", label: "Screen: see this project's tape" },
  { part: "power", action: "off", label: "Power: turn the TV off" },
  { part: "slot", action: "eject", label: "Tape door: take the tape out" },
  { part: "stop", action: "off", label: "Stop: turn the TV off" },
  { part: "rew", action: "prev", label: "Rewind: previous channel" },
  { part: "play", action: "tape", label: "Play: see this project's tape" },
  { part: "ff", action: "next", label: "Fast-forward: next channel" },
  { part: "eject", action: "eject", label: "Eject: take the tape out" },
  { part: "chup", action: "next", label: "Channel up" },
  { part: "chdown", action: "prev", label: "Channel down" },
]
const TV_BADGES: Record<TvAction, string> = {
  next: "Next\nchannel",
  prev: "Previous\nchannel",
  tape: "Check out\nthe project",
  off: "Turn it\noff",
  eject: "Eject\nthe tape",
}

type Overlay = { kind: "memory"; id: MemoryId } | { kind: "tapes"; index: number } | { kind: "pager" } | { kind: "golden" }

type Player = { index: number; mode: TapeMode }
type Photos = Partial<Record<NonNullable<Memory["photo"]>, string>>

/** The things in the room, biggest first so the small ones sit on top of them. */
const ROOM_TARGETS: ObjectId[] = ["armchair", "tv", "lamp", ...memories.map((m) => m.id).filter((id) => id !== "armchair")]

/**
 * A creative's portfolio as a room on an old videotape. Hover things to see
 * what you could do with them; click to open the memory each one holds. Some
 * notes have a letter circled in red, and together they spell the name in the
 * corner. The TV has a channel for each project: its buttons work, and the
 * tape inside plays the project's site. Contacts are on a pager. Progress is
 * remembered in the browser.
 *
 * The room is `rewind-room-scene.tsx`; the notes and the gold card are in
 * `rewind-room-paper.tsx`; the TV's tapes and controls are in
 * `rewind-room-tv.tsx`; every word is in `rewind-room-data.ts`.
 */
export function RewindRoom({ className }: { className?: string }) {
  const handleRef = React.useRef<RoomHandle | null>(null)
  const targets = React.useRef(new Map<TargetId, HTMLElement>())
  const rootRef = React.useRef<HTMLDivElement>(null)
  const fontProbe = React.useRef<HTMLSpanElement>(null)
  const cornerRef = React.useRef<HTMLSpanElement>(null)
  const pictureRef = React.useRef<HTMLImageElement | null>(null)
  const pauseRef = React.useRef<HTMLButtonElement>(null)
  const badgeAt = React.useRef({ x: 0, y: 0 })
  const returnFocus = React.useRef<HTMLElement | null>(null)
  const timers = React.useRef<number[]>([])
  const openId = React.useRef<MemoryId | null>(null)
  const nameDone = React.useRef(false)
  const press = React.useRef(0)
  const thoughtKey = React.useRef(0)

  const [hand, setHand] = React.useState<string | null>(null)
  const [status, setStatus] = React.useState<"loading" | "ready" | "failed">("loading")
  const [progress, setProgress] = React.useState(0.05)
  const [introDone, setIntroDone] = React.useState(false)
  const [overlay, setOverlay] = React.useState<Overlay | null>(null)
  const [notebook, setNotebook] = React.useState(false)
  const [tvMode, setTvMode] = React.useState(false)
  const [tvOn, setTvOn] = React.useState(false)
  const [channel, setChannel] = React.useState(0)
  const [switching, setSwitching] = React.useState(false)
  const [player, setPlayer] = React.useState<Player | null>(null)
  const [leaning, setLeaning] = React.useState(false)
  const [lampOn, setLampOn] = React.useState(true)
  const [soundOn, setSoundOn] = React.useState(false)
  const [hover, setHover] = React.useState<{
    id: TargetId
    badge: string
    thought?: string
  } | null>(null)
  const [event, setEvent] = React.useState<{
    text: string
    key: number
  } | null>(null)
  const [idle, setIdle] = React.useState(0)
  const [word, setWord] = React.useState(0)
  const [bump, setBump] = React.useState(0)
  const [cutouts, setCutouts] = React.useState<Partial<Record<MemoryId, string>>>({})
  const [photos, setPhotos] = React.useState<Photos>({})
  const [stills, setStills] = React.useState<Record<string, string>>({})
  const [sound] = React.useState(createRoomSound)

  const narrow = useMedia("(max-width: 767px)")
  const reduce = useMedia("(prefers-reduced-motion: reduce)")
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

  const later = React.useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }, [])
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

  // The status line cycles through what Noa's open for, and the idle thoughts move on.
  React.useEffect(() => {
    const timer = window.setInterval(() => setWord((w) => (w + 1) % person.openFor.length), 3200)
    return () => window.clearInterval(timer)
  }, [])
  React.useEffect(() => {
    if (!introDone) return
    const timer = window.setInterval(() => setIdle((i) => i + 1), 7000)
    return () => window.clearInterval(timer)
  }, [introDone])
  React.useEffect(() => {
    if (!event) return
    const timer = window.setTimeout(() => setEvent(null), 4800)
    return () => window.clearTimeout(timer)
  }, [event])
  const think = React.useCallback((text: string) => {
    thoughtKey.current += 1
    setEvent({ text, key: thoughtKey.current })
  }, [])

  const view: View = player ? "screen" : tvMode || overlay?.kind === "tapes" ? "tv" : "room"
  const allFound = found.length === memories.length
  const letters = nameSlots.filter((slot) => slot.memory && found.includes(slot.memory)).length
  const nameComplete = letters === LETTER_COUNT

  // Keep the room in step: where the camera is, what's on the TV, the lamp.
  React.useEffect(() => {
    handleRef.current?.view(view)
  }, [view, status])
  React.useEffect(() => {
    const handle = handleRef.current
    if (!handle) return
    if (player)
      handle.setScreen({
        mode: player.mode,
        project: projects[player.index],
        show: "site",
      })
    else if (overlay?.kind === "tapes" || !tvOn) handle.setScreen({ mode: "idle", project: null, show: "film" })
    else
      handle.setScreen({
        mode: switching ? "search" : "play",
        project: projects[channel],
        show: "film",
      })
  }, [player, overlay, tvOn, channel, switching, status])
  React.useEffect(() => {
    handleRef.current?.setLamp(lampOn)
  }, [lampOn, status])

  const onReady = React.useCallback((result: RoomReady) => {
    // Pictures for the polaroids and the tape sleeves, painted once.
    setPhotos({
      print: printCanvas().toDataURL("image/jpeg", 0.85),
      aurora: postcardCanvas().toDataURL("image/jpeg", 0.85),
      harbour: harbourPhotoCanvas().toDataURL("image/jpeg", 0.85),
    })
    setStills(Object.fromEntries(projects.map((p) => [p.id, filmStill(p).toDataURL("image/jpeg", 0.85)])))
    if (!result.ok) {
      setStatus("failed")
      setIntroDone(true)
      return
    }
    setCutouts(result.cutouts)
    setStatus("ready")
    handleRef.current?.intro().then(() => setIntroDone(true))
  }, [])

  // ------------------------------------------------------------ hover and the badge

  const onRootPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return
    const rect = rootRef.current!.getBoundingClientRect()
    badgeAt.current = { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }
  const look = (id: TargetId, badge: string, thought?: string) => {
    setHover({ id, badge, thought })
    if (id !== "tv" && !id.startsWith("tv-")) handleRef.current?.highlight(id as ObjectId)
  }
  const lookAway = () => {
    setHover(null)
    handleRef.current?.highlight(null)
  }
  /** The pointer and keyboard handlers every target shares. */
  const targetProps = (id: TargetId, badge: string, thought?: string) => ({
    ref: (el: HTMLElement | null) => {
      if (el) targets.current.set(id, el)
      else targets.current.delete(id)
    },
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") look(id, badge, thought)
    },
    onPointerLeave: lookAway,
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.matches(":focus-visible")) return
      const rect = e.currentTarget.getBoundingClientRect()
      const root = rootRef.current!.getBoundingClientRect()
      badgeAt.current = {
        x: rect.left - root.left + rect.width * 0.6,
        y: rect.top - root.top + rect.height * 0.4,
      }
      look(id, badge, thought)
      if (!id.startsWith("tv-")) handleRef.current?.reveal(id as ObjectId)
    },
    onBlur: lookAway,
  })

  // ------------------------------------------------------------ memories

  const flyToCorner = (from: HTMLElement) => {
    const corner = cornerRef.current
    const root = rootRef.current
    if (!corner || !root || reduce) {
      setBump((b) => b + 1)
      return
    }
    const a = from.getBoundingClientRect()
    const b = corner.getBoundingClientRect()
    if (!a.width || !b.width) return
    const clone = from.cloneNode(true) as HTMLElement
    clone.removeAttribute("id")
    clone.setAttribute("aria-hidden", "true")
    Object.assign(clone.style, {
      position: "fixed",
      left: `${a.left}px`,
      top: `${a.top}px`,
      width: `${a.width}px`,
      height: `${a.height}px`,
      margin: "0",
      zIndex: "60",
      pointerEvents: "none",
      transformOrigin: "0 0",
      animation: "none",
    })
    root.appendChild(clone)
    const scale = Math.min(b.width / a.width, b.height / a.height)
    const dx = b.left + b.width / 2 - (a.left + (a.width * scale) / 2)
    const dy = b.top + b.height / 2 - (a.top + (a.height * scale) / 2)
    const flight = clone.animate(
      [
        { transform: "translate(0, 0) scale(1) rotate(0deg)", opacity: 1 },
        {
          transform: `translate(${dx * 0.4}px, ${dy * 0.25 - 60}px) scale(${(1 + scale) / 2}) rotate(-8deg)`,
          opacity: 1,
          offset: 0.4,
        },
        {
          transform: `translate(${dx}px, ${dy}px) scale(${scale}) rotate(0deg)`,
          opacity: 0.6,
        },
      ],
      { duration: 850, easing: "cubic-bezier(0.45, 0, 0.2, 1)" },
    )
    const land = () => {
      clone.remove()
      setBump((n) => n + 1)
    }
    flight.finished.then(land, land)
  }

  const openMemory = (id: MemoryId, from?: HTMLElement | null) => {
    returnFocus.current = from ?? (document.activeElement as HTMLElement | null)
    openId.current = id
    sound.click()
    sound.paper()
    lookAway()
    setNotebook(false)
    setOverlay({ kind: "memory", id })
    // It counts once it's had a moment open.
    if (!parseFound(readFound()).includes(id))
      later(() => {
        if (openId.current !== id) return
        const now = parseFound(readFound())
        if (now.includes(id)) return
        const next = [...now, id]
        writeFound(next)
        const memory = memories.find((m) => m.id === id)!
        const letter = splitLetter(memory.text).letter
        if (letter) {
          const left = LETTER_COUNT - nameSlots.filter((slot) => slot.memory && next.includes(slot.memory)).length
          think(
            left ? `A circled '${letter}'. ${left} ${left === 1 ? "letter" : "letters"} to go.` : "That's every letter. I know that name.",
          )
          if (!left) nameDone.current = true
        } else if (next.length === memories.length) think(finalThoughts[0])
      }, 1100)
  }

  const closeMemory = () => {
    const id = openId.current
    openId.current = null
    const picture = pictureRef.current
    if (id && picture && parseFound(readFound()).includes(id)) flyToCorner(picture)
    setOverlay(null)
    if (nameDone.current) {
      nameDone.current = false
      later(
        () => {
          returnFocus.current = document.activeElement as HTMLElement | null
          setOverlay({ kind: "golden" })
        },
        reduce ? 0 : 950,
      )
    }
  }

  // ------------------------------------------------------------ the TV

  const changeChannel = (by: number) => {
    const id = ++press.current
    sound.static(0.5)
    setSwitching(true)
    setChannel((c) => (c + by + projects.length) % projects.length)
    later(() => {
      if (press.current === id) setSwitching(false)
    }, 450)
  }
  const enterTv = () => {
    sound.click()
    lookAway()
    setTvMode(true)
    if (!tvOn) {
      setTvOn(true)
      changeChannel(0)
    }
  }
  const leaveTv = () => {
    lookAway()
    setTvMode(false)
  }
  const openTapes = (index: number) => {
    returnFocus.current = targets.current.get("tv-glass") ?? null
    sound.tape()
    lookAway()
    setTvMode(true)
    setOverlay({ kind: "tapes", index })
  }
  const putTapeBack = (index: number) => {
    setChannel(index)
    setTvOn(true)
    setOverlay(null)
  }
  const tvAction = (action: TvAction) => {
    if (action === "next") changeChannel(1)
    else if (action === "prev") changeChannel(-1)
    else if (action === "off") {
      sound.click()
      setTvOn(false)
      leaveTv()
      returnFocus.current = targets.current.get("tv") ?? null
      later(() => returnFocus.current?.focus({ preventScroll: true }), 0)
    } else openTapes(channel)
  }

  const playSite = (index: number, cassette: HTMLElement | null) => {
    const slot = targets.current.get("tv-slot")
    const root = rootRef.current
    if (cassette && slot && root && !reduce) {
      const a = cassette.getBoundingClientRect()
      const b = slot.getBoundingClientRect()
      const clone = cassette.cloneNode(true) as HTMLElement
      clone.querySelectorAll("button").forEach((el) => el.remove())
      clone.setAttribute("aria-hidden", "true")
      Object.assign(clone.style, {
        position: "fixed",
        left: `${a.left}px`,
        top: `${a.top}px`,
        width: `${a.width}px`,
        margin: "0",
        zIndex: "60",
        pointerEvents: "none",
        transformOrigin: "50% 50%",
      })
      root.appendChild(clone)
      const dx = b.left + b.width / 2 - (a.left + a.width / 2)
      const dy = b.top + b.height / 2 - (a.top + a.height / 2)
      const scale = Math.max(0.15, b.width / a.width)
      const flight = clone.animate(
        [
          { transform: "translate(0, 0) rotate(1deg) scale(1)", opacity: 1 },
          {
            transform: `translate(${dx}px, ${dy}px) rotate(90deg) scale(${scale})`,
            opacity: 0.2,
          },
        ],
        { duration: 650, easing: "cubic-bezier(0.5, 0, 0.3, 1)" },
      )
      flight.finished.then(
        () => clone.remove(),
        () => clone.remove(),
      )
    }
    const id = ++press.current
    returnFocus.current = null
    setOverlay(null)
    sound.tape()
    setPlayer({ index, mode: "search" })
    later(
      () => {
        if (press.current === id) setPlayer((p) => (p ? { ...p, mode: "play" } : p))
      },
      reduce ? 300 : 1300,
    )
  }
  const wind = (direction: -1 | 1) => {
    if (!player || player.mode === "search" || player.mode === "eject") return
    const id = ++press.current
    sound.static(0.6)
    setPlayer({ ...player, mode: direction < 0 ? "rew" : "ff" })
    later(() => {
      if (press.current === id) setPlayer((p) => (p ? { ...p, mode: "play" } : p))
    }, 900)
  }
  const pause = () => {
    if (!player || player.mode === "search" || player.mode === "eject") return
    ++press.current
    sound.click()
    setPlayer({ ...player, mode: player.mode === "pause" ? "play" : "pause" })
  }
  const eject = () => {
    if (!player) return
    const id = ++press.current
    const index = player.index
    sound.tape()
    setPlayer({ index, mode: "eject" })
    later(
      () => {
        if (press.current !== id) return
        setPlayer(null)
        setTvMode(true)
        returnFocus.current = targets.current.get("tv-glass") ?? null
        setOverlay({ kind: "tapes", index })
      },
      reduce ? 0 : 700,
    )
  }
  const stopPlayer = () => {
    if (!player) return
    ++press.current
    setChannel(player.index)
    setPlayer(null)
    setTvMode(true)
    later(() => targets.current.get("tv-glass")?.focus({ preventScroll: true }), 0)
  }
  // Focus goes to the deck when a tape starts.
  const playing = !!player
  React.useEffect(() => {
    if (playing) pauseRef.current?.focus({ preventScroll: true })
  }, [playing])

  // ------------------------------------------------------------ the rest of the room

  const toggleLamp = () => {
    sound.switchLamp()
    const next = !lampOn
    setLampOn(next)
    think(next ? "That's better. I can see again." : "Better with the lamp off.")
    setHover((h) => (h?.id === "lamp" ? { ...h, badge: next ? "Switch off\nthe lamp" : "Switch on\nthe lamp" } : h))
  }
  const toggleSound = () => {
    const next = !soundOn
    sound.setEnabled(next)
    setSoundOn(next)
  }
  const openPager = (from: HTMLElement) => {
    returnFocus.current = from
    lookAway()
    setOverlay({ kind: "pager" })
  }
  const openGolden = (from: HTMLElement) => {
    returnFocus.current = from
    setOverlay({ kind: "golden" })
  }
  const closeOverlay = () => setOverlay(null)

  // Back to where you came from, once the room's buttons are no longer inert.
  React.useEffect(() => {
    if (overlay) return
    const target = returnFocus.current
    returnFocus.current = null
    if (target?.isConnected) target.focus({ preventScroll: true })
  }, [overlay])

  // ------------------------------------------------------------ keys

  const keys = React.useRef<(event: KeyboardEvent) => void>(() => {})
  React.useEffect(() => {
    keys.current = (e: KeyboardEvent) => {
      if (notebook) return
      const onButton = e.target instanceof HTMLElement && !!e.target.closest("button, a, input")
      if (e.key === "Escape") {
        if (overlay?.kind === "memory") closeMemory()
        else if (overlay?.kind === "tapes") putTapeBack(overlay.index)
        else if (overlay) closeOverlay()
        else if (player) stopPlayer()
        else if (tvMode) leaveTv()
        else if (leaning) handleRef.current?.leanOut()
        else return
        e.preventDefault()
        return
      }
      if (overlay?.kind === "tapes" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault()
        setOverlay({
          kind: "tapes",
          index: (overlay.index + (e.key === "ArrowLeft" ? -1 : 1) + projects.length) % projects.length,
        })
        return
      }
      if (overlay) return
      if (player) {
        if (e.key === " " && !onButton) {
          e.preventDefault()
          pause()
        } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault()
          handleRef.current?.seek(e.key === "ArrowLeft" ? -5 : 5)
        }
        return
      }
      if (tvMode && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault()
        changeChannel(e.key === "ArrowLeft" ? -1 : 1)
      }
    }
  })
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => keys.current(e)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  // ------------------------------------------------------------ render

  const memory = overlay?.kind === "memory" ? memories.find((m) => m.id === overlay.id)! : null
  const latest = found[found.length - 1]
  const latestMemory = latest ? memories.find((m) => m.id === latest) : undefined
  const latestPicture = latestMemory ? (latestMemory.photo ? photos[latestMemory.photo] : cutouts[latestMemory.id]) : undefined
  const idleText = (allFound ? finalThoughts : thoughts)[idle % (allFound ? finalThoughts : thoughts).length]
  const line = hover?.thought ?? event?.text ?? idleText
  const roomInert = !!overlay || !introDone
  const link =
    "pointer-events-auto rounded px-2 py-1 uppercase hover:text-white focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none"

  return (
    <div
      ref={rootRef}
      onPointerMove={onRootPointerMove}
      className={cn("relative h-dvh min-h-[480px] w-full overflow-clip bg-[#070504] text-[#f3ead8] select-none", className)}
      style={
        {
          "--rr-hand": 'var(--font-hand, "Segoe Print", "Bradley Hand", "Chalkboard SE", cursive)',
        } as React.CSSProperties
      }
    >
      <span ref={fontProbe} aria-hidden className={cn("pointer-events-none absolute opacity-0", HAND)}>
        a
      </span>
      <h1 className="sr-only">
        {person.name}: {person.roles.join(" and ").toLowerCase()}. A room of {memories.length} memories to find.
      </h1>

      {hand && (
        <RoomScene handleRef={handleRef} targets={targets} hand={hand} onReady={onReady} onProgress={setProgress} onLean={setLeaning} />
      )}

      <div inert={roomInert} className="contents">
        {/* One button over each thing in the room. */}
        <div hidden={view !== "room" || status === "failed"} className="pointer-events-none absolute inset-0 overflow-clip">
          {ROOM_TARGETS.map((id) => {
            if (id === "tv")
              return (
                <button
                  key={id}
                  type="button"
                  aria-label={`Television${tvOn ? `, showing ${projects[channel].title}` : ""}`}
                  onClick={enterTv}
                  {...targetProps("tv", "Turn on\nthe TV", tvOn ? "Something's on." : "I wonder what's on.")}
                  className={TARGET}
                />
              )
            if (id === "lamp")
              return (
                <button
                  key={id}
                  type="button"
                  aria-label="Floor lamp"
                  aria-pressed={lampOn}
                  onClick={toggleLamp}
                  {...targetProps("lamp", lampOn ? "Switch off\nthe lamp" : "Switch on\nthe lamp", "It's a bit bright in here.")}
                  className={TARGET}
                />
              )
            const m = memories.find((entry) => entry.id === id)!
            return (
              <button
                key={id}
                type="button"
                aria-label={found.includes(id as MemoryId) ? `${m.object}, found` : m.object}
                onClick={(e) => openMemory(m.id, e.currentTarget)}
                {...targetProps(m.id, m.badge, m.hover)}
                className={TARGET}
              />
            )
          })}
        </div>

        {/* The TV's own buttons, its glass, and a note stuck to it. */}
        <div hidden={view !== "tv"} className="pointer-events-none absolute inset-0 overflow-clip">
          <div {...targetProps("tv-note", "")} onPointerEnter={undefined} onFocus={undefined} className="absolute top-0 left-0">
            <span
              aria-hidden
              className={cn(
                "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-[-5deg] bg-[#f6e27a] px-3 py-1.5 text-lg whitespace-nowrap text-[#1a1408] shadow-[0_6px_12px_rgba(0,0,0,0.5)] sm:text-xl",
                HAND,
              )}
            >
              Push the buttons
            </span>
          </div>
          {TV_BUTTONS.map(({ part, action, label }) => (
            <button
              key={part}
              type="button"
              aria-label={label}
              onClick={() => tvAction(action)}
              {...targetProps(`tv-${part}`, TV_BADGES[action])}
              className={TARGET}
            />
          ))}
        </div>

        {/* Scanlines over the whole picture, the interface included. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(to_bottom,rgba(0,0,0,0.14)_0px,rgba(0,0,0,0.14)_1px,transparent_1px,transparent_3px)] mix-blend-multiply"
        />

        {/* ------------------------------------------------ top bar */}
        <header className={cn("pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-4 p-4 sm:p-5", HUD)}>
          <NameMark found={found} complete={nameComplete} onOpen={openGolden} />
          <div className="absolute left-1/2 hidden -translate-x-1/2 sm:block">
            {view !== "room" || leaning ? (
              <button
                type="button"
                onClick={() => (player ? stopPlayer() : tvMode ? leaveTv() : handleRef.current?.leanOut())}
                className={link}
              >
                Esc — back to the {player ? "TV" : "room"}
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
            <button type="button" onClick={(e) => openPager(e.currentTarget)} className={link}>
              Contacts
            </button>
            <button
              type="button"
              aria-pressed={soundOn}
              onClick={toggleSound}
              className={cn(link, "flex items-center gap-1.5 whitespace-nowrap")}
            >
              {soundOn ? <Volume2 aria-hidden className="size-4" /> : <VolumeX aria-hidden className="size-4" />}
              <span className="sr-only">Sound</span>
              <span aria-hidden className="hidden sm:inline">
                Sound {soundOn ? "on" : "off"}
              </span>
            </button>
          </nav>
        </header>

        {/* Clock, running up the left edge. */}
        <p
          className={cn(
            "pointer-events-none absolute top-1/2 left-4 z-20 origin-left -translate-y-1/2 -rotate-90 sm:left-6",
            narrow && view !== "room" && "hidden",
            HUD,
          )}
        >
          <span className="sr-only">Time in Lisbon: </span>
          <span aria-hidden>{person.city} </span>
          <time suppressHydrationWarning>{clock}</time>
        </p>

        {/* ------------------------------------------------ bottom bar */}
        <footer className={cn("pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-4 p-4 sm:p-5", HUD)}>
          <p className="hidden leading-snug lg:block">
            {person.roles[0]}
            <br />
            {person.roles[1]}
          </p>
          <div className="absolute inset-x-0 bottom-14 flex justify-center px-4 sm:bottom-4">
            {view === "tv" && !overlay && <ChannelCaption index={channel} onOpen={() => openTapes(channel)} />}
            {player && (
              <PlayerBar
                project={projects[player.index]}
                mode={player.mode}
                onWind={wind}
                onPause={pause}
                onEject={eject}
                pauseRef={pauseRef}
              />
            )}
          </div>
          <button type="button" onClick={() => setNotebook(true)} className={cn(link, "ml-auto flex items-center gap-3")}>
            <span
              ref={cornerRef}
              key={bump}
              aria-hidden
              className={cn(
                "grid size-10 place-items-center overflow-hidden rounded-sm",
                latestPicture ? "bg-[#fbfaf6]/10" : "border border-dashed border-white/25",
                bump > 0 && "motion-safe:animate-[rr-bump_0.45s_ease-out]",
              )}
            >
              {latestPicture && <img src={latestPicture} alt="" className="max-h-full max-w-full object-contain" />}
            </span>
            <span>
              <span className="text-[#ffcf8a]">{found.length}</span>/{memories.length} memories found <span aria-hidden>↗</span>
            </span>
          </button>
        </footer>

        {/* The thought, handwritten, bottom centre. */}
        {view === "room" && (
          <p
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-x-0 bottom-16 z-10 text-center text-2xl text-[#fff3dd] [text-shadow:0_2px_12px_rgba(0,0,0,0.9)] sm:bottom-5 sm:text-3xl",
              HAND,
            )}
          >
            {introDone && (
              <span key={line} className="inline-block px-4 motion-safe:animate-[rr-write_0.9s_ease-out]">
                {line}
              </span>
            )}
          </p>
        )}
      </div>
      <p id="rr-thought" role="status" className="sr-only">
        {event?.text}
      </p>

      <Badge text={!overlay && introDone ? (hover?.badge ?? null) : null} at={badgeAt} />

      {/* ------------------------------------------------ what opens over the room */}
      {memory && (
        <MemoryNote
          key={memory.id}
          memory={memory}
          cutout={cutouts[memory.id]}
          photo={memory.photo ? photos[memory.photo] : undefined}
          pictureRef={pictureRef}
          onClose={closeMemory}
        />
      )}
      {overlay?.kind === "tapes" && (
        <TapeShelf
          index={overlay.index}
          stills={stills}
          onIndex={(index) => {
            sound.click()
            setOverlay({ kind: "tapes", index })
          }}
          onPlay={playSite}
          onClose={() => putTapeBack(overlay.index)}
        />
      )}
      {overlay?.kind === "pager" && <Pager sound={sound} onClose={closeOverlay} />}
      {overlay?.kind === "golden" && <GoldenCard onClose={closeOverlay} />}

      <Notebook
        open={notebook}
        onClose={() => setNotebook(false)}
        found={found}
        cutouts={cutouts}
        photos={photos}
        openAll={status === "failed"}
        onOpen={(id) => openMemory(id, targets.current.get(id) ?? null)}
        onForget={() => writeFound([])}
      />

      {/* ------------------------------------------------ the warm-up */}
      <Preloader progress={progress} status={status} done={introDone} />

      {status === "failed" && (
        <div className="absolute inset-x-4 top-1/2 z-10 mx-auto max-w-md -translate-y-1/2 rounded-xl border border-white/10 bg-[#120d0a] p-6 text-center">
          <h2 className="text-lg font-semibold text-white">The room needs WebGL to draw</h2>
          <p className="mt-2 text-sm text-[#cfc2ab]">Your browser has it turned off. Every memory is still in the notebook.</p>
          <button
            type="button"
            onClick={() => setNotebook(true)}
            className="mt-4 rounded-md bg-[#ffcf8a] px-4 py-2 text-sm font-semibold text-[#1a120c] focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          >
            Open the notebook
          </button>
        </div>
      )}
    </div>
  )
}

const TARGET =
  "pointer-events-auto absolute top-0 left-0 cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"

/** The name in the corner, a letter at a time. Once it's whole, it opens the gold card. */
function NameMark({ found, complete, onOpen }: { found: MemoryId[]; complete: boolean; onOpen: (from: HTMLElement) => void }) {
  const letters = nameSlots.filter((slot) => slot.memory && found.includes(slot.memory)).length
  const mark = (
    <span aria-hidden className={cn("flex items-end text-xl leading-none normal-case sm:text-3xl", HAND)}>
      {nameSlots.map((slot, i) => {
        if (slot.char === " ") return <span key={i} className="w-2 sm:w-3" />
        const shown = slot.given || (slot.memory && found.includes(slot.memory))
        return (
          <span key={i} className="relative inline-flex w-[0.56em] justify-center sm:w-[0.62em]">
            {shown ? (
              <span key="on" className={cn(!slot.given && "motion-safe:animate-[rr-pop_0.4s_ease-out]")}>
                {slot.char}
              </span>
            ) : (
              <span className="opacity-80">_</span>
            )}
          </span>
        )
      })}
    </span>
  )
  if (complete)
    return (
      <button
        type="button"
        onClick={(e) => onOpen(e.currentTarget)}
        className="pointer-events-auto -m-1 rounded p-1 text-[#ffd98a] focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none"
      >
        {mark}
        <span className="sr-only">{person.name}: you found every letter. Open the card.</span>
      </button>
    )
  return (
    <p>
      {mark}
      <span className="sr-only">
        A name with letters missing: {letters} of {LETTER_COUNT} found
      </span>
    </p>
  )
}

/** Static, a channel counter and a row of cells filling up while the room loads. */
function Preloader({ progress, status, done }: { progress: number; status: string; done: boolean }) {
  const noise = React.useRef<HTMLCanvasElement>(null)
  const [ch, setCh] = React.useState(1)
  React.useEffect(() => {
    if (done) return
    const el = noise.current
    const ctx = el?.getContext("2d")
    if (!el || !ctx) return
    const image = ctx.createImageData(el.width, el.height)
    let frame = 0
    let tick = 0
    const draw = () => {
      for (let i = 0; i < image.data.length; i += 4) {
        const v = Math.random() * 255
        image.data[i] = image.data[i + 1] = image.data[i + 2] = v
        image.data[i + 3] = 255
      }
      ctx.putImageData(image, 0, 0)
      tick += 1
      if (tick % 6 === 0) setCh((c) => (c % 99) + 1)
      frame = requestAnimationFrame(draw)
    }
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) draw()
    return () => cancelAnimationFrame(frame)
  }, [done])
  const cells = Math.round(progress * 32)
  return (
    <div
      aria-hidden={done}
      className={cn(
        "absolute inset-0 z-50 bg-black transition-opacity duration-700",
        status === "loading" ? "opacity-100" : "pointer-events-none opacity-0",
        done && "invisible",
      )}
    >
      <canvas ref={noise} width={160} height={100} className="absolute inset-0 size-full opacity-20 [image-rendering:pixelated]" />
      <p role="status" className={cn("absolute bottom-6 left-6 text-sm", HUD)}>
        Auto search<span className="motion-safe:animate-pulse">..</span>
      </p>
      <p className={cn("absolute top-6 right-6 text-sm", HUD)}>CH {String(ch).padStart(2, "0")}</p>
      <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center px-6">
        <div className="flex gap-1">
          {Array.from({ length: 32 }, (_, i) => (
            <span key={i} className={cn("h-4 w-1.5 sm:w-2.5", i < cells ? "bg-[#f3ead8]" : "bg-white/15")} />
          ))}
        </div>
      </div>
    </div>
  )
}
