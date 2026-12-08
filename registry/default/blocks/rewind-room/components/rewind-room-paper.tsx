"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import { person, splitLetter, type Memory } from "./rewind-room-data"

export const HAND = "[font-family:var(--rr-hand)]"
export const HUD =
  "font-mono text-[11px] font-semibold uppercase tracking-[0.14em] [text-shadow:1px_0_rgba(255,70,70,0.45),-1px_0_rgba(70,200,255,0.45)]"

/** A loop drawn by hand: it wobbles, and the end overshoots the start. */
const LOOP = "M22 58 C18 30 60 9 104 10 C150 11 186 26 188 56 C190 86 152 108 100 108 C54 108 14 92 13 62 C12 40 36 22 70 15"

/**
 * The tag that follows the cursor around the room: a hand-drawn loop with
 * what you'd do to the thing under it. `at` says where it sits, in pixels
 * from the room's top-left corner; it's read every frame, so the tag can
 * follow the pointer without re-rendering.
 */
export function Badge({ text, at }: { text: string | null; at: React.RefObject<{ x: number; y: number }> }) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (!text) return
    let frame = 0
    const follow = () => {
      const el = ref.current
      if (el) el.style.transform = `translate(${Math.round(at.current.x + 16)}px, ${Math.round(at.current.y + 14)}px)`
      frame = requestAnimationFrame(follow)
    }
    follow()
    return () => cancelAnimationFrame(frame)
  }, [text, at])
  if (!text) return null
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute top-0 left-0 z-30">
      <div key={text} className="relative grid h-[84px] w-[148px] place-items-center motion-safe:animate-[rr-pop_0.25s_ease-out]">
        <svg viewBox="0 0 200 118" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <path
            d={LOOP}
            pathLength={1}
            fill="none"
            stroke="#fff6e4"
            strokeWidth={2.4}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="[stroke-dasharray:1] [filter:drop-shadow(0_1px_3px_rgba(0,0,0,0.8))] motion-safe:animate-[rr-draw_0.45s_ease-out_both]"
          />
        </svg>
        <span
          className={cn(
            "relative px-3 text-center text-[21px] leading-[1.05] whitespace-pre-line text-[#fff6e4] [text-shadow:0_1px_6px_rgba(0,0,0,0.95)]",
            HAND,
          )}
        >
          {text}
        </span>
      </div>
    </div>
  )
}

/** A letter in a note, circled in red pen once the note has opened. */
function Circled({ letter }: { letter: string }) {
  return (
    <span className="relative inline-block">
      <span className="font-semibold text-[#8f1d12]">{letter}</span>
      <svg
        aria-hidden
        viewBox="0 0 40 40"
        preserveAspectRatio="none"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[1.55em] w-[1.6em] -translate-x-1/2 -translate-y-1/2 overflow-visible"
      >
        <path
          d="M8 22 C6 10 18 4 26 6 C35 9 37 22 32 30 C27 37 12 37 7 29 C4 23 8 14 16 9"
          pathLength={1}
          fill="none"
          stroke="#c42a1b"
          strokeWidth={2}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="[stroke-dasharray:1] motion-safe:animate-[rr-draw_0.5s_ease-out_0.9s_both]"
        />
      </svg>
    </span>
  )
}

/** A note's text, with its letter circled. */
export function NoteText({ text, className }: { text: string; className?: string }) {
  const { before, letter, after } = splitLetter(text)
  return (
    <p className={className}>
      {before}
      {letter && <Circled letter={letter} />}
      {after}
    </p>
  )
}

/** Creases on paper that was crumpled and flattened out again. */
const PAPER: React.CSSProperties = {
  background: [
    "linear-gradient(112deg, rgba(255,255,255,0.42) 0 16%, rgba(90,60,20,0.09) 16% 16.6%, transparent 16.6%)",
    "linear-gradient(203deg, transparent 0 38%, rgba(90,60,20,0.08) 38% 38.5%, rgba(255,255,255,0.3) 38.5% 58%, transparent 58%)",
    "linear-gradient(32deg, transparent 0 54%, rgba(90,60,20,0.08) 54% 54.5%, rgba(255,255,255,0.22) 54.5% 79%, transparent 79%)",
    "linear-gradient(158deg, transparent 0 69%, rgba(90,60,20,0.08) 69% 69.6%, rgba(120,90,40,0.05) 69.6% 100%)",
    "linear-gradient(78deg, transparent 0 28%, rgba(90,60,20,0.06) 28% 28.5%, transparent 28.5%)",
    "radial-gradient(120% 90% at 30% 20%, #f7efdb, #e8dcbf)",
  ].join(", "),
  clipPath: "polygon(1% 2%, 28% 0.5%, 61% 1.6%, 99% 0, 100% 38%, 98.6% 71%, 100% 99%, 63% 100%, 31% 98.4%, 0 100%, 1.4% 58%)",
}

type NoteProps = {
  memory: Memory
  /** The object photographed on its own, for notes. */
  cutout?: string
  /** The picture in a polaroid. */
  photo?: string
  onClose: () => void
  /** The element whose picture flies to the corner when the note folds away. */
  pictureRef: React.RefObject<HTMLImageElement | null>
}

/**
 * A memory, opened: a crumpled note that unfolds with the object sitting on
 * its top edge, or a polaroid with tape across it. One letter in it is
 * circled. "Fold it back" closes it.
 */
