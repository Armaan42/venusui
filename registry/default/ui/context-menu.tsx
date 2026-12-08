"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { Check, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

export type ContextMenuEntry =
  | {
      type?: "item"
      label: string
      icon?: React.ComponentType<{ className?: string }>
      /** Keys shown on the right, e.g. ["⌘", "C"]. Display only. */
      shortcut?: string[]
      onSelect?: () => void
      disabled?: boolean
      /** Red, for things like Delete. */
      destructive?: boolean
      /** A sub-menu that opens to the side. */
      items?: ContextMenuEntry[]
    }
  | { type: "checkbox"; label: string; checked: boolean; onCheckedChange: (checked: boolean) => void; disabled?: boolean }
  | { type: "separator" }
  | { type: "label"; label: string }

interface ContextMenuProps {
  items: ContextMenuEntry[]
  /** The area that opens the menu. It's made focusable so the keyboard can open it too. */
  children: React.ReactElement<React.HTMLAttributes<HTMLElement>>
  /** Names the menu for screen readers. */
  label?: string
  onOpenChange?: (open: boolean) => void
}

type Point = { x: number; y: number }
const actionable = (e: ContextMenuEntry) =>
  (e.type === undefined || e.type === "item" || e.type === "checkbox") && !("disabled" in e && e.disabled)

/** Places a menu at a point, flipping it back on screen if it would spill off an edge. */
function place(point: Point, el: HTMLElement | null, gap = 4) {
  if (!el) return { left: point.x, top: point.y }
  const { width, height } = el.getBoundingClientRect()
  const left = point.x + width + gap > window.innerWidth ? Math.max(gap, point.x - width) : point.x
  const top = point.y + height + gap > window.innerHeight ? Math.max(gap, window.innerHeight - height - gap) : point.y
  return { left, top }
}

