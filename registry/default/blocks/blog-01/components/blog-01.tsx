"use client"

import * as React from "react"

// Sample photos. Swap in your own. The journal, posts and writers are made up.
const photo = (id: string, width: number, height: number) =>
  `https://images.unsplash.com/photo-${id}?w=${width}&h=${height}&fit=crop&auto=format&q=78`

type Topic = "Routes" | "Gear" | "Field notes" | "Stories"

interface Post {
  slug: string
  title: string
  excerpt: string
  topic: Topic
  author: string
  date: string
  minutes: number
  image: { id: string; alt: string }
}

const FEATURED: Post = {
  slug: "kessler-ridge",
  title: "Three days on the Kessler Ridge, above the cloud",
  excerpt:
    "We started in rain and finished above a sea of cloud. Here is the route, where we slept, and the one stretch we would walk differently next time.",
  topic: "Routes",
  author: "Maya Lindqvist",
  date: "2026-11-28",
  minutes: 9,
  image: { id: "1506905925346-21bda4d32df4", alt: "Snowy peaks above a sea of cloud at sunrise" },
}

const POSTS: Post[] = [
  {
    slug: "valley-loop",
    title: "A valley loop for short winter days",
    excerpt: "Eleven kilometres, one café and back before dark. A gentle route for when the light runs out at four.",
    topic: "Routes",
    author: "Tom Achterberg",
    date: "2026-11-21",
    minutes: 5,
    image: { id: "1464822759023-fed622ff2c3b", alt: "A green valley below snowy mountains" },
  },
  {
    slug: "packing-light",
    title: "Packing light for a two-night ridge walk",
    excerpt: "Our 7 kg list, what we cut after the first trip, and the two things we will never leave behind again.",
    topic: "Gear",
    author: "Maya Lindqvist",
    date: "2026-11-14",
    minutes: 7,
    image: { id: "1469474968028-56623f02e42e", alt: "A lone walker on a rock above misty hills" },
  },
  {
    slug: "reading-waterfalls",
    title: "Reading a waterfall: when the spray means turn back",
    excerpt: "Wet rock, rising water and slick moss. What a guide looks for before crossing below a fall.",
    topic: "Field notes",
    author: "Ines Okafor",
    date: "2026-11-07",
    minutes: 6,
    image: { id: "1476610182048-b716b8518aae", alt: "A waterfall pouring over green cliffs" },
  },
  {
    slug: "rowing-at-dawn",
    title: "Rowing out before the lake wakes up",
    excerpt: "The boat keeper has rented the same six boats for thirty years. We went out with him at first light.",
    topic: "Stories",
    author: "Tom Achterberg",
    date: "2026-10-31",
    minutes: 8,
    image: { id: "1501785888041-af3ef285b470", alt: "Wooden rowing boats moored on a turquoise lake" },
  },
  {
    slug: "waiting-for-the-lights",
    title: "A night waiting for the lights at Varden hut",
    excerpt: "Four hours, two flasks of tea and a forecast that said no. Then, just after one, the sky turned green.",
    topic: "Stories",
    author: "Ines Okafor",
    date: "2026-10-24",
    minutes: 6,
    image: { id: "1531366936337-7c912a4589a7", alt: "Green northern lights over a dark ridge" },
  },
  {
    slug: "summer-wildflowers",
    title: "Wildflowers worth stopping for in early summer",
    excerpt: "Poppies on the field edges, orchids in the damp hollows. A short guide to what you are walking past.",
    topic: "Field notes",
    author: "Maya Lindqvist",
    date: "2026-10-17",
    minutes: 4,
    image: { id: "1490750967868-88aa4486c946", alt: "Orange poppies against a blue sky" },
  },
]

const TOPICS: ("All" | Topic)[] = ["All", "Routes", "Gear", "Field notes", "Stories"]

const formatDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })

function Meta({ post }: { post: Post }) {
  return (
    <p className="text-sm text-muted-foreground">
      {post.author} · <time dateTime={post.date}>{formatDate(post.date)}</time> · {post.minutes} min read
    </p>
  )
}

/**
 * A blog index: a featured story, topic filters and a grid of recent posts.
 */
export function Blog01() {
  const [topic, setTopic] = React.useState<(typeof TOPICS)[number]>("All")
  const shown = topic === "All" ? POSTS : POSTS.filter((post) => post.topic === topic)

  return (
    <section aria-labelledby="blog-01-title" className="bg-background px-4 py-16 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <header className="max-w-2xl">
          <h2 id="blog-01-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">
            The Northfold Journal
          </h2>
          <p className="mt-3 text-muted-foreground">Route notes, gear care and stories from the people who walk them.</p>
        </header>

        <article className="group relative mt-10 grid overflow-hidden rounded-xl border bg-card lg:grid-cols-[1.35fr_1fr]">
          <img
            src={photo(FEATURED.image.id, 1400, 900)}
            alt={FEATURED.image.alt}
            className="aspect-[16/10] w-full bg-muted object-cover lg:aspect-auto lg:h-full"
          />
          <div className="flex flex-col justify-center gap-4 p-6 sm:p-8">
            <p className="text-sm font-medium">Featured · {FEATURED.topic}</p>
            <h3 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
              <a
                href={`#${FEATURED.slug}`}
                className="outline-none after:absolute after:inset-0 after:rounded-xl group-hover:underline focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
              >
                {FEATURED.title}
              </a>
            </h3>
            <p className="text-muted-foreground">{FEATURED.excerpt}</p>
            <Meta post={FEATURED} />
          </div>
        </article>

        <div className="mt-14 flex flex-wrap items-end justify-between gap-4">
          <h3 className="text-xl font-semibold tracking-tight">Latest</h3>
          <div role="group" aria-label="Filter posts by topic" className="flex flex-wrap gap-2">
            {TOPICS.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={topic === t}
                onClick={() => setTopic(t)}
                className="h-8 rounded-full border px-3 text-sm transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <p role="status" className="sr-only">
          {shown.length === 1 ? "1 post" : `${shown.length} posts`}
          {topic === "All" ? "" : ` in ${topic}`}
        </p>

        <ul className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((post) => (
            <li key={post.slug}>
              <article className="group relative flex h-full flex-col">
                <img
                  src={photo(post.image.id, 800, 520)}
                  alt={post.image.alt}
                  loading="lazy"
                  className="aspect-[16/10] w-full rounded-lg bg-muted object-cover"
                />
                <p className="mt-4 text-sm font-medium">{post.topic}</p>
                <h4 className="mt-1 text-lg leading-snug font-semibold tracking-tight">
                  <a
                    href={`#${post.slug}`}
                    className="outline-none after:absolute after:inset-0 after:rounded-lg group-hover:underline focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
                  >
                    {post.title}
                  </a>
                </h4>
                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{post.excerpt}</p>
                <div className="mt-auto pt-3">
                  <Meta post={post} />
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
