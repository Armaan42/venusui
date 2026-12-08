"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import { person, projects, type Project } from "./rewind-room-data"
import { HAND, HUD } from "./rewind-room-paper"
import type { TapeMode } from "./rewind-room-screen"

const GLITCH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&/<>"

/** Text that scrambles and settles letter by letter, like a channel finding its picture. */
export function Scramble({ text, className }: { text: string; className?: string }) {
  const [shown, setShown] = React.useState(text)
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let step = 0
    const timer = window.setInterval(() => {
      step += 1
      const settled = Math.floor(step / 2)
      setShown(
        [...text].map((char, i) => (i < settled || char === " " ? char : GLITCH[Math.floor(Math.random() * GLITCH.length)])).join(""),
      )
      if (settled >= text.length) window.clearInterval(timer)
    }, 35)
    return () => window.clearInterval(timer)
  }, [text])
  return (
    <span className={className}>
      <span aria-hidden>{shown}</span>
      <span className="sr-only">{text}</span>
    </span>
  )
}

/** Under the TV: which channel this is, and the way to its tape. */
export function ChannelCaption({ index, onOpen }: { index: number; onOpen: () => void }) {
  const project = projects[index]
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "pointer-events-auto flex items-center gap-4 rounded px-3 py-2 text-[#f3ead8] hover:text-white focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none",
        HUD,
      )}
    >
      <span className="text-[#cfc2ab]">
        {String(index + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}
      </span>
      <Scramble key={project.id} text={project.title.toUpperCase()} />
      <span aria-hidden>↗</span>
      <span className="sr-only">: see the tape</span>
    </button>
  )
}

