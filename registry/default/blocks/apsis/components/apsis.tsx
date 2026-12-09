"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import {
  about,
  consoleDemo,
  dispatch,
  features,
  hero,
  integrations,
  numbers,
  portrait,
  pricing,
  statement,
  testimonials,
  type Section,
} from "./apsis-data"
import { CheckpointDemo, ConsoleDemo, DispatchDemo, RecorderDemo } from "./apsis-demos"
import { BlackHole, type HoleView } from "./apsis-hole"
import { lerp, span, useOnScreen, useReducedMotion, useScrollThrough } from "./apsis-motion"
import { defaultApsisHref, Footer, outside, TopBar, useSectionLinks, type ApsisHref, type ApsisPage } from "./apsis-nav"
import { button, Closing, CountUp, Faq, Frame, Icon, label, LightUp, Marquee, Plans } from "./apsis-ui"

const mono = "font-[family-name:var(--font-apsis-mono,ui-monospace)]"

/* -------------------------------------------------------------------------- */
/* Page shell                                                                   */
/* -------------------------------------------------------------------------- */

function Shell({ page, href, className, children }: { page: ApsisPage; href: ApsisHref; className?: string; children: React.ReactNode }) {
  const root = React.useRef<HTMLDivElement>(null)
  useSectionLinks(root)
  return (
    <div
      ref={root}
      className="min-h-dvh overflow-x-clip bg-[#0d0c0b] font-[family-name:var(--font-apsis,inherit)] text-[#f3f1ec] antialiased selection:bg-[#9fd0ff] selection:text-[#0d0c0b]"
    >
      <TopBar href={href} current={page} />
      <main className={className}>{children}</main>
      <Footer href={href} />
    </div>
  )
}

/** A small pill with a live dot. */
function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        mono,
        "inline-flex items-center gap-2 rounded-md border border-[#f3f1ec]/12 bg-[#151311] px-2.5 py-1.5 text-[12px] text-[#e4e0d9]",
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-[#5be49b] shadow-[0_0_8px_#5be49b]" />
      {children}
    </p>
  )
}

/* -------------------------------------------------------------------------- */
/* Hero: falling towards the black hole                                         */
/* -------------------------------------------------------------------------- */

