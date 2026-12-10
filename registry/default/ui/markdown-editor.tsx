"use client"

import * as React from "react"
import { Bold, Code, Heading2, Italic, Link2, List, ListOrdered, Quote } from "lucide-react"

import { cn } from "@/lib/utils"

interface MarkdownEditorProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "onChange"> {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Names the text box for screen readers, e.g. "Release notes". */
  label: string
  placeholder?: string
  /** Height of the writing area and the preview, in pixels. */
  height?: number
}

/* ---------- A small, safe Markdown renderer: React elements only, never raw HTML. ---------- */

const SAFE_URL = /^(https?:\/\/|mailto:|\/|#)/i

function inline(text: string, key: string): React.ReactNode[] {
  const out: React.ReactNode[] = []
  const pattern = /(`[^`]+`)|(\*\*[^*]+\*\*)|(~~[^~]+~~)|(\*[^*\s][^*]*\*|_[^_\s][^_]*_)|(\[[^\]]+\]\([^)\s]+\))/
  let rest = text
  let n = 0
  while (rest) {
    const match = pattern.exec(rest)
    if (!match) {
      out.push(rest)
      break
    }
    if (match.index > 0) out.push(rest.slice(0, match.index))
    const token = match[0]
    const k = `${key}-${n++}`
    if (match[1])
      out.push(
        <code key={k} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">
          {token.slice(1, -1)}
        </code>,
      )
    else if (match[2]) out.push(<strong key={k}>{inline(token.slice(2, -2), k)}</strong>)
    else if (match[3]) out.push(<del key={k}>{inline(token.slice(2, -2), k)}</del>)
    else if (match[4]) out.push(<em key={k}>{inline(token.slice(1, -1), k)}</em>)
    else {
      const [, label, href] = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token) ?? []
      out.push(
        SAFE_URL.test(href ?? "") ? (
          <a
            key={k}
            href={href}
            target="_blank"
            rel="noreferrer noopener"
            className="font-medium text-primary underline underline-offset-4"
          >
            {inline(label, k)}
          </a>
        ) : (
          label
        ),
      )
    }
    rest = rest.slice(match.index + token.length)
  }
  return out
}

function render(source: string): React.ReactNode[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n")
  const blocks: React.ReactNode[] = []
  let i = 0
  let k = 0
  while (i < lines.length) {
    const line = lines[i]
    const key = `b${k++}`
    if (!line.trim()) {
      i++
      continue
    }
    if (line.startsWith("```")) {
      const code: string[] = []
      i++
      while (i < lines.length && !lines[i].startsWith("```")) code.push(lines[i++])
      i++
      blocks.push(
        <pre key={key} className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-[13px] leading-relaxed">
          <code>{code.join("\n")}</code>
        </pre>,
      )
      continue
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line)
    if (heading) {
      const level = heading[1].length
      const size = ["text-2xl", "text-xl", "text-lg", "text-base", "text-sm", "text-sm"][level - 1]
      const Tag = `h${level}` as "h1"
      blocks.push(
        <Tag key={key} className={cn("font-semibold tracking-tight", size)}>
          {inline(heading[2], key)}
        </Tag>,
      )
      i++
      continue
    }
    if (/^(-{3,}|\*{3,})\s*$/.test(line)) {
      blocks.push(<hr key={key} className="border-border" />)
      i++
      continue
    }
    if (line.startsWith(">")) {
      const quote: string[] = []
      while (i < lines.length && lines[i].startsWith(">")) quote.push(lines[i++].replace(/^>\s?/, ""))
      blocks.push(
        <blockquote key={key} className="border-l-2 pl-3 text-muted-foreground">
          {inline(quote.join(" "), key)}
        </blockquote>,
      )
      continue
    }
    if (/^\s*[-*+]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line)
      const item = ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*+]\s+/
      const items: string[] = []
      while (i < lines.length && item.test(lines[i])) items.push(lines[i++].replace(item, ""))
      const ListTag = ordered ? "ol" : "ul"
      blocks.push(
        <ListTag key={key} className={cn("space-y-1 pl-5", ordered ? "list-decimal" : "list-disc")}>
          {items.map((text, j) => (
            <li key={j}>{inline(text, `${key}-${j}`)}</li>
          ))}
        </ListTag>,
      )
      continue
    }
    const para: string[] = []
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|>|```|\s*[-*+]\s|\s*\d+[.)]\s)/.test(lines[i])) para.push(lines[i++])
    blocks.push(<p key={key}>{inline(para.join(" "), key)}</p>)
  }
  return blocks
}

/* ---------- The editor. ---------- */

type Action = { label: string; keys?: string; icon: React.ComponentType<{ className?: string }>; run: (el: HTMLTextAreaElement) => void }

function replace(el: HTMLTextAreaElement, start: number, end: number, text: string, selStart: number, selEnd: number) {
  el.focus()
  el.setSelectionRange(start, end)
  // insertText keeps the browser's own undo history; setRangeText is the fallback.
  const ok = typeof document.execCommand === "function" && document.execCommand("insertText", false, text)
  if (!ok) {
    el.setRangeText(text, start, end, "end")
    el.dispatchEvent(new Event("input", { bubbles: true }))
  }
  el.setSelectionRange(selStart, selEnd)
}

function wrap(before: string, after: string, fallback: string) {
  return (el: HTMLTextAreaElement) => {
    const { selectionStart: s, selectionEnd: e, value } = el
    const chosen = value.slice(s, e)
    // Already wrapped: take the marks off.
    if (value.slice(s - before.length, s) === before && value.slice(e, e + after.length) === after) {
      replace(el, s - before.length, e + after.length, chosen, s - before.length, e - before.length)
      return
    }
    const body = chosen || fallback
    replace(el, s, e, before + body + after, s + before.length, s + before.length + body.length)
  }
}

function prefix(mark: (n: number) => string) {
  return (el: HTMLTextAreaElement) => {
    const { selectionStart: s, selectionEnd: e, value } = el
    const from = value.lastIndexOf("\n", s - 1) + 1
    const toBreak = value.indexOf("\n", e)
    const to = toBreak === -1 ? value.length : toBreak
    const lines = value.slice(from, to).split("\n")
    const has = lines.every((line, n) => line.startsWith(mark(n + 1)))
    const next = lines.map((line, n) => (has ? line.slice(mark(n + 1).length) : mark(n + 1) + line)).join("\n")
    replace(el, from, to, next, from, from + next.length)
  }
}

const ACTIONS: Action[] = [
  { label: "Heading", icon: Heading2, run: prefix(() => "## ") },
  { label: "Bold", keys: "B", icon: Bold, run: wrap("**", "**", "bold text") },
  { label: "Italic", keys: "I", icon: Italic, run: wrap("_", "_", "italic text") },
  { label: "Code", keys: "E", icon: Code, run: wrap("`", "`", "code") },
  { label: "Link", keys: "K", icon: Link2, run: wrap("[", "](https://)", "link text") },
  { label: "Quote", icon: Quote, run: prefix(() => "> ") },
  { label: "Bulleted list", icon: List, run: prefix(() => "- ") },
  { label: "Numbered list", icon: ListOrdered, run: prefix((n) => `${n}. `) },
]

/**
 * A Markdown text box with a formatting toolbar and a preview tab. Ctrl or ⌘
 * with B, I, E and K format the selection; the preview never renders raw HTML.
 */
function MarkdownEditor({
  value,
  defaultValue = "",
  onValueChange,
  label,
  placeholder,
  height = 240,
  className,
  ...props
}: MarkdownEditorProps) {
  const [own, setOwn] = React.useState(defaultValue)
  const text = value ?? own
  const [tab, setTab] = React.useState<"write" | "preview">("write")
  const area = React.useRef<HTMLTextAreaElement>(null)
  const id = React.useId()
  const mac = React.useSyncExternalStore(
    () => () => {},
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => false,
  )

  const change = (next: string) => {
    if (value === undefined) setOwn(next)
    onValueChange?.(next)
  }

  const run = (action: Action) => {
    if (tab !== "write") setTab("write")
    const el = area.current
    if (el) action.run(el)
  }

  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  const tabs = ["write", "preview"] as const

  return (
    <div
      data-slot="markdown-editor"
      className={cn("w-full overflow-hidden rounded-xl border bg-card text-card-foreground", className)}
      {...props}
    >
      <div className="flex flex-wrap items-center gap-2 border-b px-2 py-1.5">
        <div role="tablist" aria-label={`${label} view`} className="flex rounded-md bg-muted p-0.5">
          {tabs.map((t) => (
            <button
              key={t}
              id={`${id}-${t}-tab`}
              type="button"
              role="tab"
              aria-selected={tab === t}
              aria-controls={`${id}-${t}`}
              tabIndex={tab === t ? 0 : -1}
              onClick={() => setTab(t)}
              onKeyDown={(event) => {
                if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
                event.preventDefault()
                const next = t === "write" ? "preview" : "write"
                setTab(next)
                document.getElementById(`${id}-${next}-tab`)?.focus()
              }}
              className="h-7 rounded-[5px] px-3 text-sm font-medium text-foreground/70 capitalize outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-selected:bg-background aria-selected:text-foreground aria-selected:shadow-sm"
            >
              {t}
            </button>
          ))}
        </div>
        <div role="toolbar" aria-label="Formatting" aria-controls={`${id}-area`} className="ml-auto flex flex-wrap items-center">
          {ACTIONS.map((action) => {
            const Icon = action.icon
            const shortcut = action.keys ? `${mac ? "⌘" : "Ctrl+"}${action.keys}` : ""
            return (
              <button
                key={action.label}
                type="button"
                aria-label={action.label}
                aria-keyshortcuts={action.keys ? `${mac ? "Meta" : "Control"}+${action.keys}` : undefined}
                title={shortcut ? `${action.label} (${shortcut})` : action.label}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => run(action)}
                className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Icon className="size-4" />
              </button>
            )
          })}
        </div>
      </div>

      <div id={`${id}-write`} role="tabpanel" aria-labelledby={`${id}-write-tab`} hidden={tab !== "write"}>
        <textarea
          ref={area}
          id={`${id}-area`}
          aria-label={label}
          value={text}
          placeholder={placeholder}
          onChange={(event) => change(event.target.value)}
          onKeyDown={(event) => {
            if (!(event.metaKey || event.ctrlKey) || event.altKey) return
            const action = ACTIONS.find((a) => a.keys && a.keys.toLowerCase() === event.key.toLowerCase())
            if (!action) return
            event.preventDefault()
            action.run(event.currentTarget)
          }}
          spellCheck
          className="block w-full resize-y bg-transparent p-4 font-mono text-sm leading-relaxed outline-none placeholder:text-muted-foreground"
          style={{ height }}
        />
      </div>
      <div
        id={`${id}-preview`}
        role="tabpanel"
        aria-labelledby={`${id}-preview-tab`}
        hidden={tab !== "preview"}
        tabIndex={0}
        className="space-y-3 overflow-y-auto p-4 text-sm leading-relaxed outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
        style={{ height }}
      >
        {tab === "preview" && (text.trim() ? render(text) : <p className="text-muted-foreground">Nothing to preview.</p>)}
      </div>

      <div className="flex items-center justify-end border-t px-3 py-1.5 text-xs text-muted-foreground tabular-nums">
        {words} {words === 1 ? "word" : "words"}
      </div>
    </div>
  )
}

export { MarkdownEditor }
export type { MarkdownEditorProps }
