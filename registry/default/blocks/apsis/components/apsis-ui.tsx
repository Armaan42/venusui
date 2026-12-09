"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import { closing, faq as faqData, pricing, type Mark, type Plan } from "./apsis-data"
import { softwareRendering, useOnScreen, useReducedMotion, useSeen } from "./apsis-motion"

/* -------------------------------------------------------------------------- */
/* Colours and shared classes                                                  */
/* -------------------------------------------------------------------------- */

/**
 * The palette, fixed in light and dark: warm black, off-white type, one ice
 * blue accent and a status green. Search and replace to change it.
 */
export const tone = {
  page: "bg-[#0d0c0b] text-[#f3f1ec]",
  muted: "text-[#a39d95]",
  faint: "text-[#8d877f]",
  accent: "text-[#9fd0ff]",
  line: "border-[#f3f1ec]/10",
  panel: "bg-[#151311]",
}

export const button = {
  base: "inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium whitespace-nowrap transition-[background-color,color,border-color,transform] duration-200 focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0c0b] focus-visible:outline-none active:scale-[0.98]",
  light: "bg-[#f3f1ec] text-[#0d0c0b] hover:bg-white",
  dark: "border border-[#f3f1ec]/14 bg-[#151311] text-[#f3f1ec] hover:border-[#f3f1ec]/30 hover:bg-[#1c1a17]",
}

export const label = "font-[family-name:var(--font-apsis-mono,ui-monospace)] text-[12px] tracking-[0.08em] uppercase"

/** The bordered column every section sits in, with the faint guide lines down both sides. */
export function Frame({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn("mx-auto w-full max-w-[1312px] border-x border-[#f3f1ec]/8", className)} {...props}>
      {children}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Logo and icons                                                              */
/* -------------------------------------------------------------------------- */

/** An orbit with its closest point marked: the apsis. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-7", className)}>
      <ellipse cx="16" cy="16" rx="13" ry="6.5" transform="rotate(-24 16 16)" fill="none" stroke="#9fd0ff" strokeWidth="1.6" />
      <circle cx="16" cy="16" r="4.6" fill="#0d0c0b" stroke="#f3f1ec" strokeWidth="1.4" />
      <circle cx="27.6" cy="10.8" r="2.2" fill="#f3f1ec" />
    </svg>
  )
}

const iconPaths: Record<string, React.ReactNode> = {
  scale: (
    <>
      <path d="M12 4v16M6 20h12M5 8h14" />
      <path d="M5 8l-2.5 5.5a2.5 2.5 0 0 0 5 0L5 8zM19 8l-2.5 5.5a2.5 2.5 0 0 0 5 0L19 8z" />
    </>
  ),
  memory: (
    <>
      <rect x="5" y="5" width="14" height="14" rx="2.5" />
      <path d="M9 2.5v2.5M15 2.5v2.5M9 19v2.5M15 19v2.5M2.5 9h2.5M2.5 15h2.5M19 9h2.5M19 15h2.5M9 9h6v6H9z" />
    </>
  ),
  plug: <path d="M9 3v5M15 3v5M6.5 8h11v3.5a5.5 5.5 0 0 1-11 0V8zM12 17v4" />,
  shield: (
    <>
      <path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6L12 3z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  bell: <path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5l1.5-1.5zM10 20.5a2.2 2.2 0 0 0 4 0" />,
  seal: (
    <>
      <circle cx="12" cy="10" r="6" />
      <path d="M9 15.2L8 21l4-2 4 2-1-5.8M10 10l1.4 1.4L14.2 8.6" />
    </>
  ),
  pulse: <path d="M3 12h4l2.5-6 4 12 2.5-6H21" />,
  rewind: (
    <>
      <path d="M11 6l-7 6 7 6V6zM20 6l-7 6 7 6V6z" />
    </>
  ),
  compare: (
    <>
      <circle cx="6.5" cy="6" r="2.5" />
      <circle cx="17.5" cy="18" r="2.5" />
      <path d="M6.5 8.5V15a3 3 0 0 0 3 3h5.5M17.5 15.5V9a3 3 0 0 0-3-3H9" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  out: <path d="M7 17L17 7M9 7h8v8" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  menu: <path d="M4 8h16M4 16h16" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  down: <path d="M6 9l6 6 6-6" />,
  left: <path d="M15 6l-6 6 6 6" />,
  right: <path d="M9 6l6 6-6 6" />,
  send: <path d="M12 19V5M6 11l6-6 6 6" />,
  replay: <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" />,
}

export function Icon({ name, className }: { name: keyof typeof iconPaths | string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-5 shrink-0", className)}
    >
      {iconPaths[name]}
    </svg>
  )
}

/** The made-up integrations' marks. */
export function IntegrationMark({ mark, className }: { mark: Mark; className?: string }) {
  const shapes: Record<Mark, React.ReactNode> = {
    ring: (
      <>
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none" />
      </>
    ),
    branch: (
      <>
        <circle cx="7" cy="5.5" r="2.2" />
        <circle cx="7" cy="18.5" r="2.2" />
        <circle cx="17" cy="8" r="2.2" />
        <path d="M7 7.7v8.6M17 10.2c0 4-4 4.5-9 6.5" />
      </>
    ),
    bars: <path d="M5 19V11M10 19V6M15 19v-9M20 19V4" strokeWidth="2.6" />,
    quill: <path d="M5 19c3-7 7-11.5 14-14-1 6-4.5 10.5-11 12.5M5 19l4-4" />,
    stack: <path d="M12 3.5l8.5 4.5-8.5 4.5L3.5 8 12 3.5zM3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5" />,
    pulse: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="4" />
        <path d="M6.5 12h3l1.5-3.5 2.5 7 1.5-3.5h2.5" />
      </>
    ),
    wave: <path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0" />,
    wheel: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 3.5v17M3.5 12h17M6 6l12 12M18 6L6 18" strokeWidth="1.2" />
      </>
    ),
    page: (
      <>
        <path d="M6 3h8.5L19 7.5V21H6z" />
        <path d="M9 11h7M9 14.5h7M9 18h4" />
      </>
    ),
    spark: <path d="M12 2.5l2.2 7.3 7.3 2.2-7.3 2.2L12 21.5l-2.2-7.3L2.5 12l7.3-2.2z" />,
  }
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-6 shrink-0", className)}
    >
      {shapes[mark]}
    </svg>
  )
}

