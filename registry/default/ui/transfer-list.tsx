"use client"

import * as React from "react"
import { Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search } from "lucide-react"

import { cn } from "@/lib/utils"

interface TransferItem {
  id: string
  label: string
  /** Quiet second line, e.g. an email or a role. */
  description?: string
  /** Can't be selected or moved. */
  disabled?: boolean
}

interface TransferListProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  items: TransferItem[]
  /** Ids on the chosen side, when controlled. */
  value?: string[]
  /** Ids on the chosen side at first, when uncontrolled. */
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  /** Headings for the two lists. */
  titles?: [available: string, chosen: string]
  /** Most items allowed on the chosen side. */
  max?: number
  /** Show a search field above each list. */
  searchable?: boolean
}

type Which = "available" | "chosen"

/**
 * Two lists side by side: pick items on one side and move them across. Works
 * with the mouse, double-click, and the keyboard (Space to select, Enter to move).
 */
function TransferList({
  items,
  value,
  defaultValue = [],
  onValueChange,
  titles = ["Available", "Chosen"],
  max,
  searchable = true,
  className,
  ...props
}: TransferListProps) {
  const [own, setOwn] = React.useState(defaultValue)
  const chosen = value ?? own
  const [selected, setSelected] = React.useState<Record<Which, string[]>>({ available: [], chosen: [] })
  const [active, setActive] = React.useState<Record<Which, string | null>>({ available: null, chosen: null })
  const [anchor, setAnchor] = React.useState<Record<Which, string | null>>({ available: null, chosen: null })
  const [query, setQuery] = React.useState<Record<Which, string>>({ available: "", chosen: "" })
  const [status, setStatus] = React.useState("")
  const id = React.useId()

  const inChosen = new Set(chosen)
  const sideItems = (which: Which) => {
    const q = query[which].trim().toLowerCase()
    return items.filter(
      (item) =>
        (which === "chosen") === inChosen.has(item.id) &&
        (!q || item.label.toLowerCase().includes(q) || item.description?.toLowerCase().includes(q)),
    )
  }
  const lists: Record<Which, TransferItem[]> = { available: sideItems("available"), chosen: sideItems("chosen") }
  const room = max === undefined ? Infinity : Math.max(0, max - chosen.length)

  const commit = (next: string[]) => {
    if (value === undefined) setOwn(next)
    onValueChange?.(next)
  }

  const move = (from: Which, ids: string[]) => {
    const movable = ids.filter((i) => !items.find((item) => item.id === i)?.disabled)
    if (!movable.length) return
    const to: Which = from === "available" ? "chosen" : "available"
    let moving = movable
    let note = ""
    if (to === "chosen" && moving.length > room) {
      moving = moving.slice(0, room)
      note = ` You can choose up to ${max}.`
    }
    if (!moving.length) {
      setStatus(`You can choose up to ${max}.`)
      return
    }
    const set = new Set(moving)
    commit(
      to === "chosen"
        ? items.filter((item) => inChosen.has(item.id) || set.has(item.id)).map((i) => i.id)
        : chosen.filter((c) => !set.has(c)),
    )
    setSelected({ ...selected, [from]: selected[from].filter((s) => !set.has(s)) })
    setActive({ ...active, [from]: null })
    setStatus(`Moved ${moving.length} to ${to === "chosen" ? titles[1] : titles[0]}.${note}`)
  }

  const select = (which: Which, itemId: string, how: "toggle" | "range") => {
    const list = lists[which].filter((i) => !i.disabled).map((i) => i.id)
    let next: string[]
    if (how === "range" && anchor[which] && list.includes(anchor[which]!)) {
      const a = list.indexOf(anchor[which]!)
      const b = list.indexOf(itemId)
      next = Array.from(new Set([...selected[which], ...list.slice(Math.min(a, b), Math.max(a, b) + 1)]))
    } else {
      next = selected[which].includes(itemId) ? selected[which].filter((s) => s !== itemId) : [...selected[which], itemId]
      setAnchor({ ...anchor, [which]: itemId })
    }
    setSelected({ ...selected, [which]: next })
    setActive({ ...active, [which]: itemId })
  }

  const onKeyDown = (which: Which, event: React.KeyboardEvent) => {
    const list = lists[which]
    if (!list.length) return
    const at = Math.max(
      -1,
      list.findIndex((i) => i.id === active[which]),
    )
    const go = (i: number, extend: boolean) => {
      const item = list[Math.max(0, Math.min(list.length - 1, i))]
      setActive({ ...active, [which]: item.id })
      if (extend && !item.disabled && !selected[which].includes(item.id))
        setSelected({ ...selected, [which]: [...selected[which], item.id] })
    }
    if (event.key === "ArrowDown") go(at + 1, event.shiftKey)
    else if (event.key === "ArrowUp") go(at < 0 ? 0 : at - 1, event.shiftKey)
    else if (event.key === "Home") go(0, false)
    else if (event.key === "End") go(list.length - 1, false)
    else if (event.key === " ") {
      if (active[which]) {
        const item = list.find((i) => i.id === active[which])
        if (item && !item.disabled) select(which, item.id, "toggle")
      } else go(0, false)
    } else if (event.key === "Enter") move(which, selected[which])
    else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a")
      setSelected({ ...selected, [which]: list.filter((i) => !i.disabled).map((i) => i.id) })
    else return
    event.preventDefault()
  }

  const side = (which: Which, title: string) => {
    const list = lists[which]
    const total = which === "chosen" ? chosen.length : items.length - chosen.length
    const listId = `${id}-${which}`
    return (
      <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border bg-card">
        <div className="flex items-baseline justify-between gap-2 border-b px-3 py-2">
          <h3 id={`${listId}-title`} className="text-sm font-medium">
            {title}
          </h3>
          <span className="text-xs text-muted-foreground tabular-nums">
            {selected[which].length ? `${selected[which].length} selected · ` : ""}
            {total}
            {which === "chosen" && max !== undefined ? ` of ${max}` : ""}
          </span>
        </div>
        {searchable && (
          <div className="relative border-b">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="search"
              value={query[which]}
              onChange={(e) => setQuery({ ...query, [which]: e.target.value })}
              aria-label={`Search ${title.toLowerCase()}`}
              placeholder="Search"
              className="h-9 w-full bg-transparent pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:bg-muted/50"
            />
          </div>
        )}
        <div
          id={listId}
          role="listbox"
          tabIndex={0}
          aria-multiselectable="true"
          aria-labelledby={`${listId}-title`}
          aria-activedescendant={active[which] ? `${listId}-${active[which]}` : undefined}
          onKeyDown={(event) => onKeyDown(which, event)}
          onFocus={() => !active[which] && list[0] && setActive({ ...active, [which]: list[0].id })}
          className="h-64 overflow-y-auto p-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
        >
          {list.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              {query[which].trim() ? "Nothing matches." : "Nothing here yet."}
            </p>
          )}
          {list.map((item) => {
            const isSelected = selected[which].includes(item.id)
            return (
              <div
                key={item.id}
                id={`${listId}-${item.id}`}
                role="option"
                aria-selected={isSelected}
                aria-disabled={item.disabled || undefined}
                data-active={active[which] === item.id ? "" : undefined}
                onClick={(event) => !item.disabled && select(which, item.id, event.shiftKey ? "range" : "toggle")}
                onDoubleClick={() => move(which, [item.id])}
                className={cn(
                  "flex cursor-default items-center gap-2.5 rounded-md px-2 py-1.5 text-sm select-none data-[active]:bg-accent",
                  item.disabled && "opacity-50",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-4 shrink-0 items-center justify-center rounded-[4px] border",
                    isSelected && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {isSelected && <Check className="size-3" />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate">{item.label}</span>
                  {item.description && <span className="block truncate text-xs text-muted-foreground">{item.description}</span>}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  const button =
    "flex size-9 items-center justify-center rounded-md border bg-background outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4 [&_svg]:max-sm:rotate-90"
  const movableAll = (which: Which) => lists[which].filter((i) => !i.disabled).map((i) => i.id)

  return (
    <div data-slot="transfer-list" className={cn("grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center", className)} {...props}>
      {side("available", titles[0])}
      <div role="group" aria-label="Move items" className="flex justify-center gap-2 sm:flex-col">
        <button
          type="button"
          className={button}
          aria-label={`Move selected to ${titles[1]}`}
          disabled={!selected.available.length || room === 0}
          onClick={() => move("available", selected.available)}
        >
          <ChevronRight aria-hidden="true" />
        </button>
        <button
          type="button"
          className={button}
          aria-label={`Move all to ${titles[1]}`}
          disabled={!movableAll("available").length || room === 0}
          onClick={() => move("available", movableAll("available"))}
        >
          <ChevronsRight aria-hidden="true" />
        </button>
        <button
          type="button"
          className={button}
          aria-label={`Move selected to ${titles[0]}`}
          disabled={!selected.chosen.length}
          onClick={() => move("chosen", selected.chosen)}
        >
          <ChevronLeft aria-hidden="true" />
        </button>
        <button
          type="button"
          className={button}
          aria-label={`Move all to ${titles[0]}`}
          disabled={!movableAll("chosen").length}
          onClick={() => move("chosen", movableAll("chosen"))}
        >
          <ChevronsLeft aria-hidden="true" />
        </button>
      </div>
      {side("chosen", titles[1])}
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}

export { TransferList }
export type { TransferListProps, TransferItem }
