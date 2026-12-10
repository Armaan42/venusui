"use client"

import * as React from "react"
import { ArrowUp, FileText, Paperclip, X } from "lucide-react"

import { cn } from "@/lib/utils"

interface ChatComposerMessage {
  text: string
  files: File[]
}

interface ChatComposerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "onSubmit"> {
  /** Called with the message when it's sent. Return a promise to keep the composer busy until it settles. */
  onSend?: (message: ChatComposerMessage) => void | Promise<void>
  /** Names the text box for screen readers. */
  label?: string
  placeholder?: string
  /** Longest message allowed, in characters. */
  maxLength?: number
  /** File types the attach button offers, as for `<input accept>`. */
  accept?: string
  /** Most files one message can carry. */
  maxFiles?: number
  /** Largest file allowed, in bytes. */
  maxFileSize?: number
  disabled?: boolean
}

type Attachment = { id: number; file: File; url: string | null }

const size = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`
const MAX_HEIGHT = 200

/** Matches a file against an `accept` list such as "image/*,.pdf". */
const accepts = (file: File, accept?: string) =>
  !accept ||
  accept
    .split(",")
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) =>
      rule.startsWith(".")
        ? file.name.toLowerCase().endsWith(rule)
        : rule.endsWith("/*")
          ? file.type.toLowerCase().startsWith(rule.slice(0, -1))
          : file.type.toLowerCase() === rule,
    )

/**
 * A message box that grows with its text and takes attachments from the button,
 * by dropping files on it or by pasting. Enter sends; Shift + Enter starts a new line.
 */
function ChatComposer({
  onSend,
  label = "Message",
  placeholder = "Write a message",
  maxLength = 2000,
  accept,
  maxFiles = 5,
  maxFileSize = 20 * 1024 ** 2,
  disabled,
  className,
  ...props
}: ChatComposerProps) {
  const [text, setText] = React.useState("")
  const [files, setFiles] = React.useState<Attachment[]>([])
  const [dragging, setDragging] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [notice, setNotice] = React.useState("")
  const [problem, setProblem] = React.useState("")
  const area = React.useRef<HTMLTextAreaElement>(null)
  const picker = React.useRef<HTMLInputElement>(null)
  const nextId = React.useRef(0)
  const urls = React.useRef(new Set<string>())
  const depth = React.useRef(0)

  // Grow with the text up to a limit, then scroll.
  React.useLayoutEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(MAX_HEIGHT, el.scrollHeight)}px`
    el.style.overflowY = el.scrollHeight > MAX_HEIGHT ? "auto" : "hidden"
  }, [text])

  React.useEffect(() => {
    const all = urls.current
    return () => all.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  const add = (incoming: File[]) => {
    if (!incoming.length) return
    const room = maxFiles - files.length
    const wrongType = incoming.filter((f) => !accepts(f, accept))
    const allowed = incoming.filter((f) => accepts(f, accept))
    const tooBig = allowed.filter((f) => f.size > maxFileSize)
    const fitting = allowed.filter((f) => f.size <= maxFileSize).slice(0, Math.max(0, room))
    const added = fitting.map((file) => {
      const url = file.type.startsWith("image/") ? URL.createObjectURL(file) : null
      if (url) urls.current.add(url)
      return { id: nextId.current++, file, url }
    })
    setFiles((list) => [...list, ...added])
    const problems: string[] = []
    if (wrongType.length) problems.push(`${wrongType.map((f) => f.name).join(", ")} can't be attached here.`)
    if (tooBig.length)
      problems.push(`${tooBig.map((f) => f.name).join(", ")} ${tooBig.length === 1 ? "is" : "are"} over ${size(maxFileSize)}.`)
    if (allowed.length - tooBig.length > fitting.length) problems.push(`Up to ${maxFiles} files per message.`)
    setProblem(problems.join(" "))
    setNotice([added.length ? `Attached ${added.map((a) => a.file.name).join(", ")}.` : "", ...problems].filter(Boolean).join(" "))
  }

  const remove = (attachment: Attachment) => {
    if (attachment.url) {
      URL.revokeObjectURL(attachment.url)
      urls.current.delete(attachment.url)
    }
    setFiles((list) => list.filter((a) => a.id !== attachment.id))
    setProblem("")
    setNotice(`Removed ${attachment.file.name}.`)
    area.current?.focus()
  }

  const canSend = !disabled && !busy && (text.trim().length > 0 || files.length > 0) && text.length <= maxLength

  const send = async () => {
    if (!canSend) return
    const message = { text: text.trim(), files: files.map((a) => a.file) }
    setBusy(true)
    try {
      await onSend?.(message)
      files.forEach((a) => a.url && (URL.revokeObjectURL(a.url), urls.current.delete(a.url)))
      setText("")
      setFiles([])
      setProblem("")
      setNotice("Message sent.")
    } catch {
      setProblem("The message didn't send. Try again.")
      setNotice("The message didn't send. Try again.")
    } finally {
      setBusy(false)
      area.current?.focus()
    }
  }

  const near = text.length > maxLength * 0.8
  const over = text.length > maxLength

  return (
    <div
      data-slot="chat-composer"
      className={cn(
        "relative w-full rounded-2xl border bg-background shadow-xs transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
        disabled && "opacity-60",
        className,
      )}
      onDragEnter={(event) => {
        if (disabled || !event.dataTransfer.types.includes("Files")) return
        depth.current++
        setDragging(true)
      }}
      onDragOver={(event) => {
        if (!disabled && event.dataTransfer.types.includes("Files")) event.preventDefault()
      }}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1)
        if (!depth.current) setDragging(false)
      }}
      onDrop={(event) => {
        if (disabled) return
        event.preventDefault()
        depth.current = 0
        setDragging(false)
        add(Array.from(event.dataTransfer.files))
      }}
      {...props}
    >
      {files.length > 0 && (
        <ul aria-label="Attachments" className="flex flex-wrap gap-2 px-3 pt-3">
          {files.map((a) => (
            <li key={a.id} className="group relative flex items-center gap-2 rounded-lg border bg-muted/50 py-1.5 pr-8 pl-1.5 text-xs">
              {a.url ? (
                <img src={a.url} alt="" className="size-9 rounded-md object-cover" />
              ) : (
                <span className="grid size-9 place-items-center rounded-md bg-background">
                  <FileText aria-hidden="true" className="size-4 text-muted-foreground" />
                </span>
              )}
              <span className="flex max-w-36 flex-col">
                <span className="truncate font-medium">{a.file.name}</span>
                <span className="text-muted-foreground tabular-nums">{size(a.file.size)}</span>
              </span>
              <button
                type="button"
                aria-label={`Remove ${a.file.name}`}
                onClick={() => remove(a)}
                className="absolute top-1 right-1 inline-flex size-6 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-background hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <textarea
        ref={area}
        rows={1}
        aria-label={label}
        value={text}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={over || undefined}
        onChange={(event) => setText(event.target.value)}
        onPaste={(event) => {
          const pasted = Array.from(event.clipboardData.files)
          if (!pasted.length) return
          event.preventDefault()
          add(pasted)
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return
          event.preventDefault()
          void send()
        }}
        className="block w-full resize-none bg-transparent px-4 pt-3 pb-1 text-sm leading-6 outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
      />

      <div className="flex items-center gap-2 px-2 pb-2">
        <input
          ref={picker}
          type="file"
          multiple
          accept={accept}
          tabIndex={-1}
          aria-hidden="true"
          className="hidden"
          onChange={(event) => {
            add(Array.from(event.target.files ?? []))
            event.target.value = ""
          }}
        />
        <button
          type="button"
          aria-label="Attach files"
          disabled={disabled || files.length >= maxFiles}
          onClick={() => picker.current?.click()}
          className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
        >
          <Paperclip aria-hidden="true" className="size-4" />
        </button>
        {near && (
          <span className={cn("ml-auto text-xs tabular-nums", over ? "font-medium text-destructive" : "text-muted-foreground")}>
            {text.length.toLocaleString("en-US")} / {maxLength.toLocaleString("en-US")}
          </span>
        )}
        <button
          type="button"
          aria-label="Send message"
          disabled={!canSend}
          onClick={() => void send()}
          className={cn(
            "inline-flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40",
            !near && "ml-auto",
          )}
        >
          <ArrowUp aria-hidden="true" className="size-4" />
        </button>
      </div>

      {problem && (
        <p aria-hidden="true" className="px-4 pb-2.5 text-xs text-destructive">
          {problem}
        </p>
      )}

      {dragging && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 grid place-items-center rounded-2xl border-2 border-dashed border-primary bg-background/90 text-sm font-medium"
        >
          Drop files to attach
        </div>
      )}
      <p role="status" className="sr-only">
        {notice}
      </p>
    </div>
  )
}

export { ChatComposer }
export type { ChatComposerMessage, ChatComposerProps }