/* -------------------------------------------------------------------------- */
/* Words that light up as you scroll                                           */
/* -------------------------------------------------------------------------- */

/**
 * Lines of text whose words brighten one by one as the block scrolls up the
 * screen; words still to come are dim (still 3:1 against the page, as large
 * text needs) and slightly soft. The text itself is
 * ordinary text, so screen readers and search read it whole.
 *
 * `start` lines are bright from the outset (for a heading that leads in).
 */
export function LightUp({
  lines,
  as: Tag = "h2",
  className,
  lineClassName,
  lit = 0,
  id,
}: {
  lines: string[]
  as?: "h1" | "h2" | "p"
  className?: string
  lineClassName?: string
  /** How many of the first lines are lit from the start. */
  lit?: number
  id?: string
}) {
  const ref = React.useRef<HTMLHeadingElement>(null)
  const reduce = useReducedMotion()
  const words = lines.slice(lit).reduce((count, line) => count + line.split(" ").length, 0)

  React.useEffect(() => {
    const element = ref.current
    if (!element) return
    if (reduce) {
      element.style.setProperty("--lit", "1")
      return
    }
    let frame = 0
    const measure = () => {
      frame = 0
      const rect = element.getBoundingClientRect()
      const vh = window.innerHeight
      // Starts as the block's top passes 85% down the screen; done when its bottom reaches 45%.
      const progress = (vh * 0.85 - rect.top) / Math.max(1, rect.height + vh * 0.4)
      element.style.setProperty("--lit", String(Math.min(1, Math.max(0, progress))))
    }
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener("scroll", queue, { passive: true })
    window.addEventListener("resize", queue)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", queue)
      window.removeEventListener("resize", queue)
    }
  }, [reduce])

  let index = 0
  return (
    <Tag ref={ref} id={id} className={className} style={{ "--lit": "0" } as React.CSSProperties}>
      {lines.map((line, row) => (
        <span key={row} className={cn("block", lineClassName)}>
          {line.split(" ").map((word, w) => {
            if (row < lit) return <React.Fragment key={w}>{word} </React.Fragment>
            const i = index++
            const amount = `clamp(0, calc(var(--lit) * ${words + 2} - ${i}), 1)`
            return (
              <React.Fragment key={w}>
                <span
                  className="inline-block"
                  style={{
                    opacity: `calc(0.42 + 0.58 * ${amount})`,
                    filter: `blur(calc((1 - ${amount}) * 3px))`,
                  }}
                >
                  {word}
                </span>{" "}
              </React.Fragment>
            )
          })}
        </span>
      ))}
    </Tag>
  )
}

