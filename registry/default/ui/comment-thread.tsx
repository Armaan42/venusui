"use client"

import * as React from "react"
import { SmilePlus } from "lucide-react"

import { cn } from "@/lib/utils"

interface CommentAuthor {
  name: string
  /** Photo URL. Without one, the author's initials are shown. */
  avatar?: string
}

interface ThreadComment {
  id: string
  author: CommentAuthor
  body: string
  /** ISO date string. */
  createdAt: string
  edited?: boolean
  /** Marked as deleted but kept because it has replies. */
  deleted?: boolean
  /** Emoji → names of the people who reacted with it. */
  reactions?: Record<string, string[]>
  replies?: ThreadComment[]
}

interface Reaction {
  emoji: string
  /** Read out by screen readers, e.g. "Thumbs up". */
  label: string
}

interface CommentThreadProps {
  defaultComments?: ThreadComment[]
  /** The person writing. Their comments can be edited and deleted. */
  currentUser: CommentAuthor
  reactions?: Reaction[]
  /** How deep replies nest. Replies past this depth join their parent's thread. */
  maxDepth?: number
  placeholder?: string
  onAdd?: (comment: ThreadComment, parentId: string | null) => void
  onEdit?: (id: string, body: string) => void
  onDelete?: (id: string) => void
  onReact?: (id: string, emoji: string, reacted: boolean) => void
  className?: string
}

const DEFAULT_REACTIONS: Reaction[] = [
  { emoji: "👍", label: "Thumbs up" },
  { emoji: "❤️", label: "Heart" },
  { emoji: "🎉", label: "Celebrate" },
  { emoji: "👀", label: "Looking" },
]

const AVATAR_TINTS = [
  "bg-sky-100 text-sky-900",
  "bg-amber-100 text-amber-900",
  "bg-emerald-100 text-emerald-900",
  "bg-rose-100 text-rose-900",
  "bg-violet-100 text-violet-900",
]

// --- Time --------------------------------------------------------------------

function subscribeMinute(onChange: () => void) {
  const timer = window.setInterval(onChange, 30_000)
  return () => window.clearInterval(timer)
}

/** The current minute on the client; null while rendering on the server, so the markup matches. */
function useNowMinute() {
  return React.useSyncExternalStore(
    subscribeMinute,
    () => Math.floor(Date.now() / 60_000),
    () => null,
  )
}

const relative = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" })
const absolute = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })

function timeAgo(iso: string, nowMinute: number | null) {
  const then = new Date(iso).getTime()
  if (nowMinute === null) return absolute.format(then)
  const minutes = Math.round((then - nowMinute * 60_000) / 60_000)
  if (minutes > -1) return "just now"
  if (minutes > -60) return relative.format(minutes, "minute")
  const hours = Math.round(minutes / 60)
  if (hours > -24) return relative.format(hours, "hour")
  const days = Math.round(hours / 24)
  if (days > -7) return relative.format(days, "day")
  return absolute.format(then)
}

// --- Tree helpers --------------------------------------------------------------

function updateIn(list: ThreadComment[], id: string, fn: (c: ThreadComment) => ThreadComment | null): ThreadComment[] {
  return list.flatMap((c) => {
    if (c.id === id) {
      const next = fn(c)
      return next ? [next] : []
    }
    return c.replies ? [{ ...c, replies: updateIn(c.replies, id, fn) }] : [c]
  })
}

function countReplies(c: ThreadComment): number {
  return (c.replies ?? []).reduce((n, r) => n + 1 + countReplies(r), 0)
}

// --- Pieces ---------------------------------------------------------------------

