"use client"

import * as React from "react"
import { ChevronRight, File, Folder, FolderOpen } from "lucide-react"

import { cn } from "@/lib/utils"

export interface TreeNode {
  id: string
  label: string
  /** Shown instead of the folder or file icon. */
  icon?: React.ComponentType<{ className?: string }>
  /** Children make it a folder. An empty array is an empty folder. */
  children?: TreeNode[]
}

interface TreeViewProps extends Omit<React.ComponentProps<"ul">, "onSelect"> {
  data: TreeNode[]
  /** Names the tree for screen readers, e.g. "Project files". */
  label: string
  /** Folders open to start with. */
  defaultExpanded?: string[]
  selectedId?: string | null
  defaultSelectedId?: string | null
  onSelect?: (node: TreeNode) => void
  onExpandedChange?: (ids: string[]) => void
}

type Row = { node: TreeNode; level: number; parent: string | null; setSize: number; position: number }

/** The rows on screen, in order: every node whose ancestors are all open. */
function visibleRows(nodes: TreeNode[], open: Set<string>, level = 1, parent: string | null = null): Row[] {
  return nodes.flatMap((node, i) => [
    { node, level, parent, setSize: nodes.length, position: i + 1 },
    ...(node.children && open.has(node.id) ? visibleRows(node.children, open, level + 1, node.id) : []),
  ])
}

/**
 * A folder tree, like a file explorer. Click or press Enter to choose an
 * item, and open folders with a click, the arrow keys or *. It follows the
 * standard tree keyboard pattern, so screen readers announce levels and
 * positions.
 */
