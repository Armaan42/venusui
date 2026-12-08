"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import { contacts } from "./rewind-room-data"
import { HUD } from "./rewind-room-paper"
import type { RoomSound } from "./rewind-room-sound"

type Phase = "buzz" | "incoming" | "ready"

/**
 * Contacts, on a pager. It buzzes, says there are messages, then shows them
 * one at a time. The arrows step through them, the red key copies the one
 * on screen, and the screen itself opens it.
 */
export function Pager({ onClose, sound }: { onClose: () => void; sound: RoomSound }) {
  const dialog = React.useRef<HTMLDivElement>(null)
  const reduce = React.useSyncExternalStore(
    () => () => {},
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  )
  const [phase, setPhase] = React.useState<Phase>("buzz")
  const [index, setIndex] = React.useState(0)
  const [copied, setCopied] = React.useState(false)
  const copyTimer = React.useRef(0)

  React.useEffect(() => {
    dialog.current?.focus({ preventScroll: true })
    sound.buzz()
    const timers = [
      window.setTimeout(() => setPhase("incoming"), reduce ? 0 : 700),
      window.setTimeout(() => setPhase("ready"), reduce ? 0 : 2000),
    ]
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
      window.clearTimeout(copyTimer.current)
    }
  }, [sound, reduce])

  const contact = contacts[index]
  const step = (by: number) => {
    sound.beep()
    setPhase("ready")
    setCopied(false)
    setIndex((i) => (i + by + contacts.length) % contacts.length)
  }
  const copy = () => {
    sound.beep()
    navigator.clipboard?.writeText(contact.value).then(
      () => {
        setCopied(true)
        window.clearTimeout(copyTimer.current)
        copyTimer.current = window.setTimeout(() => setCopied(false), 1800)
      },
      () => {},
    )
  }

  const key =
    "grid place-items-center bg-[linear-gradient(#2f2e2b,#1a1918)] text-[#d8d5cd] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_2px_0_#000] hover:bg-[linear-gradient(#3a3935,#22211f)] active:translate-y-px focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none"

  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-black/45 p-4" onClick={onClose}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label="Contacts"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="flex flex-col items-center outline-none"
      >
        <div
          className={cn(
            "relative w-[min(520px,92vw)] rounded-[44px] bg-[linear-gradient(160deg,#4a4844,#22211f_55%,#161514)] p-[5%] shadow-[0_30px_70px_rgba(0,0,0,0.7),inset_0_2px_0_rgba(255,255,255,0.12)]",
            phase === "buzz" && "motion-safe:animate-[rr-buzz_0.12s_linear_5]",
          )}
        >
          <div className="grid grid-cols-[1fr_auto] gap-2 rounded-[26px] bg-[#0f0f0e] p-3 shadow-[inset_0_2px_6px_rgba(0,0,0,0.8)]">
            {/* The screen: a link to whatever's on it. */}
            <a
              href={contact.href}
              target={contact.href.startsWith("mailto:") ? undefined : "_blank"}
              rel="noreferrer"
              className="col-start-1 row-start-1 block min-w-0 rounded-lg bg-[linear-gradient(#a9b884,#8d9c69)] px-4 py-3 font-mono text-[#16200d] shadow-[inset_0_2px_8px_rgba(0,0,0,0.45)] focus-visible:ring-2 focus-visible:ring-[#ffcf8a] focus-visible:outline-none"
            >
              <span aria-live="polite" className="block">
                {phase === "ready" ? (
                  <>
                    <span className="flex justify-between text-xs font-bold tracking-widest uppercase">
                      <span>● {copied ? "Copied ✓" : contact.label}</span>
                      <span>
                        {index + 1}/{contacts.length}
                      </span>
                    </span>
                    <span className="mt-1 block truncate text-lg font-bold sm:text-xl">{contact.value}</span>
                  </>
                ) : (
                  <>
                    <span className="block text-xs font-bold tracking-widest">INCOMING</span>
                    <span className="mt-1 block text-lg font-bold sm:text-xl">
                      {phase === "incoming" ? `${contacts.length} NEW MESSAGES` : "…"}
                    </span>
                  </>
                )}
              </span>
            </a>
            <div className="col-start-2 row-span-2 row-start-1 grid grid-rows-2 overflow-hidden rounded-r-[18px] rounded-l-md">
              <button
                type="button"
                className={cn(key, "w-14 border-b border-black")}
                aria-label="Previous message"
                onClick={() => step(-1)}
              >
                ▲
              </button>
              <button type="button" className={cn(key, "w-14")} aria-label="Next message" onClick={() => step(1)}>
                ▼
              </button>
            </div>
            <div className="col-start-1 row-start-2 grid grid-cols-3 overflow-hidden rounded-b-[18px] rounded-t-md">
              <button
                type="button"
                className={cn(key, "h-12 border-r border-black")}
                aria-label="Previous message"
                onClick={() => step(-1)}
              >
                ◀
              </button>
              <button type="button" className={cn(key, "h-12 border-r border-black")} aria-label="Next message" onClick={() => step(1)}>
                ▶
              </button>
              <button type="button" className={cn(key, "h-12")} aria-label={`Copy ${contact.label.toLowerCase()}`} onClick={copy}>
                <span aria-hidden className="size-3 rounded-full bg-[#e0352b] shadow-[0_0_6px_#e0352b]" />
              </button>
            </div>
          </div>
          <div className="mt-[4%] flex justify-end">
            <span
              aria-hidden
              className="grid h-10 w-20 place-items-center rounded-full bg-[#111] shadow-[inset_0_2px_4px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.08)]"
            >
              <span className="h-2 w-9 rounded-full bg-[#9cff6a] shadow-[0_0_10px_#9cff6a] motion-safe:animate-pulse" />
            </span>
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
          Put away <span aria-hidden>✕</span>
        </button>
      </div>
    </div>
  )
}
