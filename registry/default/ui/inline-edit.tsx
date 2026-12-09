"use client"

import * as React from "react"
import { Check, Pencil } from "lucide-react"

import { cn } from "@/lib/utils"

interface InlineEditProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "onChange"> {
  value?: string
  defaultValue?: string
  /** Called with the new text when an edit is saved, or undone. */
  onValueChange?: (value: string) => void
  /** What the text is, e.g. "Project name". Names the field for screen readers. */
  label: string
  /** Shown in place of the text when it's empty. */
  placeholder?: string
  /** A field for several lines. Enter adds a line; Ctrl or ⌘ + Enter saves. */
  multiline?: boolean
  /** Return an error message to stop the edit being saved, or null if it's fine. */
  validate?: (value: string) => string | null
  /** Longest text allowed. */
  maxLength?: number
  /** Classes for the text and the field, e.g. a heading size. */
  textClassName?: string
}

/**
 * Text you can click to edit in place. Enter (or clicking away) saves, Escape
 * cancels, and a short "Saved · Undo" note follows each save.
 */
function InlineEdit({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  label,
  placeholder = "Add text",
  multiline = false,
  validate,
  maxLength,
  textClassName,
  className,
  ...props
}: InlineEditProps) {
  const [inner, setInner] = React.useState(defaultValue)
  const value = valueProp ?? inner
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(value)
  const [error, setError] = React.useState<string | null>(null)
  const [undo, setUndo] = React.useState<{ previous: string } | null>(null)
  const field = React.useRef<HTMLInputElement & HTMLTextAreaElement>(null)
  const display = React.useRef<HTMLButtonElement>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  // Removing the field can fire blur; ignore it once an edit has already finished.
  const closing = React.useRef(false)
  const errorId = React.useId()

  React.useEffect(() => () => clearTimeout(timer.current), [])

  const commit = (next: string) => {
    setInner(next)
    onValueChange?.(next)
  }

  const start = () => {
    closing.current = false
    setDraft(value)
    setError(null)
    setEditing(true)
  }

  const finish = (save: boolean) => {
    if (closing.current) return
    if (save) {
      const next = multiline ? draft.trimEnd() : draft.trim()
      const problem = validate?.(next) ?? null
      if (problem) {
        setError(problem)
        field.current?.focus()
        return
      }
      if (next !== value) {
        commit(next)
        setUndo({ previous: value })
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setUndo(null), 6000)
      }
    }
    closing.current = true
    setEditing(false)
    setError(null)
    // Back to the text, so keyboard users don't lose their place.
    requestAnimationFrame(() => display.current?.focus())
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault()
      finish(false)
    } else if (event.key === "Enter" && (!multiline || event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      finish(true)
    }
  }

  const fieldClass = cn(
    "w-full rounded-md border bg-background px-2 py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
    error && "border-destructive focus-visible:ring-destructive/30",
    textClassName,
  )

  return (
    <div data-slot="inline-edit" className={cn("group/inline-edit relative w-full", className)} {...props}>
      {editing ? (
        <div>
          {multiline ? (
            <textarea
              ref={field}
              autoFocus
              aria-label={label}
              aria-invalid={!!error}
              aria-describedby={error ? errorId : undefined}
              value={draft}
              maxLength={maxLength}
              rows={Math.min(8, Math.max(2, draft.split("\n").length))}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onKeyDown}
              onBlur={() => finish(true)}
              onFocus={(event) => event.currentTarget.select()}
              className={cn(fieldClass, "resize-y")}
            />
          ) : (
            <input
              ref={field}
              autoFocus
              aria-label={label}
              aria-invalid={!!error}
              aria-describedby={error ? errorId : undefined}
              value={draft}
              maxLength={maxLength}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onKeyDown}
              onBlur={() => finish(true)}
              onFocus={(event) => event.currentTarget.select()}
              className={fieldClass}
            />
          )}
          <p id={errorId} className={cn("mt-1 text-xs", error ? "text-destructive" : "text-muted-foreground")}>
            {error ?? (multiline ? "Ctrl + Enter to save, Esc to cancel" : "Enter to save, Esc to cancel")}
          </p>
        </div>
      ) : (
        <button
          ref={display}
          type="button"
          onClick={start}
          aria-label={`${label}: ${value || "empty"}. Edit`}
          className={cn(
            "-mx-2 flex w-[calc(100%+1rem)] items-start gap-2 rounded-md border border-transparent px-2 py-1 text-left outline-none hover:border-border hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50",
            multiline && "whitespace-pre-line",
            textClassName,
          )}
        >
          <span className={cn("min-w-0 flex-1 break-words", !value && "text-muted-foreground")}>{value || placeholder}</span>
          <Pencil
            aria-hidden="true"
            className="mt-[0.3em] size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/inline-edit:opacity-100 group-focus-within/inline-edit:opacity-100 motion-reduce:transition-none"
          />
        </button>
      )}
      <div role="status" className="min-h-0 text-xs">
        {undo && !editing && (
          <p className="mt-1 flex items-center gap-1.5 text-muted-foreground">
            <Check aria-hidden="true" className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            Saved
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                commit(undo.previous)
                setUndo(null)
                clearTimeout(timer.current)
                display.current?.focus()
              }}
              className="rounded-sm font-medium text-foreground underline underline-offset-2 outline-none hover:no-underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              Undo
            </button>
          </p>
        )}
      </div>
    </div>
  )
}

export { InlineEdit }
export type { InlineEditProps }
