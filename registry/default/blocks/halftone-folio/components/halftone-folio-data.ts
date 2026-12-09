/**
 * Everything the site says. Ida Varga, STDERR, the studios and the projects
 * are made up. Change this file to make the site yours.
 */

export const person = {
  name: "Ida Varga",
  /** The studio name: the wordmark in the hero, the chrome letters and the footer. */
  brand: "STDERR",
  role: "Creative web developer",
  city: "Budapest",
  since: 2019,
  email: "hello@stderr.example",
  /** The status line in the contact section. */
  status: "Booking work for March",
  available: true,
  /** For the copyright line in the footer. */
  year: 2026,
}

/** Elsewhere: where the code, the writing and the photos live. */
export const socials = [
  { label: "Code", href: "https://code.stderr.example" },
  { label: "Notes", href: "https://notes.stderr.example" },
  { label: "Photos", href: "https://photos.stderr.example" },
]

export type SectionId = "about" | "why" | "work" | "services" | "contact"

export const sections: { id: SectionId; label: string }[] = [
  { id: "about", label: "About" },
  { id: "why", label: "Why me" },
  { id: "work", label: "Work" },
  { id: "services", label: "Services" },
  { id: "contact", label: "Contact" },
]

/** What the loader says while it counts, one line at a time. */
export const loadingLines = ["Reading stdin…", "Resolving imports…", "Warming the cache…", "Almost there…"]

export const hero = {
  /** Words in asterisks are set in italic. */
  headline: "I build the websites designers draw, *exact to the pixel* and *good to touch.*",
  intro: `Front-end developer in ${person.city} since ${person.since}. Studios send me their designs; I send back sites that move, hold up on every screen, and are easy to look after.`,
}

export const about = {
  /** The big paragraph beside the chrome letters. */
  lead: "Hi, I'm Ida. STDERR is where a program writes when something goes wrong, and that's where most of my work starts: in the gap between the drawing and the browser.",
  offScreen:
    "Off screen I swim in the Danube baths before work, print zines on a borrowed risograph, and repair old radios. All three teach the same thing: slow down, check the small parts, and test it before you say it's done.",
  experience: [
    { years: "2023–Now", where: "Fieldnote Studio", role: "Front-end lead", current: true },
    { years: "2021", where: "Northlight Digital", role: "Front-end developer" },
    { years: "2020", where: "Halden & Paperkite", role: "Web developer" },
    { years: "2019", where: "Copperleaf Press", role: "Web designer" },
  ],
}

export const why = {
  statement:
    "Designs arrive as pictures. I hand them back as websites that look the same, move with a reason, and keep working after I've gone.",
  /** Two facts about the person, shown as tall cards. */
  facts: [
    { value: "7", label: "Years building for the web, since 2019" },
    { value: "38", label: "Sites launched with design studios" },
  ],
  points: [
    {
      icon: "ruler" as const,
      title: "Exact to the drawing",
      text: "Spacing, type and layout survive the trip from the design file. I check every page in real browsers on real phones, and if something has to change for the web, you hear about it first.",
    },
    {
      icon: "wave" as const,
      title: "Motion that explains",
      text: "Transitions show where things come from and where they went. Nothing moves just to move, nothing blocks the page while it loads, and people who ask for less motion get a calm version.",
    },
    {
      icon: "key" as const,
      title: "Yours to run",
      text: "Tidy components, a short written handover, and a site your team can edit on its own. I'm still on email afterwards, but you won't need me for a typo.",
    },
  ],
}

export type ProjectKind = "Website" | "Experiment" | "Interface"

export type Project = {
  id: string
  title: string
  kind: ProjectKind
  year: number
  /** One line under the title on the card. */
  summary: string
  /** Short tags on the projects page. */
  tags: string[]
  /** Which live preview the card shows. */
  preview: "radio" | "ink" | "greenhouse" | "tide" | "type" | "bakery"
  href: string
}

export const projects: Project[] = [
  {
    id: "field-radio",
    title: "Field Radio",
    kind: "Website",
    year: 2026,
    summary: "A website for a community radio station: the live show, this week's schedule and every past episode, playing as you browse.",
    tags: ["Website", "Audio", "CMS"],
    preview: "radio",
    href: "https://fieldradio.example",
  },
  {
    id: "ink-trap",
    title: "Ink Trap",
    kind: "Experiment",
    year: 2026,
    summary: "Letters that soak up the cursor like wet ink and dry back into shape. Drawn on a canvas, about 4 kB.",
    tags: ["Experiment", "Canvas"],
    preview: "ink",
    href: "https://stderr.example/lab/ink-trap",
  },
  {
    id: "glasshouse",
    title: "Glasshouse",
    kind: "Website",
    year: 2025,
    summary: "Booking site for a plant nursery's workshops. Each class shows how many seats are left and what you'll take home.",
    tags: ["Website", "Booking"],
    preview: "greenhouse",
    href: "https://glasshouse.example",
  },
  {
    id: "tidewell",
    title: "Tidewell",
    kind: "Interface",
    year: 2025,
    summary: "A tide clock for sea swimmers: the next high water, the water temperature and the safest hour, on one round dial.",
    tags: ["Interface", "Data"],
    preview: "tide",
    href: "https://tidewell.example",
  },
  {
    id: "kerning-club",
    title: "Kerning Club",
    kind: "Experiment",
    year: 2024,
    summary: "A game about spacing letters by eye. Drag them, then see how far you were from the designer's own spacing.",
    tags: ["Experiment", "Game"],
    preview: "type",
    href: "https://stderr.example/lab/kerning-club",
  },
  {
    id: "morning-loaf",
    title: "Morning Loaf",
    kind: "Website",
    year: 2024,
    summary: "A bakery's site that's honest about what's left. The shelf empties through the morning as the shop sells out.",
    tags: ["Website", "Shop"],
    preview: "bakery",
    href: "https://morningloaf.example",
  },
]

/** The cards on the home page: the first three projects. */
export const featured = projects.slice(0, 3)

export const projectKinds: ("All" | ProjectKind)[] = ["All", "Website", "Interface", "Experiment"]

export const services = {
  heading: "Two ways to work with me.",
  options: [
    {
      id: "code",
      label: "Built in code",
      blurb: "Fast, accessible websites built from your designs, in code your developers will be glad to inherit.",
      points: ["Front-end builds from your designs", "Speed and accessibility checks", "Components your team can reuse"],
      icon: "brackets" as const,
    },
    {
      id: "builder",
      label: "Built in a site builder",
      blurb: "Sites your team updates on its own, made in a visual builder without losing the details that make them feel finished.",
      points: ["Pages built from your designs", "Content set up for editing", "A handover so you can run it"],
      icon: "blocks" as const,
    },
  ],
}

export const contact = {
  /** The last line is said out loud, so it gets quotes. */
  lines: ["Open to freelance builds", "and studio collaborations.", "Start with ‘Hi Ida, we need…’"],
  cta: "Say hello",
}