function Hero({ href }: { href: ApsisHref }) {
  const section = React.useRef<HTMLElement>(null)
  const copy = React.useRef<HTMLDivElement>(null)
  const dark = React.useRef<HTMLDivElement>(null)
  const cue = React.useRef<HTMLParagraphElement>(null)
  const zoom = React.useRef<HTMLDivElement>(null)
  const altitude = React.useRef<HTMLSpanElement>(null)
  const gauge = React.useRef<HTMLSpanElement>(null)
  const view = React.useRef<HoleView>({ distance: 24, tilt: 0.17, roll: 0, yaw: 0.3 })
  const reduce = useReducedMotion()

  // Scrolling through the hero flies the camera in: closer, lower over the disk, turning slightly.
  useScrollThrough(section, (progress) => {
    const p = reduce ? 0 : progress
    const e = span(p, 0, 0.8)
    view.current = { distance: lerp(24, 5, e), tilt: lerp(0.17, 0.06, e), roll: lerp(0, -0.12, e), yaw: lerp(0.3, 0.9, e) }
    if (copy.current) {
      copy.current.style.opacity = String(1 - span(p, 0.04, 0.32))
      copy.current.style.transform = `translateY(${-span(p, 0, 0.4) * 70}px)`
    }
    if (dark.current) dark.current.style.opacity = String(span(p, 0.74, 0.96))
    if (cue.current) cue.current.style.opacity = String(1 - span(p, 0.02, 0.2))
    // Without a graphics card the picture is a still; growing it stands in for the approach.
    if (zoom.current) zoom.current.style.setProperty("--approach", String(1 + e * 1.9))
    if (altitude.current) altitude.current.textContent = view.current.distance.toFixed(1)
    if (gauge.current) gauge.current.style.transform = `scaleX(${1 - e})`
  })

  return (
    <section
      ref={section}
      id="top"
      tabIndex={-1}
      aria-labelledby="apsis-hero"
      className={cn("relative outline-none", reduce ? "h-dvh" : "-mb-[50vh] h-[260vh]")}
    >
      <div className="sticky top-0 h-dvh overflow-hidden">
        <div ref={zoom} className="absolute inset-0 [&_[data-hole=still]]:scale-[var(--approach,1)]">
          <BlackHole view={view} className="absolute inset-0 origin-center" />
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_45%,transparent_40%,rgba(13,12,11,0.75))]"
        />
        <div
          ref={copy}
          className="relative mx-auto flex h-full max-w-[1312px] flex-col justify-between px-5 pt-24 pb-10 md:px-10 md:pt-28 md:pb-12"
        >
          <h1
            id="apsis-hero"
            className="max-w-[11ch] text-[clamp(52px,8.6vw,132px)] leading-[0.88] font-semibold tracking-[-0.055em] text-balance"
          >
            {hero.headline}
          </h1>
          <div className="flex flex-wrap items-end justify-between gap-8">
            <div className="max-w-[440px]">
              <p className="text-[15px] leading-relaxed text-[#c9c4bc] md:text-base">{hero.intro}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href={href("pricing")} className={cn(button.base, button.light)}>
                  {hero.primary}
                  <Icon name="out" className="size-4" />
                </a>
                <a href={outside.mail} className={cn(button.base, button.dark, "bg-[#151311]/70 backdrop-blur")}>
                  {hero.secondary}
                  <Icon name="arrow" className="size-4" />
                </a>
              </div>
            </div>
            <div className={cn(mono, "text-right text-[12px] text-[#a39d95] max-md:hidden")} aria-hidden>
              <p className="tracking-[0.08em] uppercase">Altitude</p>
              <p className="mt-1 text-[#f3f1ec]">
                <span ref={altitude} className="text-[22px] tabular-nums">
                  24.0
                </span>{" "}
                r<sub>s</sub>
              </p>
              <span className="mt-2 ml-auto block h-px w-40 bg-[#f3f1ec]/15">
                <span ref={gauge} className="block h-full origin-left bg-[#9fd0ff]" />
              </span>
            </div>
          </div>
        </div>
        {reduce ? null : (
          <p
            ref={cue}
            className={cn(
              mono,
              "pointer-events-none absolute inset-x-0 bottom-3 flex flex-col items-center gap-2 text-[11px] tracking-[0.12em] text-[#a39d95] uppercase max-md:hidden md:bottom-4",
            )}
          >
            <span>{hero.cue}</span>
            <span aria-hidden className="block h-6 w-px overflow-hidden bg-[#f3f1ec]/10">
              <span className="block h-2 w-px bg-[#9fd0ff] motion-safe:animate-[apsis-cue_1.8s_ease-in-out_infinite]" />
            </span>
          </p>
        )}
        <div ref={dark} aria-hidden className="pointer-events-none absolute inset-0 bg-[#0d0c0b] opacity-0" />
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/* Home sections                                                                */
/* -------------------------------------------------------------------------- */

function Statement() {
  return (
    <section aria-labelledby="apsis-statement" className="relative">
      <Frame className="px-6 pt-28 pb-20 text-center md:px-10 md:pt-40">
        <LightUp
          id="apsis-statement"
          lines={[statement.lead]}
          className="mx-auto max-w-[17ch] text-[clamp(38px,5.4vw,72px)] leading-[1] font-semibold tracking-[-0.045em] text-balance"
          lineClassName="inline"
        />
        <p className="mx-auto mt-7 max-w-[46ch] text-lg text-[#a39d95]">{statement.body}</p>
      </Frame>
      <Frame className="border-t px-6 py-10 md:px-10">
        <h2 className="text-[14px] text-[#a39d95]">{integrations.title}</h2>
        <div className="mt-6">
          <Marquee items={integrations.items} />
        </div>
      </Frame>
    </section>
  )
}

