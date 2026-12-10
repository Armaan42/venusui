"use client"

import * as React from "react"
import { ArrowRight } from "lucide-react"

import { Button } from "@/components/ui/button"

// The company, roles and benefits are made up. Replace them with your own.
interface Role {
  id: string
  title: string
  department: "Engineering" | "Design" | "Customer" | "Operations"
  location: string
  remote: boolean
  type: "Full-time" | "Part-time" | "Contract"
}

const ROLES: Role[] = [
  {
    id: "senior-frontend",
    title: "Senior Frontend Engineer",
    department: "Engineering",
    location: "Lisbon",
    remote: true,
    type: "Full-time",
  },
  {
    id: "platform-engineer",
    title: "Platform Engineer, Billing",
    department: "Engineering",
    location: "Berlin",
    remote: true,
    type: "Full-time",
  },
  {
    id: "mobile-engineer",
    title: "Mobile Engineer (iOS)",
    department: "Engineering",
    location: "London",
    remote: false,
    type: "Full-time",
  },
  {
    id: "product-designer",
    title: "Product Designer, Onboarding",
    department: "Design",
    location: "Lisbon",
    remote: true,
    type: "Full-time",
  },
  { id: "content-designer", title: "Content Designer", department: "Design", location: "London", remote: false, type: "Part-time" },
  {
    id: "support-lead",
    title: "Customer Support Lead, EMEA",
    department: "Customer",
    location: "Berlin",
    remote: false,
    type: "Full-time",
  },
  {
    id: "onboarding-specialist",
    title: "Onboarding Specialist",
    department: "Customer",
    location: "Toronto",
    remote: true,
    type: "Contract",
  },
  {
    id: "finance-ops",
    title: "Finance Operations Analyst",
    department: "Operations",
    location: "Toronto",
    remote: false,
    type: "Full-time",
  },
]

const BENEFITS = [
  { title: "Four-day weeks in August", text: "The whole company works Monday to Thursday for the month." },
  { title: "£1,500 learning budget", text: "Courses, books and conferences, spent however helps you most." },
  { title: "Home office set-up", text: "A desk, chair and screen of your choice, delivered in your first week." },
  { title: "28 days off, plus holidays", text: "And an extra day for every year you stay, up to five." },
  { title: "Paid parental leave", text: "Twenty weeks at full pay for every parent, however your family grows." },
  { title: "Meet twice a year", text: "A week together in spring and autumn. Travel and stay are covered." },
]

const DEPARTMENTS = ["All departments", ...Array.from(new Set(ROLES.map((r) => r.department)))]
const LOCATIONS = ["All locations", ...Array.from(new Set(ROLES.map((r) => r.location))).sort()]

const selectClass =
  "h-9 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:w-48"

/**
 * A careers page: what working here is like, benefits, and open roles you can
 * filter by department, location and remote work.
 */
export function Careers01() {
  const [department, setDepartment] = React.useState(DEPARTMENTS[0])
  const [location, setLocation] = React.useState(LOCATIONS[0])
  const [remoteOnly, setRemoteOnly] = React.useState(false)
  const id = React.useId()

  const shown = ROLES.filter(
    (role) =>
      (department === DEPARTMENTS[0] || role.department === department) &&
      (location === LOCATIONS[0] || role.location === location) &&
      (!remoteOnly || role.remote),
  )
  const groups = DEPARTMENTS.slice(1)
    .map((name) => ({ name, roles: shown.filter((r) => r.department === name) }))
    .filter((g) => g.roles.length > 0)
  const filtered = department !== DEPARTMENTS[0] || location !== LOCATIONS[0] || remoteOnly

  const clear = () => {
    setDepartment(DEPARTMENTS[0])
    setLocation(LOCATIONS[0])
    setRemoteOnly(false)
  }

  return (
    <section aria-labelledby="careers-01-title" className="bg-background px-4 py-16 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-5xl">
        <header className="max-w-2xl">
          <h2 id="careers-01-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Work at Tidewell
          </h2>
          <p className="mt-3 text-lg text-muted-foreground">
            We are 64 people across four cities building the scheduling tool clinics rely on every morning. We hire slowly, pay openly and
            write things down.
          </p>
        </header>

        <div className="mt-12">
          <h3 className="text-xl font-semibold tracking-tight">What you get</h3>
          <ul className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((benefit) => (
              <li key={benefit.title} className="border-t pt-4">
                <p className="font-medium">{benefit.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{benefit.text}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h3 className="text-xl font-semibold tracking-tight">Open roles</h3>
            <p role="status" className="text-sm text-muted-foreground">
              {shown.length === 1 ? "1 role" : `${shown.length} roles`}
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter roles"
            className="mt-4 flex flex-col gap-3 rounded-lg border bg-muted/40 p-3 sm:flex-row sm:items-center"
          >
            <label className="sr-only" htmlFor={`${id}-department`}>
              Department
            </label>
            <select id={`${id}-department`} value={department} onChange={(e) => setDepartment(e.target.value)} className={selectClass}>
              {DEPARTMENTS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor={`${id}-location`}>
              Location
            </label>
            <select id={`${id}-location`} value={location} onChange={(e) => setLocation(e.target.value)} className={selectClass}>
              {LOCATIONS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
            <label className="flex h-9 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={remoteOnly}
                onChange={(e) => setRemoteOnly(e.target.checked)}
                className="size-4 accent-foreground"
              />
              Remote only
            </label>
            {filtered && (
              <Button variant="ghost" size="sm" onClick={clear} className="sm:ml-auto">
                Clear filters
              </Button>
            )}
          </div>

          {groups.length === 0 ? (
            <div className="mt-6 rounded-lg border border-dashed p-8 text-center">
              <p className="font-medium">No roles match these filters.</p>
              <p className="mt-1 text-sm text-muted-foreground">Try another location, or send us an open application.</p>
              <Button variant="outline" size="sm" onClick={clear} className="mt-4">
                Show all roles
              </Button>
            </div>
          ) : (
            groups.map((group) => (
              <div key={group.name} className="mt-8">
                <h4 className="text-sm font-medium text-muted-foreground">{group.name}</h4>
                <ul className="mt-2 divide-y rounded-lg border">
                  {group.roles.map((role) => (
                    <li key={role.id} className="group relative flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-4 hover:bg-muted/50">
                      <a
                        href={`#roles/${role.id}`}
                        className="font-medium outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
                      >
                        {role.title}
                      </a>
                      <span className="text-sm text-muted-foreground">
                        {role.location}
                        {role.remote ? " or remote" : ""} · {role.type}
                      </span>
                      <ArrowRight
                        aria-hidden="true"
                        className="ml-auto size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}

          <p className="mt-10 text-sm text-muted-foreground">
            Don’t see your role?{" "}
            <a href="#open-application" className="font-medium text-foreground underline underline-offset-4">
              Send an open application
            </a>
            . We read every one.
          </p>
        </div>
      </div>
    </section>
  )
}