/* -------------------------------------------------------------------------- */
/* Numbers that count up                                                       */
/* -------------------------------------------------------------------------- */

export function CountUp({
  value,
  decimals = 0,
  suffix = "",
  className,
}: {
  value: number
  decimals?: number
  suffix?: string
  className?: string
}) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const seen = useSeen(ref)
  const reduce = useReducedMotion()
  const [shown, setShown] = React.useState(value)
  const armed = React.useRef(false)

  // Below the fold at first paint: start from zero (it's off screen, so nobody sees the jump).
  React.useEffect(() => {
    const element = ref.current
    if (!element || reduce) return
    if (element.getBoundingClientRect().top > window.innerHeight) {
      armed.current = true
      const id = requestAnimationFrame(() => setShown(0))
      return () => cancelAnimationFrame(id)
    }
  }, [reduce])

  React.useEffect(() => {
    if (!seen || !armed.current) return
    armed.current = false
    let raf = 0
    const begin = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - begin) / 1400)
      setShown(value * (1 - Math.pow(1 - t, 3)))
      if (t < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [seen, value])

  const text = `${shown < 0 ? "−" : ""}${Math.abs(shown).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`
  const final = `${value < 0 ? "−" : ""}${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`
  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      <span aria-hidden>{text}</span>
      <span className="sr-only">{final}</span>
    </span>
  )
}

/* -------------------------------------------------------------------------- */
/* Marquee                                                                      */
/* -------------------------------------------------------------------------- */

