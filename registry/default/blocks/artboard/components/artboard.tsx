"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import {
  Collaborators,
  Corners,
  FrameLabel,
  glideTo,
  LayersPanel,
  Redline,
  ResizableHeadline,
  Sheet,
  useActiveSection,
  useClock,
  useLiveStatus,
  useReducedMotion,
  type HeadlineHandle,
} from "@/registry/default/blocks/artboard/components/artboard-canvas"
import {
  comments,
  contact,
  footer,
  hero,
  person,
  photo,
  projects,
  sections,
  versions,
  type Comment,
  type Project,
  type SectionId,
  type Version,
} from "@/registry/default/blocks/artboard/components/artboard-data"
import { Mini } from "@/registry/default/blocks/artboard/components/artboard-minis"

/**
 * Artboard: a product designer's portfolio laid out like an open design file.
 * The headline sits in a selection box you can resize, projects are frames
 * with a working piece of each product, testimonials are comment pins and the
 * career is a version history you can restore.
 */

const button =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-md px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3a55f0]"
const primary = cn(button, "bg-[#3a55f0] text-white hover:bg-[#2d47dc]")
const quiet = cn(button, "border border-[#d8d6cf] bg-white text-[#1c1b19] hover:bg-[#f1f0eb]")
const mono = "font-[family-name:var(--font-artboard-mono)]"

const CURRENT = versions[0]!.id

