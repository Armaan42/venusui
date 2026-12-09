"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import { brand, features, footer } from "./apsis-data"
import { BlackHole, type HoleView } from "./apsis-hole"
import { button, Frame, Icon, label, Logo } from "./apsis-ui"

export type ApsisPage = "home" | "pricing" | "about"

/** Builds every internal link, so the routes can change in one place. */
export type ApsisHref = (page: ApsisPage, hash?: string) => string

export const defaultApsisHref: ApsisHref = (page, hash = "") => `${page === "home" ? "/" : `/${page}`}${hash}`

/** Where the made-up product's other addresses point. Change them before you publish. */
export const outside = {
  signIn: "https://app.apsis.example/sign-in",
  docs: "https://docs.apsis.example",
  mail: `mailto:${brand.email}`,
}

/* -------------------------------------------------------------------------- */
/* Section links                                                               */
/* -------------------------------------------------------------------------- */

/**
 * Links to a section on the same page glide there and move focus to it, so
 * keyboard users land where they meant. The glide is driven a step per frame,
 * so it always arrives even when the page is busy; scrolling, a key or a tap
 * hands control straight back. A link inside the open menu closes it first.
 */
export function useSectionLinks(root: React.RefObject<HTMLElement | null>) {
  React.useEffect(() => {
    const element = root.current
    if (!element) return
    let stopGlide = () => {}
    const glideTo = (target: HTMLElement) => {
      stopGlide()
      const from = window.scrollY
      // Lands where the browser would: the section's scroll margin keeps it clear of the bar.
      const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0
      const end = () =>
        Math.min(
          Math.max(0, target.getBoundingClientRect().top + window.scrollY - margin),
          document.documentElement.scrollHeight - window.innerHeight,
        )
      const duration = Math.min(1400, 450 + Math.abs(end() - from) * 0.12)
      const started = performance.now()
      const takeover = ["wheel", "touchstart", "keydown", "pointerdown"] as const
      let frame = 0
      const step = (now: number) => {
        const progress = Math.min(1, (now - started) / duration)
        const eased = 1 - Math.pow(1 - progress, 3)
        window.scrollTo({ top: from + (end() - from) * eased, behavior: "instant" })
        frame = progress < 1 ? requestAnimationFrame(step) : (stop(), 0)
      }
      const stop = () => {
        cancelAnimationFrame(frame)
        takeover.forEach((name) => window.removeEventListener(name, stop))
      }
      takeover.forEach((name) => window.addEventListener(name, stop, { passive: true }))
      frame = requestAnimationFrame(step)
      stopGlide = stop
    }
    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return
      const link = (event.target as Element).closest?.("a[href*='#']") as HTMLAnchorElement | null
      if (!link) return
      const url = new URL(link.href, window.location.href)
      if (url.pathname !== window.location.pathname || url.search !== window.location.search) return
      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)))
      if (!target) return
      event.preventDefault()
      link.closest("dialog")?.close()
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) target.scrollIntoView({ block: "start" })
      else glideTo(target)
      target.focus({ preventScroll: true })
      history.replaceState(null, "", url.hash)
    }
    element.addEventListener("click", click)
    return () => {
      element.removeEventListener("click", click)
      stopGlide()
    }
  }, [root])
}

/* -------------------------------------------------------------------------- */
/* Top bar                                                                      */
/* -------------------------------------------------------------------------- */

