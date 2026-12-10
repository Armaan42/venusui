"use client"

import * as React from "react"
import { ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

interface JsonViewerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Any JSON-safe value: objects, arrays, strings, numbers, booleans and null. */
  data: unknown
  /** Names the tree for screen readers, e.g. "Order response". */
  label: string
  /** Levels open at first. 0 shows only the root. */
  defaultExpandDepth?: number
  /** Name of the root in paths, e.g. "data" gives data.items[0].id. */
  rootName?: string
}

interface Row {
  path: string
  name: string | number | null
  value: unknown
  depth: number
  parent: string | null
  branch: boolean
  size: number
  pos: number
}

const isBranch = (v: unknown): v is Record<string, unknown> | unknown[] => typeof v === "object" && v !== null
const entries = (v: Record<string, unknown> | unknown[]) =>
  Array.isArray(v) ? v.map((item, i) => [i, item] as const) : Object.entries(v).map(([k, item]) => [k, item] as const)
const childPath = (parent: string, key: string | number) =>
  typeof key === "number" ? `${parent}[${key}]` : /^[A-Za-z_$][\w$]*$/.test(key) ? `${parent}.${key}` : `${parent}[${JSON.stringify(key)}]`

function flatten(
  value: unknown,
  path: string,
  name: Row["name"],
  depth: number,
  parent: string | null,
  open: Set<string>,
  out: Row[],
  size = 1,
  pos = 1,
) {
  const branch = isBranch(value)
  out.push({ path, name, value, depth, parent, branch, size, pos })
  if (branch && open.has(path)) {
    const list = entries(value)
    list.forEach(([k, v], i) => flatten(v, childPath(path, k), k, depth + 1, path, open, out, list.length, i + 1))
  }
  return out
}

function allBranches(value: unknown, path: string, out: string[] = []) {
  if (!isBranch(value)) return out
  out.push(path)
  for (const [k, v] of entries(value)) allBranches(v, childPath(path, k), out)
  return out
}

function startOpen(value: unknown, path: string, depth: number, limit: number, out: string[] = []) {
  if (!isBranch(value) || depth >= limit) return out
  out.push(path)
  for (const [k, v] of entries(value)) startOpen(v, childPath(path, k), depth + 1, limit, out)
  return out
}

function summary(value: Record<string, unknown> | unknown[]) {
  const n = Array.isArray(value) ? value.length : Object.keys(value).length
  return Array.isArray(value) ? `[${n} ${n === 1 ? "item" : "items"}]` : `{${n} ${n === 1 ? "key" : "keys"}}`
}

function Value({ value }: { value: unknown }) {
  if (typeof value === "string") return <span className="break-all text-emerald-700 dark:text-emerald-400">&quot;{value}&quot;</span>
  if (typeof value === "number") return <span className="text-blue-700 tabular-nums dark:text-blue-400">{String(value)}</span>
  if (typeof value === "boolean" || value === null) return <span className="text-purple-700 dark:text-purple-400">{String(value)}</span>
  return <span className="text-muted-foreground">{String(value)}</span>
}

const spoken = (row: Row) => {
  const name = row.name === null ? "" : `${row.name}: `
  if (isBranch(row.value)) return `${name}${Array.isArray(row.value) ? "array" : "object"}, ${summary(row.value).slice(1, -1)}`
  if (typeof row.value === "string") return `${name}"${row.value}", string`
  return `${name}${String(row.value)}`
}

/**
 * A collapsible view of JSON, such as an API response, with typed colours,
 * item counts, keyboard navigation and copyable paths and values.
 */
