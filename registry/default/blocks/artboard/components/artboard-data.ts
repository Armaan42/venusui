/**
 * Everything Artboard says. Juno Marlowe, her clients and the people quoting
 * her are made up; the portraits are stock photos. Replace them with your own.
 */

export const photo = (id: string, width: number, height = width) =>
  `https://images.unsplash.com/photo-${id}?w=${width}&h=${height}&fit=crop&crop=faces&auto=format&q=75`

export const person = {
  name: "Juno Marlowe",
  initials: "JM",
  role: "Product designer",
  city: "Vancouver",
  timeZone: "America/Vancouver",
  email: "hello@junomarlowe.example",
  photo: "1580489944761-15a19d654956",
}

export const hero = {
  headline: "I make software that feels good to poke at.",
  bio: "Product designer in Vancouver. I started out writing front-end code, so I design with real data, awkward edge cases and a prototype open in the other tab. Right now I lead design at Quillcount, where expense approvals take seconds instead of a week of reminders.",
  status: "Booked until March, still answering email",
}

/** The sections, in page order. The Layers panel and the menus are built from this. */
export const sections = [
  { id: "top", label: "Intro" },
  { id: "work", label: "Work" },
  { id: "comments", label: "Comments" },
  { id: "history", label: "History" },
  { id: "contact", label: "Contact" },
] as const

export type SectionId = (typeof sections)[number]["id"]

export type MiniKind = "approvals" | "voice" | "plant" | "trains" | "booking"

export interface Project {
  id: string
  name: string
  year: string
  summary: string
  discipline: string
  role: string
  timeline: string
  mini: MiniKind
  /** The case study: what was wrong, what Juno did, what changed. */
  story: { problem: string; work: string; result: string }
}

export const projects: Project[] = [
  {
    id: "quillcount",
    name: "Quillcount",
    year: "2026",
    summary: "Expense approvals a manager can clear on the bus. The average wait for a reimbursement went from nine days to two.",
    discipline: "Product design, design system",
    role: "Lead designer",
    timeline: "14 months, ongoing",
    mini: "approvals",
    story: {
      problem:
        "Managers approved expenses from a desktop table with forty columns, so they put it off. Staff waited over a week to get paid back, and finance spent Fridays sending reminders.",
      work: "I sat with six managers while they cleared their queues and found they only ever looked at four things: who, what, how much and the receipt. I designed a one-card-at-a-time queue around those four, with the policy check done before the card ever reaches them, and built the component library the rest of the app now uses.",
      result:
        "Most approvals now take under ten seconds, and almost half happen on a phone. The median wait for a reimbursement dropped from nine days to two, and the Friday reminders stopped.",
    },
  },
  {
    id: "hushnote",
    name: "Hushnote",
    year: "2025",
    summary:
      "Voice notes for remote teams, with transcripts you can skim. I designed the recorder, the reply threads and the playback speeds.",
    discipline: "Interaction design",
    role: "Senior product designer",
    timeline: "2 years",
    mini: "voice",
    story: {
      problem:
        "People liked recording voice notes and hated receiving them. A three-minute note with no way to skim felt like a meeting nobody had agreed to.",
      work: "We added transcripts that follow the audio word by word, so you can read ahead and tap any word to jump there. I designed the recorder so it shows a live transcript while you speak, which made people noticeably more concise, and added 1.5× and 2× speeds that keep voices natural.",
      result:
        "Replies to voice notes doubled in the first quarter. The most common feedback in interviews changed from “I’ll listen later” to “I read it on the train.”",
    },
  },
  {
    id: "pocketgarden",
    name: "Pocketgarden",
    year: "2024",
    summary: "A watering schedule for houseplants that learns from how dry the soil really was, not from a calendar.",
    discipline: "Side project, mobile app",
    role: "Everything",
    timeline: "Weekends through 2024",
    mini: "plant",
    story: {
      problem: "Every plant app I tried told me to water on a fixed day. My fern disagreed, loudly, by dying twice.",
      work: "Instead of a schedule, you tell the app how dry the soil feels when you water. It adjusts the next date for that plant from those check-ins and from the season. I designed it, built it and tested it on eleven very patient plants and a few friends.",
      result: "About 3,000 people use it now, mostly through word of mouth. The fern is fine.",
    },
  },
  {
    id: "railbird",
    name: "Railbird",
    year: "2023",
    summary: "A trip planner for regional trains that tells you which car to board, so you step off right by the exit.",
    discipline: "Mobile app, research",
    role: "Product designer",
    timeline: "7 months",
    mini: "trains",
    story: {
      problem:
        "Regional stations are long and the exits are at odd ends. Riders with tight connections were sprinting down platforms, and riders with strollers or wheelchairs were missing trains entirely.",
      work: "I spent two weeks riding the lines and mapping every station’s exits and lifts. The planner now picks a car for each trip based on where you need to be at the other end, and lets you choose between the fastest trip and the one with the fewest changes.",
      result:
        "Missed connections reported in the app fell by a third. The accessibility group that tested it with us now recommends it to its members.",
    },
  },
  {
    id: "slipware",
    name: "Slipware Studio",
    year: "2022",
    summary: "A booking site for a ceramics studio’s wheels, so members stop double-booking each other over text.",
    discipline: "Website, freelance",
    role: "Designer and developer",
    timeline: "3 months",
    mini: "booking",
    story: {
      problem:
        "Forty members shared six pottery wheels through one group chat. Bookings got lost, two people turned up for the same wheel most weeks, and the owner spent her evenings sorting it out.",
      work: "I designed and built a week view where you can see every wheel at a glance and book a slot in one tap. Members get a reminder the day before and can hand their slot to someone else instead of just not showing up.",
      result: "Double bookings stopped in the first month. Wheel use went up by a fifth because cancelled slots now get picked up.",
    },
  },
]

