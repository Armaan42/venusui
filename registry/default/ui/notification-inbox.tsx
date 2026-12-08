"use client"

import * as React from "react"
import { Bell, BellOff, Check, CheckCheck, X } from "lucide-react"

import { cn } from "@/lib/utils"

export interface InboxNotification {
  id: string
  title: string
  body?: string
  /** ISO date string. */
  createdAt: string
  read?: boolean
  /** Opened when the notification is clicked. */
  href?: string
  /** Who or what it's from: initials are shown, or an image if given. */
  actor?: { name: string; avatar?: string }
  icon?: React.ComponentType<{ className?: string }>
}

interface NotificationInboxProps {
  defaultItems?: InboxNotification[]
  /** Called with the list after every change, to save it. */
  onItemsChange?: (items: InboxNotification[]) => void
  /** Called when a notification is opened, instead of following its href. */
  onOpenItem?: (item: InboxNotification) => void
  /** Where the panel opens from the bell. */
  align?: "start" | "end"
  className?: string
}

function subscribeMinute(onChange: () => void) {
  const timer = window.setInterval(onChange, 30_000)
  return () => window.clearInterval(timer)
}

const relative = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" })
const absolute = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" })

/** "just now", "5 minutes ago"… in the browser; a plain date on the server, so the page matches while it loads. */
function ago(iso: string, now: number | null) {
  const then = new Date(iso).getTime()
  if (now === null) return absolute.format(then)
  const mins = Math.round((then - now * 60_000) / 60_000)
  if (mins > -1) return "just now"
  if (mins > -60) return relative.format(mins, "minute")
  const hours = Math.round(mins / 60)
  if (hours > -24) return relative.format(hours, "hour")
  const days = Math.round(hours / 24)
  return days > -7 ? relative.format(days, "day") : absolute.format(then)
}

/**
 * A bell with an unread count that opens a list of notifications. Opening one
 * marks it read; each can be marked read or unread or dismissed, and "Mark
 * all as read" clears the count. Switch between All and Unread. The count is
 * announced, and the panel works with the keyboard.
 */