export function MemoryNote({ memory, cutout, photo, onClose, pictureRef }: NoteProps) {
  const dialog = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    dialog.current?.focus({ preventScroll: true })
  }, [])
  const titleId = `rr-note-${memory.id}`
  return (
    <div className="absolute inset-0 z-40 grid place-items-center overflow-y-auto bg-black/45 p-4 py-16" onClick={onClose}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="relative flex flex-col items-center outline-none"
      >
        {memory.kind === "photo" ? (
          <div className="relative w-[min(340px,86vw)] -rotate-2 bg-[#fbfaf6] p-3 pb-5 shadow-[0_24px_60px_rgba(0,0,0,0.6)] motion-safe:animate-[rr-drop_0.6s_cubic-bezier(0.2,0.9,0.3,1.2)]">
            <span aria-hidden className="absolute -top-3 left-1/2 h-7 w-28 -translate-x-1/2 rotate-[3deg] bg-[#e9dcb8]/85 shadow-sm" />
            {photo ? (
              <img ref={pictureRef} src={photo} alt="" className="aspect-square w-full bg-[#1c1a18] object-cover" />
            ) : (
              <div className="aspect-square w-full bg-[#1c1a18]" />
            )}
            <h2 id={titleId} className={cn("mt-3 text-3xl leading-none text-[#2a2118]", HAND)}>
              {memory.title}
            </h2>
            <NoteText text={memory.text} className="mt-2 text-[14px] leading-relaxed text-[#3a3024]" />
            <p className={cn("mt-2 text-right text-xl text-[#2a2118]", HAND)}>— {person.signature}</p>
          </div>
        ) : (
          <div className="relative mt-24 w-[min(440px,88vw)]">
            {cutout && (
              <img
                ref={pictureRef}
                src={cutout}
                alt=""
                className="absolute -top-[118px] left-1/2 z-10 w-[190px] -translate-x-1/2 [filter:drop-shadow(0_10px_14px_rgba(0,0,0,0.45))] motion-safe:animate-[rr-rise_0.5s_ease-out_0.45s_both]"
              />
            )}
            <div
              className="-rotate-1 px-8 pt-16 pb-7 text-[#3a3024] motion-safe:animate-[rr-unfold_0.7s_cubic-bezier(0.25,0.9,0.3,1.1)] sm:px-10"
              style={PAPER}
            >
              <h2 id={titleId} className={cn("text-4xl leading-none text-[#2a2118]", HAND)}>
                {memory.title}
              </h2>
              <NoteText text={memory.text} className="mt-4 text-[15px] leading-relaxed" />
              <p className={cn("mt-6 text-2xl text-[#2a2118]", HAND)}>— {person.signature}</p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={onClose}
          className={cn(
            "mt-5 rounded px-3 py-2 text-[#f3ead8] hover:text-white focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none",
            HUD,
          )}
        >
          Fold it back <span aria-hidden>✕</span>
        </button>
      </div>
    </div>
  )
}

/** Saves the person as a contact card. */
function saveContact() {
  const [first, ...rest] = person.name.split(" ")
  const card = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${rest.join(" ")};${first};;;`,
    `FN:${person.name}`,
    `TITLE:${person.roles.join(", ")}`,
    `EMAIL;TYPE=INTERNET:${person.email}`,
    `URL:${person.website}`,
    "END:VCARD",
  ].join("\r\n")
  const url = URL.createObjectURL(new Blob([card], { type: "text/vcard" }))
  const link = document.createElement("a")
  link.href = url
  link.download = `${person.name.toLowerCase().replace(/\s+/g, "-")}.vcf`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** The prize for finding every letter: a gold card with the whole name on it. */
export function GoldenCard({ onClose }: { onClose: () => void }) {
  const dialog = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    dialog.current?.focus({ preventScroll: true })
  }, [])
  return (
    <div className="absolute inset-0 z-40 grid place-items-center overflow-y-auto bg-black/55 p-4" onClick={onClose}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="rr-golden-title"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="flex flex-col items-center outline-none"
      >
        <div className="relative w-[min(460px,90vw)] -rotate-1 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#f7e48c_0%,#d6a63a_38%,#f9e9a6_55%,#c08f2e_100%)] p-8 text-[#3a2508] shadow-[0_30px_80px_rgba(0,0,0,0.65)] motion-safe:animate-[rr-drop_0.7s_cubic-bezier(0.2,0.9,0.3,1.2)] sm:p-10">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/35 blur-md motion-safe:animate-[rr-shine_3.2s_ease-in-out_1s_infinite]"
          />
          <p className="font-mono text-xs font-bold tracking-[0.25em] uppercase">You know my name</p>
          <h2 id="rr-golden-title" className={cn("mt-4 text-6xl leading-[0.9] sm:text-7xl", HAND)}>
            {person.name}
          </h2>
          <p className="mt-4 text-sm font-medium">{person.roles.join(" · ")}. Lisbon, working with teams anywhere.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={saveContact}
              className="rounded-md bg-[#3a2508] px-4 py-2 text-sm font-semibold text-[#f9e9a6] hover:bg-[#2a1a05] focus-visible:ring-2 focus-visible:ring-[#3a2508] focus-visible:ring-offset-2 focus-visible:ring-offset-[#e3bb5a] focus-visible:outline-none"
            >
              Save contact
            </button>
            <a
              href={`mailto:${person.email}`}
              className="rounded-md border border-[#3a2508]/40 px-4 py-2 text-sm font-semibold hover:bg-[#3a2508]/10 focus-visible:ring-2 focus-visible:ring-[#3a2508] focus-visible:outline-none"
            >
              Write to me
            </a>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className={cn(
            "mt-5 rounded px-3 py-2 text-[#f3ead8] hover:text-white focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none",
            HUD,
          )}
        >
          Put it away <span aria-hidden>✕</span>
        </button>
      </div>
    </div>
  )
}
