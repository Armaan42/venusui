"use client"

import * as React from "react"
import { Bell, CalendarDays, CreditCard, FileText, Mail, MessageCircle, Plug, Search, ShieldCheck, Users } from "lucide-react"

import { Button } from "@/components/ui/button"
import { CommandMenu, type CommandGroup } from "@/registry/default/ui/command-menu"

// The product and articles are made up. Link them to your own help pages.
const TOPICS = [
  {
    id: "bookings",
    title: "Bookings and calendars",
    text: "Booking pages, availability, rotas and syncing calendars.",
    count: 18,
    icon: CalendarDays,
  },
  { id: "payments", title: "Payments and invoices", text: "Deposits, refunds, payouts and invoice settings.", count: 14, icon: CreditCard },
  { id: "team", title: "Your team", text: "Inviting staff, roles, permissions and leavers.", count: 9, icon: Users },
  { id: "reminders", title: "Reminders", text: "Email and text reminders, timings and templates.", count: 7, icon: Bell },
  {
    id: "security",
    title: "Security and privacy",
    text: "Two-step sign-in, data exports and patient records.",
    count: 11,
    icon: ShieldCheck,
  },
  { id: "integrations", title: "Integrations", text: "Connecting calendars, chat, payments and reports.", count: 12, icon: Plug },
]

const ARTICLES = [
  { id: "set-opening-hours", title: "Set your opening hours and breaks", topic: "Bookings and calendars" },
  { id: "take-deposits", title: "Take a deposit when someone books", topic: "Payments and invoices" },
  { id: "invite-staff", title: "Invite staff and choose what they can see", topic: "Your team" },
  { id: "reminder-timing", title: "Change when reminders are sent", topic: "Reminders" },
  { id: "refund-a-patient", title: "Refund a patient in full or in part", topic: "Payments and invoices" },
  { id: "export-records", title: "Export your data", topic: "Security and privacy" },
  { id: "two-step", title: "Turn on two-step sign-in", topic: "Security and privacy" },
  { id: "sync-calendar", title: "Sync with your work calendar", topic: "Integrations" },
]

const POPULAR = ["set-opening-hours", "take-deposits", "invite-staff", "reminder-timing", "refund-a-patient"]

const SEARCH: CommandGroup[] = [
  {
    heading: "Articles",
    items: ARTICLES.map((a) => ({ id: a.id, label: a.title, keywords: [a.topic], icon: FileText, href: `#help/${a.id}` })),
  },
  {
    heading: "Topics",
    items: TOPICS.map((t) => ({ id: `topic-${t.id}`, label: t.title, keywords: [t.text], icon: t.icon, href: `#help/topics/${t.id}` })),
  },
  {
    heading: "Get in touch",
    items: [{ id: "contact", label: "Contact support", keywords: ["help", "email", "chat"], icon: Mail, href: "#help/contact" }],
  },
]

const subscribeNothing = () => () => {}

/**
 * A help centre: a search box that opens a command palette, topics, popular
 * articles and ways to contact support.
 */
export function Help01() {
  const [searching, setSearching] = React.useState(false)
  const mac = React.useSyncExternalStore(
    subscribeNothing,
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => false,
  )
  return (
    <section aria-labelledby="help-01-title" className="bg-background">
      <div className="border-b bg-muted/40 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h1 id="help-01-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">
            How can we help?
          </h1>
          <p className="mt-3 text-muted-foreground">Guides and answers for everyone using Tidewell at your clinic.</p>
          <button
            type="button"
            aria-haspopup="dialog"
            aria-keyshortcuts="Control+K Meta+K"
            onClick={() => setSearching(true)}
            className="mx-auto mt-8 flex h-11 w-full max-w-lg items-center gap-2 rounded-md border bg-background px-3 text-sm text-muted-foreground shadow-xs outline-none hover:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <Search aria-hidden="true" className="size-4 shrink-0" />
            <span className="flex-1 text-left">Search articles and topics</span>
            <kbd className="rounded border bg-background px-1.5 font-sans text-[11px] font-medium">{mac ? "⌘ K" : "Ctrl K"}</kbd>
          </button>
          <CommandMenu
            open={searching}
            onOpenChange={setSearching}
            groups={SEARCH}
            label="Search the help centre"
            placeholder="Search articles and topics"
            emptyText="No articles match. Try fewer words, or contact us below."
          />{" "}
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <h2 className="text-xl font-semibold tracking-tight">Browse by topic</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOPICS.map((topic) => {
            const Icon = topic.icon
            return (
              <li key={topic.id} className="group relative rounded-lg border bg-card p-5 hover:bg-muted/40">
                <Icon aria-hidden="true" className="size-5 text-muted-foreground" />
                <h3 className="mt-4 font-medium">
                  <a
                    href={`#help/topics/${topic.id}`}
                    className="outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
                  >
                    {topic.title}
                  </a>
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">{topic.text}</p>
                <p className="mt-3 text-sm text-muted-foreground">{topic.count} articles</p>
              </li>
            )
          })}
        </ul>

        <div className="mt-14 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Popular articles</h2>
            <ul className="mt-4 divide-y border-y">
              {POPULAR.map((id) => {
                const article = ARTICLES.find((a) => a.id === id)!
                return (
                  <li key={id}>
                    <a
                      href={`#help/${id}`}
                      className="flex items-center gap-3 py-3 text-sm outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <FileText aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                      <span className="flex-1">{article.title}</span>
                      <span className="hidden text-muted-foreground sm:inline">{article.topic}</span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>

          <div id="help/contact" className="rounded-xl border bg-card p-6">
            <h2 className="text-lg font-semibold tracking-tight">Still stuck?</h2>
            <p className="mt-1 text-sm text-muted-foreground">Real people, based in Lisbon and Toronto.</p>
            <div className="mt-5 grid gap-4">
              <div className="flex items-start gap-3">
                <MessageCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-sm font-medium">Chat with us</p>
                  <p className="text-sm text-muted-foreground">Weekdays, 8 am to 8 pm UK time. Usually a reply in minutes.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-sm font-medium">Email support</p>
                  <p className="text-sm text-muted-foreground">We reply within one working day.</p>
                </div>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button size="sm" asChild>
                <a href="#help/chat">Start a chat</a>
              </Button>
              <Button size="sm" variant="outline" asChild>
                <a href="mailto:help@tidewell.example">Email us</a>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