function Avatar({ author, size = "size-8" }: { author: CommentAuthor; size?: string }) {
  const initials = author.name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
  const tint = AVATAR_TINTS[[...author.name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % AVATAR_TINTS.length]
  return author.avatar ? (
    <img src={author.avatar} alt="" className={cn(size, "shrink-0 rounded-full object-cover")} />
  ) : (
    <span aria-hidden="true" className={cn(size, tint, "grid shrink-0 place-items-center rounded-full text-xs font-semibold")}>
      {initials}
    </span>
  )
}

function Composer({
  author,
  placeholder,
  submitLabel,
  initial = "",
  autoFocus,
  onSubmit,
  onCancel,
  label,
}: {
  author?: CommentAuthor
  placeholder: string
  submitLabel: string
  initial?: string
  autoFocus?: boolean
  onSubmit: (body: string) => void
  onCancel?: () => void
  label: string
}) {
  const [value, setValue] = React.useState(initial)
  const ref = React.useRef<HTMLTextAreaElement>(null)

  React.useEffect(() => {
    const el = ref.current
    if (!el || !autoFocus) return
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
  }, [autoFocus])

  // Grow with the text.
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${el.scrollHeight}px`
  }, [value])

  const submit = () => {
    const body = value.trim()
    if (!body) return
    onSubmit(body)
    setValue("")
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      className="flex gap-3"
    >
      {author && <Avatar author={author} />}
      <div className="min-w-0 flex-1 rounded-lg border bg-background focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30">
        <textarea
          ref={ref}
          rows={2}
          value={value}
          aria-label={label}
          placeholder={placeholder}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault()
              submit()
            } else if (event.key === "Escape" && onCancel) {
              event.preventDefault()
              onCancel()
            }
          }}
          className="block max-h-60 w-full resize-none bg-transparent px-3 pt-2.5 text-sm outline-none placeholder:text-muted-foreground"
        />
        <div className="flex items-center justify-end gap-2 px-2 pb-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="h-8 rounded-md px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={!value.trim()}
            className="h-8 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </form>
  )
}

/**
 * A discussion with replies, emoji reactions and editing. People can reply to
 * any comment, react with a set of emoji, and edit or delete what they wrote.
 * Press Ctrl+Enter (⌘+Enter on a Mac) to post and Escape to cancel.
 */
function CommentThread({
  defaultComments = [],
  currentUser,
  reactions = DEFAULT_REACTIONS,
  maxDepth = 2,
  placeholder = "Add a comment…",
  onAdd,
  onEdit,
  onDelete,
  onReact,
  className,
}: CommentThreadProps) {
  const [comments, setComments] = React.useState(defaultComments)
  const [replyTo, setReplyTo] = React.useState<string | null>(null)
  const [editing, setEditing] = React.useState<string | null>(null)
  const [confirming, setConfirming] = React.useState<string | null>(null)
  const [picker, setPicker] = React.useState<string | null>(null)
  const [collapsed, setCollapsed] = React.useState<Set<string>>(() => new Set())
  const [fresh, setFresh] = React.useState<string | null>(null)
  const counter = React.useRef(0)
  const nowMinute = useNowMinute()
  const total = comments.reduce((n, c) => n + 1 + countReplies(c), 0)

  // Close the reaction picker on a click anywhere else.
  React.useEffect(() => {
    if (!picker) return
    const onDown = (event: PointerEvent) => {
      if (!(event.target as Element).closest("[data-reaction-picker]")) setPicker(null)
    }
    document.addEventListener("pointerdown", onDown)
    return () => document.removeEventListener("pointerdown", onDown)
  }, [picker])

  const add = (body: string, parentId: string | null) => {
    counter.current += 1
    const comment: ThreadComment = {
      id: `new-${counter.current}-${Date.now().toString(36)}`,
      author: currentUser,
      body,
      createdAt: new Date().toISOString(),
    }
    setComments((list) =>
      parentId ? updateIn(list, parentId, (c) => ({ ...c, replies: [...(c.replies ?? []), comment] })) : [...list, comment],
    )
    if (parentId) setCollapsed((set) => (set.has(parentId) ? new Set([...set].filter((id) => id !== parentId)) : set))
    setReplyTo(null)
    setFresh(comment.id)
    onAdd?.(comment, parentId)
  }

  const edit = (id: string, body: string) => {
    setComments((list) => updateIn(list, id, (c) => ({ ...c, body, edited: c.body !== body || c.edited })))
    setEditing(null)
    onEdit?.(id, body)
  }

  const remove = (target: ThreadComment) => {
    const keep = countReplies(target) > 0
    setComments((list) => updateIn(list, target.id, (c) => (keep ? { ...c, deleted: true, body: "", reactions: {} } : null)))
    setConfirming(null)
    onDelete?.(target.id)
  }

  const react = (target: ThreadComment, emoji: string) => {
    const reacted = !(target.reactions?.[emoji] ?? []).includes(currentUser.name)
    setComments((list) =>
      updateIn(list, target.id, (c) => {
        const people = (c.reactions?.[emoji] ?? []).filter((name) => name !== currentUser.name)
        return { ...c, reactions: { ...c.reactions, [emoji]: reacted ? [...people, currentUser.name] : people } }
      }),
    )
    setPicker(null)
    onReact?.(target.id, emoji, reacted)
  }

  const action =
    "h-7 rounded-md px-2 text-xs font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"

  const renderComment = (comment: ThreadComment, depth: number, parent: ThreadComment | null): React.ReactNode => {
    const mine = comment.author.name === currentUser.name && !comment.deleted
    const replies = comment.replies ?? []
    const hidden = collapsed.has(comment.id)
    // Past the deepest level, a reply goes to the parent's thread and mentions who it answers.
    const replyParent = depth >= maxDepth && parent ? parent : comment
    const used = Object.entries(comment.reactions ?? {}).filter(([, people]) => people.length > 0)
    const headingId = `comment-${comment.id}`

    return (
      <li
        key={comment.id}
        className={cn(fresh === comment.id && "transition-[opacity,translate] duration-300 starting:translate-y-1 starting:opacity-0")}
      >
        <article aria-labelledby={headingId} className="flex gap-3">
          {comment.deleted ? (
            <span aria-hidden="true" className="size-8 shrink-0 rounded-full border border-dashed" />
          ) : (
            <Avatar author={comment.author} />
          )}
          <div className="min-w-0 flex-1">
            {comment.deleted ? (
              <p id={headingId} className="pt-1.5 text-sm text-muted-foreground italic">
                This comment was deleted.
              </p>
            ) : (
              <>
                <p id={headingId} className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <span className="font-medium">{comment.author.name}</span>
                  <time dateTime={comment.createdAt} className="text-xs text-muted-foreground">
                    {timeAgo(comment.createdAt, nowMinute)}
                  </time>
                  {comment.edited && <span className="text-xs text-muted-foreground">(edited)</span>}
                </p>
                {editing === comment.id ? (
                  <div className="mt-2">
                    <Composer
                      label="Edit comment"
                      placeholder="Edit your comment"
                      submitLabel="Save"
                      initial={comment.body}
                      autoFocus
                      onSubmit={(body) => edit(comment.id, body)}
                      onCancel={() => setEditing(null)}
                    />
                  </div>
                ) : (
                  <p className="mt-0.5 text-sm leading-relaxed break-words whitespace-pre-wrap">{comment.body}</p>
                )}

                {editing !== comment.id && (
                  <div className="mt-1.5 -ml-2 flex flex-wrap items-center gap-1">
                    {used.map(([emoji, people]) => {
                      const meta = reactions.find((r) => r.emoji === emoji)
                      const pressed = people.includes(currentUser.name)
                      return (
                        <button
                          key={emoji}
                          type="button"
                          aria-pressed={pressed}
                          aria-label={`${meta?.label ?? emoji}: ${people.length} ${people.length === 1 ? "person" : "people"}`}
                          title={people.join(", ")}
                          onClick={() => react(comment, emoji)}
                          className={cn(
                            "inline-flex h-7 items-center gap-1 rounded-full border px-2 text-xs tabular-nums outline-none transition-colors first:ml-2 focus-visible:ring-3 focus-visible:ring-ring/50",
                            pressed ? "border-primary/40 bg-primary/10 font-medium" : "hover:bg-muted",
                          )}
                        >
                          <span aria-hidden="true">{emoji}</span>
                          {people.length}
                        </button>
                      )
                    })}
                    <div data-reaction-picker className="relative">
                      <button
                        type="button"
                        aria-label="Add reaction"
                        aria-expanded={picker === comment.id}
                        onClick={() => setPicker(picker === comment.id ? null : comment.id)}
                        className={cn(action, "grid w-7 place-items-center px-0")}
                      >
                        <SmilePlus className="size-4" />
                      </button>
                      {picker === comment.id && (
                        <div
                          role="group"
                          aria-label="Reactions"
                          onKeyDown={(event) => {
                            if (event.key === "Escape") {
                              event.stopPropagation()
                              setPicker(null)
                            }
                          }}
                          className="absolute bottom-full left-0 z-10 mb-1 flex gap-0.5 rounded-full border bg-popover p-1 shadow-md transition-[opacity,scale] duration-150 starting:scale-90 starting:opacity-0"
                        >
                          {reactions.map((r) => (
                            <button
                              key={r.emoji}
                              type="button"
                              aria-label={r.label}
                              aria-pressed={(comment.reactions?.[r.emoji] ?? []).includes(currentUser.name)}
                              onClick={() => react(comment, r.emoji)}
                              className="grid size-8 place-items-center rounded-full text-base outline-none transition-transform hover:scale-115 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-primary/10"
                            >
                              {r.emoji}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <button type="button" onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)} className={action}>
                      Reply
                    </button>
                    {mine && confirming !== comment.id && (
                      <>
                        <button type="button" onClick={() => setEditing(comment.id)} className={action}>
                          Edit
                        </button>
                        <button type="button" onClick={() => setConfirming(comment.id)} className={action}>
                          Delete
                        </button>
                      </>
                    )}
                    {confirming === comment.id && (
                      <span role="group" aria-label="Delete this comment?" className="ml-1 flex items-center gap-1 text-xs">
                        <span className="text-muted-foreground">Delete this comment?</span>
                        <button
                          type="button"
                          onClick={() => remove(comment)}
                          className="h-7 rounded-md px-2 font-medium text-destructive outline-none hover:bg-destructive/10 focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                          Delete
                        </button>
                        {/* Focus lands here, the safe choice, since the Delete button that opened this is gone. */}
                        <button type="button" autoFocus onClick={() => setConfirming(null)} className={action}>
                          Keep
                        </button>
                      </span>
                    )}
                  </div>
                )}
              </>
            )}

            {replyTo === comment.id && (
              <div className="mt-3">
                <Composer
                  author={currentUser}
                  label={`Reply to ${comment.author.name}`}
                  placeholder={`Reply to ${comment.author.name}…`}
                  submitLabel="Reply"
                  initial={replyParent !== comment ? `@${comment.author.name} ` : ""}
                  autoFocus
                  onSubmit={(body) => add(body, replyParent.id)}
                  onCancel={() => setReplyTo(null)}
                />
              </div>
            )}

            {replies.length > 0 && (
              <div className="mt-3">
                <button
                  type="button"
                  aria-expanded={!hidden}
                  onClick={() =>
                    setCollapsed((set) => {
                      const next = new Set(set)
                      if (hidden) next.delete(comment.id)
                      else next.add(comment.id)
                      return next
                    })
                  }
                  className={cn(action, "-ml-2")}
                >
                  {hidden ? `Show ${countReplies(comment)} ${countReplies(comment) === 1 ? "reply" : "replies"}` : "Hide replies"}
                </button>
                {!hidden && <ul className="mt-2 space-y-5 border-l pl-4">{replies.map((r) => renderComment(r, depth + 1, comment))}</ul>}
              </div>
            )}
          </div>
        </article>
      </li>
    )
  }

  return (
    <section aria-label="Comments" className={cn("w-full text-start text-foreground", className)}>
      <h2 className="mb-4 text-sm font-medium">
        {total} {total === 1 ? "comment" : "comments"}
      </h2>
      {comments.length > 0 && <ul className="mb-6 space-y-6">{comments.map((c) => renderComment(c, 1, null))}</ul>}
      <Composer
        author={currentUser}
        label="Add a comment"
        placeholder={placeholder}
        submitLabel="Comment"
        onSubmit={(body) => add(body, null)}
      />
      <p className="mt-2 text-xs text-muted-foreground sm:pl-11">Press Ctrl+Enter (⌘+Enter on a Mac) to post.</p>
    </section>
  )
}

export { CommentThread }
export type { CommentAuthor, CommentThreadProps, Reaction, ThreadComment }
