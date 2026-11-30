"use client"

import * as React from "react"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

interface CookieCategory {
  id: string
  label: string
  description: string
  /** Needed for the site to work: always on and can't be switched off. */
  required?: boolean
}

type CookieChoices = Record<string, boolean>

interface StoredConsent {
  choices: CookieChoices
  savedAt: string
}

interface CookieConsentProps {
  categories?: CookieCategory[]
  /** The localStorage key the choices are saved under. */
  storageKey?: string
  title?: string
  description?: React.ReactNode
  /** Link to your cookie or privacy policy. */
  policyHref?: string
  /** Called with the choices whenever they're saved. */
  onConsentChange?: (choices: CookieChoices) => void
  className?: string
}

const DEFAULT_CATEGORIES: CookieCategory[] = [
  {
    id: "necessary",
    label: "Strictly necessary",
    description: "Keep you signed in, remember what's in your basket and protect forms. The site doesn't work without them.",
    required: true,
  },
  { id: "preferences", label: "Preferences", description: "Remember settings such as your language, region and theme." },
  {
    id: "analytics",
    label: "Analytics",
    description: "Count visits and see which pages are used, so we can improve them. Never used to identify you.",
  },
  { id: "marketing", label: "Marketing", description: "Measure our ads and show you relevant ones on other sites." },
]

const CHANGE_EVENT = "cookie-consent-change"
const OPEN_EVENT = "cookie-consent-open"

// Answers for this visit when the browser blocks storage, so the banner can still be answered.
const memory = new Map<string, string>()

function read(storageKey: string) {
  try {
    return memory.get(storageKey) ?? window.localStorage.getItem(storageKey)
  } catch {
    return null
  }
}

function parse(raw: string | null): StoredConsent | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as StoredConsent
    return value && typeof value.choices === "object" ? value : null
  } catch {
    return null
  }
}

/** The saved choices, or null when the person hasn't chosen yet. Safe to call anywhere in the browser. */
function getCookieConsent(storageKey = "cookie-consent") {
  if (typeof window === "undefined") return null
  return parse(read(storageKey))?.choices ?? null
}

/** Opens the preferences panel, e.g. from a "Cookie settings" link in your footer. */
function openCookieSettings(storageKey = "cookie-consent") {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: storageKey }))
}

/** Forgets the saved choices so the banner shows again. */
function resetCookieConsent(storageKey = "cookie-consent") {
  memory.delete(storageKey)
  try {
    window.localStorage.removeItem(storageKey)
  } catch {}
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: storageKey }))
}

function save(storageKey: string, choices: CookieChoices) {
  const value = JSON.stringify({ choices, savedAt: new Date().toISOString() } satisfies StoredConsent)
  try {
    window.localStorage.setItem(storageKey, value)
    memory.delete(storageKey)
  } catch {
    memory.set(storageKey, value)
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: storageKey }))
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange)
  window.addEventListener(CHANGE_EVENT, onChange)
  return () => {
    window.removeEventListener("storage", onChange)
    window.removeEventListener(CHANGE_EVENT, onChange)
  }
}

/**
 * The saved choices, kept up to date: `undefined` while rendering on the
 * server, `null` before the person has chosen, then their choices. Use it to
 * load analytics only once `choices?.analytics` is true.
 */
function useCookieConsent(storageKey = "cookie-consent") {
  const raw = React.useSyncExternalStore(
    subscribe,
    () => read(storageKey),
    () => undefined,
  )
  return React.useMemo(() => (raw === undefined ? undefined : (parse(raw)?.choices ?? null)), [raw])
}

/**
 * A cookie banner that asks once and remembers the answer. "Accept all" and
 * "Reject all" carry equal weight; "Customise" opens a panel with a switch
 * per category. Nothing optional is on until someone says yes.
 */
