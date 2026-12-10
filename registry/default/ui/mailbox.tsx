"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface MailboxMessage {
  id: string
  from: string
  subject: string
  /** Paragraphs separated by a blank line. */
  body: string
  date?: string
}

interface MailboxProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  messages: MailboxMessage[]
  /** Ids of letters already read. */
  defaultRead?: string[]
  /** Called the first time a letter is read. */
  onRead?: (id: string) => void
  /** Painted on the side of the box. Keep it short. */
  name?: string
  /** The door's clunk and the rustle of paper. */
  sound?: boolean
}

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)")
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

function useReducedMotion() {
  return React.useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  )
}

let audio: AudioContext | null = null
function noise(kind: "clunk" | "rustle") {
  const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextClass) return
  audio ??= new AudioContextClass()
  const ctx = audio
  const t = ctx.currentTime
  const length = kind === "clunk" ? 0.18 : 0.35
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = kind === "clunk" ? "lowpass" : "highpass"
  filter.frequency.setValueAtTime(kind === "clunk" ? 260 : 2600, t)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(kind === "clunk" ? 0.5 : 0.08, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  source.connect(filter).connect(gain).connect(ctx.destination)
  source.start(t)
}

const quiet =
  "inline-flex h-9 items-center rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"

/**
 * A roadside mailbox. The flag is up while there is unread post; open the
 * door, pull out a letter and it unfolds to be read.
 */
