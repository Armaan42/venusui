"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import { person, sections, socials, type SectionId } from "./halftone-folio-data"

export type FolioPage = "home" | "projects"

/** How to link to a page (and a section on it). In your app these are routes. */
export type FolioHref = (page: FolioPage, hash?: string) => string

export function defaultFolioHref(page: FolioPage, hash = "") {
  return page === "home" ? `/${hash}` : `/projects${hash}`
}

export const pill =
  "inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium tracking-[-0.01em] transition-[background-color,color,transform] duration-200 focus-visible:ring-2 focus-visible:ring-[#ff4f1a] focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.97]"

function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden className={cn("size-3", className)}>
      <path d="M3 9 9 3M4.2 3H9v4.8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
export { Arrow }

/**
 * The full-screen menu on small screens: the sections in big type, the email
 * and the links elsewhere. A native modal dialog, so focus stays inside and
 * Escape closes it.
 */
export function MenuOverlay({ open, onClose, href }: { open: boolean; onClose: () => void; href: FolioHref }) {
  const ref = React.useRef<HTMLDialogElement>(null)
  React.useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      dialog.querySelector<HTMLElement>("[data-first]")?.focus()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-label="Menu"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-[#f6f5f1] p-0 text-[#121211] backdrop:bg-transparent open:flex open:flex-col"
    >
      <div className="flex h-20 shrink-0 items-center justify-between px-5">
        <span className="text-sm font-semibold">{person.brand}</span>
        <button type="button" onClick={onClose} className={cn(pill, "bg-[#2a2a28] text-[#f6f5f1] hover:bg-black")}>
          Close
        </button>
      </div>
      <nav aria-label="Sections" className="my-auto px-5">
        <ul>
          {sections.map((section, i) => (
            <li key={section.id} className="overflow-hidden">
              <a
                href={href("home", `#${section.id}`)}
                data-first={i === 0 ? "" : undefined}
                // Close first, so focus goes back before the page moves it to the section.
                onClick={() => ref.current?.close()}
                className="block py-0.5 text-[clamp(40px,12vw,64px)] leading-[1.02] font-medium tracking-[-0.045em] focus-visible:underline focus-visible:outline-none motion-safe:animate-[hf-rise_0.6s_cubic-bezier(0.2,0.8,0.2,1)_both]"
                style={{ animationDelay: `${0.05 + i * 0.05}s` }}
              >
                {section.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="shrink-0 px-5 pb-8">
        <a href={`mailto:${person.email}`} className="inline-flex items-center gap-1 border-b border-current pb-0.5 text-lg">
          {person.email}
          <Arrow />
        </a>
        <ul className="mt-3 flex gap-5 text-sm text-[#5e5d58]">
          {socials.map((link) => (
            <li key={link.label}>
              <a href={link.href} className="inline-flex items-center gap-1 hover:text-[#121211]">
                {link.label}
                <Arrow />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  )
}

/**
 * The bar across the top of the page. It scrolls away with the hero; the
 * island takes over from there.
 */
export function TopBar({ onMenu, href, back }: { onMenu: () => void; href: FolioHref; back?: boolean }) {
  return (
    <header className="relative z-20 flex h-20 items-center justify-between gap-4 px-5 md:px-16">
      <div className="flex items-center gap-10 lg:gap-[13vw]">
        <a href={href("home")} className="text-sm font-semibold tracking-[-0.01em] focus-visible:underline focus-visible:outline-none">
          {person.brand}
        </a>
        {back ? (
          <a
            href={href("home")}
            className="text-sm text-[#5e5d58] hover:text-[#121211] focus-visible:underline focus-visible:outline-none max-sm:hidden"
          >
            ← Back to home
          </a>
        ) : (
          <span className="text-sm text-[#5e5d58] max-xl:hidden">{person.role}</span>
        )}
      </div>
      <a
        href={`mailto:${person.email}`}
        className={cn(pill, "bg-[#2a2a28] text-[#f6f5f1] shadow-[0_6px_18px_rgba(0,0,0,0.18)] hover:bg-black max-md:hidden")}
      >
        Email me
        <Arrow />
      </a>
      <button type="button" onClick={onMenu} className={cn(pill, "bg-[#eceae4] text-[#121211] hover:bg-[#e2e0d9] md:hidden")}>
        Menu
      </button>
    </header>
  )
}

/**
 * The floating pill at the top. Over the hero it's the list of sections; once
 * you scroll on it shrinks to the studio's name and the section you're in,
 * and opens back out when you hover or focus it. On small screens it opens
 * the menu instead.
 */
export function Island({
  current,
  compact,
  onMenu,
  href,
}: {
  current: SectionId | null
  compact: boolean
  onMenu: () => void
  href: FolioHref
}) {
  const [hovered, setHovered] = React.useState(false)
  const [focused, setFocused] = React.useState(false)
  const open = !compact || hovered || focused
  const label = sections.find((section) => section.id === current)?.label ?? "Home"

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 top-4 z-30 flex justify-center transition-opacity duration-300",
        !compact && "max-md:opacity-0",
      )}
    >
      <nav
        aria-label="Sections"
        onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false)
        }}
        className={cn(
          "pointer-events-auto flex h-10 items-center overflow-hidden rounded-full p-1 shadow-[0_8px_24px_rgba(0,0,0,0.16)] transition-[background-color,color] duration-300",
          compact ? "bg-[#151514] text-[#f6f5f1]" : "bg-white/90 text-[#3a3a37] backdrop-blur",
          !compact && "max-md:invisible",
        )}
      >
        {/* Compact: the name and where you are. On phones this opens the menu. */}
        <div
          className={cn(
            "grid transition-[grid-template-columns] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
            compact ? "grid-cols-[1fr]" : "grid-cols-[0fr]",
          )}
        >
          <div className="overflow-hidden">
            <button
              type="button"
              tabIndex={compact ? 0 : -1}
              aria-hidden={!compact}
              onClick={() => (window.matchMedia("(min-width: 768px)").matches ? setHovered((h) => !h) : onMenu())}
              aria-label={`${person.brand}, ${label}. Open the menu`}
              className="flex h-8 items-center gap-2 rounded-full px-3 text-sm whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#ff4f1a] focus-visible:outline-none"
            >
              <span className="font-semibold">{person.brand}</span>
              <span aria-hidden className="size-1.5 rounded-full bg-[#ff4f1a]" />
              <span key={label} className="text-[#b9b8b0] motion-safe:animate-[hf-rise_0.45s_cubic-bezier(0.2,0.8,0.2,1)_both]">
                {label}
              </span>
            </button>
          </div>
        </div>
        <div
          className={cn(
            "grid transition-[grid-template-columns] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] max-md:hidden",
            open ? "grid-cols-[1fr]" : "grid-cols-[0fr]",
          )}
        >
          <ul className="flex overflow-hidden">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={href("home", `#${section.id}`)}
                  tabIndex={open ? 0 : -1}
                  aria-current={current === section.id ? "location" : undefined}
                  className={cn(
                    "flex h-8 items-center rounded-full px-3 text-[13px] whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[#ff4f1a] focus-visible:outline-none",
                    compact ? "hover:bg-white/10" : "hover:bg-black/5",
                    current === section.id && (compact ? "bg-white/10" : "bg-black/5"),
                  )}
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </div>
  )
}