function Console() {
  return (
    <section aria-labelledby="apsis-console" className="border-t border-[#f3f1ec]/10">
      <Frame className="grid grid-cols-1 items-center gap-14 px-6 py-24 md:px-10 lg:grid-cols-2 lg:py-32">
        <div>
          <Chip>{consoleDemo.chip}</Chip>
          <LightUp
            id="apsis-console"
            lines={consoleDemo.heading}
            lit={0}
            className="mt-7 text-[clamp(32px,3.6vw,48px)] leading-[1.06] font-semibold tracking-[-0.04em]"
            lineClassName="inline"
          />
        </div>
        <ConsoleDemo />
      </Frame>
    </section>
  )
}

const demoFor: Record<string, React.ReactNode> = {
  dispatch: <DispatchDemo />,
  checkpoints: <CheckpointDemo />,
  recorder: <RecorderDemo />,
}

function Feature({ feature }: { feature: Section }) {
  return (
    <section
      id={feature.id}
      tabIndex={-1}
      aria-labelledby={`${feature.id}-title`}
      className="scroll-mt-16 border-t border-[#f3f1ec]/10 outline-none"
    >
      <Frame className="grid grid-cols-1 lg:grid-cols-2">
        <div className="flex flex-col justify-center px-6 pt-20 pb-12 md:px-10 lg:border-r lg:border-[#f3f1ec]/10 lg:py-32">
          <p className={cn(label, "text-[#9fd0ff]")}>{feature.label}</p>
          <h2
            id={`${feature.id}-title`}
            className="mt-5 max-w-[16ch] text-[clamp(32px,3.4vw,46px)] leading-[1.04] font-semibold tracking-[-0.04em]"
          >
            {feature.title}
          </h2>
          <p className="mt-5 max-w-[48ch] leading-relaxed text-[#a39d95]">{feature.body}</p>
          <ul className="mt-10 grid grid-cols-3 gap-5 max-sm:grid-cols-1">
            {feature.points.map((point) => (
              <li key={point.text} className="text-[14px] leading-snug text-[#d6d1c9]">
                <Icon name={point.icon} className="mb-3 text-[#a39d95]" />
                {point.text}
              </li>
            ))}
          </ul>
          <a
            href={outside.docs}
            className="group mt-10 inline-flex items-center gap-3 self-start text-sm font-medium focus-visible:underline focus-visible:outline-none"
          >
            {feature.link}
            <span className="grid size-7 place-items-center rounded-full border border-[#f3f1ec]/20 transition-colors group-hover:border-[#f3f1ec]/50">
              <Icon name="out" className="size-3.5" />
            </span>
          </a>
        </div>
        <div className="flex items-center px-6 pt-4 pb-20 md:px-10 lg:py-28">
          <div className="w-full">{demoFor[feature.id]}</div>
        </div>
      </Frame>
    </section>
  )
}

