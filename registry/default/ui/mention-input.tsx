"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface MentionUser {
  id: string
  name: string
  /** A second line in the list, e.g. a role or @handle. It's searched too. */
  description?: string
  /** Photo URL. Without one, initials are shown. */
  avatar?: string
}

interface MentionInputProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  users: MentionUser[]
  /** Visible label above the box. */
  label: string
  value?: string
  defaultValue?: string
  /** Called with the text and the people mentioned in it. */
  onValueChange?: (text: string, mentioned: MentionUser[]) => void
  placeholder?: string
  rows?: number
  /** How many suggestions to show at once. */
  limit?: number
}

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** Splits text into plain parts and @mentions of known people. Longer names win, so "@Ana Lima" beats "@Ana". */
function split(text: string, users: MentionUser[]) {
  const names = [...users].sort((a, b) => b.name.length - a.name.length).map((u) => escape(u.name))
  if (names.length === 0) return [{ text, user: null as MentionUser | null }]
  const pattern = new RegExp(`@(${names.join("|")})(?![\\p{L}\\p{N}])`, "gu")
  const parts: { text: string; user: MentionUser | null }[] = []
  let last = 0
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index), user: null })
    parts.push({ text: match[0], user: users.find((u) => u.name === match[1]) ?? null })
    last = match.index + match[0].length
  }
  if (last < text.length) parts.push({ text: text.slice(last), user: null })
  return parts
}

/** The @word being typed just before the caret, if any. */
function queryAt(text: string, caret: number) {
  const before = text.slice(0, caret)
  const match = before.match(/(?:^|\s)@([\p{L}\p{N}._-]{0,30})$/u)
  return match ? { start: caret - match[1].length - 1, query: match[1] } : null
}

/** Where the caret is inside a textarea, measured with a hidden copy of it. */
function caretPoint(area: HTMLTextAreaElement, caret: number) {
  const mirror = document.createElement("div")
  const style = getComputedStyle(area)
  for (const prop of [
    "fontFamily",
    "fontSize",
    "fontWeight",
    "lineHeight",
    "letterSpacing",
    "paddingTop",
    "paddingRight",
    "paddingBottom",
    "paddingLeft",
    "borderTopWidth",
    "borderLeftWidth",
    "borderRightWidth",
    "boxSizing",
    "width",
    "tabSize",
  ] as const)
    mirror.style[prop] = style[prop]
  Object.assign(mirror.style, {
    position: "absolute",
    visibility: "hidden",
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
    top: "0",
    left: "0",
  })
  mirror.textContent = area.value.slice(0, caret)
  const marker = document.createElement("span")
  marker.textContent = "​"
  mirror.append(marker)
  document.body.append(mirror)
  const point = { x: marker.offsetLeft, y: marker.offsetTop - area.scrollTop + parseFloat(style.lineHeight || "20") }
  mirror.remove()
  return point
}

function Initials({ user }: { user: MentionUser }) {
  return user.avatar ? (
    <img src={user.avatar} alt="" className="size-7 shrink-0 rounded-full object-cover" />
  ) : (
    <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold">
      {user.name
        .split(/\s+/)
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()}
    </span>
  )
}

/**
 * A text box where typing @ suggests people to tag. Pick one with the arrow
 * keys and Enter (or Tab), or with a click, and the name is highlighted in
 * the text. It's a real textarea, so typing, selecting and pasting all work
 * as usual.
 */