function NotificationInbox({ defaultItems = [], onItemsChange, onOpenItem, align = "end", className }: NotificationInboxProps) {
  const [items, setItems] = React.useState(defaultItems)
  const [open, setOpen] = React.useState(false)
  const [tab, setTab] = React.useState<"all" | "unread">("all")
  const [leaving, setLeaving] = React.useState<Set<string>>(() => new Set())
  const rootRef = React.useRef<HTMLDivElement>(null)
  const bellRef = React.useRef<HTMLButtonElement>(null)
  const panelRef = React.useRef<HTMLDivElement>(null)
  const now = React.useSyncExternalStore(
    subscribeMinute,
    () => Math.floor(Date.now() / 60_000),
    () => null,
  )
  const id = React.useId()

  const unread = items.filter((n) => !n.read).length
  const shown = (tab === "unread" ? items.filter((n) => !n.read) : items).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const groups = [
    { label: "Today", items: shown.filter((n) => now !== null && now * 60_000 - new Date(n.createdAt).getTime() < 86_400_000) },
    { label: "Earlier", items: shown.filter((n) => !(now !== null && now * 60_000 - new Date(n.createdAt).getTime() < 86_400_000)) },
  ].filter((g) => g.items.length)
  // Before the browser knows the time, everything is one list.
  const sections = now === null ? [{ label: "", items: shown }] : groups

  const change = (next: InboxNotification[]) => {
    setItems(next)
    onItemsChange?.(next)
  }
  const setRead = (ids: string[], read: boolean) => change(items.map((n) => (ids.includes(n.id) ? { ...n, read } : n)))
  const dismiss = (target: string) => {
    // Let it slide away, then remove it; keep focus in the list.
    setLeaving((s) => new Set(s).add(target))
    const list = [...(panelRef.current?.querySelectorAll<HTMLElement>("[data-row]") ?? [])]
    const at = list.findIndex((el) => el.dataset.row === target)
    const next = list[at + 1] ?? list[at - 1]
    window.setTimeout(() => {
      setLeaving((s) => {
        const copy = new Set(s)
        copy.delete(target)
        return copy
      })
      setItems((all) => {
        const rest = all.filter((n) => n.id !== target)
        onItemsChange?.(rest)
        return rest
      })
      ;(
        next?.querySelector<HTMLElement>("[data-open]") ??
        panelRef.current?.querySelector<HTMLElement>("[data-mark-all]") ??
        bellRef.current
      )?.focus()
    }, 180)
  }

  React.useEffect(() => {
    if (!open) return
    ;(
      panelRef.current?.querySelector<HTMLElement>("[data-open]") ??
      panelRef.current?.querySelector<HTMLElement>("[role=tab][aria-selected=true]")
    )?.focus()
    const onDown = (event: PointerEvent) => !rootRef.current?.contains(event.target as Node) && setOpen(false)
    document.addEventListener("pointerdown", onDown)
    return () => document.removeEventListener("pointerdown", onDown)
  }, [open])

  const openItem = (item: InboxNotification) => {
    if (!item.read) setRead([item.id], true)
    if (onOpenItem) onOpenItem(item)
    else if (item.href) window.location.assign(item.href)
  }

  const iconButton =
    "grid size-7 place-items-center rounded-md text-muted-foreground outline-none hover:bg-background hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"

  return (
    <div ref={rootRef} className={cn("relative inline-block text-start", className)}>
      <button
        ref={bellRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        onClick={() => setOpen((o) => !o)}
        className="relative grid size-10 place-items-center rounded-full border bg-background outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Bell aria-hidden="true" className={cn("size-5", unread && "origin-top motion-safe:animate-[inbox-ring_.8s_ease-in-out_1]")} />
        {unread ? (
          <span
            key={unread}
            aria-hidden="true"
            className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full border-2 border-background bg-red-600 px-1 text-[11px] font-semibold text-white tabular-nums transition-transform starting:scale-50"
          >
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </button>
      <p className="sr-only" aria-live="polite">
        {unread ? `${unread} unread notifications` : "No unread notifications"}
      </p>

      {open ? (
        <div
          ref={panelRef}
          role="dialog"
          aria-labelledby={`${id}-title`}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation()
              setOpen(false)
              bellRef.current?.focus()
            }
          }}
          className={cn(
            "absolute top-full z-50 mt-2 w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-xl transition-[opacity,translate] duration-150 starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none",
            align === "end" ? "right-0" : "left-0",
          )}
        >
          <div className="flex items-center justify-between gap-3 border-b px-4 pt-3">
            <div>
              <h2 id={`${id}-title`} className="text-sm font-semibold">
                Notifications
              </h2>
              <div role="tablist" aria-label="Show" className="mt-2 flex gap-4 text-sm">
                {(["all", "unread"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={tab === t}
                    onClick={() => setTab(t)}
                    className="-mb-px border-b-2 border-transparent pb-2 text-muted-foreground outline-none focus-visible:text-foreground aria-selected:border-foreground aria-selected:font-medium aria-selected:text-foreground"
                  >
                    {t === "all" ? "All" : `Unread${unread ? ` (${unread})` : ""}`}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              data-mark-all
              disabled={!unread}
              onClick={() =>
                setRead(
                  items.map((n) => n.id),
                  true,
                )
              }
              className="mb-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40"
            >
              <CheckCheck aria-hidden="true" className="size-3.5" />
              Mark all as read
            </button>
          </div>

          <div className="max-h-[min(26rem,60vh)] overflow-y-auto">
            {shown.length === 0 ? (
              <div className="grid place-items-center gap-2 px-6 py-12 text-center">
                <BellOff aria-hidden="true" className="size-6 text-muted-foreground" />
                <p className="text-sm font-medium">{tab === "unread" ? "You're all caught up" : "No notifications yet"}</p>
                <p className="text-xs text-muted-foreground">
                  {tab === "unread" ? "New ones will show up here." : "We'll let you know when something happens."}
                </p>
              </div>
            ) : (
              sections.map((section) => (
                <section key={section.label || "all"} aria-label={section.label || "Notifications"}>
                  {section.label ? <h3 className="px-4 pt-3 pb-1 text-xs font-medium text-muted-foreground">{section.label}</h3> : null}
                  <ul>
                    {section.items.map((n) => {
                      const Icon = n.icon
                      return (
                        <li
                          key={n.id}
                          data-row={n.id}
                          className={cn(
                            "group relative grid grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-200 motion-reduce:transition-none",
                            leaving.has(n.id) && "grid-rows-[0fr] opacity-0",
                          )}
                        >
                          <div className="min-h-0 overflow-hidden">
                            <div className="relative flex gap-3 px-4 py-3 hover:bg-muted/60">
                              {n.actor?.avatar ? (
                                <img src={n.actor.avatar} alt="" className="size-9 shrink-0 rounded-full object-cover" />
                              ) : Icon ? (
                                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted">
                                  <Icon className="size-4" />
                                </span>
                              ) : (
                                <span
                                  aria-hidden="true"
                                  className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold"
                                >
                                  {(n.actor?.name ?? n.title)
                                    .split(/\s+/)
                                    .map((p) => p[0])
                                    .slice(0, 2)
                                    .join("")
                                    .toUpperCase()}
                                </span>
                              )}
                              <button
                                type="button"
                                data-open
                                onClick={() => openItem(n)}
                                className="min-w-0 flex-1 rounded-sm text-left outline-none after:absolute after:inset-0 focus-visible:ring-3 focus-visible:ring-ring/50"
                              >
                                <span className={cn("block text-sm", !n.read && "font-semibold")}>
                                  {!n.read ? <span className="sr-only">Unread: </span> : null}
                                  {n.title}
                                </span>
                                {n.body ? <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">{n.body}</span> : null}
                                <time dateTime={n.createdAt} className="mt-1 block text-xs text-muted-foreground">
                                  {ago(n.createdAt, now)}
                                </time>
                              </button>
                              {!n.read ? <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" /> : null}
                              {/* Row actions sit above the row's click area. */}
                              <div className="relative z-10 flex shrink-0 items-start gap-0.5 opacity-100 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                                <button
                                  type="button"
                                  aria-label={n.read ? `Mark “${n.title}” as unread` : `Mark “${n.title}” as read`}
                                  onClick={() => setRead([n.id], !n.read)}
                                  className={iconButton}
                                >
                                  <Check aria-hidden="true" className={cn("size-4", n.read && "opacity-40")} />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Dismiss “${n.title}”`}
                                  onClick={() => dismiss(n.id)}
                                  className={iconButton}
                                >
                                  <X aria-hidden="true" className="size-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}

export { NotificationInbox }
export type { NotificationInboxProps }