function Menu({
  entries,
  at,
  label,
  depth,
  autoFocus = true,
  onClose,
  onBack,
}: {
  entries: ContextMenuEntry[]
  at: Point
  label: string
  depth: number
  /** Sub-menus opened by hovering don't take focus until the pointer moves into them. */
  autoFocus?: boolean
  onClose: () => void
  onBack?: () => void
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [pos, setPos] = React.useState<{ left: number; top: number } | null>(null)
  const [active, setActive] = React.useState(-1)
  const [sub, setSub] = React.useState<{ index: number; at: Point; focus: boolean } | null>(null)
  const typed = React.useRef({ text: "", at: 0 })

  // Measure, then place on screen.
  React.useLayoutEffect(() => {
    setPos(place(at, ref.current))
  }, [at])

  // Focus only once it's placed and visible: a hidden element can't take focus.
  React.useLayoutEffect(() => {
    if (pos && autoFocus) ref.current?.focus({ preventScroll: true })
  }, [pos, autoFocus])

  React.useEffect(() => {
    if (active < 0) return
    ref.current?.querySelector<HTMLElement>(`:scope > [data-index="${active}"]`)?.focus({ preventScroll: true })
  }, [active])

  const indexes = entries.map((e, i) => (actionable(e) ? i : -1)).filter((i) => i >= 0)
  const step = (by: number) => {
    if (indexes.length === 0) return
    const at = indexes.indexOf(active)
    setActive(indexes[at < 0 ? (by > 0 ? 0 : indexes.length - 1) : (at + by + indexes.length) % indexes.length])
  }

  const openSub = (index: number, focus: boolean) => {
    const el = ref.current?.querySelector<HTMLElement>(`:scope > [data-index="${index}"]`)
    const box = el?.getBoundingClientRect()
    if (box) setSub({ index, at: { x: box.right - 4, y: box.top - 5 }, focus })
  }

  const run = (entry: ContextMenuEntry, index: number) => {
    if (!actionable(entry)) return
    if (entry.type === "checkbox") {
      entry.onCheckedChange(!entry.checked)
      return
    }
    if (entry.type === undefined || entry.type === "item") {
      if (entry.items) return openSub(index, true)
      onClose()
      entry.onSelect?.()
    }
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const entry = entries[active]
    const keys: Record<string, () => void> = {
      ArrowDown: () => step(1),
      ArrowUp: () => step(-1),
      Home: () => setActive(indexes[0] ?? -1),
      End: () => setActive(indexes[indexes.length - 1] ?? -1),
      Enter: () => entry && run(entry, active),
      " ": () => entry && run(entry, active),
      ArrowRight: () => entry && "items" in entry && entry.items && openSub(active, true),
      ArrowLeft: () => onBack?.(),
      Escape: () => (onBack ? onBack() : onClose()),
      Tab: () => onClose(),
    }
    if (event.key in keys) {
      if (event.key !== "Tab") event.preventDefault()
      event.stopPropagation()
      keys[event.key]()
      return
    }
    // Typing a letter jumps to the next item that starts with it.
    if (event.key.length === 1 && /\S/.test(event.key)) {
      const now = event.timeStamp
      const next = (now - typed.current.at < 600 ? typed.current.text : "") + event.key.toLowerCase()
      // Pressing the same letter again cycles through the items that start with it.
      typed.current = { text: /^(.)\1+$/.test(next) ? next[0] : next, at: now }
      const order = [...indexes.filter((i) => i > active), ...indexes.filter((i) => i <= active)]
      const hit = order.find((i) => {
        const e = entries[i]
        return "label" in e && e.label.toLowerCase().startsWith(typed.current.text)
      })
      if (hit !== undefined) setActive(hit)
    }
  }

  return (
    <>
      <div
        ref={ref}
        role="menu"
        aria-label={label}
        tabIndex={-1}
        data-context-menu
        onKeyDown={onKeyDown}
        onContextMenu={(event) => event.preventDefault()}
        style={{ left: pos?.left ?? at.x, top: pos?.top ?? at.y, visibility: pos ? "visible" : "hidden", zIndex: 60 + depth }}
        className="fixed min-w-52 rounded-lg border bg-popover p-1 text-start text-sm text-popover-foreground shadow-lg outline-none transition-[opacity,scale] duration-100 starting:scale-95 starting:opacity-0 motion-reduce:transition-none"
      >
        {entries.map((entry, i) => {
          if (entry.type === "separator") return <div key={i} role="separator" className="-mx-1 my-1 h-px bg-border" />
          if (entry.type === "label")
            return (
              <div key={i} role="presentation" className="px-2 pt-1.5 pb-1 text-xs font-medium text-muted-foreground">
                {entry.label}
              </div>
            )
          const isCheck = entry.type === "checkbox"
          const hasSub = !isCheck && !!entry.items
          const Icon = !isCheck ? entry.icon : undefined
          return (
            <div
              key={i}
              // Rows are found by their position in `items`, which counts labels and separators too.
              data-index={i}
              role={isCheck ? "menuitemcheckbox" : "menuitem"}
              aria-checked={isCheck ? entry.checked : undefined}
              aria-haspopup={hasSub ? "menu" : undefined}
              aria-expanded={hasSub ? sub?.index === i : undefined}
              aria-disabled={entry.disabled || undefined}
              tabIndex={-1}
              onPointerEnter={() => {
                if (!actionable(entry)) return
                setActive(i)
                if (hasSub) openSub(i, false)
                else setSub(null)
              }}
              onClick={() => run(entry, i)}
              className={cn(
                "flex h-8 cursor-default items-center gap-2.5 rounded-md px-2 outline-none select-none focus:bg-muted",
                entry.disabled && "opacity-50",
                !isCheck && entry.destructive && "text-red-600 focus:bg-red-500/10 dark:text-red-400",
              )}
            >
              {isCheck ? (
                <span className="grid size-4 place-items-center">
                  {entry.checked ? <Check aria-hidden="true" className="size-4" /> : null}
                </span>
              ) : Icon ? (
                <Icon className="size-4 text-muted-foreground" />
              ) : (
                <span className="size-4" />
              )}
              <span className="flex-1">{entry.label}</span>
              {!isCheck && entry.shortcut ? (
                <span className="ml-6 text-xs tracking-widest text-muted-foreground">{entry.shortcut.join("")}</span>
              ) : null}
              {hasSub ? <ChevronRight aria-hidden="true" className="ml-4 size-4 text-muted-foreground" /> : null}
            </div>
          )
        })}
      </div>
      {sub && (entries[sub.index] as { items?: ContextMenuEntry[] }).items ? (
        <Menu
          key={sub.index}
          entries={(entries[sub.index] as { items: ContextMenuEntry[] }).items}
          at={sub.at}
          label={(entries[sub.index] as { label: string }).label}
          depth={depth + 1}
          autoFocus={sub.focus}
          onClose={onClose}
          onBack={() => {
            setSub(null)
            setActive(sub.index)
            ref.current?.querySelector<HTMLElement>(`:scope > [data-index="${sub.index}"]`)?.focus()
          }}
        />
      ) : null}
    </>
  )
}

/**
 * A right-click menu for any area: lists of actions with icons, shortcuts,
 * checkboxes and sub-menus. It also opens with a long press on touch screens
 * and with the Menu key or Shift+F10 on a keyboard, and always stays on screen.
 */
function ContextMenu({ items, children, label = "Actions", onOpenChange }: ContextMenuProps) {
  const [at, setAt] = React.useState<Point | null>(null)
  const triggerRef = React.useRef<HTMLElement | null>(null)
  const press = React.useRef<{ timer: number; x: number; y: number } | null>(null)

  const open = (point: Point) => {
    setAt(point)
    onOpenChange?.(true)
  }
  const close = React.useCallback(
    (refocus = true) => {
      setAt(null)
      onOpenChange?.(false)
      if (refocus) triggerRef.current?.focus({ preventScroll: true })
    },
    [onOpenChange],
  )

  // Close on a click elsewhere, scrolling, resizing or leaving the window.
  React.useEffect(() => {
    if (!at) return
    const onDown = (event: PointerEvent) => {
      if (!(event.target as Element).closest("[data-context-menu]")) close(false)
    }
    const onAway = () => close(false)
    document.addEventListener("pointerdown", onDown, true)
    window.addEventListener("resize", onAway)
    window.addEventListener("blur", onAway)
    window.addEventListener("scroll", onAway, true)
    return () => {
      document.removeEventListener("pointerdown", onDown, true)
      window.removeEventListener("resize", onAway)
      window.removeEventListener("blur", onAway)
      window.removeEventListener("scroll", onAway, true)
    }
  }, [at, close])

  const child = children.props
  const trigger = React.cloneElement(children, {
    ref: (el: HTMLElement | null) => {
      triggerRef.current = el
    },
    tabIndex: child.tabIndex ?? 0,
    "aria-haspopup": "menu",
    onContextMenu: (event: React.MouseEvent<HTMLElement>) => {
      child.onContextMenu?.(event)
      if (event.defaultPrevented) return
      event.preventDefault()
      open({ x: event.clientX, y: event.clientY })
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
      child.onKeyDown?.(event)
      if (event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey)) {
        event.preventDefault()
        const box = event.currentTarget.getBoundingClientRect()
        open({ x: box.left + 12, y: box.top + 12 })
      }
    },
    // Long press on touch screens.
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      child.onPointerDown?.(event)
      if (event.pointerType !== "touch") return
      const { clientX: x, clientY: y } = event
      press.current = { x, y, timer: window.setTimeout(() => open({ x, y }), 500) }
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      child.onPointerMove?.(event)
      const p = press.current
      if (p && Math.hypot(event.clientX - p.x, event.clientY - p.y) > 8) {
        clearTimeout(p.timer)
        press.current = null
      }
    },
    onPointerUp: (event: React.PointerEvent<HTMLElement>) => {
      child.onPointerUp?.(event)
      if (press.current) clearTimeout(press.current.timer)
      press.current = null
    },
  } as React.HTMLAttributes<HTMLElement>)

  return (
    <>
      {trigger}
      {at && typeof document !== "undefined"
        ? createPortal(<Menu entries={items} at={at} label={label} depth={0} onClose={() => close()} />, document.body)
        : null}
    </>
  )
}

export { ContextMenu }
export type { ContextMenuProps }