function TreeView({
  data,
  label,
  defaultExpanded = [],
  selectedId: selectedProp,
  defaultSelectedId = null,
  onSelect,
  onExpandedChange,
  className,
  ...props
}: TreeViewProps) {
  const [open, setOpen] = React.useState(() => new Set(defaultExpanded))
  const [uncontrolled, setUncontrolled] = React.useState(defaultSelectedId)
  const selected = selectedProp !== undefined ? selectedProp : uncontrolled
  const rows = visibleRows(data, open)
  const [focusId, setFocusId] = React.useState<string | null>(null)
  const current = rows.find((r) => r.node.id === focusId) ?? rows.find((r) => r.node.id === selected) ?? rows[0]
  const listRef = React.useRef<HTMLUListElement>(null)
  const typed = React.useRef({ text: "", at: 0 })
  const focusNext = React.useRef(false)

  // Move focus after keyboard navigation, once the row exists.
  React.useEffect(() => {
    if (!focusNext.current || !current) return
    focusNext.current = false
    listRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(current.node.id)}"]`)?.focus()
  })

  const setExpanded = (next: Set<string>) => {
    setOpen(next)
    onExpandedChange?.([...next])
  }
  const toggle = (id: string, to?: boolean) => {
    const next = new Set(open)
    if (to ?? !next.has(id)) next.add(id)
    else next.delete(id)
    setExpanded(next)
  }
  const choose = (node: TreeNode) => {
    setUncontrolled(node.id)
    onSelect?.(node)
  }
  const goTo = (id: string) => {
    focusNext.current = true
    setFocusId(id)
  }

  const onKeyDown = (event: React.KeyboardEvent, row: Row) => {
    const i = rows.indexOf(row)
    const isFolder = !!row.node.children
    const isOpen = open.has(row.node.id)
    const keys: Record<string, () => void> = {
      ArrowDown: () => rows[i + 1] && goTo(rows[i + 1].node.id),
      ArrowUp: () => rows[i - 1] && goTo(rows[i - 1].node.id),
      Home: () => goTo(rows[0].node.id),
      End: () => goTo(rows[rows.length - 1].node.id),
      ArrowRight: () => {
        if (!isFolder) return
        if (!isOpen) toggle(row.node.id, true)
        else if (row.node.children?.length) goTo(row.node.children[0].id)
      },
      ArrowLeft: () => {
        if (isFolder && isOpen) toggle(row.node.id, false)
        else if (row.parent) goTo(row.parent)
      },
      Enter: () => (isFolder ? toggle(row.node.id) : choose(row.node)),
      " ": () => (isFolder ? toggle(row.node.id) : choose(row.node)),
      // * opens every folder at this level.
      "*": () => {
        const siblings = rows.filter((r) => r.parent === row.parent && r.node.children).map((r) => r.node.id)
        setExpanded(new Set([...open, ...siblings]))
      },
    }
    if (event.key in keys) {
      event.preventDefault()
      keys[event.key]()
      return
    }
    // Typing jumps to the next visible item that starts with those letters.
    if (event.key.length === 1 && /\S/.test(event.key) && !event.ctrlKey && !event.metaKey) {
      const now = event.timeStamp
      const next = (now - typed.current.at < 600 ? typed.current.text : "") + event.key.toLowerCase()
      // Pressing the same letter again cycles through the items that start with it.
      typed.current = { text: /^(.)\1+$/.test(next) ? next[0] : next, at: now }
      const order = [...rows.slice(i + 1), ...rows.slice(0, i + 1)]
      const hit = order.find((r) => r.node.label.toLowerCase().startsWith(typed.current.text))
      if (hit) goTo(hit.node.id)
    }
  }

  const renderLevel = (nodes: TreeNode[], level: number, parent: string | null): React.ReactNode =>
    nodes.map((node, i) => {
      const row: Row = { node, level, parent, setSize: nodes.length, position: i + 1 }
      const isFolder = !!node.children
      const isOpen = open.has(node.id)
      const isSelected = selected === node.id
      const Icon = node.icon ?? (isFolder ? (isOpen ? FolderOpen : Folder) : File)
      return (
        <li
          key={node.id}
          role="treeitem"
          data-id={node.id}
          aria-level={level}
          aria-setsize={row.setSize}
          aria-posinset={row.position}
          aria-expanded={isFolder ? isOpen : undefined}
          aria-selected={isSelected}
          tabIndex={current?.node.id === node.id ? 0 : -1}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget) return
            onKeyDown(event, rows.find((r) => r.node.id === node.id) ?? row)
          }}
          onFocus={(event) => event.target === event.currentTarget && setFocusId(node.id)}
          className="outline-none [&:focus-visible>div]:ring-3 [&:focus-visible>div]:ring-ring/50"
        >
          <div
            onClick={() => {
              setFocusId(node.id)
              if (isFolder) toggle(node.id)
              else choose(node)
            }}
            style={{ paddingLeft: `${(level - 1) * 1.25 + 0.5}rem` }}
            className={cn(
              "flex h-8 cursor-pointer items-center gap-1.5 rounded-md pr-2 text-sm select-none hover:bg-muted",
              isSelected && "bg-primary/10 font-medium text-foreground hover:bg-primary/15",
            )}
          >
            <ChevronRight
              aria-hidden="true"
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none",
                isOpen && "rotate-90",
                !isFolder && "invisible",
              )}
            />
            <Icon
              aria-hidden="true"
              className={cn("size-4 shrink-0", isFolder ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground")}
            />
            <span className="truncate">{node.label}</span>
          </div>
          {isFolder && node.children!.length > 0 ? (
            // The group stays in the page while closed (inert, so it can't be reached), so the height can animate.
            <div
              className={cn(
                "grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none",
                isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              )}
            >
              <ul role="group" inert={!isOpen} className="relative min-h-0 overflow-hidden">
                <span aria-hidden="true" className="absolute inset-y-0 w-px bg-border" style={{ left: `${(level - 1) * 1.25 + 1}rem` }} />
                {renderLevel(node.children!, level + 1, node.id)}
              </ul>
            </div>
          ) : null}
        </li>
      )
    })

  return (
    <ul ref={listRef} role="tree" aria-label={label} className={cn("w-full text-start", className)} {...props}>
      {renderLevel(data, 1, null)}
    </ul>
  )
}

export { TreeView }
export type { TreeViewProps }
