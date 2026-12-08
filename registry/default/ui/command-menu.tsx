"use client"

import * as React from "react"
import { CornerDownLeft, Search } from "lucide-react"

import { cn } from "@/lib/utils"

export interface CommandItem {
  id: string
  label: string
  /** Extra words that find this item, e.g. "settings" for "Preferences". */
  keywords?: string[]
  icon?: React.ComponentType<{ className?: string }>
  /** Keys shown on the right, e.g. ["⌘", "N"]. Display only. */
  shortcut?: string[]
  /** Opened when chosen, unless onSelect is given. */
  href?: string
  onSelect?: () => void
  disabled?: boolean
}

export interface CommandGroup {
  heading: string
  items: CommandItem[]
}

interface CommandMenuProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  groups: CommandGroup[]
  /** Called with whichever item is chosen, after its own onSelect. */
  onSelect?: (item: CommandItem) => void
  placeholder?: string
  emptyText?: string
  /** Toggle the menu with ⌘K / Ctrl+K anywhere on the page. */
  hotkey?: boolean
  /** Names the dialog for screen readers. */
  label?: string
  className?: string
}

/** Lowercase and strip accents, so "creme" finds "Crème". */
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()

/** 0 when it doesn't match. Higher is better: label starts with it, then a word starts with it, then anywhere. */
function score(item: CommandItem, words: string[]) {
  if (words.length === 0) return 1
  const label = fold(item.label)
  const extra = fold((item.keywords ?? []).join(" "))
  let total = 0
  for (const word of words) {
    if (label.startsWith(word)) total += 4
    else if (label.split(/\s+/).some((part) => part.startsWith(word))) total += 3
    else if (label.includes(word)) total += 2
    else if (extra.includes(word)) total += 1
    else return 0
  }
  return total
}

function Highlight({ text, words }: { text: string; words: string[] }) {
  const word = words.find((w) => fold(text).includes(w))
  if (!word) return <>{text}</>
  const at = fold(text).indexOf(word)
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded-sm bg-transparent font-semibold text-foreground">{text.slice(at, at + word.length)}</mark>
      {text.slice(at + word.length)}
    </>
  )
}

/**
 * A command palette: press ⌘K (Ctrl+K on Windows), type, and pick an action
 * or a page with the arrow keys and Enter. Results are ranked, matching
 * letters are highlighted, and groups with no matches disappear.
 */