function ProductMenu({ href }: { href: ApsisHref }) {
  const [open, setOpen] = React.useState(false)
  const wrap = React.useRef<HTMLDivElement>(null)
  const id = React.useId()
  React.useEffect(() => {
    if (!open) return
    const away = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false)
    }
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false)
        wrap.current?.querySelector("button")?.focus()
      }
    }
    document.addEventListener("pointerdown", away)
    document.addEventListener("keydown", key)
    return () => {
      document.removeEventListener("pointerdown", away)
      document.removeEventListener("keydown", key)
    }
  }, [open])
  return (
    <div
      ref={wrap}
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false)
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 items-center gap-1 rounded-md px-3 text-sm font-medium text-[#e4e0d9] transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:outline-none"
      >
        Product
        <Icon name="down" className={cn("size-3.5 transition-transform duration-200", open && "rotate-180")} />
      </button>
      <div
        id={id}
        hidden={!open}
        className="absolute top-full left-0 mt-2 w-[360px] rounded-xl border border-[#f3f1ec]/12 bg-[#151311]/95 p-2 shadow-[0_24px_60px_rgba(0,0,0,0.5)] backdrop-blur-md motion-safe:animate-[apsis-rise_0.2s_ease-out]"
      >
        <ul>
          {features.map((feature) => (
            <li key={feature.id}>
              <a
                href={href("home", `#${feature.id}`)}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-[#f3f1ec]/6 focus-visible:bg-[#f3f1ec]/8 focus-visible:outline-none"
              >
                <span className="block text-sm font-medium">{feature.label}</span>
                <span className="mt-0.5 block text-[13px] text-[#a39d95]">{feature.title}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function MenuDialog({ open, onClose, href }: { open: boolean; onClose: () => void; href: ApsisHref }) {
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
  const links: { label: string; to: string }[] = [
    ...features.map((feature) => ({ label: feature.label, to: href("home", `#${feature.id}`) })),
    { label: "Pricing", to: href("pricing") },
    { label: "About", to: href("about") },
  ]
  return (
    <dialog
      ref={ref}
      aria-label="Menu"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) ref.current?.close()
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-[#0d0c0b] p-0 text-[#f3f1ec] backdrop:bg-black/60"
    >
      <div className="flex h-16 items-center justify-between px-5">
        <a
          href={href("home")}
          onClick={() => ref.current?.close()}
          className="flex items-center gap-2 text-lg font-semibold tracking-[-0.02em]"
        >
          <Logo />
          {brand.name}
        </a>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Close the menu"
          className="grid size-10 place-items-center rounded-lg border border-[#f3f1ec]/14 focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:outline-none"
        >
          <Icon name="close" />
        </button>
      </div>
      <nav aria-label="Menu" className="px-5 pt-6">
        <ul className="border-t border-[#f3f1ec]/10">
          {links.map((link, i) => (
            <li key={link.label} className="border-b border-[#f3f1ec]/10">
              <a
                href={link.to}
                data-first={i === 0 ? "" : undefined}
                onClick={() => ref.current?.close()}
                className="flex items-center justify-between py-4 text-2xl font-semibold tracking-[-0.03em] focus-visible:underline focus-visible:outline-none"
              >
                {link.label}
                <Icon name="arrow" className="size-5 text-[#a39d95]" />
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-8 grid gap-3">
          <a href={href("pricing")} onClick={() => ref.current?.close()} className={cn(button.base, button.light, "h-12")}>
            Start free
          </a>
          <a href={outside.signIn} className={cn(button.base, button.dark, "h-12")}>
            Sign in
          </a>
        </div>
      </nav>
    </dialog>
  )
}

export function TopBar({ href, current }: { href: ApsisHref; current: ApsisPage }) {
  const [menu, setMenu] = React.useState(false)
  const [solid, setSolid] = React.useState(false)
  React.useEffect(() => {
    const check = () => setSolid(window.scrollY > 24)
    check()
    window.addEventListener("scroll", check, { passive: true })
    return () => window.removeEventListener("scroll", check)
  }, [])
  const link = (page: ApsisPage, text: string) => (
    <a
      href={href(page)}
      aria-current={current === page ? "page" : undefined}
      className="flex h-9 items-center rounded-md px-3 text-sm font-medium text-[#e4e0d9] transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:outline-none aria-[current=page]:text-white"
    >
      {text}
    </a>
  )
  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 border-b transition-[background-color,border-color] duration-300",
        solid ? "border-[#f3f1ec]/8 bg-[#0d0c0b]/80 backdrop-blur-md" : "border-transparent bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1312px] items-center justify-between gap-6 px-5 md:px-8">
        <div className="flex items-center gap-8">
          <a
            href={href("home")}
            className="flex items-center gap-2 rounded-md text-[19px] font-semibold tracking-[-0.03em] focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:outline-none"
          >
            <Logo />
            {brand.name}
          </a>
          <nav aria-label="Main" className="flex items-center max-md:hidden">
            <ProductMenu href={href} />
            {link("pricing", "Pricing")}
            {link("about", "About")}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={outside.signIn}
            className="flex h-9 items-center rounded-md px-3 text-sm font-medium text-[#e4e0d9] hover:text-white focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:outline-none max-md:hidden"
          >
            Sign in
          </a>
          <a href={href("pricing")} className={cn(button.base, button.light, "h-9 max-md:hidden")}>
            Start free
            <Icon name="arrow" className="size-4" />
          </a>
          <button
            type="button"
            onClick={() => setMenu(true)}
            aria-label="Open the menu"
            className="grid size-10 place-items-center rounded-lg border border-[#f3f1ec]/14 bg-[#0d0c0b]/60 focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:outline-none md:hidden"
          >
            <Icon name="menu" />
          </button>
        </div>
      </div>
      <MenuDialog open={menu} onClose={() => setMenu(false)} href={href} />
    </header>
  )
}

/* -------------------------------------------------------------------------- */
/* Footer                                                                       */
/* -------------------------------------------------------------------------- */

export function Footer({ href }: { href: ApsisHref }) {
  const view = React.useRef<HoleView>({ distance: 22, tilt: 0.2, roll: 0, yaw: 0.4 })
  const to = (page: string, hash: string) => {
    if (page === "mailto") return outside.mail
    if (page === "docs") return outside.docs
    return href(page as ApsisPage, hash)
  }
  return (
    <footer className="overflow-hidden border-t border-[#f3f1ec]/10">
      <Frame className="grid gap-12 px-6 pt-16 pb-10 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))] md:px-10">
        <div>
          <a
            href={href("home")}
            className="inline-flex items-center gap-2 text-lg font-semibold tracking-[-0.02em] focus-visible:underline focus-visible:outline-none"
          >
            <Logo />
            {brand.name}
          </a>
          <p className="mt-4 max-w-xs text-sm text-[#a39d95]">{brand.line}.</p>
          <a
            href={outside.docs}
            className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-[#f3f1ec]/12 px-3 py-1.5 text-[13px] text-[#c9c4bc] hover:border-[#f3f1ec]/30 focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:outline-none"
          >
            <span aria-hidden className="relative flex size-2">
              <span className="absolute inset-0 rounded-full bg-[#5be49b] motion-safe:animate-ping motion-safe:[animation-duration:2.4s]" />
              <span className="relative size-2 rounded-full bg-[#5be49b]" />
            </span>
            {brand.status}
            <span className="text-[#8d877f]">· {brand.uptime}</span>
          </a>
        </div>
        {footer.columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className={cn(label, "text-[#8d877f]")}>{column.title}</h2>
            <ul className="mt-4 grid gap-2.5 text-sm">
              {column.links.map((item) => (
                <li key={item.label}>
                  <a
                    href={to(item.page, item.hash)}
                    className="text-[#c9c4bc] transition-colors hover:text-white focus-visible:underline focus-visible:outline-none"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </Frame>
      <Frame className="relative px-4 pt-6">
        <BlackHole
          view={view}
          steps={160}
          software="flat"
          className="mx-auto aspect-[16/7] w-full max-w-[880px] bg-transparent mix-blend-lighten [mask-image:radial-gradient(closest-side,#000_62%,transparent)]"
        />
        <p
          aria-hidden
          className="-mt-[9vw] bg-[linear-gradient(180deg,#f3f1ec_10%,rgba(243,241,236,0.08)_95%)] bg-clip-text text-center text-[24vw] leading-[0.8] font-semibold tracking-[-0.07em] text-transparent select-none min-[1312px]:-mt-[118px] min-[1312px]:text-[315px]"
        >
          {brand.name}
        </p>
        <p className="flex flex-wrap justify-between gap-3 border-t border-[#f3f1ec]/10 py-6 text-[13px] text-[#8d877f]">
          <span>
            © {brand.year} {brand.name} Labs
          </span>
          <a href={href("home", "#top")} className="text-[#c9c4bc] hover:text-white focus-visible:underline focus-visible:outline-none">
            Back to top ↑
          </a>
        </p>
      </Frame>
    </footer>
  )
}