function Voices() {
  const [index, setIndex] = React.useState(0)
  const [touched, setTouched] = React.useState(false)
  const [paused, setPaused] = React.useState(false)
  const ref = React.useRef<HTMLElement>(null)
  const on = useOnScreen(ref)
  const reduce = useReducedMotion()
  const go = (next: number) => {
    setTouched(true)
    setIndex((next + testimonials.length) % testimonials.length)
  }
  React.useEffect(() => {
    if (!on || reduce || paused || touched) return
    const id = window.setInterval(() => setIndex((i) => (i + 1) % testimonials.length), 7000)
    return () => window.clearInterval(id)
  }, [on, reduce, paused, touched])
  const voice = testimonials[index]
  return (
    <section
      ref={ref}
      aria-roledescription="carousel"
      aria-label="What customers say"
      className="border-t border-[#f3f1ec]/10"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Frame className="grid grid-cols-1 gap-10 px-6 py-20 md:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:gap-16 lg:py-24">
        <div className="flex flex-col">
          <div key={index} aria-live={touched ? "polite" : "off"} className="motion-safe:animate-[apsis-rise_0.5s_ease-out]">
            <p className="text-[clamp(52px,6vw,84px)] leading-none font-semibold tracking-[-0.05em] tabular-nums">{voice.stat}</p>
            <p className="mt-3 text-[15px] text-[#a39d95]">{voice.statLabel}</p>
            <blockquote className="mt-10 border-t border-[#f3f1ec]/10 pt-10 text-[clamp(20px,1.8vw,25px)] leading-[1.4] font-medium tracking-[-0.015em]">
              <p>“{voice.quote}”</p>
            </blockquote>
            <p className="mt-8 font-semibold">{voice.name}</p>
            <p className="text-sm text-[#a39d95]">
              {voice.role}, {voice.company}
            </p>
          </div>
          <div className="mt-10 flex items-center gap-3 lg:mt-auto lg:pt-12">
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="Previous customer"
              className="grid size-10 place-items-center rounded-lg border border-[#f3f1ec]/16 hover:border-[#f3f1ec]/40 focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:outline-none"
            >
              <Icon name="left" className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="Next customer"
              className="grid size-10 place-items-center rounded-lg border border-[#f3f1ec]/16 hover:border-[#f3f1ec]/40 focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:outline-none"
            >
              <Icon name="right" className="size-4" />
            </button>
            <span aria-hidden className="ml-3 flex gap-1.5">
              {testimonials.map((t, i) => (
                <span
                  key={t.name}
                  className={cn("h-0.5 rounded-full transition-all duration-300", i === index ? "w-6 bg-[#f3f1ec]" : "w-2 bg-[#f3f1ec]/25")}
                />
              ))}
            </span>
            <span className={cn(mono, "ml-auto text-[12px] text-[#a39d95]")}>
              {String(index + 1).padStart(2, "0")} / {String(testimonials.length).padStart(2, "0")}
            </span>
          </div>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-[#151311] max-lg:max-w-md lg:aspect-auto lg:min-h-[520px]">
          {testimonials.map((t, i) => (
            <img
              key={t.name}
              src={portrait(t.photo, 900)}
              alt={i === index ? `${t.name}, ${t.role} at ${t.company}` : ""}
              aria-hidden={i !== index || undefined}
              loading="lazy"
              className={cn(
                "absolute inset-0 size-full object-cover grayscale transition-opacity duration-700",
                i === index ? "opacity-100" : "opacity-0",
              )}
            />
          ))}
        </div>
      </Frame>
    </section>
  )
}

/** A live count of today's runs, with a little bar chart that keeps moving. */
function LiveRuns() {
  const ref = React.useRef<HTMLParagraphElement>(null)
  const on = useOnScreen(ref)
  const reduce = useReducedMotion()
  const [count, setCount] = React.useState(dispatch.routedToday)
  const [bars, setBars] = React.useState([5, 8, 4, 9, 6, 10, 7, 5, 11, 8, 6, 9])
  React.useEffect(() => {
    if (!on || reduce) return
    const id = window.setInterval(() => {
      setCount((c) => c + 1)
      setBars((all) => [...all.slice(1), 4 + ((all[all.length - 1] * 7 + 3) % 8)])
    }, 1400)
    return () => window.clearInterval(id)
  }, [on, reduce])
  return (
    <p
      ref={ref}
      className={cn(
        mono,
        "inline-flex items-center gap-2.5 rounded-md border border-[#f3f1ec]/12 bg-[#151311] px-2.5 py-1.5 text-[12px] text-[#e4e0d9]",
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-[#5be49b] shadow-[0_0_8px_#5be49b]" />
      <span aria-hidden className="flex h-3 items-end gap-px">
        {bars.map((bar, i) => (
          <span key={i} className="w-px bg-[#c9c4bc]" style={{ height: `${bar * 9}%` }} />
        ))}
      </span>
      <span className="tabular-nums">{count.toLocaleString("en-US")}</span> {numbers.chip}
    </p>
  )
}

function Numbers() {
  return (
    <section aria-labelledby="apsis-numbers" className="border-t border-[#f3f1ec]/10">
      <Frame className="px-6 pt-20 pb-16 md:px-10 lg:pt-28">
        <LiveRuns />
        <LightUp
          id="apsis-numbers"
          lines={numbers.heading}
          className="mt-7 max-w-[20ch] text-[clamp(34px,4.4vw,60px)] leading-[1.02] font-semibold tracking-[-0.045em]"
          lineClassName="inline"
        />
      </Frame>
      <Frame className="grid border-t sm:grid-cols-2 lg:grid-cols-4">
        {numbers.items.map((item, i) => (
          <div
            key={item.label}
            className="border-[#f3f1ec]/10 px-6 py-10 max-lg:border-b sm:odd:border-r lg:border-r lg:last:border-r-0 md:px-10"
          >
            <p className={cn(mono, "text-[12px] text-[#8d877f]")}>{String(i + 1).padStart(2, "0")}</p>
            <p className="mt-6 text-[clamp(44px,4.6vw,64px)] leading-none font-semibold tracking-[-0.05em]">
              <CountUp value={item.value} decimals={item.decimals} suffix={item.suffix} />
            </p>
            <p className="mt-3 text-[14px] text-[#a39d95]">{item.label}</p>
          </div>
        ))}
      </Frame>
    </section>
  )
}

function Pricing({ href }: { href: ApsisHref }) {
  return (
    <section id="pricing" tabIndex={-1} aria-labelledby="apsis-pricing" className="border-t border-[#f3f1ec]/10 outline-none">
      <Frame className="px-6 py-24 md:px-10 lg:py-32">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <LightUp
            id="apsis-pricing"
            lines={pricing.heading}
            className="max-w-[18ch] text-[clamp(34px,4vw,52px)] leading-[1.04] font-semibold tracking-[-0.045em]"
            lineClassName="inline"
          />
          <p className="max-w-xs text-[15px] text-[#a39d95]">{pricing.note}</p>
        </div>
        <div className="mt-12">
          <Plans onAction={(plan) => (plan.monthly === null ? outside.mail : href("pricing"))} />
        </div>
        <a
          href={href("pricing")}
          className="group mt-8 inline-flex items-center gap-3 text-sm font-medium focus-visible:underline focus-visible:outline-none"
        >
          Compare every plan
          <span className="grid size-7 place-items-center rounded-full border border-[#f3f1ec]/20 transition-colors group-hover:border-[#f3f1ec]/50">
            <Icon name="arrow" className="size-3.5" />
          </span>
        </a>
      </Frame>
    </section>
  )
}

/** Once the hero is behind you, a small pill keeps count of the crew at work. */
function CrewPill() {
  const [shown, setShown] = React.useState(false)
  const [working, setWorking] = React.useState(5)
  const reduce = useReducedMotion()
  React.useEffect(() => {
    const check = () => {
      const footer = document.querySelector("footer")
      const nearEnd = footer ? footer.getBoundingClientRect().top < window.innerHeight : false
      setShown(window.scrollY > window.innerHeight * 2.3 && !nearEnd)
    }
    check()
    window.addEventListener("scroll", check, { passive: true })
    return () => window.removeEventListener("scroll", check)
  }, [])
  React.useEffect(() => {
    if (!shown || reduce) return
    const id = window.setInterval(() => setWorking((w) => (w >= 9 ? 4 : w + (w % 3 === 0 ? 2 : 1))), 2400)
    return () => window.clearInterval(id)
  }, [shown, reduce])
  return (
    <div
      aria-hidden
      className={cn(
        mono,
        "pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center max-md:hidden transition-[opacity,transform] duration-500",
        shown ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
      )}
    >
      <p className="flex items-center gap-2.5 rounded-full border border-[#f3f1ec]/14 bg-[#151311]/90 px-3.5 py-2 text-[12px] text-[#e4e0d9] shadow-[0_12px_30px_rgba(0,0,0,0.5)] backdrop-blur">
        <span className="flex gap-0.5">
          {Array.from({ length: 12 }, (_, i) => (
            <span
              key={i}
              className={cn("size-1.5 rounded-full transition-colors duration-500", i < working ? "bg-[#5be49b]" : "bg-[#f3f1ec]/15")}
            />
          ))}
        </span>
        <span className="tabular-nums">{working} of 12</span> agents working
      </p>
    </div>
  )
}

/** The home page: the descent, the console, the three features, customers, numbers, pricing and questions. */
export function ApsisHome({ href = defaultApsisHref, className }: { href?: ApsisHref; className?: string }) {
  return (
    <Shell page="home" href={href} className={className}>
      <Hero href={href} />
      <Statement />
      <Console />
      {features.map((feature) => (
        <Feature key={feature.id} feature={feature} />
      ))}
      <Voices />
      <Numbers />
      <Pricing href={href} />
      <section aria-label="Questions" className="border-t border-[#f3f1ec]/10">
        <Frame>
          <Faq contactHref={outside.mail} />
        </Frame>
      </section>
      <Closing primaryHref={href("pricing")} secondaryHref={outside.docs} />
      <CrewPill />
    </Shell>
  )
}

/* -------------------------------------------------------------------------- */
/* Pricing page                                                                 */
/* -------------------------------------------------------------------------- */

function Cell({ value }: { value: string | boolean }) {
  if (typeof value === "string") return <>{value}</>
  return value ? (
    <>
      <Icon name="check" className="size-4 text-[#9fd0ff]" />
      <span className="sr-only">Included</span>
    </>
  ) : (
    <>
      <span aria-hidden className="text-[#8d877f]">
        —
      </span>
      <span className="sr-only">Not included</span>
    </>
  )
}

/** The pricing page: plans, what every plan includes, and every feature side by side. */
export function ApsisPricing({ href = defaultApsisHref, className }: { href?: ApsisHref; className?: string }) {
  return (
    <Shell page="pricing" href={href} className={className}>
      <section id="top" tabIndex={-1} aria-labelledby="apsis-pricing-title" className="outline-none">
        <Frame className="px-6 pt-32 pb-20 md:px-10 md:pt-40">
          <LiveRuns />
          <h1
            id="apsis-pricing-title"
            className="mt-7 max-w-[18ch] text-[clamp(40px,5.4vw,76px)] leading-[0.98] font-semibold tracking-[-0.05em]"
          >
            <span className="text-[#a39d95]">{pricing.heading[0]}</span> {pricing.heading[1]}
          </h1>
          <p className="mt-6 max-w-md text-[#a39d95]">{pricing.note}</p>
          <div className="mt-12">
            <Plans idPrefix="page-plans" onAction={(plan) => (plan.monthly === null ? outside.mail : outside.signIn)} />
          </div>
        </Frame>
      </section>
      <section aria-labelledby="apsis-included" className="border-t border-[#f3f1ec]/10">
        <Frame className="px-6 py-20 md:px-10">
          <h2 id="apsis-included" className="text-[clamp(28px,3vw,40px)] font-semibold tracking-[-0.04em]">
            In every plan
          </h2>
          <ul className="mt-10 grid border border-[#f3f1ec]/10 sm:grid-cols-2 lg:grid-cols-4">
            {pricing.included.map((item) => (
              <li key={item.title} className="border-[#f3f1ec]/10 p-6 max-lg:border-b sm:odd:border-r lg:border-r lg:last:border-r-0">
                <Icon name={item.icon} className="text-[#9fd0ff]" />
                <h3 className="mt-6 font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#a39d95]">{item.text}</p>
              </li>
            ))}
          </ul>
        </Frame>
      </section>
      <section aria-labelledby="apsis-compare" className="border-t border-[#f3f1ec]/10">
        <Frame className="px-6 py-20 md:px-10 lg:py-28">
          <h2 id="apsis-compare" className="text-[clamp(28px,3vw,40px)] font-semibold tracking-[-0.04em]">
            Every plan, line by line
          </h2>
          <div className="relative mt-10 overflow-x-auto" tabIndex={0} role="region" aria-label="Plan comparison, scrolls sideways">
            <table className="w-full min-w-[640px] table-fixed border-collapse text-left text-sm">
              <caption className="sr-only">Compare the Solo, Crew and Fleet plans</caption>
              <thead>
                <tr className="border-b border-[#f3f1ec]/14">
                  <th scope="col" className="w-[34%] py-4 font-normal text-[#a39d95]">
                    <span className="sr-only">Feature</span>
                  </th>
                  {pricing.plans.map((plan) => (
                    <th key={plan.name} scope="col" className={cn("py-4 text-base font-semibold", plan.featured && "text-[#9fd0ff]")}>
                      {plan.name}
                    </th>
                  ))}
                </tr>
              </thead>
              {pricing.compare.map((group) => (
                <tbody key={group.group}>
                  <tr>
                    <th scope="colgroup" colSpan={4} className={cn(label, "pt-10 pb-3 font-normal text-[#9fd0ff]")}>
                      {group.group}
                    </th>
                  </tr>
                  {group.rows.map((row) => (
                    <tr key={row.label} className="border-b border-[#f3f1ec]/8">
                      <th scope="row" className="py-3.5 pr-4 font-normal text-[#c9c4bc]">
                        {row.label}
                      </th>
                      {row.values.map((value, i) => (
                        <td key={i} className="py-3.5 pr-4">
                          <Cell value={value} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </Frame>
      </section>
      <section aria-label="Questions" className="border-t border-[#f3f1ec]/10">
        <Frame>
          <Faq contactHref={outside.mail} />
        </Frame>
      </section>
      <Closing primaryHref={outside.signIn} secondaryHref={outside.docs} />
    </Shell>
  )
}

/* -------------------------------------------------------------------------- */
/* About page                                                                   */
/* -------------------------------------------------------------------------- */

/** The about page: the story, what the team holds to, who they are and who they're hiring. */
export function ApsisAbout({ href = defaultApsisHref, className }: { href?: ApsisHref; className?: string }) {
  return (
    <Shell page="about" href={href} className={className}>
      <section id="top" tabIndex={-1} aria-labelledby="apsis-about-title" className="outline-none">
        <Frame className="px-6 pt-32 pb-16 md:px-10 md:pt-44">
          <h1
            id="apsis-about-title"
            className="max-w-[16ch] text-[clamp(42px,6vw,88px)] leading-[0.96] font-semibold tracking-[-0.055em] text-balance"
          >
            {about.heading}
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-[#a39d95]">{about.intro}</p>
        </Frame>
        <Frame className="border-t">
          <dl className="grid sm:grid-cols-2 lg:grid-cols-4">
            {about.facts.map((fact) => (
              <div
                key={fact.label}
                className="border-[#f3f1ec]/10 px-6 py-8 max-lg:border-b sm:odd:border-r lg:border-r lg:last:border-r-0 md:px-10"
              >
                <dt className={cn(label, "text-[#8d877f]")}>{fact.label}</dt>
                <dd className="mt-3 text-2xl font-semibold tracking-[-0.03em]">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </Frame>
      </section>
      <section aria-labelledby="apsis-story" className="border-t border-[#f3f1ec]/10">
        <Frame className="grid gap-10 px-6 py-24 md:px-10 lg:grid-cols-2 lg:py-32">
          <h2 id="apsis-story" className="max-w-[14ch] text-[clamp(34px,4vw,56px)] leading-[1.02] font-semibold tracking-[-0.045em]">
            {about.storyTitle}
          </h2>
          <div className="grid max-w-[56ch] gap-5 text-[17px] leading-relaxed text-[#c9c4bc]">
            {about.story.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </Frame>
      </section>
      <section aria-labelledby="apsis-principles" className="border-t border-[#f3f1ec]/10">
        <Frame className="px-6 pt-24 pb-10 md:px-10">
          <h2 id="apsis-principles" className="text-[clamp(30px,3.4vw,46px)] font-semibold tracking-[-0.04em]">
            {about.principlesTitle}
          </h2>
        </Frame>
        <Frame>
          <ol className="grid border-t border-[#f3f1ec]/10 sm:grid-cols-2 lg:grid-cols-4">
            {about.principles.map((rule, i) => (
              <li
                key={rule.label}
                className="border-[#f3f1ec]/10 px-6 py-10 max-lg:border-b sm:odd:border-r lg:border-r lg:last:border-r-0 md:px-8"
              >
                <p className={cn(mono, "flex justify-between text-[12px]")}>
                  <span className="text-[#8d877f]">{String(i + 1).padStart(2, "0")}</span>
                  <span className="tracking-[0.08em] text-[#9fd0ff] uppercase">{rule.label}</span>
                </p>
                <h3 className="mt-10 text-xl leading-snug font-semibold tracking-[-0.02em]">{rule.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[#a39d95]">{rule.text}</p>
              </li>
            ))}
          </ol>
        </Frame>
      </section>
      <section aria-labelledby="apsis-crew" className="border-t border-[#f3f1ec]/10">
        <Frame className="px-6 py-24 md:px-10 lg:py-32">
          <h2 id="apsis-crew" className="text-[clamp(30px,3.4vw,46px)] font-semibold tracking-[-0.04em]">
            {about.crewTitle}
          </h2>
          <ul className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {about.crew.map((person) => (
              <li key={person.name}>
                <img
                  src={portrait(person.photo, 600)}
                  alt={`${person.name}, ${person.role}`}
                  loading="lazy"
                  className="aspect-[4/5] w-full rounded-md object-cover grayscale"
                />
                <h3 className="mt-5 font-semibold">{person.name}</h3>
                <p className="text-sm text-[#9fd0ff]">{person.role}</p>
                <p className="mt-2 text-sm leading-relaxed text-[#a39d95]">{person.bio}</p>
              </li>
            ))}
          </ul>
        </Frame>
      </section>
      <section
        id="careers"
        tabIndex={-1}
        aria-labelledby="apsis-careers"
        className="scroll-mt-16 border-t border-[#f3f1ec]/10 outline-none"
      >
        <Frame className="px-6 py-24 md:px-10 lg:py-32">
          <p className={cn(label, "text-[#9fd0ff]")}>Careers</p>
          <h2
            id="apsis-careers"
            className="mt-5 max-w-[22ch] text-[clamp(30px,3.4vw,46px)] leading-[1.06] font-semibold tracking-[-0.04em]"
          >
            {about.careersTitle}
          </h2>
          <ul className="mt-12 border-t border-[#f3f1ec]/10">
            {about.careers.map((job) => (
              <li key={job.role} className="border-b border-[#f3f1ec]/10">
                <a
                  href={`${outside.mail}?subject=${encodeURIComponent(job.role)}`}
                  className="group grid items-center gap-2 py-6 transition-colors hover:bg-[#f3f1ec]/[0.03] focus-visible:bg-[#f3f1ec]/[0.05] focus-visible:outline-none sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:gap-6"
                >
                  <span className="text-lg font-medium tracking-[-0.01em] group-focus-visible:underline">{job.role}</span>
                  <span className="text-sm text-[#a39d95]">{job.team}</span>
                  <span className="text-sm text-[#a39d95]">{job.place}</span>
                  <Icon
                    name="out"
                    className="size-4 text-[#a39d95] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 max-sm:hidden"
                  />
                </a>
              </li>
            ))}
          </ul>
        </Frame>
      </section>
      <Closing primaryHref={href("pricing")} secondaryHref={outside.docs} />
    </Shell>
  )
}