function CommandMenu({
  open,
  onOpenChange,
  groups,
  onSelect,
  placeholder = "Type a command or search…",
  emptyText = "No results",
  hotkey = true,
  label = "Command menu",
  className,
}: CommandMenuProps) {
  const dialogRef = React.useRef<HTMLDialogElement>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const listRef = React.useRef<HTMLDivElement>(null)
  const [query, setQuery] = React.useState("")
  const [activeId, setActiveId] = React.useState<string | null>(null)
  const id = React.useId()

  const words = React.useMemo(() => fold(query).trim().split(/\s+/).filter(Boolean), [query])
  const results = React.useMemo(
    () =>
      groups
        .map((group) => ({
          heading: group.heading,
          items: group.items
            .map((item, index) => ({ item, index, score: score(item, words) }))
            .filter((r) => r.score > 0)
            .sort((a, b) => b.score - a.score || a.index - b.index)
            .map((r) => r.item),
        }))
        .filter((group) => group.items.length > 0),
    [groups, words],
  )
  const flat = results.flatMap((group) => group.items).filter((item) => !item.disabled)
  const active = flat.find((item) => item.id === activeId) ?? flat[0] ?? null
  const optionId = (item: CommandItem) => `${id}-${item.id}`
  const activeOption = active ? optionId(active) : null

  // Open and close the native dialog, starting fresh each time.
  React.useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      inputRef.current?.focus()
    } else if (!open && dialog.open) dialog.close()
  }, [open])

  // ⌘K / Ctrl+K toggles it from anywhere.
  React.useEffect(() => {
    if (!hotkey) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey) && !event.altKey) {
        event.preventDefault()
        onOpenChange(!open)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [hotkey, open, onOpenChange])

  // Keep the highlighted row in view.
  React.useEffect(() => {
    if (activeOption) document.getElementById(activeOption)?.scrollIntoView({ block: "nearest" })
  }, [activeOption])

  const choose = (item: CommandItem) => {
    if (item.disabled) return
    onOpenChange(false)
    item.onSelect?.()
    onSelect?.(item)
    if (!item.onSelect && !onSelect && item.href) window.location.assign(item.href)
  }

  const move = (by: number | "first" | "last") => {
    if (flat.length === 0) return
    const at = active ? flat.indexOf(active) : -1
    const next = by === "first" ? 0 : by === "last" ? flat.length - 1 : (at + by + flat.length) % flat.length
    setActiveId(flat[next].id)
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      onClose={() => {
        setQuery("")
        setActiveId(null)
        if (open) onOpenChange(false)
      }}
      onClick={(event) => event.target === event.currentTarget && onOpenChange(false)}
      className={cn(
        "top-[12vh] mx-auto mt-0 w-[min(36rem,calc(100vw-1.5rem))] max-w-none overflow-clip rounded-xl border bg-popover p-0 text-start text-popover-foreground shadow-2xl backdrop:bg-black/40 open:transition-[opacity,scale] open:duration-150 open:starting:scale-[.97] open:starting:opacity-0 motion-reduce:transition-none",
        className,
      )}
    >
      <div className="flex items-center gap-2 border-b px-3">
        <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <input
          ref={inputRef}
          role="combobox"
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-activedescendant={activeOption ?? undefined}
          aria-autocomplete="list"
          aria-label={label}
          value={query}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => {
            setQuery(event.target.value)
            setActiveId(null)
          }}
          onKeyDown={(event) => {
            // Home and End stay with the text; Page Up and Page Down jump to the ends of the list.
            const keys: Record<string, () => void> = {
              ArrowDown: () => move(1),
              ArrowUp: () => move(-1),
              PageUp: () => move("first"),
              PageDown: () => move("last"),
              Enter: () => active && choose(active),
            }
            if (event.key in keys && !event.nativeEvent.isComposing) {
              event.preventDefault()
              keys[event.key]()
            }
          }}
          className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        <kbd className="hidden shrink-0 rounded border bg-background px-1.5 font-mono text-[11px] text-muted-foreground sm:inline">Esc</kbd>
      </div>

      <div ref={listRef} id={`${id}-list`} role="listbox" aria-label="Results" className="max-h-[min(22rem,55vh)] overflow-y-auto p-1.5">
        {results.length === 0 ? (
          <p className="px-3 py-10 text-center text-sm text-muted-foreground">{emptyText}</p>
        ) : (
          results.map((group) => (
            <div key={group.heading} role="group" aria-labelledby={`${id}-${group.heading}`}>
              <p id={`${id}-${group.heading}`} className="px-2.5 pt-2.5 pb-1.5 text-xs font-medium text-muted-foreground">
                {group.heading}
              </p>
              {group.items.map((item) => {
                const selected = active?.id === item.id
                const Icon = item.icon
                return (
                  <div
                    key={item.id}
                    id={optionId(item)}
                    role="option"
                    aria-selected={selected}
                    aria-disabled={item.disabled || undefined}
                    onPointerMove={() => !item.disabled && !selected && setActiveId(item.id)}
                    onClick={() => choose(item)}
                    className={cn(
                      "flex h-10 cursor-pointer items-center gap-3 rounded-md px-2.5 text-sm",
                      selected && "bg-muted",
                      item.disabled && "cursor-not-allowed opacity-50",
                    )}
                  >
                    {Icon ? <Icon className="size-4 shrink-0 text-muted-foreground" /> : null}
                    <span className="min-w-0 flex-1 truncate">
                      <Highlight text={item.label} words={words} />
                    </span>
                    {item.shortcut ? (
                      <span className="flex gap-1">
                        {item.shortcut.map((key) => (
                          <kbd
                            key={key}
                            className="min-w-5 rounded border bg-background px-1 text-center font-mono text-[11px] text-muted-foreground"
                          >
                            {key}
                          </kbd>
                        ))}
                      </span>
                    ) : selected ? (
                      <CornerDownLeft aria-hidden="true" className="size-3.5 text-muted-foreground" />
                    ) : null}
                  </div>
                )
              })}
            </div>
          ))
        )}
      </div>

      <div className="flex items-center gap-4 border-t px-3 py-2 text-xs text-muted-foreground">
        <span>
          <kbd className="font-sans">↑</kbd> <kbd className="font-sans">↓</kbd> to move
        </span>
        <span>
          <kbd className="font-sans">↵</kbd> to choose
        </span>
        <span aria-live="polite" className="ml-auto">
          {flat.length} {flat.length === 1 ? "result" : "results"}
        </span>
      </div>
    </dialog>
  )
}

export { CommandMenu }
export type { CommandMenuProps }