function CookieConsent({
  categories = DEFAULT_CATEGORIES,
  storageKey = "cookie-consent",
  title = "We use cookies",
  description = "Some keep the site working. With your permission, we'd also like to use cookies to remember your settings and understand how the site is used.",
  policyHref,
  onConsentChange,
  className,
}: CookieConsentProps) {
  const consent = useCookieConsent(storageKey)
  const dialogRef = React.useRef<HTMLDialogElement>(null)
  const bannerRef = React.useRef<HTMLElement>(null)
  const [leaving, setLeaving] = React.useState(false)
  const [bannerHeight, setBannerHeight] = React.useState(0)
  const [draft, setDraft] = React.useState<CookieChoices>({})
  const titleId = React.useId()
  const panelTitleId = React.useId()

  const all = (value: boolean) => Object.fromEntries(categories.map((c) => [c.id, c.required ? true : value]))

  const commit = (choices: CookieChoices) => {
    dialogRef.current?.close()
    if (consent === null) {
      // Let the banner slide away before it unmounts.
      setLeaving(true)
      window.setTimeout(() => {
        save(storageKey, choices)
        setLeaving(false)
        onConsentChange?.(choices)
      }, 200)
    } else {
      save(storageKey, choices)
      onConsentChange?.(choices)
    }
  }

  const openPanel = React.useCallback(() => {
    const saved = getCookieConsent(storageKey)
    setDraft(Object.fromEntries(categories.map((c) => [c.id, c.required ? true : (saved?.[c.id] ?? false)])))
    dialogRef.current?.showModal()
  }, [categories, storageKey])

  // Measure the banner so the page can reserve room for it at the end.
  React.useEffect(() => {
    const el = bannerRef.current
    if (!el) return
    const observer = new ResizeObserver(() => setBannerHeight(el.offsetHeight))
    observer.observe(el)
    return () => observer.disconnect()
  }, [consent])

  // Let a footer link (or anything else) reopen the panel with openCookieSettings().
  React.useEffect(() => {
    const onOpen = (event: Event) => {
      if ((event as CustomEvent).detail === storageKey) openPanel()
    }
    window.addEventListener(OPEN_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_EVENT, onOpen)
  }, [openPanel, storageKey])

  const button = "h-9 rounded-md px-4 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50"

  return (
    <>
      {consent === null && (
        // Room at the end of the page, so the banner never covers the last of it (like a footer link).
        <div aria-hidden="true" style={{ height: bannerHeight ? bannerHeight + 24 : 0 }} />
      )}
      {consent === null && (
        <section
          ref={bannerRef}
          aria-labelledby={titleId}
          className={cn(
            "fixed inset-x-3 bottom-3 z-50 rounded-xl border bg-popover p-5 text-start text-popover-foreground shadow-lg transition-[translate,opacity] duration-200 ease-out starting:translate-y-4 starting:opacity-0 sm:right-auto sm:left-4 sm:bottom-4 sm:max-w-md motion-reduce:transition-none",
            leaving && "translate-y-4 opacity-0",
            className,
          )}
        >
          <h2 id={titleId} className="text-base font-semibold tracking-tight">
            {title}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {description}{" "}
            {policyHref && (
              <a href={policyHref} className="font-medium text-foreground underline underline-offset-4">
                Cookie policy
              </a>
            )}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => commit(all(false))}
              className={cn(button, "bg-primary text-primary-foreground hover:bg-primary/90")}
            >
              Reject all
            </button>
            <button
              type="button"
              onClick={() => commit(all(true))}
              className={cn(button, "bg-primary text-primary-foreground hover:bg-primary/90")}
            >
              Accept all
            </button>
            <button type="button" onClick={openPanel} className={cn(button, "px-3 hover:bg-muted sm:ml-auto")}>
              Customise
            </button>
          </div>
        </section>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby={panelTitleId}
        className="m-auto max-h-[min(40rem,calc(100svh-2rem))] w-[min(32rem,calc(100vw-1.5rem))] overflow-clip rounded-xl border bg-popover p-0 text-start text-popover-foreground shadow-xl backdrop:bg-black/50 open:flex open:flex-col"
      >
        <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
          <div>
            <h2 id={panelTitleId} className="text-base font-semibold tracking-tight">
              Cookie preferences
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Choose which cookies we can use. You can change this at any time.</p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close"
            className="-mr-1.5 grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <X className="size-4" />
          </button>
        </div>
        <ul className="min-h-0 flex-1 divide-y overflow-y-auto px-5">
          {categories.map((category) => {
            const on = category.required ? true : !!draft[category.id]
            const id = `${panelTitleId}-${category.id}`
            return (
              <li key={category.id} className="flex items-start gap-4 py-4">
                <div className="min-w-0 flex-1">
                  <p id={`${id}-label`} className="text-sm font-medium">
                    {category.label}
                  </p>
                  <p id={`${id}-description`} className="mt-0.5 text-sm text-muted-foreground">
                    {category.description}
                  </p>
                </div>
                {category.required ? (
                  <span className="shrink-0 pt-0.5 text-xs font-medium text-muted-foreground">Always on</span>
                ) : (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-labelledby={`${id}-label`}
                    aria-describedby={`${id}-description`}
                    onClick={() => setDraft((d) => ({ ...d, [category.id]: !on }))}
                    className={cn(
                      "relative mt-0.5 h-6 w-10 shrink-0 rounded-full outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                      on ? "bg-primary" : "bg-input",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 left-0.5 size-5 rounded-full bg-background shadow-sm transition-transform motion-reduce:transition-none",
                        on && "translate-x-4",
                      )}
                    />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
        <div className="flex flex-wrap justify-end gap-2 border-t px-5 py-4">
          <button type="button" onClick={() => commit(draft)} className={cn(button, "border hover:bg-muted")}>
            Save choices
          </button>
          {/* Reject and Accept look the same, here and in the banner. */}
          <button
            type="button"
            onClick={() => commit(all(false))}
            className={cn(button, "bg-primary text-primary-foreground hover:bg-primary/90")}
          >
            Reject all
          </button>
          <button
            type="button"
            onClick={() => commit(all(true))}
            className={cn(button, "bg-primary text-primary-foreground hover:bg-primary/90")}
          >
            Accept all
          </button>
        </div>
      </dialog>
    </>
  )
}

export { CookieConsent, getCookieConsent, openCookieSettings, resetCookieConsent, useCookieConsent }
export type { CookieCategory, CookieChoices, CookieConsentProps }
