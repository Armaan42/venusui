"use client"

import * as React from "react"
import { SmilePlus } from "lucide-react"

import { cn } from "@/lib/utils"

interface Reaction {
  emoji: string
  /** Read out instead of the emoji, e.g. "Thumbs up". */
  label: string
  count: number
  /** Whether the current person has added this reaction. */
  reacted?: boolean
}

interface ReactionOption {
  emoji: string
  label: string
}

interface EmojiReactionsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "onChange"> {
  value?: Reaction[]
  defaultValue?: Reaction[]
  onValueChange?: (reactions: Reaction[]) => void
  /** Reactions offered by the add button. */
  options?: ReactionOption[]
}

const DEFAULT_OPTIONS: ReactionOption[] = [
  { emoji: "👍", label: "Thumbs up" },
  { emoji: "❤️", label: "Heart" },
  { emoji: "😂", label: "Laughing" },
  { emoji: "🎉", label: "Party popper" },
  { emoji: "😮", label: "Surprised" },
  { emoji: "🙏", label: "Thank you" },
  { emoji: "👀", label: "Eyes" },
  { emoji: "🚀", label: "Rocket" },
]

/**
 * A row of emoji reactions with counts. Click one to add or remove yours; the
 * add button opens a small picker. Counts roll up or down when they change.
 */
function EmojiReactions({ value, defaultValue = [], onValueChange, options = DEFAULT_OPTIONS, className, ...props }: EmojiReactionsProps) {
  const [inner, setInner] = React.useState(defaultValue)
  const reactions = value ?? inner
  const [open, setOpen] = React.useState(false)
  const [changed, setChanged] = React.useState<{ emoji: string; up: boolean; n: number } | null>(null)
  const [status, setStatus] = React.useState("")
  const trigger = React.useRef<HTMLButtonElement>(null)
  const picker = React.useRef<HTMLDivElement>(null)
  const pickerId = React.useId()

  const update = (next: Reaction[]) => {
    setInner(next)
    onValueChange?.(next)
  }

  const toggle = (emoji: string, label: string) => {
    const existing = reactions.find((r) => r.emoji === emoji)
    let next: Reaction[]
    let up: boolean
    if (!existing) {
      next = [...reactions, { emoji, label, count: 1, reacted: true }]
      up = true
    } else {
      up = !existing.reacted
      next = reactions
        .map((r) => (r.emoji === emoji ? { ...r, reacted: up, count: r.count + (up ? 1 : -1) } : r))
        .filter((r) => r.count > 0)
    }
    setChanged((prev) => ({ emoji, up, n: (prev?.n ?? 0) + 1 }))
    setStatus(up ? `You reacted with ${label}.` : `Removed your ${label} reaction.`)
    update(next)
  }

  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) trigger.current?.focus()
  }

  // Close the picker on a click outside it.
  React.useEffect(() => {
    if (!open) return
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (!picker.current?.contains(target) && !trigger.current?.contains(target)) setOpen(false)
    }
    document.addEventListener("pointerdown", onDown)
    return () => document.removeEventListener("pointerdown", onDown)
  }, [open])

  const onPickerKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button")]
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const moves: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }
    if (event.key === "Escape") {
      event.preventDefault()
      close(true)
    } else if (event.key in moves) {
      event.preventDefault()
      buttons[(index + moves[event.key] + buttons.length) % buttons.length]?.focus()
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault()
      buttons[event.key === "Home" ? 0 : buttons.length - 1]?.focus()
    } else if (event.key === "Tab") {
      setOpen(false)
    }
  }

  return (
    <div data-slot="emoji-reactions" className={cn("relative flex flex-wrap items-center gap-1.5", className)} {...props}>
      {reactions.map((r) => {
        const rolling = changed?.emoji === r.emoji
        return (
          <button
            key={r.emoji}
            type="button"
            aria-pressed={!!r.reacted}
            onClick={() => toggle(r.emoji, r.label)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none",
              r.reacted && "border-primary/50 bg-primary/10 hover:bg-primary/15",
            )}
          >
            <span aria-hidden="true" className="text-base leading-none">
              {r.emoji}
            </span>
            <span className="sr-only">{r.label}</span>
            <span className="relative inline-flex h-5 min-w-[1ch] overflow-hidden font-medium tabular-nums">
              <span
                key={rolling ? changed.n : "still"}
                className={cn(
                  "leading-5",
                  rolling &&
                    (changed.up
                      ? "motion-safe:animate-[reaction-roll-up_220ms_ease-out]"
                      : "motion-safe:animate-[reaction-roll-down_220ms_ease-out]"),
                )}
              >
                {r.count}
              </span>
            </span>
          </button>
        )
      })}
      <button
        ref={trigger}
        type="button"
        aria-label="Add reaction"
        aria-expanded={open}
        aria-controls={open ? pickerId : undefined}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault()
            setOpen(true)
          }
        }}
        className="inline-flex size-8 items-center justify-center rounded-full border border-dashed text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted aria-expanded:text-foreground"
      >
        <SmilePlus aria-hidden="true" className="size-4" />
      </button>
      {open && (
        <div
          ref={(el) => {
            picker.current = el
            // Move focus into the picker as it opens.
            if (el && !el.contains(document.activeElement)) el.querySelector("button")?.focus()
          }}
          id={pickerId}
          role="group"
          aria-label="Pick a reaction"
          onKeyDown={onPickerKeyDown}
          className="absolute top-full left-0 z-20 mt-2 grid grid-cols-4 gap-1 rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg motion-safe:animate-[reaction-pop_160ms_ease-out]"
        >
          {options.map((o) => {
            const mine = reactions.some((r) => r.emoji === o.emoji && r.reacted)
            return (
              <button
                key={o.emoji}
                type="button"
                aria-pressed={mine}
                onClick={() => {
                  toggle(o.emoji, o.label)
                  close(true)
                }}
                className="grid size-10 place-items-center rounded-lg text-xl outline-none transition-transform hover:scale-110 hover:bg-muted focus-visible:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-primary/10 motion-reduce:transition-none motion-reduce:hover:scale-100"
              >
                <span aria-hidden="true">{o.emoji}</span>
                <span className="sr-only">{o.label}</span>
              </button>
            )
          })}
        </div>
      )}
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}

export { EmojiReactions }
export type { EmojiReactionsProps, Reaction, ReactionOption }