function Mailbox({ messages, defaultRead = [], onRead, name, sound = true, className, ...props }: MailboxProps) {
  const reduce = useReducedMotion()
  const [open, setOpen] = React.useState(false)
  const [reading, setReading] = React.useState<string | null>(null)
  const [read, setRead] = React.useState(() => new Set(defaultRead))
  const [status, setStatus] = React.useState("")
  const envelopes = React.useRef(new Map<string, HTMLButtonElement>())
  const heading = React.useRef<HTMLHeadingElement>(null)
  const openButton = React.useRef<HTMLButtonElement>(null)
  const unread = messages.filter((m) => !read.has(m.id)).length
  const letter = messages.find((m) => m.id === reading)
  const swing = reduce ? undefined : "transform 450ms cubic-bezier(0.3, 1.3, 0.5, 1)"

  React.useEffect(() => {
    if (letter) heading.current?.focus()
  }, [letter])

  const toggleDoor = () => {
    const next = !open
    if (sound) noise("clunk")
    setOpen(next)
    setReading(null)
    setStatus(next ? `The door is open. ${messages.length} ${messages.length === 1 ? "letter" : "letters"} inside.` : "The door is shut.")
  }

  const pull = (message: MailboxMessage) => {
    if (sound) noise("rustle")
    setReading(message.id)
    if (!read.has(message.id)) {
      const next = new Set(read)
      next.add(message.id)
      setRead(next)
      onRead?.(message.id)
      const left = messages.filter((m) => !next.has(m.id)).length
      if (left === 0) setStatus("All read. The flag is down.")
    }
  }

  const putBack = () => {
    const was = reading
    setReading(null)
    requestAnimationFrame(() => (was ? envelopes.current.get(was)?.focus() : openButton.current?.focus()))
  }

  return (
    <div data-slot="mailbox" className={cn("flex w-full flex-col items-center gap-6 sm:flex-row sm:items-center", className)} {...props}>
      <svg
        viewBox="-40 0 280 226"
        role="img"
        aria-label={`A roadside mailbox, door ${open ? "open" : "shut"}, flag ${unread ? "up" : "down"}`}
        className="block h-auto w-56 shrink-0 sm:w-64"
      >
        <ellipse cx={128} cy={222} rx={70} ry={4} fill="rgb(0 0 0 / 0.15)" />
        {/* Post and plank. */}
        <rect x={118} y={116} width={18} height={106} fill="#8a5a35" />
        <rect x={129} y={116} width={7} height={106} fill="#6e4627" />
        <rect x={70} y={112} width={120} height={8} fill="#6e4627" />

        {/* Body, seen from the side. */}
        <path d="M64 112 V64 Q64 48 80 48 H190 Q204 48 204 62 V112 Z" fill="#2f5d50" />
        <path d="M70 58 Q72 54 80 54 H188" stroke="#ffffff" strokeOpacity={0.18} strokeWidth={4} fill="none" strokeLinecap="round" />
        {[176, 186, 196].map((x) => (
          <line key={x} x1={x} y1={52} x2={x} y2={110} stroke="#244a40" strokeWidth={1.5} />
        ))}
        {name && (
          <text x={122} y={90} textAnchor="middle" fontSize={11} letterSpacing={1.5} fontFamily="Georgia, serif" fill="#f1ead8">
            {name.toUpperCase()}
          </text>
        )}

        {/* The opening, and post inside it. */}
        <path d="M48 112 V64 Q48 46 64 46 V112 Z" fill="#14211d" />
        {open &&
          messages
            .slice(0, 3)
            .map((m, i) => (
              <rect key={m.id} x={50 + i * 3} y={92 - i * 9} width={10} height={14} rx={1} fill={read.has(m.id) ? "#cfc6b0" : "#f8f3e6"} />
            ))}

        {/* Door, hinged at the bottom. */}
        <g style={{ transformOrigin: "48px 112px", transform: open ? "rotate(-96deg)" : "rotate(0deg)", transition: swing }}>
          <path d="M48 112 V64 Q48 46 66 46 L66 112 Z" fill="#3b7363" stroke="#244a40" strokeWidth={1.5} />
          <rect x={52} y={56} width={5} height={10} rx={2.5} fill="#c9a24a" />
        </g>

        {/* Flag: up while there is unread post. */}
        <g style={{ transformOrigin: "180px 98px", transform: unread ? "rotate(0deg)" : "rotate(90deg)", transition: swing }}>
          <rect x={177} y={56} width={5} height={44} rx={1.5} fill="#b62a2a" />
          <rect x={182} y={56} width={22} height={14} rx={1.5} fill="#d63a33" />
        </g>
        <circle cx={180} cy={98} r={3} fill="#c9a24a" />
      </svg>

      <div className="flex w-full min-w-0 flex-col gap-3">
        {letter ? (
          <article
            className="rounded-md border border-[#e4dccb] bg-[#fbf8f1] p-5 text-neutral-900 shadow-sm motion-safe:animate-[mailbox-unfold_420ms_ease-out] motion-safe:[transform-origin:top]"
            aria-labelledby={`${letter.id}-subject`}
          >
            <p className="text-sm text-neutral-600">
              From {letter.from}
              {letter.date && <> · {letter.date}</>}
            </p>
            <h3 ref={heading} tabIndex={-1} id={`${letter.id}-subject`} className="mt-1 text-lg font-semibold text-balance outline-none">
              {letter.subject}
            </h3>
            <div className="mt-3 space-y-3 font-serif text-[15px] leading-relaxed">
              {letter.body.split(/\n\s*\n/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <button
              type="button"
              onClick={putBack}
              className="mt-4 inline-flex h-9 items-center rounded-md border border-neutral-300 bg-white px-3 text-sm font-medium text-neutral-900 outline-none hover:bg-neutral-100 focus-visible:ring-3 focus-visible:ring-neutral-400/60"
            >
              Put it back
            </button>
          </article>
        ) : open ? (
          <>
            <ul className="flex flex-col gap-2">
              {messages.map((m) => {
                const isNew = !read.has(m.id)
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      ref={(node) => {
                        if (node) envelopes.current.set(m.id, node)
                        else envelopes.current.delete(m.id)
                      }}
                      onClick={() => pull(m)}
                      className="flex w-full items-center gap-3 rounded-md border border-[#e4dccb] bg-[#f8f3e6] px-3 py-2.5 text-left text-neutral-900 outline-none hover:bg-[#f1ead8] focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <svg viewBox="0 0 28 20" aria-hidden="true" className="h-5 w-7 shrink-0">
                        <rect x={1} y={1} width={26} height={18} rx={1.5} fill="#fffdf7" stroke="#bfb397" />
                        <path d="M1.5 2 L14 11 L26.5 2" fill="none" stroke="#bfb397" />
                      </svg>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block truncate text-sm", isNew ? "font-semibold" : "text-neutral-700")}>{m.subject}</span>
                        <span className="block truncate text-xs text-neutral-600">From {m.from}</span>
                      </span>
                      {isNew && (
                        <span className="size-2 shrink-0 rounded-full bg-[#d63a33]">
                          <span className="sr-only">Unread</span>
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
            <div>
              <button ref={openButton} type="button" onClick={toggleDoor} className={quiet}>
                Shut the door
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {unread
                ? `${unread} new ${unread === 1 ? "letter" : "letters"}`
                : messages.length
                  ? "Nothing new. Everything has been read."
                  : "No post today."}
            </p>
            <div>
              <button ref={openButton} type="button" onClick={toggleDoor} className={quiet}>
                Open the mailbox
              </button>
            </div>
          </>
        )}
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}

export { Mailbox }
export type { MailboxProps, MailboxMessage }
