"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import { projects } from "./rewind-room-data"
import type { TapeMode } from "./rewind-room-screen"
import type { RoomSound } from "./rewind-room-sound"

type Tape = { index: number | null; mode: TapeMode }

const HUD = "font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
const KEY =
  "flex min-w-14 flex-col items-center gap-0.5 rounded-md border border-white/15 bg-black/50 px-2.5 py-1.5 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none disabled:opacity-40 disabled:hover:bg-black/50"

/**
 * The TV up close: a card about the tape that's in, and the VCR's buttons.
 * Rewind and fast-forward wind to the previous or next tape, Eject takes the
 * tape out, and the card lists the tapes when the deck is empty.
 */
export function TapeDeck({
  ref,
  narrow,
  tape,
  onPlayTape,
  onTape,
  later,
  sound,
  onClose,
}: {
  ref: React.Ref<HTMLElement>
  narrow: boolean
  tape: Tape
  onPlayTape: (index: number) => void
  onTape: (tape: Tape) => void
  later: (fn: () => void, ms: number) => void
  sound: RoomSound
  onClose: () => void
}) {
  // Each press supersedes the one before, so a late timer from an earlier press does nothing.
  const press = React.useRef(0)
  const project = tape.index === null ? null : projects[tape.index]
  const busy = tape.mode === "rew" || tape.mode === "ff" || tape.mode === "eject" || tape.mode === "search"

  const wind = (direction: -1 | 1) => {
    if (tape.index === null) return
    const id = ++press.current
    const from = tape.index
    sound.static(0.9)
    onTape({ index: from, mode: direction < 0 ? "rew" : "ff" })
    later(() => {
      if (press.current !== id) return
      onPlayTape((from + direction + projects.length) % projects.length)
    }, 900)
  }
  const eject = () => {
    if (tape.index === null) return
    const id = ++press.current
    sound.tape()
    onTape({ index: tape.index, mode: "eject" })
    later(() => {
      if (press.current === id) onTape({ index: null, mode: "idle" })
    }, 700)
  }
  const playPause = () => {
    if (tape.index === null) return
    ++press.current
    sound.click()
    onTape({ index: tape.index, mode: tape.mode === "play" ? "pause" : "play" })
  }
  const insert = (index: number) => {
    ++press.current
    onPlayTape(index)
  }

  const announce = project
    ? tape.mode === "play"
      ? `Playing ${project.title}`
      : tape.mode === "pause"
        ? `${project.title} paused`
        : tape.mode === "rew"
          ? "Rewinding"
          : tape.mode === "ff"
            ? "Fast-forwarding"
            : tape.mode === "eject"
              ? "Ejecting"
              : `Loading ${project.title}`
    : "No tape in"

  const transport = (
    <div role="group" aria-label="Video recorder" className={cn("flex items-stretch justify-center gap-1.5", HUD)}>
      <button
        type="button"
        className={KEY}
        disabled={tape.index === null}
        onClick={() => wind(-1)}
        aria-label="Rewind to the previous tape"
      >
        <span aria-hidden>◀◀</span>
        <span aria-hidden className="text-[10px] text-[#cfc2ab]">
          Rew
        </span>
      </button>
      <button
        type="button"
        className={KEY}
        disabled={tape.index === null || busy}
        onClick={playPause}
        aria-label={tape.mode === "play" ? "Pause" : "Play"}
      >
        <span aria-hidden>{tape.mode === "play" ? "❚❚" : "▶"}</span>
        <span aria-hidden className="text-[10px] text-[#cfc2ab]">
          {tape.mode === "play" ? "Pause" : "Play"}
        </span>
      </button>
      <button
        type="button"
        className={KEY}
        disabled={tape.index === null}
        onClick={() => wind(1)}
        aria-label="Fast-forward to the next tape"
      >
        <span aria-hidden>▶▶</span>
        <span aria-hidden className="text-[10px] text-[#cfc2ab]">
          FF
        </span>
      </button>
      <button
        type="button"
        className={KEY}
        disabled={tape.index === null || tape.mode === "eject"}
        onClick={eject}
        aria-label="Eject the tape"
      >
        <span aria-hidden>⏏</span>
        <span aria-hidden className="text-[10px] text-[#cfc2ab]">
          Eject
        </span>
      </button>
    </div>
  )

  return (
    <>
      {!narrow && <div className="absolute inset-x-0 bottom-16 z-10 flex justify-center">{transport}</div>}
      <section
        ref={ref}
        tabIndex={-1}
        aria-labelledby="rr-tv-title"
        className={cn(
          "absolute z-10 overflow-y-auto rounded-xl border border-white/10 bg-[#120d0a]/88 p-5 shadow-2xl backdrop-blur-md outline-none motion-safe:animate-[rr-card_0.5s_ease-out] sm:p-6",
          narrow ? "inset-x-3 bottom-14 max-h-[50dvh]" : "top-1/2 right-[5vw] max-h-[72dvh] w-[min(400px,34vw)] -translate-y-1/2",
        )}
      >
        <p role="status" className="sr-only">
          {announce}
        </p>
        {narrow && <div className="mb-4">{transport}</div>}
        {project ? (
          <>
            <p className={cn(HUD, "text-[#ffcf8a]")}>
              Tape {String(project.channel).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}
            </p>
            <h2 id="rr-tv-title" className="mt-2 text-2xl font-semibold tracking-tight text-white">
              {project.title}
            </h2>
            <p className="mt-1 text-sm text-[#cfc2ab]">
              {project.client} · {project.year} · {project.role}
            </p>
            <p className="mt-3 text-[15px] leading-relaxed text-[#e8dcc6]">{project.summary}</p>
            <h3 className={cn(HUD, "mt-4 text-[#cfc2ab]")}>What I did</h3>
            <ul className="mt-2 space-y-1 text-sm text-[#e8dcc6]">
              {project.did.map((item) => (
                <li key={item} className="flex gap-2">
                  <span aria-hidden className="text-[#ffcf8a]">
                    —
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <p className={cn(HUD, "text-[#ffcf8a]")}>No tape</p>
            <h2 id="rr-tv-title" className="mt-2 text-2xl font-semibold tracking-tight text-white">
              Pick a tape
            </h2>
            <TapeList onPlay={insert} />
          </>
        )}
        <button
          type="button"
          onClick={onClose}
          className={cn(
            "mt-5 inline-flex items-center gap-2 rounded-md border border-white/15 px-3 py-2 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none",
            HUD,
          )}
        >
          <span aria-hidden>←</span> Back to the room
        </button>
      </section>
    </>
  )
}

/** The five tapes as buttons, used by the tape stack and the empty deck. */
export function TapeList({ onPlay }: { onPlay: (index: number) => void }) {
  return (
    <ul className="mt-4 space-y-1.5">
      {projects.map((project, i) => (
        <li key={project.id}>
          <button
            type="button"
            onClick={() => onPlay(i)}
            className="flex w-full items-center gap-3 rounded-md border border-white/10 px-3 py-2 text-start hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none"
          >
            <span aria-hidden className="h-6 w-1.5 shrink-0 rounded-sm" style={{ background: project.palette[2] }} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-white">{project.title}</span>
              <span className="block text-xs text-[#cfc2ab]">
                {project.client} · {project.year}
              </span>
            </span>
            <span className="text-xs font-semibold text-[#ffcf8a]">
              Play<span className="sr-only"> {project.title}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
