import { HoverCard } from "@/registry/default/ui/hover-card"

export const meta = {
  title: "Release notes",
  description: "Hover cards on contributor names in a product's release notes, each with a role and a link to their other work.",
}

// The product, release and people are made up.
const PEOPLE = {
  priya: {
    name: "Priya Natarajan",
    initials: "PN",
    role: "Product designer · Lisbon",
    bio: "Designs booking and payments. Joined in March 2024.",
  },
  leo: { name: "Leo Brandt", initials: "LB", role: "Engineer · Berlin", bio: "Looks after billing and the public API." },
  dana: { name: "Dana Ito", initials: "DI", role: "Support lead · London", bio: "Runs support for clinics across Europe." },
}

function Person({ id }: { id: keyof typeof PEOPLE }) {
  const p = PEOPLE[id]
  return (
    <HoverCard
      align="start"
      trigger={
        <a href={`#people/${id}`} className="font-medium text-foreground underline decoration-muted-foreground/50 underline-offset-4">
          {p.name}
        </a>
      }
    >
      <span className="flex items-center gap-3">
        <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium">
          {p.initials}
        </span>
        <span>
          <span className="block font-medium">{p.name}</span>
          <span className="block text-muted-foreground">{p.role}</span>
        </span>
      </span>
      <span className="mt-3 block text-muted-foreground">{p.bio}</span>
      <a href={`#people/${id}/changes`} className="mt-3 inline-block font-medium underline-offset-4 hover:underline">
        See their changes
      </a>
    </HoverCard>
  )
}

export default function ReleaseNotes() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <article className="mx-auto max-w-2xl">
        <p className="text-sm text-muted-foreground">
          <time dateTime="2026-12-08">8 December 2026</time>
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Tidewell 4.2</h1>
        <p className="mt-3 text-muted-foreground">Deposits at booking, faster invoices, and a calmer reminders screen.</p>
        <h2 className="mt-8 text-lg font-semibold">Deposits at booking</h2>
        <p className="mt-2 leading-7 text-muted-foreground">
          Clinics can now ask for a deposit when someone books online. <Person id="priya" /> redesigned the booking steps so the deposit
          shows up before the card form, not after it.
        </p>
        <h2 className="mt-8 text-lg font-semibold">Invoices in seconds</h2>
        <p className="mt-2 leading-7 text-muted-foreground">
          Large invoice exports used to take minutes. <Person id="leo" /> moved them to a background job, so the page stays usable and you
          get an email when the file is ready.
        </p>
        <h2 className="mt-8 text-lg font-semibold">Thanks</h2>
        <p className="mt-2 leading-7 text-muted-foreground">
          Most of this release started as tickets that <Person id="dana" /> and the support team gathered from clinics over the summer.
        </p>
      </article>
    </div>
  )
}