function JsonViewer({ data, label, defaultExpandDepth = 1, rootName = "data", className, ...props }: JsonViewerProps) {
  const [open, setOpen] = React.useState(() => new Set(startOpen(data, rootName, 0, defaultExpandDepth)))
  const [current, setCurrent] = React.useState(rootName)
  const [moved, setMoved] = React.useState(0)
  const [status, setStatus] = React.useState("")
  const items = React.useRef(new Map<string, HTMLLIElement>())

  const rows = flatten(data, rootName, null, 0, null, open, [])
  const active = rows.find((r) => r.path === current) ?? rows[0]

  React.useEffect(() => {
    if (moved) items.current.get(current)?.focus()
  }, [moved, current])

  const go = (path: string | undefined) => {
    if (!path) return
    setCurrent(path)
    setMoved((n) => n + 1)
  }
  const toggle = (path: string, to?: boolean) => {
    const next = new Set(open)
    if (to ?? !next.has(path)) next.add(path)
    else next.delete(path)
    setOpen(next)
  }

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setStatus(`Copied ${what}.`)
    } catch {
      setStatus("Couldn’t copy. Select the text instead.")
    }
  }

  const onKeyDown = (event: React.KeyboardEvent, row: Row, index: number) => {
    const key = event.key
    if (key === "ArrowDown") go(rows[index + 1]?.path)
    else if (key === "ArrowUp") go(rows[index - 1]?.path)
    else if (key === "Home") go(rows[0].path)
    else if (key === "End") go(rows[rows.length - 1].path)
    else if (key === "ArrowRight") {
      if (!row.branch) return
      if (!open.has(row.path)) toggle(row.path, true)
      else go(rows[index + 1]?.parent === row.path ? rows[index + 1].path : undefined)
    } else if (key === "ArrowLeft") {
      if (row.branch && open.has(row.path)) toggle(row.path, false)
      else go(row.parent ?? undefined)
    } else if (key === "Enter" || key === " ") {
      if (row.branch) toggle(row.path)
    } else return
    event.preventDefault()
  }

  const button =
    "h-8 rounded-md border bg-background px-2.5 text-xs font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"

  return (
    <div data-slot="json-viewer" className={cn("overflow-hidden rounded-lg border bg-card text-card-foreground", className)} {...props}>
      <div className="flex flex-wrap items-center gap-2 border-b bg-muted/40 px-3 py-2">
        <button type="button" className={button} onClick={() => setOpen(new Set(allBranches(data, rootName)))}>
          Expand all
        </button>
        <button type="button" className={button} onClick={() => setOpen(new Set())}>
          Collapse all
        </button>
        <span className="mx-1 hidden h-5 w-px bg-border sm:block" />
        <button type="button" className={button} onClick={() => copy(active.path, "the path")}>
          Copy path
        </button>
        <button type="button" className={button} onClick={() => copy(JSON.stringify(active.value, null, 2) ?? "", "the value")}>
          Copy value
        </button>
        <code className="ml-auto max-w-full truncate font-mono text-xs text-muted-foreground" title={active.path}>
          {active.path}
        </code>
      </div>
      <ul role="tree" aria-label={label} className="max-h-96 overflow-auto p-2 font-mono text-[13px] leading-6">
        {rows.map((row, index) => {
          const expanded = row.branch ? open.has(row.path) : undefined
          return (
            <li
              key={row.path}
              ref={(el) => {
                if (el) items.current.set(row.path, el)
                else items.current.delete(row.path)
              }}
              role="treeitem"
              aria-level={row.depth + 1}
              aria-setsize={row.size}
              aria-posinset={row.pos}
              aria-expanded={expanded}
              aria-selected={row.path === active.path}
              aria-label={spoken(row)}
              tabIndex={row.path === active.path ? 0 : -1}
              onKeyDown={(event) => onKeyDown(event, row, index)}
              onClick={() => {
                setCurrent(row.path)
                if (row.branch) toggle(row.path)
              }}
              className="group/item outline-none"
            >
              <div
                className={cn(
                  "flex cursor-default items-start gap-1 rounded-sm pr-2 group-focus-visible/item:ring-2 group-focus-visible/item:ring-ring/60 hover:bg-muted/50",
                  row.path === active.path && "bg-muted/50",
                )}
                style={{ paddingLeft: row.depth * 16 + 4 }}
              >
                <span aria-hidden="true" className="flex h-6 w-4 shrink-0 items-center justify-center text-muted-foreground">
                  {row.branch && <ChevronRight className={cn("size-3.5 transition-transform", expanded && "rotate-90")} />}
                </span>
                {row.name !== null && (
                  <span className="shrink-0">
                    <span className={typeof row.name === "number" ? "text-muted-foreground" : "text-foreground"}>{row.name}</span>
                    <span className="text-muted-foreground">: </span>
                  </span>
                )}
                {isBranch(row.value) ? (
                  <span className="text-muted-foreground">{summary(row.value)}</span>
                ) : (
                  <span className="min-w-0">
                    <Value value={row.value} />
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}

export { JsonViewer }
export type { JsonViewerProps }