/** A tape's box: the project's poster, front and back in one. */
function Sleeve({ project, still, className }: { project: Project; still?: string; className?: string }) {
  const [bg, ink, accent] = project.palette
  return (
    <div
      className={cn(
        "relative flex aspect-[0.64] w-full flex-col overflow-hidden rounded-[3px] p-[7%] text-[clamp(9px,1.05vw,13px)] shadow-[0_20px_50px_rgba(0,0,0,0.6),inset_0_0_0_1px_rgba(255,255,255,0.08)]",
        className,
      )}
      style={{ background: bg, color: ink }}
    >
      {/* Wear on the edges of an old cardboard box. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,rgba(255,255,255,0.1),transparent_60%),linear-gradient(transparent_96%,rgba(0,0,0,0.25))]"
      />
      <div className="flex items-start justify-between gap-2 text-[0.72em] leading-tight font-semibold tracking-wider uppercase opacity-80">
        <span>
          A film by
          <br />
          {person.name}
        </span>
        <span className="border border-current px-1.5 py-0.5 text-right">{project.kind}</span>
      </div>
      <p className="mt-[6%] text-[3.1em] leading-[0.86] font-black tracking-tight uppercase">{project.title}</p>
      <p className={cn("mt-1 -rotate-2 text-[1.9em] leading-none", HAND)} style={{ color: accent }}>
        {project.tagline}
      </p>
      <p className="mt-[5%] line-clamp-3 text-[0.82em] leading-snug opacity-85">{project.summary}</p>
      <div className="relative mt-auto overflow-hidden rounded-sm border-2" style={{ borderColor: accent }}>
        {still ? <img src={still} alt="" className="aspect-[4/3] w-full object-cover" /> : <div className="aspect-[4/3]" />}
      </div>
      <div
        className="mt-[5%] -mx-[2%] flex items-center justify-between gap-2 px-2 py-1 text-[0.75em] font-extrabold tracking-wide uppercase"
        style={{ background: accent, color: bg }}
      >
        <span>{project.year}</span>
        <span className="truncate">{project.role}</span>
      </div>
      <div className="mt-[4%] flex items-end justify-between text-[0.68em] font-bold tracking-wider uppercase opacity-80">
        <span>
          SP · 120 min
          <br />
          Hi-fi stereo
        </span>
        <span
          aria-hidden
          className="h-[2.4em] w-[7em] bg-[repeating-linear-gradient(90deg,currentColor_0_1px,transparent_1px_3px,currentColor_3px_5px,transparent_5px_6px)]"
        />
      </div>
    </div>
  )
}

/** The cassette itself, with the title on its label in handwriting. */
function Cassette({ project }: { project: Project }) {
  return (
    <div className="relative aspect-[0.58] w-full rounded-[10px] bg-[linear-gradient(160deg,#2b2a2d,#151417)] p-[8%] shadow-[0_18px_40px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.1)]">
      <div className="grid h-full grid-rows-[1fr_auto_1fr] gap-[6%]">
        {[0, 1].map((reel) => (
          <div
            key={reel}
            className={cn(
              "grid place-items-center rounded-md bg-[#0b0b0c] shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)]",
              reel === 1 && "row-start-3",
            )}
          >
            <span className="grid aspect-square w-[62%] place-items-center rounded-full bg-[radial-gradient(circle,#d8d2c4_0_16%,#3a332c_17%_60%,#1c1814_61%)]">
              <span className="aspect-square w-[22%] rounded-full bg-[#0b0b0c]" />
            </span>
          </div>
        ))}
        <div className="row-start-2 rounded-sm bg-[#f3eee2] px-[8%] py-[10%] text-[#26211c] shadow-inner">
          <p className={cn("text-center text-[clamp(16px,1.9vw,26px)] leading-none", HAND)}>{project.title}</p>
          <span className="mt-1 block h-px bg-[#26211c]/20" />
          <span className="mt-1 block h-px bg-[#26211c]/20" />
        </div>
      </div>
    </div>
  )
}

/**
 * The tape out of the TV: its sleeve, the cassette, and a sticker on the
 * cassette that plays the project's site. The other tapes wait either side.
 */
export function TapeShelf({
  index,
  stills,
  onIndex,
  onPlay,
  onClose,
}: {
  index: number
  stills: Record<string, string>
  onIndex: (index: number) => void
  /** Plays the site; the cassette element is what flies into the deck. */
  onPlay: (index: number, cassette: HTMLElement | null) => void
  onClose: () => void
}) {
  const project = projects[index]
  const prev = (index - 1 + projects.length) % projects.length
  const next = (index + 1) % projects.length
  const sticker = React.useRef<HTMLButtonElement>(null)
  const cassette = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    sticker.current?.focus({ preventScroll: true })
  }, [index])
  const nav = cn(
    "rounded px-3 py-2 text-[#f3ead8] hover:text-white focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none",
    HUD,
  )
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Tape: ${project.title}`}
      className="absolute inset-0 z-40 flex flex-col bg-black/55"
      onClick={onClose}
    >
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 pt-16">
        {/* The neighbours, to either side. */}
        {[prev, next].map((i, side) => (
          <button
            key={`${side}-${projects[i].id}`}
            type="button"
            tabIndex={-1}
            aria-hidden
            onClick={(event) => {
              event.stopPropagation()
              onIndex(i)
            }}
            className={cn(
              "absolute top-1/2 hidden w-[clamp(180px,20vw,280px)] -translate-y-1/2 opacity-45 transition-opacity hover:opacity-80 lg:block",
              side === 0 ? "-left-[6vw] -rotate-[5deg]" : "-right-[6vw] rotate-[5deg]",
            )}
          >
            <Sleeve project={projects[i]} still={stills[projects[i].id]} />
          </button>
        ))}
        <div
          key={project.id}
          onClick={(event) => event.stopPropagation()}
          className="relative flex items-center motion-safe:animate-[rr-slide_0.45s_cubic-bezier(0.2,0.9,0.3,1)]"
        >
          <div className="relative z-10 w-[clamp(200px,min(26vw,38dvh),340px)] -rotate-2">
            <Sleeve project={project} still={stills[project.id]} />
          </div>
          <div ref={cassette} className="relative -ml-[6%] w-[clamp(120px,min(15vw,22dvh),200px)] rotate-1">
            <Cassette project={project} />
            <button
              ref={sticker}
              type="button"
              onClick={() => onPlay(index, cassette.current)}
              className={cn(
                "absolute -top-3 -right-10 z-20 flex rotate-[-6deg] items-center gap-1.5 bg-[#ffe58a] py-1.5 pr-3 pl-2 text-xl whitespace-nowrap text-[#1a1408] shadow-[0_6px_14px_rgba(0,0,0,0.45)] hover:bg-[#fff0b0] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black focus-visible:outline-none motion-safe:animate-[rr-wobble_2.4s_ease-in-out_infinite] sm:-right-14 sm:text-2xl",
                HAND,
              )}
            >
              <span aria-hidden className="h-6 w-1.5 shrink-0" style={{ background: project.palette[2] }} />
              Play the site <span aria-hidden>↗</span>
            </button>
          </div>
        </div>
      </div>
      <nav
        aria-label="Tapes"
        className="flex items-center justify-center gap-2 pt-3 pb-14 sm:gap-8 sm:pb-6"
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className={nav} onClick={() => onIndex(prev)}>
          <span aria-hidden>←</span> Prev
        </button>
        <button type="button" className={nav} onClick={onClose}>
          Put it back <span aria-hidden>✕</span>
        </button>
        <button type="button" className={nav} onClick={() => onIndex(next)}>
          Next <span aria-hidden>→</span>
        </button>
      </nav>
    </div>
  )
}

/** The deck's buttons while a site plays on the TV. */
export function PlayerBar({
  project,
  mode,
  onWind,
  onPause,
  onEject,
  pauseRef,
}: {
  project: Project
  mode: TapeMode
  onWind: (direction: -1 | 1) => void
  onPause: () => void
  onEject: () => void
  /** The pause key, which takes focus when a tape starts. */
  pauseRef: React.Ref<HTMLButtonElement>
}) {
  const key = cn(
    "rounded px-2.5 py-2 text-[#f3ead8] hover:text-white focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none disabled:opacity-40 sm:px-3",
    HUD,
  )
  const announce =
    mode === "play"
      ? `Playing ${project.title}`
      : mode === "pause"
        ? "Paused"
        : mode === "rew"
          ? "Rewinding"
          : mode === "ff"
            ? "Fast-forwarding"
            : mode === "eject"
              ? "Ejecting"
              : `Loading ${project.title}`
  return (
    <nav aria-label="Video recorder" className="pointer-events-auto flex items-center justify-center gap-1 sm:gap-4">
      <p role="status" className="sr-only">
        {announce}
      </p>
      <button type="button" className={key} onClick={() => onWind(-1)} aria-label="Rewind">
        <span aria-hidden>◀◀ Rew</span>
      </button>
      <button ref={pauseRef} type="button" className={key} onClick={onPause} aria-label={mode === "pause" ? "Play" : "Pause"}>
        <span aria-hidden>{mode === "pause" ? "▶ Play" : "❚❚ Pause"}</span>
      </button>
      <button type="button" className={key} onClick={() => onWind(1)} aria-label="Fast-forward">
        <span aria-hidden>FF ▶▶</span>
      </button>
      <button type="button" className={key} disabled={mode === "eject"} onClick={onEject} aria-label="Eject the tape">
        <span aria-hidden>Eject ⏏</span>
      </button>
    </nav>
  )
}
