"use client"

import * as React from "react"
import { ChevronsUpDown } from "lucide-react"

import { cn } from "@/lib/utils"

interface DiffViewerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The text before the change. */
  oldValue: string
  /** The text after the change. */
  newValue: string
  /** Name of the file or text being compared, shown in the header. */
  fileName?: string
  /** "unified" shows one column; "split" shows before and after side by side. */
  defaultView?: "unified" | "split"
  /** Unchanged lines kept around each change. Longer unchanged runs fold away. */
  context?: number
}

type Op = { kind: "same" | "add" | "del"; text: string; old?: number; new?: number }
type Row = { type: "op"; op: Op } | { type: "fold"; id: number; ops: Op[] }

/** Line-level diff by longest common subsequence. */
function diffLines(a: string[], b: string[]): Op[] {
  const n = a.length
  const m = b.length
  // Very large inputs fall back to "all removed, all added" rather than freezing the page.
  if (n * m > 4_000_000) {
    return [
      ...a.map((text, i) => ({ kind: "del" as const, text, old: i + 1 })),
      ...b.map((text, j) => ({ kind: "add" as const, text, new: j + 1 })),
    ]
  }
  const table = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1))
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])
  const ops: Op[] = []
  let i = 0
  let j = 0
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      ops.push({ kind: "same", text: a[i], old: i + 1, new: j + 1 })
      i++
      j++
    } else if (j < m && (i === n || table[i][j + 1] >= table[i + 1][j])) {
      ops.push({ kind: "add", text: b[j], new: j + 1 })
      j++
    } else {
      ops.push({ kind: "del", text: a[i], old: i + 1 })
      i++
    }
  }
  // Within each change, list removed lines before added ones, as diff tools do.
  const sorted: Op[] = []
  for (let k = 0; k < ops.length;) {
    if (ops[k].kind === "same") {
      sorted.push(ops[k++])
      continue
    }
    const run: Op[] = []
    while (k < ops.length && ops[k].kind !== "same") run.push(ops[k++])
    sorted.push(...run.filter((o) => o.kind === "del"), ...run.filter((o) => o.kind === "add"))
  }
  return sorted
}

/** The part of a changed line that differs from its counterpart, by common prefix and suffix. */
function changedSpan(line: string, other: string | undefined) {
  if (other === undefined) return null
  let start = 0
  while (start < line.length && start < other.length && line[start] === other[start]) start++
  let end = 0
  while (end < line.length - start && end < other.length - start && line[line.length - 1 - end] === other[other.length - 1 - end]) end++
  // Snap to whole words, so "false" against "true" marks both words rather than "fals" and "tru".
  const word = (ch: string | undefined) => !!ch && /\w/.test(ch)
  while (start > 0 && word(line[start - 1]) && word(line[start])) start--
  while (end > 0 && word(line[line.length - end]) && word(line[line.length - end - 1])) end--
  if (start === 0 && end === 0) return null
  return [start, line.length - end] as const
}

/** Pairs each removed line with the added line in the same position of its change, for word highlights. */
function partners(ops: Op[]) {
  const map = new Map<Op, Op>()
  for (let k = 0; k < ops.length;) {
    if (ops[k].kind === "same") {
      k++
      continue
    }
    const dels: Op[] = []
    const adds: Op[] = []
    while (k < ops.length && ops[k].kind !== "same") (ops[k].kind === "del" ? dels : adds).push(ops[k++])
    dels.forEach((d, i) => {
      if (adds[i]) {
        map.set(d, adds[i])
        map.set(adds[i], d)
      }
    })
  }
  return map
}

function LineText({ op, partner }: { op: Op; partner?: Op }) {
  const span = op.kind === "same" ? null : changedSpan(op.text, partner?.text)
  const text = op.text || " "
  if (!span || span[0] >= span[1]) return <>{text}</>
  return (
    <>
      {text.slice(0, span[0])}
      <mark className={cn("rounded-[2px] text-inherit", op.kind === "add" ? "bg-emerald-500/30" : "bg-red-500/30")}>
        {text.slice(span[0], span[1])}
      </mark>
      {text.slice(span[1])}
    </>
  )
}

const tone = {
  same: "",
  add: "bg-emerald-500/10 dark:bg-emerald-400/10",
  del: "bg-red-500/10 dark:bg-red-400/10",
}
const sign = { same: " ", add: "+", del: "−" }
const spoken = { same: "", add: "Added: ", del: "Removed: " }

/**
 * A line-by-line diff of two texts, unified or side by side, with line
 * numbers, word-level highlights inside changed lines, and long unchanged runs
 * folded away until you open them.
 */