export function Marquee({ items }: { items: readonly { name: string; mark: Mark }[] }) {
  const row = (copy: boolean) => (
    <ul
      aria-hidden={copy || undefined}
      className="flex shrink-0 items-center gap-14 pr-14 motion-safe:animate-[apsis-marquee_38s_linear_infinite] group-hover:[animation-play-state:paused]"
    >
      {items.map((item) => (
        <li key={item.name} className="flex items-center gap-2.5 text-[#c9c4bc]">
          <IntegrationMark mark={item.mark} />
          <span className="text-[19px] font-semibold tracking-[-0.02em]">{item.name}</span>
        </li>
      ))}
    </ul>
  )
  return (
    <div className="group flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)] motion-reduce:flex-wrap">
      {row(false)}
      <div className="contents motion-reduce:hidden">{row(true)}</div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Pricing                                                                      */
/* -------------------------------------------------------------------------- */

export function Plans({ onAction, idPrefix = "plans" }: { onAction: (plan: Plan) => string; idPrefix?: string }) {
  const [yearly, setYearly] = React.useState(true)
  return (
    <div>
      <div role="group" aria-label="Billing" className="inline-flex rounded-xl border border-[#f3f1ec]/12 bg-[#151311] p-1">
        {[false, true].map((option) => (
          <button
            key={String(option)}
            type="button"
            aria-pressed={yearly === option}
            onClick={() => setYearly(option)}
            className={cn(
              "flex h-9 items-center gap-2 rounded-lg px-4 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-[#9fd0ff] focus-visible:outline-none",
              yearly === option ? "bg-[#f3f1ec] text-[#0d0c0b]" : "text-[#a39d95] hover:text-[#f3f1ec]",
            )}
          >
            {option ? "Yearly" : "Monthly"}
            {option ? (
              <span className="rounded bg-[#5be49b] px-1.5 py-0.5 font-[family-name:var(--font-apsis-mono,ui-monospace)] text-[11px] text-[#06210f]">
                Save 20%
              </span>
            ) : null}
          </button>
        ))}
      </div>
      <div className="mt-6 grid border border-[#f3f1ec]/10 md:grid-cols-3">
        {pricing.plans.map((plan) => {
          const price = yearly ? plan.yearly : plan.monthly
          const titleId = `${idPrefix}-${plan.name.toLowerCase()}`
          return (
            <section
              key={plan.name}
              aria-labelledby={titleId}
              className={cn(
                "relative flex flex-col p-7 max-md:border-b max-md:last:border-b-0 md:border-r md:last:border-r-0",
                "border-[#f3f1ec]/10",
                plan.featured && "bg-[linear-gradient(180deg,rgba(159,208,255,0.09),transparent_60%)]",
              )}
            >
              {plan.featured ? <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-[#9fd0ff]" /> : null}
              <div className="flex items-center justify-between gap-3">
                <h3 id={titleId} className="text-xl font-semibold tracking-[-0.02em]">
                  {plan.name}
                </h3>
                {plan.featured ? (
                  <span className="rounded bg-[#9fd0ff] px-2 py-1 font-[family-name:var(--font-apsis-mono,ui-monospace)] text-[11px] text-[#071426]">
                    Most teams
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-sm text-[#a39d95]">{plan.blurb}</p>
              <p className="mt-8 flex items-baseline gap-2 border-b border-[#f3f1ec]/10 pb-7">
                <span className="text-5xl font-semibold tracking-[-0.04em] tabular-nums">{price === null ? "Custom" : `$${price}`}</span>
                <span className="text-sm text-[#a39d95]">{plan.unit}</span>
              </p>
              <ul className="mt-6 grid gap-3 text-sm">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-3">
                    <Icon name="check" className={cn("size-4", plan.featured ? "text-[#9fd0ff]" : "text-[#c9c4bc]")} />
                    {feature}
                  </li>
                ))}
              </ul>
              <span aria-hidden className="flex-1" />
              <a href={onAction(plan)} className={cn(button.base, "mt-8 w-full", plan.featured ? button.light : button.dark)}>
                {plan.cta}
              </a>
            </section>
          )
        })}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Questions                                                                    */
/* -------------------------------------------------------------------------- */

export function Faq({ contactHref }: { contactHref: string }) {
  const [open, setOpen] = React.useState<number | null>(null)
  const base = React.useId()
  return (
    <div className="grid gap-12 px-6 py-24 md:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:py-32">
      <div>
        <h2 className="text-[clamp(34px,4vw,48px)] leading-[1.02] font-semibold tracking-[-0.04em]">{faqData.heading}</h2>
        <p className="mt-5 max-w-sm text-[#a39d95]">{faqData.intro}</p>
        <a
          href={contactHref}
          className="group mt-6 inline-flex items-center gap-3 text-sm font-medium focus-visible:underline focus-visible:outline-none"
        >
          {faqData.link}
          <span className="grid size-7 place-items-center rounded-full border border-[#f3f1ec]/20 transition-colors group-hover:border-[#f3f1ec]/50">
            <Icon name="out" className="size-3.5" />
          </span>
        </a>
      </div>
      <ul className="border-t border-[#f3f1ec]/10">
        {faqData.items.map((item, i) => {
          const isOpen = open === i
          return (
            <li key={item.q} className="border-b border-[#f3f1ec]/10">
              <h3>
                <button
                  type="button"
                  id={`${base}-q${i}`}
                  aria-expanded={isOpen}
                  aria-controls={`${base}-a${i}`}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="group flex w-full items-center justify-between gap-6 py-6 text-left text-[17px] font-medium tracking-[-0.01em] focus-visible:outline-none"
                >
                  <span className="group-focus-visible:underline">{item.q}</span>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border border-[#f3f1ec]/20 transition-colors group-hover:border-[#f3f1ec]/50">
                    <Icon name={isOpen ? "minus" : "plus"} className="size-4" />
                  </span>
                </button>
              </h3>
              <div
                id={`${base}-a${i}`}
                role="region"
                aria-labelledby={`${base}-q${i}`}
                hidden={!isOpen}
                className="max-w-2xl pb-7 text-[15px] leading-relaxed text-[#a39d95] motion-safe:animate-[apsis-rise_0.35s_ease-out]"
              >
                {item.a}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* The closing call to action, with light falling inwards                       */
/* -------------------------------------------------------------------------- */

function InfallCanvas() {
  const ref = React.useRef<HTMLCanvasElement>(null)
  const on = useOnScreen(ref)
  const reduce = useReducedMotion()
  React.useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const slow = softwareRendering()
    const ctx = canvas.getContext("2d", slow ? { willReadFrequently: true } : undefined)
    if (!ctx) return
    // Streaks of light, each on its own line towards the middle.
    const streaks = Array.from({ length: 150 }, (_, i) => ({
      angle: (i / 150) * Math.PI * 2 + Math.sin(i * 12.9898) * 0.05,
      speed: 0.04 + ((i * 7919) % 100) / 1600,
      offset: ((i * 104729) % 1000) / 1000,
      length: 0.06 + ((i * 31) % 17) / 100,
    }))
    let raf = 0
    let begin = 0
    const draw = (now: number) => {
      const rect = canvas.getBoundingClientRect()
      const dpr = slow ? 1 : Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.round(rect.width * dpr)
      const h = Math.round(rect.height * dpr)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      if (!begin) begin = now
      const t = reduce ? 0 : (now - begin) / 1000
      ctx.clearRect(0, 0, w, h)
      const cx = w / 2
      const cy = h * 0.56
      const reach = Math.hypot(w, h) * 0.62
      const hole = Math.min(w, h) * 0.16
      ctx.lineWidth = dpr
      for (const s of streaks) {
        const travel = (s.offset + t * s.speed) % 1
        const outer = hole + (1 - travel) * reach
        const inner = Math.max(hole, outer - s.length * reach)
        const alpha = Math.min(1, travel * 3) * (1 - travel) * 0.55
        ctx.strokeStyle = `rgba(214,226,255,${alpha.toFixed(3)})`
        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(s.angle) * outer, cy + Math.sin(s.angle) * outer)
        ctx.lineTo(cx + Math.cos(s.angle) * inner, cy + Math.sin(s.angle) * inner)
        ctx.stroke()
      }
      const glow = ctx.createRadialGradient(cx, cy, hole * 0.7, cx, cy, hole * 1.6)
      glow.addColorStop(0, "rgba(0,0,0,1)")
      glow.addColorStop(0.55, "rgba(159,208,255,0.10)")
      glow.addColorStop(1, "rgba(159,208,255,0)")
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(cx, cy, hole * 1.6, 0, Math.PI * 2)
      ctx.fill()
    }
    const tick = (now: number) => {
      draw(now)
      if (!reduce && !slow) raf = requestAnimationFrame(tick)
    }
    if (on) raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [on, reduce])
  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" />
}

export function Closing({ primaryHref, secondaryHref }: { primaryHref: string; secondaryHref: string }) {
  return (
    <section
      aria-labelledby="apsis-closing"
      className="relative overflow-hidden border-t border-[#f3f1ec]/10 px-6 py-36 text-center md:py-48"
    >
      <InfallCanvas />
      <div className="relative">
        <h2 id="apsis-closing" className="text-[clamp(48px,8vw,112px)] leading-[0.95] font-semibold tracking-[-0.05em]">
          {closing.heading}
        </h2>
        <p className="mx-auto mt-6 max-w-md text-lg text-[#a39d95]">
          {closing.body[0]}
          <br />
          {closing.body[1]}
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <a href={primaryHref} className={cn(button.base, button.light)}>
            {closing.primary}
            <Icon name="out" className="size-4" />
          </a>
          <a href={secondaryHref} className={cn(button.base, button.dark)}>
            {closing.secondary}
            <Icon name="arrow" className="size-4" />
          </a>
        </div>
      </div>
    </section>
  )
}