function MentionInput({
  users,
  label,
  value: valueProp,
  defaultValue = "",
  onValueChange,
  placeholder,
  rows = 3,
  limit = 6,
  className,
  ...props
}: MentionInputProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue)
  const value = valueProp ?? uncontrolled
  const [trigger, setTrigger] = React.useState<{ start: number; query: string } | null>(null)
  const [point, setPoint] = React.useState({ x: 0, y: 0 })
  const [active, setActive] = React.useState(0)
  const [dismissedAt, setDismissedAt] = React.useState<number | null>(null)
  const areaRef = React.useRef<HTMLTextAreaElement>(null)
  const backdropRef = React.useRef<HTMLDivElement>(null)
  const caretAfter = React.useRef<number | null>(null)
  const id = React.useId()

  const matches = React.useMemo(() => {
    if (!trigger) return []
    const q = fold(trigger.query)
    return users
      .map((user) => {
        const name = fold(user.name)
        const rank = name.startsWith(q)
          ? 3
          : name.split(/\s+/).some((w) => w.startsWith(q))
            ? 2
            : name.includes(q) || fold(user.description ?? "").includes(q)
              ? 1
              : 0
        return { user, rank }
      })
      .filter((m) => m.rank > 0)
      .sort((a, b) => b.rank - a.rank || a.user.name.localeCompare(b.user.name))
      .slice(0, limit)
      .map((m) => m.user)
  }, [trigger, users, limit])
  const open = !!trigger && trigger.start !== dismissedAt
  const current = matches[Math.min(active, matches.length - 1)]

  // Put the caret after an inserted mention once React has updated the text.
  React.useLayoutEffect(() => {
    const area = areaRef.current
    if (area && caretAfter.current !== null) {
      area.setSelectionRange(caretAfter.current, caretAfter.current)
      caretAfter.current = null
    }
  })

  const update = (text: string) => {
    setUncontrolled(text)
    const mentioned = [
      ...new Map(
        split(text, users)
          .filter((p) => p.user)
          .map((p) => [p.user!.id, p.user!]),
      ).values(),
    ]
    onValueChange?.(text, mentioned)
  }

  const look = (area: HTMLTextAreaElement) => {
    const found = area.selectionStart === area.selectionEnd ? queryAt(area.value, area.selectionStart) : null
    setTrigger(found)
    if (found) setPoint(caretPoint(area, found.start))
    if (!found) setDismissedAt(null)
  }

  const insert = (user: MentionUser) => {
    const area = areaRef.current
    if (!area || !trigger) return
    const end = area.selectionStart
    const text = `${value.slice(0, trigger.start)}@${user.name} ${value.slice(end)}`
    caretAfter.current = trigger.start + user.name.length + 2
    update(text)
    setTrigger(null)
    setActive(0)
  }

  const shared = "col-start-1 row-start-1 w-full rounded-lg border px-3 py-2.5 text-sm leading-6 break-words whitespace-pre-wrap"

  return (
    <div className={cn("relative w-full text-start", className)} {...props}>
      <label htmlFor={`${id}-input`} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <div className="relative grid">
        {/* The highlighted copy of the text sits behind the textarea, whose own text is see-through. */}
        <div
          ref={backdropRef}
          aria-hidden="true"
          className={cn(shared, "pointer-events-none overflow-hidden border-transparent text-foreground")}
          style={{ minHeight: `calc(${rows} * 1.5rem + 1.25rem + 2px)` }}
        >
          {split(value, users).map((part, i) =>
            part.user ? (
              <mark key={i} className="rounded bg-primary/12 text-primary">
                {part.text}
              </mark>
            ) : (
              <React.Fragment key={i}>{part.text}</React.Fragment>
            ),
          )}
          {"​"}
        </div>
        <textarea
          ref={areaRef}
          id={`${id}-input`}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open && matches.length > 0}
          aria-controls={`${id}-list`}
          aria-activedescendant={open && current ? `${id}-${current.id}` : undefined}
          rows={rows}
          value={value}
          placeholder={placeholder}
          spellCheck
          onChange={(event) => {
            update(event.target.value)
            look(event.target)
            setActive(0)
          }}
          onSelect={(event) => look(event.currentTarget)}
          onScroll={(event) => {
            if (backdropRef.current) backdropRef.current.scrollTop = event.currentTarget.scrollTop
          }}
          onBlur={() => window.setTimeout(() => setTrigger(null), 120)}
          onKeyDown={(event) => {
            if (open && event.key === "Escape") {
              event.preventDefault()
              event.stopPropagation()
              setDismissedAt(trigger!.start)
              return
            }
            if (!open || matches.length === 0) return
            const keys: Record<string, () => void> = {
              ArrowDown: () => setActive((a) => (a + 1) % matches.length),
              ArrowUp: () => setActive((a) => (a - 1 + matches.length) % matches.length),
              Enter: () => current && insert(current),
              Tab: () => current && insert(current),
            }
            if (event.key in keys && !event.nativeEvent.isComposing) {
              event.preventDefault()
              keys[event.key]()
            }
          }}
          className={cn(
            shared,
            "resize-none bg-transparent text-transparent caret-foreground shadow-xs outline-none selection:bg-primary/25 selection:text-transparent placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
          )}
        />
        {open ? (
          <div
            id={`${id}-list`}
            role="listbox"
            aria-label="People"
            className="absolute z-50 w-64 overflow-hidden rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg transition-[opacity,translate] duration-100 starting:translate-y-1 starting:opacity-0"
            style={{ left: `max(0px, min(${point.x}px, 100% - 16rem))`, top: point.y + 6 }}
          >
            {matches.length === 0 ? (
              <p className="px-2.5 py-2 text-sm text-muted-foreground">No one called “{trigger!.query}”</p>
            ) : (
              matches.map((user, i) => (
                <div
                  key={user.id}
                  id={`${id}-${user.id}`}
                  role="option"
                  aria-selected={i === active}
                  onPointerMove={() => setActive(i)}
                  onPointerDown={(event) => {
                    // Keep focus in the textarea.
                    event.preventDefault()
                    insert(user)
                  }}
                  className={cn("flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5", i === active && "bg-muted")}
                >
                  <Initials user={user} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{user.name}</span>
                    {user.description ? <span className="block truncate text-xs text-foreground/70">{user.description}</span> : null}
                  </span>
                </div>
              ))
            )}
          </div>
        ) : null}
      </div>
      <p className="sr-only" aria-live="polite">
        {open ? (matches.length ? `${matches.length} ${matches.length === 1 ? "person" : "people"} found` : "No one found") : ""}
      </p>
    </div>
  )
}

export { MentionInput }
export type { MentionInputProps }