function DiffViewer({ oldValue, newValue, fileName, defaultView = "unified", context = 3, className, ...props }: DiffViewerProps) {
  const [view, setView] = React.useState(defaultView)
  const [opened, setOpened] = React.useState<Set<number>>(() => new Set())
  const ops = React.useMemo(() => diffLines(oldValue.split("\n"), newValue.split("\n")), [oldValue, newValue])
  const pairs = React.useMemo(() => partners(ops), [ops])
  const added = ops.filter((o) => o.kind === "add").length
  const removed = ops.filter((o) => o.kind === "del").length

  // Fold unchanged runs longer than twice the context, keeping `context` lines either side of each change.
  const rows: Row[] = []
  for (let k = 0, fold = 0; k < ops.length;) {
    if (ops[k].kind !== "same") {
      rows.push({ type: "op", op: ops[k++] })
      continue
    }
    const run: Op[] = []
    while (k < ops.length && ops[k].kind === "same") run.push(ops[k++])
    const keepBefore = rows.length === 0 ? 0 : context
    const keepAfter = k >= ops.length ? 0 : context
    if (run.length > keepBefore + keepAfter + 1) {
      const id = fold++
      run.slice(0, keepBefore).forEach((op) => rows.push({ type: "op", op }))
      const hidden = run.slice(keepBefore, run.length - keepAfter)
      if (opened.has(id)) hidden.forEach((op) => rows.push({ type: "op", op }))
      else rows.push({ type: "fold", id, ops: hidden })
      run.slice(run.length - keepAfter).forEach((op) => rows.push({ type: "op", op }))
    } else run.forEach((op) => rows.push({ type: "op", op }))
  }

  const open = (id: number) => setOpened((prev) => new Set(prev).add(id))

  // Side by side: removed lines sit opposite the added lines of the same change.
  const splitRows: ({ type: "pair"; left?: Op; right?: Op } | { type: "fold"; id: number; ops: Op[] })[] = []
  for (let k = 0; k < rows.length;) {
    const row = rows[k]
    if (row.type === "fold") {
      splitRows.push(row)
      k++
      continue
    }
    if (row.op.kind === "same") {
      splitRows.push({ type: "pair", left: row.op, right: row.op })
      k++
      continue
    }
    const dels: Op[] = []
    const adds: Op[] = []
    while (k < rows.length) {
      const r = rows[k]
      if (r.type !== "op" || r.op.kind === "same") break
      ;(r.op.kind === "del" ? dels : adds).push(r.op)
      k++
    }
    for (let i = 0; i < Math.max(dels.length, adds.length); i++) splitRows.push({ type: "pair", left: dels[i], right: adds[i] })
  }

  const foldRow = (id: number, count: number, span: number) => (
    <tr key={`fold-${id}`}>
      <td colSpan={span} className="border-y bg-muted/50 p-0">
        <button
          type="button"
          onClick={() => open(id)}
          className="flex w-full items-center gap-2 px-3 py-1 text-left font-sans text-xs text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:text-foreground"
        >
          <ChevronsUpDown aria-hidden="true" className="size-3.5" />
          Show {count} unchanged {count === 1 ? "line" : "lines"}
        </button>
      </td>
    </tr>
  )

  const num = "w-[1%] select-none px-2 text-right align-top text-foreground/65 tabular-nums"

  return (
    <div
      data-slot="diff-viewer"
      className={cn("w-full overflow-hidden rounded-lg border bg-card text-card-foreground", className)}
      {...props}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-muted/40 px-3 py-2 text-sm">
        {fileName && <span className="min-w-0 truncate font-mono text-[13px] font-medium">{fileName}</span>}
        <span className="flex gap-2 font-mono text-xs tabular-nums">
          <span className="text-emerald-700 dark:text-emerald-400">+{added}</span>
          <span className="text-red-700 dark:text-red-400">−{removed}</span>
          <span className="sr-only">
            {added} {added === 1 ? "line" : "lines"} added, {removed} removed
          </span>
        </span>
        <div role="group" aria-label="Layout" className="ml-auto flex rounded-md border bg-background p-0.5">
          {(["unified", "split"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className="h-7 rounded-[5px] px-2.5 text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-muted aria-pressed:text-foreground"
            >
              {v === "unified" ? "Unified" : "Split"}
            </button>
          ))}
        </div>
      </div>
      <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label={fileName ? `Changes to ${fileName}` : "Changes"}>
        {ops.every((o) => o.kind === "same") ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">No changes.</p>
        ) : view === "unified" ? (
          <table className="w-full border-collapse font-mono text-[13px] leading-6">
            <tbody>
              {rows.map((row, k) =>
                row.type === "fold" ? (
                  foldRow(row.id, row.ops.length, 4)
                ) : (
                  <tr key={k} className={tone[row.op.kind]}>
                    <td className={num}>
                      <span className="sr-only">Old line </span>
                      {row.op.old ?? ""}
                    </td>
                    <td className={num}>
                      <span className="sr-only">New line </span>
                      {row.op.new ?? ""}
                    </td>
                    <td
                      aria-hidden="true"
                      className={cn(
                        "w-4 select-none text-center",
                        row.op.kind === "add" ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400",
                      )}
                    >
                      {sign[row.op.kind]}
                    </td>
                    <td className="pr-4 whitespace-pre">
                      <span className="sr-only">{spoken[row.op.kind]}</span>
                      <LineText op={row.op} partner={pairs.get(row.op)} />
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[44rem] border-collapse font-mono text-[13px] leading-6">
            <tbody>
              {splitRows.map((row, k) =>
                row.type === "fold" ? (
                  foldRow(row.id, row.ops.length, 4)
                ) : (
                  <tr key={k}>
                    {[row.left, row.right].map((op, side) => (
                      <React.Fragment key={side}>
                        <td className={cn(num, op && op.kind !== "same" && tone[op.kind], side === 1 && "border-l")}>
                          {op ? (
                            <>
                              <span className="sr-only">{side === 0 ? "Old line " : "New line "}</span>
                              {side === 0 ? op.old : op.new}
                            </>
                          ) : null}
                        </td>
                        <td className={cn("w-1/2 pr-3 whitespace-pre", op ? op.kind !== "same" && tone[op.kind] : "bg-muted/40")}>
                          {op ? (
                            <>
                              <span className="sr-only">{spoken[op.kind]}</span>
                              <LineText op={op} partner={pairs.get(op)} />
                            </>
                          ) : null}
                        </td>
                      </React.Fragment>
                    ))}
                  </tr>
                ),
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

export { DiffViewer }
export type { DiffViewerProps }
