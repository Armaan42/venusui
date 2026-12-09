"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import { ChromeWord } from "./halftone-folio-chrome"
import {
  about,
  contact,
  featured,
  hero,
  loadingLines,
  person,
  projectKinds,
  projects,
  sections,
  services,
  socials,
  why,
  type ProjectKind,
  type SectionId,
} from "./halftone-folio-data"
import { Band, ContactWave, HeroField, LoaderWave, ServiceIcon } from "./halftone-folio-fields"
import { Arrow, defaultFolioHref, Island, MenuOverlay, pill, TopBar, type FolioHref } from "./halftone-folio-nav"
import { ProjectPreview, useScrollProgress } from "./halftone-folio-work"

const PAPER = "#f6f5f1"
const NIGHT = "#0f0f0e"
const LOADED = "halftone-folio:loaded"

const label = "font-[family-name:var(--font-mono,ui-monospace)] text-[11px] tracking-[0.12em] uppercase"

/** Text with words in asterisks set in italic. */
function Emphasis({ text }: { text: string }) {
  return text.split(/(\*[^*]+\*)/).map((part, i) =>
    part.startsWith("*") ? (
      <em key={i} className="font-normal">
        {part.slice(1, -1)}
      </em>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  )
}

/** Digits on rollers: each one spins to its number. */
function Roll({ value, digits, className }: { value: number; digits: number; className?: string }) {
  const text = String(Math.max(0, Math.round(value))).padStart(digits, "0")
  return (
    <span className={cn("inline-flex tabular-nums", className)}>
      {[...text].map((digit, i) => (
        <span key={i} className="inline-block h-[1em] overflow-hidden leading-none">
          <span
            className="flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none"
            style={{ transform: `translateY(${-Number(digit) * 10}%)` }}
          >
            {"0123456789".split("").map((n) => (
              <span key={n} className="block h-[1em]">
                {n}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  )
}

/** A number that rolls up from zero the first time it's on screen. */
function CountUp({ to, className }: { to: number; className?: string }) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const [value, setValue] = React.useState(0)
  React.useEffect(() => {
    const element = ref.current
    if (!element) return
    let raf = 0
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        seen.disconnect()
        const start = performance.now()
        const step = (now: number) => {
          const p = Math.min(1, (now - start) / 1100)
          setValue(Math.round(to * (1 - Math.pow(1 - p, 3))))
          if (p < 1) raf = requestAnimationFrame(step)
        }
        raf = requestAnimationFrame(step)
      },
      { threshold: 0.6 },
    )
    seen.observe(element)
    return () => {
      seen.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [to])
  return (
    <span ref={ref} className={className}>
      <span aria-hidden>
        <Roll value={value} digits={String(to).length} />
      </span>
      <span className="sr-only">{to}</span>
    </span>
  )
}

/**
 * The loading screen: a counter rolling to 100 under a line of dots, while
 * the status line says what it's doing. It plays once per visit; after that
 * it only blinks past.
 */
function Loader({ onDone }: { onDone: () => void }) {
  const [count, setCount] = React.useState(0)
  const [line, setLine] = React.useState(0)
  const [leaving, setLeaving] = React.useState(false)
  const done = React.useRef(onDone)
  React.useEffect(() => {
    done.current = onDone
  })

  React.useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let seen = false
    try {
      seen = sessionStorage.getItem(LOADED) === "1"
    } catch {}
    const duration = seen ? 250 : reduce ? 600 : 2300
    let fonts = false
    ;(document.fonts?.ready ?? Promise.resolve()).then(() => {
      fonts = true
    })
    const start = performance.now()
    let raf = 0
    let timer = 0
    const step = (now: number) => {
      // Holds at 90 until the fonts are in, so the page never shows in the wrong type.
      const p = Math.min((now - start) / duration, fonts ? 1 : 0.9)
      setCount(Math.round((1 - Math.pow(1 - p, 2)) * 100))
      setLine(Math.min(loadingLines.length - 1, Math.floor(p * loadingLines.length)))
      if (p < 1) {
        raf = requestAnimationFrame(step)
        return
      }
      try {
        sessionStorage.setItem(LOADED, "1")
      } catch {}
      setLeaving(true)
      timer = window.setTimeout(() => done.current(), reduce || seen ? 150 : 750)
    }
    raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
    }
  }, [])

  return (
    <div
      role="status"
      aria-label={`Loading, ${count}%`}
      data-loader={leaving ? "leaving" : "loading"}
      className={cn(
        "fixed inset-0 z-50 flex flex-col bg-[#f6f5f1] text-[#121211] transition-[clip-path,opacity] duration-700 ease-[cubic-bezier(0.7,0,0.2,1)] [clip-path:inset(0_0_0_0)]",
        leaving && "[clip-path:inset(0_0_100%_0)] motion-reduce:opacity-0 motion-reduce:[clip-path:inset(0_0_0_0)]",
      )}
    >
      <div className="flex h-20 shrink-0 items-center justify-between px-5 md:px-16">
        <div className="flex items-center gap-10 lg:gap-[13vw]">
          <span className="text-sm font-semibold">{person.brand}</span>
          <span className="text-sm text-[#5e5d58] max-xl:hidden">{person.role}</span>
        </div>
        <span key={line} className="text-sm text-[#5e5d58] motion-safe:animate-[hf-rise_0.4s_ease-out_both]">
          {loadingLines[line]}
        </span>
      </div>
      <LoaderWave className="my-auto h-[52px] px-5 text-[#121211] md:px-16" />
      <div className="flex shrink-0 items-end justify-between px-5 pb-8 md:px-16 md:pb-12">
        <Roll value={count} digits={3} className="text-[clamp(72px,11vw,150px)] font-medium tracking-[-0.06em]" />
        <span className="pb-2 text-sm text-[#5e5d58] italic">(Loading)</span>
      </div>
    </div>
  )
}

/**
 * Same-page links (`#about`, the island, the menu, "Back to top") glide to
 * their section and move focus there, so keyboard users land where they meant.
 */
function useSectionLinks(root: React.RefObject<HTMLElement | null>) {
  React.useEffect(() => {
    const element = root.current
    if (!element) return
    // The glide is driven here, a step each frame, rather than left to the
    // browser: a busy page can make the browser's own smooth scroll stop short
    // of the section. The last step always lands on it. Scrolling, a key or a
    // tap hands control straight back to the reader.
    let stopGlide = () => {}
    const glideTo = (target: HTMLElement) => {
      stopGlide()
      const from = window.scrollY
      const end = () =>
        Math.min(target.getBoundingClientRect().top + window.scrollY, document.documentElement.scrollHeight - window.innerHeight)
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
      // A link in the menu closes it first: while the menu is open the page
      // behind can't take focus, and closing it would send focus back to the
      // Menu button.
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

function Shell({
  children,
  menu,
  setMenu,
  href,
}: {
  children: React.ReactNode
  menu: boolean
  setMenu: (open: boolean) => void
  href: FolioHref
}) {
  const root = React.useRef<HTMLDivElement>(null)
  useSectionLinks(root)
  return (
    <div
      ref={root}
      className="relative min-h-dvh overflow-x-clip bg-[#f6f5f1] font-[family-name:var(--font-display,inherit)] text-[#121211] antialiased selection:bg-[#ff4f1a] selection:text-white"
    >
      {children}
      <MenuOverlay open={menu} onClose={() => setMenu(false)} href={href} />
    </div>
  )
}

function Hero({ typing, onMenu, href }: { typing: boolean; onMenu: () => void; href: FolioHref }) {
  return (
    <section id="top" tabIndex={-1} aria-labelledby="hf-hero" className="relative outline-none">
      <TopBar onMenu={onMenu} href={href} />
      <div className="px-5 md:px-16">
        <div className="h-[min(46vh,460px)] min-h-[240px] text-[#121211] max-sm:h-[38vh]">
          <HeroField word={person.brand.toLowerCase()} typing={typing} />
        </div>
        <div className="grid gap-8 pt-8 pb-20 md:grid-cols-[minmax(0,1fr)_320px] md:items-end md:pb-28">
          <h1
            id="hf-hero"
            className="max-w-[18ch] text-[clamp(40px,5.6vw,86px)] leading-[0.95] font-medium tracking-[-0.05em] text-balance"
          >
            <Emphasis text={hero.headline} />
          </h1>
          <p className="text-[15px] leading-relaxed text-[#5e5d58]">{hero.intro}</p>
        </div>
      </div>
    </section>
  )
}

function About() {
  return (
    <section
      id="about"
      tabIndex={-1}
      aria-labelledby="hf-about"
      className="bg-[#0f0f0e] px-5 pt-10 pb-24 text-[#f3f2ee] outline-none md:px-16 md:pb-32"
    >
      <h2 id="hf-about" className="sr-only">
        About {person.name}
      </h2>
      <ChromeWord word={person.brand} className="mx-auto max-w-[1400px] text-[#e9e8e3]" />
      <div className="mt-16 grid gap-14 md:mt-24 md:grid-cols-2 md:gap-20">
        <p className="self-end text-[clamp(26px,3.1vw,44px)] leading-[1.1] tracking-[-0.035em] text-balance">{about.lead}</p>
        <div className="space-y-12">
          <div>
            <h3 className={cn(label, "text-[#f3f2ee]")}>Off screen</h3>
            <p className="mt-3 max-w-[56ch] text-[15px] leading-relaxed text-[#a9a8a1]">{about.offScreen}</p>
          </div>
          <div>
            <h3 className={cn(label, "text-[#f3f2ee]")}>Experience</h3>
            <ul className="mt-3 border-t border-white/12">
              {about.experience.map((job) => (
                <li
                  key={job.where}
                  className="grid grid-cols-[96px_minmax(0,1fr)_auto] items-center gap-3 border-b border-white/12 px-2 py-3 text-sm"
                >
                  <span className={cn(label, "flex items-center gap-2 text-[#a9a8a1] normal-case")}>
                    {job.current && <span aria-hidden className="size-1.5 rounded-full bg-[#ff4f1a] motion-safe:animate-pulse" />}
                    {job.years}
                  </span>
                  <span className="truncate font-medium">{job.where}</span>
                  <span className="text-[#a9a8a1]">{job.role}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

function PointIcon({ icon }: { icon: (typeof why.points)[number]["icon"] }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-6">
      {icon === "ruler" && (
        <g {...common}>
          <rect x="2.5" y="8" width="19" height="8" rx="1" />
          <path d="M6 8v3M9.5 8v4.5M13 8v3M16.5 8v4.5" />
        </g>
      )}
      {icon === "wave" && <path {...common} d="M2.5 13c2.5-5 5-5 7.5 0s5 5 7.5 0c1.2-2.4 2.4-3.4 4-3.4" />}
      {icon === "key" && (
        <g {...common}>
          <circle cx="8" cy="12" r="4" />
          <path d="M12 12h9.5M18 12v3M21 12v2" />
        </g>
      )}
    </svg>
  )
}

function Why() {
  return (
    <section id="why" tabIndex={-1} aria-labelledby="hf-why" className="px-5 py-24 outline-none md:px-16 md:py-32">
      <div className="grid gap-16 md:grid-cols-2 md:gap-20">
        <div className="flex flex-col">
          <h2 id="hf-why" className={cn(label, "text-[#5e5d58]")}>
            Why me
          </h2>
          <p className="mt-5 text-[clamp(30px,3.4vw,50px)] leading-[1.04] tracking-[-0.04em] text-balance">{why.statement}</p>
          <div className="mt-14 grid grid-cols-2 gap-4 md:mt-auto md:pt-20">
            {why.facts.map((fact) => (
              <div
                key={fact.label}
                className="flex aspect-[4/5] flex-col justify-between border border-black/8 bg-[#eeede8] p-5 sm:aspect-[5/6]"
              >
                <CountUp to={Number(fact.value)} className="text-[clamp(44px,5vw,64px)] leading-none font-medium tracking-[-0.05em]" />
                <p className="max-w-[20ch] text-[15px] leading-snug">{fact.label}</p>
              </div>
            ))}
          </div>
        </div>
        <ul className="space-y-14 md:pt-10">
          {why.points.map((point) => (
            <li key={point.title}>
              <PointIcon icon={point.icon} />
              <h3 className="mt-4 text-2xl font-medium tracking-[-0.03em]">{point.title}</h3>
              <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-[#5e5d58]">{point.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Work({ href }: { href: FolioHref }) {
  const list = React.useRef<HTMLUListElement>(null)
  // The three cards drift at slightly different speeds as you scroll.
  useScrollProgress(list, (p) => list.current?.style.setProperty("--hf-drift", String(p - 0.5)))
  const drift = [60, -40, 110]
  const shapes = ["aspect-[1/1]", "aspect-[1/1] md:w-[78%]", "aspect-[4/3]"]
  return (
    <section id="work" tabIndex={-1} aria-labelledby="hf-work" className="px-5 pt-10 pb-24 outline-none md:px-16 md:pb-32">
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <p className={cn(label, "text-[#5e5d58]")}>Selected work</p>
        <h2 id="hf-work" className="max-w-[16ch] text-[clamp(36px,4.4vw,64px)] leading-[0.98] tracking-[-0.05em] md:text-right">
          Recent builds and a few small experiments
        </h2>
      </div>
      <ul ref={list} className="mt-16 grid gap-14 md:mt-24 md:grid-cols-3 md:gap-8 lg:gap-14">
        {featured.map((project, i) => (
          <li
            key={project.id}
            className="motion-safe:[translate:0_calc(var(--hf-drift,0)*var(--d))] md:even:pt-16"
            style={{ "--d": `${drift[i]}px` } as React.CSSProperties}
          >
            <article className="group">
              <ProjectPreview
                project={project}
                className={cn(
                  "w-full rounded-[2px] shadow-[0_1px_0_rgba(0,0,0,0.04)] transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:-translate-y-1",
                  shapes[i],
                )}
              />
              <h3 className="mt-5 text-[26px] leading-tight tracking-[-0.035em]">
                <a href={project.href} className="focus-visible:underline focus-visible:outline-none">
                  {project.title}
                </a>
              </h3>
              <p className="mt-2 max-w-[42ch] text-[15px] leading-relaxed text-[#5e5d58]">{project.summary}</p>
              <p className={cn(label, "mt-3 text-[#5e5d58]")}>
                {project.kind} · {project.year}
              </p>
            </article>
          </li>
        ))}
      </ul>
      <div className="mt-20 flex flex-wrap justify-center gap-3">
        <a href={href("projects")} className={cn(pill, "h-12 px-6 text-base bg-[#121211] text-[#f6f5f1] hover:bg-black")}>
          See all projects
        </a>
        <a href="#contact" className={cn(pill, "h-12 px-6 text-base border border-black/15 bg-white hover:bg-[#eeede8]")}>
          Hire me
        </a>
      </div>
    </section>
  )
}

function Services() {
  const [active, setActive] = React.useState(0)
  const tabs = React.useRef<(HTMLButtonElement | null)[]>([])
  const option = services.options[active]
  const choose = (index: number, focus = false) => {
    const next = (index + services.options.length) % services.options.length
    setActive(next)
    if (focus) tabs.current[next]?.focus()
  }
  return (
    <section id="services" tabIndex={-1} aria-labelledby="hf-services" className="bg-[#0f0f0e] text-[#f3f2ee] outline-none">
      <div className="grid border-b border-white/10 md:grid-cols-[1fr_0.8fr_1fr]">
        <h2 id="hf-services" className="px-5 pt-16 pb-8 text-[clamp(30px,2.8vw,40px)] leading-tight tracking-[-0.04em] md:px-16 md:pb-28">
          {services.heading}
        </h2>
        <div aria-hidden className="border-white/10 max-md:hidden md:border-x" />
        <p
          key={option.id}
          aria-hidden
          className="px-5 pb-10 text-[15px] leading-relaxed text-[#c9c8c1] motion-safe:animate-[hf-rise_0.5s_ease-out_both] md:px-9 md:pt-16"
        >
          {option.blurb}
        </p>
      </div>
      <div className="h-[clamp(260px,32vw,420px)] border-b border-white/10 bg-[#191917] px-5 py-8 text-[#e9e8e3] md:px-16">
        <ServiceIcon icon={option.icon} />
      </div>
      <div className="grid md:grid-cols-[1fr_0.8fr_1fr]">
        <div
          role="tablist"
          aria-label="Ways to work"
          aria-orientation="vertical"
          className="flex flex-col items-start gap-1 px-5 pt-10 pb-6 md:px-16 md:pt-28 md:pb-16"
        >
          {services.options.map((item, i) => (
            <button
              key={item.id}
              ref={(button) => {
                tabs.current[i] = button
              }}
              type="button"
              role="tab"
              id={`hf-tab-${item.id}`}
              aria-selected={i === active}
              aria-controls="hf-service-panel"
              tabIndex={i === active ? 0 : -1}
              onClick={() => choose(i)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" || event.key === "ArrowRight") {
                  event.preventDefault()
                  choose(i + 1, true)
                } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
                  event.preventDefault()
                  choose(i - 1, true)
                }
              }}
              className={cn(
                "rounded-sm py-1 text-left text-lg tracking-[-0.02em] transition-[color,padding] duration-300 focus-visible:ring-2 focus-visible:ring-[#ff4f1a] focus-visible:outline-none",
                i === active ? "pl-4 text-[#f3f2ee]" : "text-[#8f8e87] hover:text-[#d6d5cf]",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div aria-hidden className="border-white/10 max-md:hidden md:border-x" />
        <div
          id="hf-service-panel"
          role="tabpanel"
          aria-labelledby={`hf-tab-${option.id}`}
          className="px-5 pb-16 md:self-end md:px-9 md:pt-28 md:pb-16"
        >
          <p className="sr-only">{option.blurb}</p>
          <ul
            key={option.id}
            className="space-y-1.5 font-[family-name:var(--font-mono,ui-monospace)] text-[13px] tracking-[0.06em] uppercase"
          >
            {option.points.map((point, i) => (
              <li key={point} className="motion-safe:animate-[hf-rise_0.5s_ease-out_both]" style={{ animationDelay: `${i * 0.06}s` }}>
                {point}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

function CopyEmail() {
  const [copied, setCopied] = React.useState(false)
  const timer = React.useRef(0)
  React.useEffect(() => () => window.clearTimeout(timer.current), [])
  return (
    <span className="inline-flex items-center gap-2">
      <a href={`mailto:${person.email}`} className="hover:underline focus-visible:underline focus-visible:outline-none">
        {person.email}
      </a>
      <button
        type="button"
        onClick={() =>
          navigator.clipboard?.writeText(person.email).then(
            () => {
              setCopied(true)
              window.clearTimeout(timer.current)
              timer.current = window.setTimeout(() => setCopied(false), 1800)
            },
            () => {},
          )
        }
        className={cn(
          label,
          "rounded border border-white/25 px-1.5 py-0.5 text-[10px] text-[#c9c8c1] hover:border-white/60 hover:text-white focus-visible:ring-2 focus-visible:ring-[#ff4f1a] focus-visible:outline-none",
        )}
      >
        <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
      </button>
    </span>
  )
}

function Contact() {
  return (
    <section id="contact" tabIndex={-1} aria-labelledby="hf-contact" className="bg-[#0f0f0e] pt-16 text-[#f3f2ee] outline-none">
      <div className="grid gap-8 px-5 md:grid-cols-[1fr_2fr] md:px-16">
        <p className={cn(label, "text-[#c9c8c1]")}>Contact</p>
        <h2 id="hf-contact" className="text-[clamp(32px,3.9vw,58px)] leading-[1.02] tracking-[-0.045em] md:text-center">
          {contact.lines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </h2>
      </div>
      <div className="relative mt-6 h-[clamp(300px,36vw,520px)] text-white">
        <ContactWave />
        <div className="absolute inset-0 grid place-items-center">
          <a
            href={`mailto:${person.email}`}
            className="group inline-flex items-center gap-5 rounded-full bg-[#f6f5f1] py-2.5 pr-2.5 pl-9 text-[clamp(26px,3vw,40px)] tracking-[-0.04em] text-[#121211] shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-transform duration-300 hover:scale-[1.03] focus-visible:ring-4 focus-visible:ring-[#ff4f1a] focus-visible:outline-none active:scale-[0.98]"
          >
            {contact.cta}
            <span className="grid size-[1.9em] place-items-center rounded-full bg-[#121211] text-[#f6f5f1] transition-transform duration-300 group-hover:rotate-45">
              <Arrow className="size-[0.5em]" />
            </span>
          </a>
        </div>
      </div>
      <div className="mx-5 grid gap-8 border-t border-white/12 py-8 md:mx-16 md:grid-cols-3">
        <div>
          <p className={cn(label, "text-[10px] text-[#a9a8a1]")}>Status</p>
          <p className="mt-2 flex items-center gap-2">
            <span aria-hidden className="size-2 rounded-full bg-[#ff4f1a]" />
            {person.status}
          </p>
        </div>
        <div className="md:text-center">
          <p className={cn(label, "text-[10px] text-[#a9a8a1]")}>Email</p>
          <p className="mt-2">
            <CopyEmail />
          </p>
        </div>
        <div className="md:text-right">
          <p className={cn(label, "text-[10px] text-[#a9a8a1]")}>Elsewhere</p>
          <ul className="mt-2 flex gap-5 md:justify-end">
            {socials.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  className="inline-flex items-center gap-1 hover:underline focus-visible:underline focus-visible:outline-none"
                >
                  {link.label}
                  <Arrow />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

function Footer({ href, onDark }: { href: FolioHref; onDark?: boolean }) {
  return (
    <footer className="overflow-hidden">
      {onDark && <Band top={NIGHT} bottom={PAPER} />}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 pt-8 text-sm text-[#5e5d58] md:px-16">
        <span>
          © {person.year} {person.brand}
        </span>
        <span className="max-sm:hidden">Built by {person.name.split(" ")[0]}</span>
        <a
          href={href("home", "#top")}
          className="text-[#121211] underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
        >
          Back to top ↑
        </a>
      </div>
      <div
        aria-hidden
        className="mt-6 translate-y-[14%] px-3 text-center font-[family-name:var(--font-wide,inherit)] text-[15.5vw] leading-[0.8] font-extrabold tracking-[-0.03em] whitespace-nowrap [font-stretch:expanded]"
      >
        {person.brand}
      </div>
    </footer>
  )
}

/** Which section is in the middle of the screen, and whether the hero has scrolled away. */
function useWhereAmI() {
  const [current, setCurrent] = React.useState<SectionId | null>(null)
  const [compact, setCompact] = React.useState(false)
  React.useEffect(() => {
    const spy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setCurrent(entry.target.id as SectionId)
      },
      { rootMargin: "-45% 0px -50% 0px" },
    )
    sections.forEach(({ id }) => {
      const element = document.getElementById(id)
      if (element) spy.observe(element)
    })
    const top = document.getElementById("top")
    const leave = new IntersectionObserver(([entry]) => {
      setCompact(!entry.isIntersecting && entry.boundingClientRect.top < 0)
      if (entry.isIntersecting) setCurrent(null)
    })
    const marker = top?.querySelector("h1")
    if (marker) leave.observe(marker)
    return () => {
      spy.disconnect()
      leave.disconnect()
    }
  }, [])
  return { current, compact }
}

/**
 * A creative developer's one-page portfolio, drawn in dots: a halftone hero
 * that types the studio's name, chrome letters that light up as you scroll,
 * services whose icon rearranges itself, and a wave to say hello over. Pass
 * `href` to say where the Projects page and section links go.
 */
export function HalftoneFolio({ href = defaultFolioHref, className }: { href?: FolioHref; className?: string }) {
  const [loaded, setLoaded] = React.useState(false)
  const [menu, setMenu] = React.useState(false)
  const { current, compact } = useWhereAmI()

  return (
    <Shell menu={menu} setMenu={setMenu} href={href}>
      {!loaded && <Loader onDone={() => setLoaded(true)} />}
      <Island current={current} compact={compact} onMenu={() => setMenu(true)} href={href} />
      <main inert={!loaded} className={className}>
        <Hero typing={loaded} onMenu={() => setMenu(true)} href={href} />
        <Band top={PAPER} bottom={NIGHT} />
        <About />
        <Band top={NIGHT} bottom={PAPER} />
        <Why />
        <Work href={href} />
        <Band top={PAPER} bottom={NIGHT} />
        <Services />
        <Contact />
      </main>
      <Footer href={href} onDark />
    </Shell>
  )
}

/**
 * Every project, with filters by kind. The second page of the portfolio;
 * link to it from the home page's "See all projects".
 */
export function HalftoneProjects({ href = defaultFolioHref, className }: { href?: FolioHref; className?: string }) {
  const [menu, setMenu] = React.useState(false)
  const [kind, setKind] = React.useState<"All" | ProjectKind>("All")
  const shown = kind === "All" ? projects : projects.filter((project) => project.kind === kind)
  return (
    <Shell menu={menu} setMenu={setMenu} href={href}>
      <span id="top" tabIndex={-1} className="absolute top-0 outline-none" />
      <TopBar onMenu={() => setMenu(true)} href={href} back />
      <main className={cn("px-5 pt-10 pb-24 md:px-16 md:pt-16", className)}>
        <a href={href("home")} className="text-sm text-[#5e5d58] hover:text-[#121211] sm:hidden">
          ← Back to home
        </a>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-8 sm:mt-0">
          <h1 className="text-[clamp(48px,8vw,120px)] leading-[0.9] font-medium tracking-[-0.06em]">
            All projects <span className="align-top text-[0.32em] tracking-[-0.02em] text-[#5e5d58]">({projects.length})</span>
          </h1>
          <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
            {projectKinds.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={kind === option}
                onClick={() => setKind(option)}
                className={cn(
                  pill,
                  "h-9 text-[13px]",
                  kind === option ? "bg-[#121211] text-[#f6f5f1]" : "border border-black/12 bg-white text-[#3a3a37] hover:bg-[#eeede8]",
                )}
              >
                {option === "All" ? "All" : `${option}s`}
              </button>
            ))}
          </div>
        </div>
        <p className="sr-only" aria-live="polite">
          {shown.length} {shown.length === 1 ? "project" : "projects"}
        </p>
        <ol className="mt-14 border-t border-black/12">
          {shown.map((project) => (
            <li key={project.id} className="motion-safe:animate-[hf-rise_0.5s_ease-out_both]">
              <article className="group relative grid gap-6 border-b border-black/12 py-8 md:grid-cols-[72px_minmax(0,1.05fr)_minmax(0,1fr)] md:gap-10">
                <span className={cn(label, "text-[#5e5d58]")}>{String(projects.indexOf(project) + 1).padStart(2, "0")}</span>
                <ProjectPreview project={project} className="aspect-[16/10] w-full" />
                <div className="flex flex-col">
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 className="text-[clamp(26px,2.6vw,38px)] leading-tight tracking-[-0.04em]">{project.title}</h2>
                    <span className={cn(label, "text-[#5e5d58]")}>{project.year}</span>
                  </div>
                  <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Tags">
                    {project.tags.map((tag) => (
                      <li key={tag} className="rounded-full border border-black/12 px-2.5 py-0.5 text-xs text-[#3a3a37]">
                        {tag}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 max-w-[48ch] text-[15px] leading-relaxed text-[#5e5d58]">{project.summary}</p>
                  <a
                    href={project.href}
                    className="mt-6 inline-flex items-center gap-1.5 self-start border-b border-current pb-0.5 text-sm font-medium focus-visible:outline-none md:mt-auto"
                  >
                    View project <span className="sr-only">{project.title}</span>
                    <Arrow />
                  </a>
                </div>
              </article>
            </li>
          ))}
        </ol>
      </main>
      <Footer href={href} />
    </Shell>
  )
}
