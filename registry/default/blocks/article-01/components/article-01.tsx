"use client"

import * as React from "react"

import { HoverCard } from "@/registry/default/ui/hover-card"

// Sample photo. Swap in your own. The article and writer are made up, and the advice is general, not a safety guide.
const photo = (id: string, width: number, height: number) =>
  `https://images.unsplash.com/photo-${id}?w=${width}&h=${height}&fit=crop&auto=format&q=78`

const SECTIONS = [
  {
    id: "before-you-reach-it",
    title: "Before you reach the fall",
    body: [
      "You usually hear a waterfall before you see it, and that sound is your first reading. A steady hiss means the river is running as normal. A deep, uneven roar after a night of rain means more water is coming over than the path was built for.",
      "Check the last day of weather, not just today. Rain that fell on the tops at night often reaches the fall by late morning, long after the sky has cleared where you are standing.",
    ],
  },
  {
    id: "look-at-the-rock",
    title: "Look at the rock, not the water",
    body: [
      "The water draws your eye, but the rock tells you more. Dark, shining stone on the path means the spray reaches it, and wet stone near a fall is often coated in a thin film of algae that is far slicker than it looks.",
      "Find the dry line. There is usually a route a step or two further from the pool where the rock is pale and rough. If there is no dry line at all, the spray is reaching further than usual.",
    ],
  },
  {
    id: "listen-for-the-change",
    title: "Listen for the change",
    body: [
      "Stop for a full minute before you cross. If the sound grows while you wait, or the water turns from clear to brown, the river is rising. Rising water near a fall can climb faster than you can walk back.",
    ],
  },
  {
    id: "crossing-below",
    title: "Crossing below the pool",
    body: [
      "Unclip your hip belt so you can drop the pack if you slip. Face upstream, keep three points of contact on the rock, and move one hand or foot at a time.",
      "Cross one at a time. The person waiting watches the water and calls out anything that changes, rather than watching the person crossing.",
    ],
  },
  {
    id: "when-to-turn-back",
    title: "When to turn back",
    body: [
      "Turn back if the spray reaches the path, if the water is brown, or if anyone in the group is unsure. The fall will be there next week, and the walk back is never wasted: you saw the river at its fullest.",
    ],
  },
]

function Author() {
  return (
    <HoverCard
      align="start"
      trigger={
        <a href="#writers/ines-okafor" className="font-medium text-foreground underline-offset-4 hover:underline">
          Ines Okafor
        </a>
      }
    >
      <span className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium text-muted-foreground"
        >
          IO
        </span>
        <span className="block">
          <span className="block font-medium">Ines Okafor</span>
          <span className="block text-muted-foreground">Mountain guide, 14 years</span>
        </span>
      </span>
      <span className="mt-3 block text-muted-foreground">
        Leads river and gorge walks in the northern valleys and writes our field notes on water and weather.
      </span>
      <span className="mt-3 flex gap-4">
        <a href="#writers/ines-okafor" className="font-medium underline-offset-4 hover:underline">
          More from Ines
        </a>
        <a href="#guided-walks" className="font-medium underline-offset-4 hover:underline">
          Walk with Ines
        </a>
      </span>
    </HoverCard>
  )
}

/**
 * A long-form article page: header, photo, a contents list that follows your
 * reading position, and an author preview card.
 */
export function Article01() {
  const [current, setCurrent] = React.useState(SECTIONS[0].id)
  const [copied, setCopied] = React.useState("")

  // Highlight the last section whose heading has passed the top 40% of the screen.
  React.useEffect(() => {
    const headings = SECTIONS.map((s) => document.getElementById(s.id)).filter((el): el is HTMLElement => el !== null)
    const update = () => {
      const line = window.innerHeight * 0.4
      const passed = headings.filter((h) => h.getBoundingClientRect().top <= line)
      setCurrent((passed[passed.length - 1] ?? headings[0])?.id ?? SECTIONS[0].id)
    }
    const observer = new IntersectionObserver(update, { rootMargin: "0px 0px -60% 0px" })
    for (const heading of headings) observer.observe(heading)
    return () => observer.disconnect()
  }, [])

  const contents = (
    <ol className="grid gap-1 text-sm">
      {SECTIONS.map((section) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            aria-current={current === section.id ? "location" : undefined}
            className="block rounded-md border-l-2 border-transparent px-3 py-1.5 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current]:border-foreground aria-[current]:font-medium aria-[current]:text-foreground"
          >
            {section.title}
          </a>
        </li>
      ))}
    </ol>
  )

  return (
    <article aria-labelledby="article-01-title" className="bg-background px-4 py-16 sm:px-6 sm:py-20">
      <header className="mx-auto max-w-3xl text-center">
        <p className="text-sm font-medium">
          <a href="#field-notes" className="underline-offset-4 hover:underline">
            Field notes
          </a>
        </p>
        <h1 id="article-01-title" className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
          Reading a waterfall: when the spray means turn back
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          What a guide looks at before crossing below a fall, and the three signs that mean today is not the day.
        </p>
        <p className="mt-6 text-sm text-muted-foreground">
          By <Author /> · <time dateTime="2026-11-07">7 Nov 2026</time> · 6 min read
        </p>
      </header>

      <figure className="mx-auto mt-10 max-w-5xl">
        <img
          src={photo("1476610182048-b716b8518aae", 1600, 900)}
          alt="A waterfall pouring over green cliffs into a pool"
          className="aspect-[16/9] w-full rounded-xl bg-muted object-cover"
        />
        <figcaption className="mt-3 text-center text-sm text-muted-foreground">
          The upper fall after two dry days. The pale rock on the left is the dry line.
        </figcaption>
      </figure>

      <div className="mx-auto mt-12 grid max-w-5xl gap-10 lg:grid-cols-[13rem_1fr] lg:gap-14">
        <aside className="lg:order-none">
          <nav aria-label="On this page" className="lg:sticky lg:top-24">
            <details className="rounded-lg border p-3 lg:hidden">
              <summary className="cursor-pointer text-sm font-medium">On this page</summary>
              <div className="mt-2">{contents}</div>
            </details>
            <div className="hidden lg:block">
              <p className="mb-2 px-3 text-sm font-medium">On this page</p>
              {contents}
            </div>
          </nav>
        </aside>

        <div className="max-w-2xl text-base leading-7">
          {SECTIONS.map((section, i) => (
            <section key={section.id} aria-labelledby={section.id} className={i === 0 ? "" : "mt-10"}>
              <h2 id={section.id} className="scroll-mt-24 text-2xl font-semibold tracking-tight">
                {section.title}
              </h2>
              {section.body.map((paragraph) => (
                <p key={paragraph.slice(0, 24)} className="mt-4 text-foreground/90">
                  {paragraph}
                </p>
              ))}
              {i === 1 && (
                <blockquote className="mt-6 border-l-2 pl-5 text-lg text-foreground">
                  “If the rock is shining, the spray reaches it. If the spray reaches it, so will your boots.”
                </blockquote>
              )}
            </section>
          ))}

          <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t pt-6">
            <p className="text-sm text-muted-foreground">Filed under Field notes · Water · Safety</p>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(window.location.href.split("#")[0])
                  setCopied("Link copied.")
                } catch {
                  setCopied("Couldn’t copy the link. Copy it from the address bar.")
                }
              }}
              className="h-9 rounded-md border px-3 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              Copy link
            </button>
          </footer>
          <p role="status" className="mt-2 min-h-5 text-sm text-muted-foreground">
            {copied}
          </p>
        </div>
      </div>
    </article>
  )
}