export interface Comment {
  name: string
  role: string
  photo: string
  when: string
  text: string
  plusOnes: number
  reply?: string
}

export const comments: Comment[] = [
  {
    name: "Teodor Vance",
    role: "CEO, Quillcount",
    photo: "1507003211169-0a1dd7228f2d",
    when: "3 weeks ago",
    text: "Juno ran our first customer interviews herself and came back with a working prototype two days later. Our finance team asked when they could have it. Nobody has ever asked when they could have expense software.",
    plusOnes: 14,
  },
  {
    name: "Maya Okonkwo",
    role: "Head of Product, Hushnote",
    photo: "1494790108377-be9c29b29330",
    when: "5 months ago",
    text: "She designs with the real content and the real edge cases, so engineers stop guessing. Our handoff meetings went from an hour to ten minutes.",
    plusOnes: 9,
  },
  {
    name: "Daniel Ferreira",
    role: "Engineering lead, Hushnote",
    photo: "1500648767791-00dcc994a43e",
    when: "6 months ago",
    text: "Juno filed the clearest bug reports on the team, and she wasn’t even on QA. She also brings snacks to every critique.",
    plusOnes: 21,
    reply: "Snacks are a design tool.",
  },
  {
    name: "Ines Moreau",
    role: "Owner, Slipware Studio",
    photo: "1573496359142-b8d87734a5a2",
    when: "2 years ago",
    text: "I asked for a booking page and got a whole system my members actually use. The group chat is quiet now, which I didn’t know was possible.",
    plusOnes: 7,
  },
]

export interface Version {
  id: string
  label: string
  dates: string
  title: string
  place: string
  notes: string[]
  /** How the headline read back then. "Restore this version" puts it back on the page. */
  headline: string
}

export const versions: Version[] = [
  {
    id: "v6",
    label: "v6",
    dates: "2024 – now",
    title: "Lead product designer",
    place: "Quillcount",
    notes: ["Started the design system", "Hired and mentor two designers", "Learned to love spreadsheets"],
    headline: hero.headline,
  },
  {
    id: "v5",
    label: "v5",
    dates: "2022 – 2024",
    title: "Senior product designer",
    place: "Hushnote",
    notes: ["Shipped the recorder, threads and transcripts", "Ran more than 60 user interviews", "Ran the weekly design critique"],
    headline: "I make voice notes a little less awkward.",
  },
  {
    id: "v4",
    label: "v4",
    dates: "2021 – 2022",
    title: "Designer and developer",
    place: "Freelance",
    notes: ["Slipware Studio, two cafés and one very patient dentist", "Designed it, built it, answered the phone"],
    headline: "I design websites, and then I build them too.",
  },
  {
    id: "v3",
    label: "v3",
    dates: "2018 – 2021",
    title: "Front-end developer",
    place: "Brightfold, a small studio",
    notes: ["Built about 40 marketing sites", "Kept sneaking into design reviews", "Got invited to them, eventually"],
    headline: "I make websites load slightly faster.",
  },
  {
    id: "v2",
    label: "v2",
    dates: "2014 – 2018",
    title: "BDes, Interaction design",
    place: "Westcove School of Art",
    notes: ["Learned to draw", "Learned to code", "Refused to pick one"],
    headline: "I’m learning to make things for screens.",
  },
  {
    id: "v1",
    label: "v1",
    dates: "1999",
    title: "First website",
    place: "A home computer in the den",
    notes: ["A page about my cat", "Blinking text and a visitor counter", "No regrets"],
    headline: "Welcome to my homepage!!! (under construction)",
  },
]

export const contact = {
  heading: "Work with me.",
  text: "I take on one or two projects a year alongside my job, mostly early-stage products that need someone to make the first version make sense. Tell me what you’re making.",
}

export const footer = {
  saved: "Last saved 9 December 2026",
  note: "No lorem ipsum was harmed in the making of this site.",
}