export function ArtboardHome({ className }: { className?: string }) {
  const reduced = useReducedMotion()
  const active = useActiveSection()
  const [onPage, setOnPage] = React.useState(CURRENT)
  const [story, setStory] = React.useState<string | null>(null)
  const [resume, setResume] = React.useState(false)
  const [menu, setMenu] = React.useState(false)
  const restored = versions.find((v) => v.id === onPage) ?? versions[0]!

  const go = (id: string) => {
    setMenu(false)
    // Let the menu dialog close (and give focus back) before moving focus on.
    window.requestAnimationFrame(() => glideTo(id, reduced))
  }
  const restore = (version: Version) => {
    setOnPage(version.id)
    glideTo("top", reduced)
  }

  return (
    <div
      className={cn("min-h-screen bg-[#eeede8] text-[#1c1b19] antialiased", className)}
      style={{ fontFamily: "var(--font-artboard, ui-sans-serif, system-ui, sans-serif)" }}
    >
      <TopBar onGo={go} onResume={() => setResume(true)} onMenu={() => setMenu(true)} />
      <LayersPanel active={active} onGo={go}>
        <ul className="my-0.5 ml-[1.1rem] border-l border-[#e4e2dc] pl-2">
          {projects.map((project) => (
            <li key={project.id}>
              <a
                href={`#work-${project.id}`}
                onClick={(event) => {
                  event.preventDefault()
                  go(`work-${project.id}`)
                }}
                className="block truncate rounded-[4px] px-2 py-1 text-[12.5px] text-[#5d5b55] hover:bg-[#f1f0eb] hover:text-[#1c1b19] focus-visible:outline-2 focus-visible:outline-[#3a55f0]"
              >
                {project.name}
              </a>
            </li>
          ))}
        </ul>
      </LayersPanel>

      <main className="pt-14 xl:pl-60">
        <Hero headline={restored.headline} reduced={reduced} onGo={go} onResume={() => setResume(true)} />
        <Work onStory={setStory} />
        <Comments />
        <History onPage={onPage} onRestore={restore} />
        <Contact onResume={() => setResume(true)} />
        <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[#d8d6cf] px-6 py-8 text-[13px] text-[#5d5b55] md:px-10">
          <span>&copy; 2026 {person.name}</span>
          <span>{footer.saved}</span>
          <span>{footer.note}</span>
        </footer>
      </main>

      <RestoreNotice version={restored} onUndo={() => setOnPage(CURRENT)} />
      <StorySheet id={story} onOpen={setStory} />
      <ResumeSheet open={resume} onClose={() => setResume(false)} />
      <Sheet open={menu} onClose={() => setMenu(false)} title="Menu" className="w-[min(100%-2rem,22rem)]">
        <nav aria-label="Sections">
          <ul className="-mx-2 flex flex-col">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  onClick={(event) => {
                    event.preventDefault()
                    go(section.id)
                  }}
                  className="block rounded-md px-2 py-2.5 text-base hover:bg-[#f1f0eb] focus-visible:outline-2 focus-visible:outline-[#3a55f0]"
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <button
          type="button"
          className={cn(quiet, "mt-4 w-full")}
          onClick={() => {
            setMenu(false)
            setResume(true)
          }}
        >
          Résumé
        </button>
      </Sheet>
    </div>
  )
}

/* ------------------------------------------------------------------ top bar */

function TopBar({ onGo, onResume, onMenu }: { onGo: (id: SectionId) => void; onResume: () => void; onMenu: () => void }) {
  const time = useClock(person.timeZone)
  return (
    <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-4 border-b border-[#d8d6cf] bg-white px-4 md:px-6">
      <a
        href="#top"
        onClick={(event) => {
          event.preventDefault()
          onGo("top")
        }}
        className="flex min-w-0 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3a55f0]"
      >
        <span
          aria-hidden
          className="grid size-7 shrink-0 place-items-center rounded-[6px] bg-[#3a55f0] text-[11px] font-semibold text-white"
        >
          {person.initials}
        </span>
        <span className="truncate text-sm font-medium">{person.name}</span>
        <span className="hidden text-sm text-[#5d5b55] sm:inline">/ Portfolio</span>
      </a>
      <nav aria-label="Main" className="ml-auto hidden items-center gap-1 md:flex">
        {sections.slice(1).map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            onClick={(event) => {
              event.preventDefault()
              onGo(section.id)
            }}
            className="rounded-md px-2.5 py-1.5 text-sm text-[#3f3d39] hover:bg-[#f1f0eb] hover:text-[#1c1b19] focus-visible:outline-2 focus-visible:outline-[#3a55f0]"
          >
            {section.label}
          </a>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-3 md:ml-0">
        <span data-clock className={cn("hidden min-w-[9.5rem] text-right text-[13px] text-[#5d5b55] tabular-nums lg:inline", mono)}>
          {time ? `${time} in ${person.city}` : ""}
        </span>
        <button type="button" onClick={onResume} className={cn(quiet, "max-sm:hidden")}>
          Résumé
        </button>
        <button type="button" onClick={onMenu} className={cn(quiet, "md:hidden")} aria-haspopup="dialog">
          Menu
        </button>
      </div>
    </header>
  )
}

/* --------------------------------------------------------------------- hero */

type Measure = { axis: "x" | "y"; from: number; to: number; at: number } | null

function Hero({
  headline,
  reduced,
  onGo,
  onResume,
}: {
  headline: string
  reduced: boolean
  onGo: (id: SectionId) => void
  onResume: () => void
}) {
  const stage = React.useRef<HTMLDivElement>(null)
  const handle = React.useRef<HeadlineHandle>(null)
  const box = React.useRef<HTMLDivElement>(null)
  const bio = React.useRef<HTMLParagraphElement>(null)
  const text = React.useRef<HTMLDivElement>(null)
  const picture = React.useRef<HTMLDivElement>(null)
  const [measure, setMeasure] = React.useState<Measure>(null)
  const [frame, setFrame] = React.useState("")

  // The frame's own size, shown in its label the way a design tool does.
  React.useEffect(() => {
    const element = stage.current
    if (!element) return
    const observer = new ResizeObserver(() => setFrame(`${element.offsetWidth} × ${element.offsetHeight}`))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // Hovering the bio measures the gap above it; hovering the portrait, the gap beside it.
  const show = (what: "bio" | "picture") => {
    const base = stage.current?.getBoundingClientRect()
    if (!base) return
    if (what === "bio") {
      const top = box.current?.getBoundingClientRect()
      const below = bio.current?.getBoundingClientRect()
      if (top && below) setMeasure({ axis: "y", from: top.bottom - base.top, to: below.top - base.top, at: below.left - base.left + 28 })
    } else {
      const left = text.current?.getBoundingClientRect()
      const right = picture.current?.getBoundingClientRect()
      if (left && right && right.left > left.right)
        setMeasure({ axis: "x", from: left.right - base.left, to: right.left - base.left, at: right.top - base.top + right.height / 2 })
    }
  }

  return (
    <section id="top" aria-label="Introduction" className="scroll-mt-14 px-4 pt-10 pb-6 md:px-10 md:pt-14">
      <FrameLabel end={frame}>Intro</FrameLabel>
      <div
        ref={stage}
        className="relative grid gap-10 overflow-hidden rounded-[3px] border border-[#d8d6cf] bg-white px-6 py-12 sm:px-10 md:py-16 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-14 lg:px-14 lg:py-20"
      >
        <div ref={text} className="min-w-0">
          <ResizableHeadline ref={handle} boxRef={box} text={headline} />
          <p
            ref={bio}
            onPointerEnter={() => show("bio")}
            onPointerLeave={() => setMeasure(null)}
            className="mt-8 max-w-xl text-[17px] leading-relaxed text-[#3f3d39]"
          >
            {hero.bio}
          </p>
          <p className="mt-6 flex items-center gap-2 text-[13px] text-[#5d5b55]">
            <span aria-hidden className="size-2 rounded-full bg-[#7a9a6a]" />
            {hero.status}
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            <a
              href="#work"
              onClick={(event) => {
                event.preventDefault()
                onGo("work")
              }}
              className={primary}
            >
              See the work
            </a>
            <button type="button" className={quiet} onClick={onResume}>
              Résumé
            </button>
          </div>
        </div>
        <div
          ref={picture}
          onPointerEnter={() => show("picture")}
          onPointerLeave={() => setMeasure(null)}
          className="group relative w-full max-w-[18rem] justify-self-start lg:w-72 lg:justify-self-end"
        >
          <FrameLabel end="480 × 600">juno.jpg</FrameLabel>
          <div className="relative">
            <img
              src={photo(person.photo, 480, 600)}
              alt={`${person.name}, smiling, in a white T-shirt against a white wall`}
              width={480}
              height={600}
              className="aspect-[4/5] w-full rounded-[2px] bg-[#e4e2dc] object-cover"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute -inset-px opacity-0 outline outline-[#3a55f0] transition-opacity group-hover:opacity-100"
            />
            <Corners className="opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
        </div>
        {measure ? <Redline {...measure} /> : null}
        <Collaborators stage={stage} headline={handle} reduced={reduced} />
      </div>
    </section>
  )
}

/* --------------------------------------------------------------------- work */

function SectionTitle({ id, label, end, children }: { id: string; label: string; end?: string; children: React.ReactNode }) {
  return (
    <div className="mb-8">
      <FrameLabel end={end}>{label}</FrameLabel>
      <h2
        id={id}
        data-heading
        tabIndex={-1}
        className="text-[clamp(2rem,4vw,3.25rem)] leading-[1.05] font-semibold tracking-[-0.03em] outline-none"
      >
        {children}
      </h2>
    </div>
  )
}

function Work({ onStory }: { onStory: (id: string) => void }) {
  return (
    <section id="work" aria-labelledby="work-title" className="scroll-mt-14 px-4 py-16 md:px-10 md:py-20">
      <SectionTitle id="work-title" label="Work" end={`${String(projects.length).padStart(2, "0")} frames`}>
        Selected work
      </SectionTitle>
      <ol className="flex flex-col gap-14">
        {projects.map((project, index) => (
          <ProjectFrame key={project.id} project={project} index={index} onStory={onStory} />
        ))}
      </ol>
    </section>
  )
}

function ProjectFrame({ project, index, onStory }: { project: Project; index: number; onStory: (id: string) => void }) {
  return (
    <li id={`work-${project.id}`} className="scroll-mt-20">
      <FrameLabel end={project.year}>
        {String(index + 1).padStart(2, "0")} {project.name}
      </FrameLabel>
      <article
        data-project={project.id}
        className="group relative grid rounded-[3px] border border-[#d8d6cf] bg-white outline outline-transparent focus-within:outline-[#3a55f0] hover:outline-[#3a55f0] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]"
      >
        <Corners className="opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100" />
        <div className="grid min-h-80 place-items-center border-b border-[#e4e2dc] bg-[#f6f5f1] px-5 py-10 sm:px-10 lg:border-r lg:border-b-0">
          <Mini kind={project.mini} />
        </div>
        <div className="flex flex-col p-6 sm:p-9">
          <h3 data-heading tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">
            {project.name}
          </h3>
          <p className="mt-3 max-w-prose text-[15px] leading-relaxed text-[#3f3d39]">{project.summary}</p>
          <dl className="mt-7 grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 gap-y-2.5 border-t border-[#e4e2dc] pt-5 text-sm">
            <dt className="text-[#5d5b55]">Discipline</dt>
            <dd>{project.discipline}</dd>
            <dt className="text-[#5d5b55]">Role</dt>
            <dd>{project.role}</dd>
            <dt className="text-[#5d5b55]">Timeline</dt>
            <dd>{project.timeline}</dd>
          </dl>
          <div className="mt-auto pt-8">
            <button type="button" className={quiet} onClick={() => onStory(project.id)} aria-haspopup="dialog">
              Read the case study
              <span className="sr-only"> about {project.name}</span>
              <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </button>
          </div>
        </div>
      </article>
    </li>
  )
}

function StorySheet({ id, onOpen }: { id: string | null; onOpen: (id: string | null) => void }) {
  const index = projects.findIndex((p) => p.id === id)
  const project = projects[index]
  const next = projects[(index + 1) % projects.length]!
  return (
    <Sheet open={!!project} onClose={() => onOpen(null)} title={project ? `${project.name}, ${project.year}` : ""}>
      {project ? (
        <div className="flex flex-col gap-6 text-[15px] leading-relaxed text-[#3f3d39]">
          <p className="text-[#1c1b19]">{project.summary}</p>
          {(
            [
              ["The problem", project.story.problem],
              ["What I did", project.story.work],
              ["What changed", project.story.result],
            ] as const
          ).map(([title, body]) => (
            <div key={title}>
              <h3 className="mb-1 text-sm font-semibold text-[#1c1b19]">{title}</h3>
              <p>{body}</p>
            </div>
          ))}
          <p className="text-[13px] text-[#5d5b55]">
            {project.role} · {project.discipline} · {project.timeline}
          </p>
          <div className="flex justify-end border-t border-[#e4e2dc] pt-4">
            <button type="button" className={quiet} onClick={() => onOpen(next.id)}>
              Next: {next.name}
            </button>
          </div>
        </div>
      ) : null}
    </Sheet>
  )
}

/* ----------------------------------------------------------------- comments */

function Comments() {
  return (
    <section id="comments" aria-labelledby="comments-title" className="scroll-mt-14 px-4 py-16 md:px-10 md:py-20">
      <SectionTitle id="comments-title" label="Comments" end={`${comments.length} threads`}>
        Left in the comments
      </SectionTitle>
      <ul className="grid gap-5 md:grid-cols-2">
        {comments.map((comment, index) => (
          <CommentPin key={comment.name} comment={comment} number={index + 1} />
        ))}
      </ul>
    </section>
  )
}

function CommentPin({ comment, number }: { comment: Comment; number: number }) {
  const [agreed, setAgreed] = React.useState(false)
  const count = comment.plusOnes + (agreed ? 1 : 0)
  return (
    <li className="relative rounded-lg border border-[#d8d6cf] bg-white p-5 pl-[4.25rem] shadow-[0_1px_0_rgb(0_0_0/0.03)]">
      <span
        aria-hidden
        className="absolute top-5 left-4 size-9 overflow-hidden rounded-full rounded-bl-[3px] border-2 border-[#3a55f0] bg-[#e4e2dc]"
      >
        <img src={photo(comment.photo, 72)} alt="" width={72} height={72} loading="lazy" className="size-full object-cover" />
      </span>
      <figure>
        <figcaption className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
          <span className="font-medium text-[#1c1b19]">{comment.name}</span>
          <span className="text-[#5d5b55]">{comment.role}</span>
          <span className="text-[#5d5b55]">
            <span aria-hidden>· </span>
            {comment.when}
          </span>
          <span className="sr-only">, comment {number}</span>
        </figcaption>
        <blockquote className="mt-2 text-[15px] leading-relaxed">{comment.text}</blockquote>
      </figure>
      <button
        type="button"
        aria-pressed={agreed}
        onClick={() => setAgreed((a) => !a)}
        className={cn(
          "mt-4 inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3a55f0]",
          agreed ? "border-[#3a55f0] bg-[#e8ecfe] text-[#2d47dc]" : "border-[#d8d6cf] text-[#3f3d39] hover:bg-[#f1f0eb]",
        )}
      >
        <span>+1</span>
        <span>{count}</span>
      </button>
      {comment.reply ? (
        <div className="mt-4 flex items-start gap-2.5 border-t border-[#e4e2dc] pt-4 text-[14px]">
          <span
            aria-hidden
            className="grid size-6 shrink-0 place-items-center rounded-full bg-[#3a55f0] text-[10px] font-semibold text-white"
          >
            {person.initials}
          </span>
          <p>
            <span className="font-medium">Juno</span> <span className="text-[#3f3d39]">{comment.reply}</span>
          </p>
        </div>
      ) : null}
    </li>
  )
}

/* ------------------------------------------------------------------ history */

function History({ onPage, onRestore }: { onPage: string; onRestore: (version: Version) => void }) {
  const [selected, setSelected] = React.useState(CURRENT)
  const version = versions.find((v) => v.id === selected) ?? versions[0]!
  return (
    <section id="history" aria-labelledby="history-title" className="scroll-mt-14 px-4 py-16 md:px-10 md:py-20">
      <SectionTitle id="history-title" label="History" end={`${versions.length} versions`}>
        Version history
      </SectionTitle>
      <div className="grid overflow-hidden rounded-[3px] border border-[#d8d6cf] bg-white md:grid-cols-[19rem_minmax(0,1fr)]">
        <ol aria-label="Versions" className="border-b border-[#e4e2dc] p-2 md:border-r md:border-b-0">
          {versions.map((v, index) => (
            <li key={v.id} className="relative">
              {index < versions.length - 1 ? (
                <span aria-hidden className="absolute top-7 bottom-[-0.6rem] left-[1.15rem] w-px bg-[#d8d6cf]" />
              ) : null}
              <button
                type="button"
                aria-pressed={selected === v.id}
                onClick={() => setSelected(v.id)}
                className={cn(
                  "relative flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#3a55f0]",
                  selected === v.id ? "bg-[#e8ecfe]" : "hover:bg-[#f1f0eb]",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "mt-1.5 size-2.5 shrink-0 rounded-full border-2",
                    v.id === onPage ? "border-[#3a55f0] bg-[#3a55f0]" : "border-[#9e9b93] bg-white",
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">
                    {v.label} <span className="font-normal text-[#5d5b55]">· {v.dates}</span>
                  </span>
                  <span className="block truncate text-[13px] text-[#5d5b55]">{v.place}</span>
                </span>
                {v.id === onPage ? <span className="mt-0.5 shrink-0 text-[11px] font-medium text-[#2d47dc]">On the page</span> : null}
              </button>
            </li>
          ))}
        </ol>
        <div className="flex flex-col p-6 sm:p-9" data-version={version.id}>
          <p className={cn("text-xs text-[#5d5b55]", mono)}>
            {version.label} · {version.dates}
          </p>
          <h3 className="mt-2 text-2xl font-semibold tracking-tight">{version.title}</h3>
          <p className="text-[15px] text-[#3f3d39]">{version.place}</p>
          <ul className="mt-5 flex list-disc flex-col gap-1.5 pl-5 text-[15px] text-[#3f3d39] marker:text-[#9e9b93]">
            {version.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
          <div className="mt-7 rounded-md bg-[#f6f5f1] p-4">
            <p className="text-xs text-[#5d5b55]">The headline in this version</p>
            <p className="mt-1 text-lg leading-snug font-semibold tracking-tight">“{version.headline}”</p>
          </div>
          <div className="mt-6">
            {version.id === onPage ? (
              <p className="text-sm text-[#5d5b55]">This version is on the page now.</p>
            ) : (
              <button type="button" className={primary} onClick={() => onRestore(version)}>
                Restore this version
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function RestoreNotice({ version, onUndo }: { version: Version; onUndo: () => void }) {
  const restored = version.id !== CURRENT
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      {restored ? (
        <div className="pointer-events-auto flex items-center gap-4 rounded-lg bg-[#1c1b19] py-2 pr-2 pl-4 text-sm text-white shadow-xl">
          <span>
            Restored {version.label} from {version.dates}.
          </span>
          <button
            type="button"
            onClick={onUndo}
            className="h-8 rounded-md bg-white/10 px-3 text-sm font-medium hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white"
          >
            Back to {CURRENT}
          </button>
        </div>
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ contact */

function Contact({ onResume }: { onResume: () => void }) {
  const [copied, setCopied] = React.useState("")
  const [live, used] = useLiveStatus()
  const copy = async () => {
    used()
    try {
      await navigator.clipboard.writeText(person.email)
      setCopied("Copied the address.")
    } catch {
      setCopied("Couldn’t copy. Select the address above instead.")
    }
  }
  return (
    <section id="contact" aria-labelledby="contact-title" className="scroll-mt-14 px-4 py-16 md:px-10 md:py-20">
      <FrameLabel end="Ready to export">Contact</FrameLabel>
      <div className="relative rounded-[3px] border border-[#d8d6cf] bg-white px-6 py-12 outline outline-[#3a55f0] sm:px-10 md:py-16 lg:px-14">
        <Corners />
        <h2
          id="contact-title"
          data-heading
          tabIndex={-1}
          className="text-[clamp(2.6rem,6vw,5rem)] leading-none font-semibold tracking-[-0.04em] outline-none"
        >
          {contact.heading}
        </h2>
        <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-[#3f3d39]">{contact.text}</p>
        <a
          href={`mailto:${person.email}`}
          className="mt-8 inline-block text-[clamp(1.25rem,3vw,2rem)] font-semibold tracking-tight break-all underline decoration-[#3a55f0] decoration-2 underline-offset-[6px] hover:text-[#2d47dc] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3a55f0]"
        >
          {person.email}
        </a>
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <button type="button" className={primary} onClick={copy}>
            Copy email
          </button>
          <a href={`mailto:${person.email}?subject=${encodeURIComponent("A project")}`} className={quiet}>
            Start an email
          </a>
          <button type="button" className={quiet} onClick={onResume} aria-haspopup="dialog">
            Résumé
          </button>
        </div>
        <p aria-live={live} className="mt-3 min-h-5 text-[13px] text-[#5d5b55]">
          {copied}
        </p>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------- résumé */

const SKILLS = [
  "Product and interaction design",
  "Design systems",
  "Prototyping in code (React, TypeScript)",
  "User research and usability testing",
  "Running workshops and critiques",
]

function ResumeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const work = versions.filter((v) => !["v2", "v1"].includes(v.id))
  const school = versions.find((v) => v.id === "v2")!
  return (
    <Sheet open={open} onClose={onClose} title={`${person.name}, résumé`}>
      <div className="flex flex-col gap-7 text-[15px] leading-relaxed">
        <p className="text-[#3f3d39]">
          {person.role} in {person.city} ·{" "}
          <a href={`mailto:${person.email}`} className="underline decoration-[#3a55f0] underline-offset-2">
            {person.email}
          </a>
        </p>
        <div>
          <h3 className="mb-3 text-sm font-semibold">Experience</h3>
          <ul className="flex flex-col gap-4">
            {work.map((v) => (
              <li key={v.id}>
                <p className="flex flex-wrap justify-between gap-x-4">
                  <span className="font-medium">
                    {v.title}, {v.place}
                  </span>
                  <span className="text-[13px] text-[#5d5b55] tabular-nums">{v.dates}</span>
                </p>
                <p className="text-[14px] text-[#3f3d39]">{v.notes.join(". ")}.</p>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold">Education</h3>
          <p className="flex flex-wrap justify-between gap-x-4">
            <span className="font-medium">
              {school.title}, {school.place}
            </span>
            <span className="text-[13px] text-[#5d5b55] tabular-nums">{school.dates}</span>
          </p>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold">Skills</h3>
          <ul className="flex flex-wrap gap-1.5">
            {SKILLS.map((skill) => (
              <li key={skill} className="rounded-full border border-[#d8d6cf] px-2.5 py-0.5 text-[13px] text-[#3f3d39]">
                {skill}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Sheet>
  )
}
