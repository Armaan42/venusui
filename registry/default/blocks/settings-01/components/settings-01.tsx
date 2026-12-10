"use client"

import * as React from "react"
import { Laptop, Smartphone } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { TimePicker } from "@/registry/default/ui/time-picker"
import { ToggleSwitch } from "@/registry/default/ui/toggle-switch"

// The person, devices and places are made up. Connect the save buttons to your own API.
const TABS = [
  { id: "profile", label: "Profile" },
  { id: "notifications", label: "Notifications" },
  { id: "security", label: "Security" },
] as const

type Tab = (typeof TABS)[number]["id"]

const PROFILE = { name: "Dana Ito", email: "dana@harbourclinic.example", role: "Practice manager", timeZone: "Europe/London", bio: "" }
const TIME_ZONES = [
  "Europe/London",
  "Europe/Lisbon",
  "Europe/Berlin",
  "America/Toronto",
  "America/New_York",
  "Asia/Kolkata",
  "Australia/Sydney",
]

const NOTIFICATIONS = [
  { id: "bookings", label: "New bookings", text: "When someone books with you or your team." },
  { id: "cancellations", label: "Cancellations and changes", text: "When an appointment is moved or cancelled." },
  { id: "summary", label: "Daily summary", text: "Tomorrow’s appointments, sent at 6 pm." },
  { id: "news", label: "Product news", text: "A short email when we ship something new. About once a month." },
]

const SESSIONS = [
  { id: "s1", device: "Chrome on a MacBook", place: "London, UK", when: "Active now", current: true, phone: false },
  { id: "s2", device: "Mobile app on an iPhone", place: "London, UK", when: "2 hours ago", current: false, phone: true },
  { id: "s3", device: "Firefox on Windows", place: "Leeds, UK", when: "3 days ago", current: false, phone: false },
]

const field =
  "h-9 w-full rounded-md border bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"

function Row({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 border-t py-5 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-8">
      <div>
        <p className="text-sm font-medium">{title}</p>
        {text && <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>}
      </div>
      <div>{children}</div>
    </div>
  )
}

/**
 * Account settings in three tabs: profile details, notification choices with
 * quiet hours, and security (password, two-step sign-in and devices).
 */
export function Settings01() {
  const [tab, setTab] = React.useState<Tab>("profile")
  const [saved, setSaved] = React.useState(PROFILE)
  const [profile, setProfile] = React.useState(PROFILE)
  const [notify, setNotify] = React.useState<Record<string, boolean>>({ bookings: true, cancellations: true, summary: true, news: false })
  const [quiet, setQuiet] = React.useState({ on: true, from: "20:00", until: "07:30" })
  const [twoStep, setTwoStep] = React.useState(false)
  const [sessions, setSessions] = React.useState(SESSIONS)
  const [message, setMessage] = React.useState("")
  const tabs = React.useRef<(HTMLButtonElement | null)[]>([])
  const id = React.useId()

  const dirty = JSON.stringify(profile) !== JSON.stringify(saved)
  const set = (key: keyof typeof PROFILE) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setProfile({ ...profile, [key]: event.target.value })

  return (
    <section aria-labelledby="settings-01-title" className="bg-background px-4 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <h1 id="settings-01-title" className="text-2xl font-semibold tracking-tight">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage your profile, what we send you and how you sign in.</p>

        <div className="mt-8 grid gap-8 md:grid-cols-[11rem_1fr]">
          <div role="tablist" aria-label="Settings" aria-orientation="vertical" className="flex gap-1 overflow-x-auto md:flex-col">
            {TABS.map((t, i) => (
              <button
                key={t.id}
                ref={(el) => {
                  tabs.current[i] = el
                }}
                id={`${id}-tab-${t.id}`}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                aria-controls={`${id}-panel-${t.id}`}
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => setTab(t.id)}
                onKeyDown={(event) => {
                  const keys: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }
                  let next = -1
                  if (event.key in keys) next = (i + keys[event.key] + TABS.length) % TABS.length
                  else if (event.key === "Home") next = 0
                  else if (event.key === "End") next = TABS.length - 1
                  if (next < 0) return
                  event.preventDefault()
                  setTab(TABS[next].id)
                  tabs.current[next]?.focus()
                }}
                className="h-9 shrink-0 rounded-md px-3 text-left text-sm text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-selected:bg-accent aria-selected:font-medium aria-selected:text-foreground"
              >
                {t.label}
              </button>
            ))}
          </div>

          <div>
            {tab === "profile" && (
              <form
                id={`${id}-panel-profile`}
                role="tabpanel"
                aria-labelledby={`${id}-tab-profile`}
                onSubmit={(event) => {
                  event.preventDefault()
                  setSaved(profile)
                  setMessage("Profile saved.")
                }}
              >
                <div className="flex items-center gap-4 pb-6">
                  <span
                    aria-hidden="true"
                    className="flex size-14 items-center justify-center rounded-full bg-muted text-lg font-medium text-foreground"
                  >
                    {profile.name
                      .split(/\s+/)
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase() || "?"}
                  </span>
                  <div>
                    <p className="font-medium">{saved.name}</p>
                    <p className="text-sm text-muted-foreground">{saved.role}</p>
                  </div>
                </div>
                <div className="grid gap-5 border-t pt-6 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <label htmlFor={`${id}-name`} className="text-sm font-medium">
                      Name
                    </label>
                    <input id={`${id}-name`} value={profile.name} onChange={set("name")} autoComplete="name" required className={field} />
                  </div>
                  <div className="grid gap-1.5">
                    <label htmlFor={`${id}-email`} className="text-sm font-medium">
                      Email
                    </label>
                    <input
                      id={`${id}-email`}
                      type="email"
                      value={profile.email}
                      onChange={set("email")}
                      autoComplete="email"
                      required
                      className={field}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <label htmlFor={`${id}-role`} className="text-sm font-medium">
                      Job title
                    </label>
                    <input
                      id={`${id}-role`}
                      value={profile.role}
                      onChange={set("role")}
                      autoComplete="organization-title"
                      className={field}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <label htmlFor={`${id}-tz`} className="text-sm font-medium">
                      Time zone
                    </label>
                    <select id={`${id}-tz`} value={profile.timeZone} onChange={set("timeZone")} className={cn(field, "bg-background")}>
                      {TIME_ZONES.map((z) => (
                        <option key={z} value={z}>
                          {z.replace("_", " ").replace("/", " / ")}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-1.5 sm:col-span-2">
                    <label htmlFor={`${id}-bio`} className="text-sm font-medium">
                      About you
                    </label>
                    <textarea
                      id={`${id}-bio`}
                      value={profile.bio}
                      onChange={set("bio")}
                      maxLength={160}
                      rows={3}
                      aria-describedby={`${id}-bio-count`}
                      placeholder="Shown to patients on your booking page."
                      className="w-full rounded-md border bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    />
                    <p id={`${id}-bio-count`} className="text-right text-xs text-muted-foreground tabular-nums">
                      {profile.bio.length} / 160
                    </p>
                  </div>
                </div>
                <div className="mt-6 flex justify-end gap-2 border-t pt-5">
                  <Button type="button" variant="ghost" disabled={!dirty} onClick={() => setProfile(saved)}>
                    Discard
                  </Button>
                  <Button type="submit" disabled={!dirty}>
                    Save profile
                  </Button>
                </div>
              </form>
            )}

            {tab === "notifications" && (
              <div id={`${id}-panel-notifications`} role="tabpanel" aria-labelledby={`${id}-tab-notifications`}>
                <h2 className="pb-4 text-base font-semibold">Email me about</h2>
                {NOTIFICATIONS.map((n) => (
                  <Row key={n.id} title={n.label} text={n.text}>
                    <ToggleSwitch
                      aria-label={n.label}
                      checked={notify[n.id]}
                      onCheckedChange={(on) => {
                        setNotify({ ...notify, [n.id]: on })
                        setMessage(`${n.label} ${on ? "on" : "off"}.`)
                      }}
                    />
                  </Row>
                ))}
                <h2 className="pt-8 pb-4 text-base font-semibold">Quiet hours</h2>
                <Row title="Pause push notifications" text="Bookings still arrive; your phone just stays silent.">
                  <ToggleSwitch
                    aria-label="Pause push notifications"
                    checked={quiet.on}
                    onCheckedChange={(on) => {
                      setQuiet({ ...quiet, on })
                      setMessage(on ? `Quiet from ${quiet.from} until ${quiet.until}.` : "Quiet hours off.")
                    }}
                  />
                </Row>
                {quiet.on && (
                  <div className="grid gap-4 border-t py-5 sm:grid-cols-2">
                    <TimePicker
                      label="From"
                      value={quiet.from}
                      onValueChange={(from) => setQuiet({ ...quiet, from: from ?? "" })}
                      step={15}
                    />
                    <TimePicker
                      label="Until"
                      value={quiet.until}
                      onValueChange={(until) => setQuiet({ ...quiet, until: until ?? "" })}
                      step={15}
                    />
                  </div>
                )}
              </div>
            )}

            {tab === "security" && (
              <div id={`${id}-panel-security`} role="tabpanel" aria-labelledby={`${id}-tab-security`}>
                <h2 className="pb-4 text-base font-semibold">Sign-in</h2>
                <Row title="Password" text="Last changed on 2 September 2026.">
                  <Button variant="outline" size="sm" onClick={() => setMessage("We’ve emailed you a link to change your password.")}>
                    Change password
                  </Button>
                </Row>
                <Row title="Two-step sign-in" text="Ask for a code from an authenticator app when you sign in on a new device.">
                  <ToggleSwitch
                    aria-label="Two-step sign-in"
                    checked={twoStep}
                    onCheckedChange={(on) => {
                      setTwoStep(on)
                      setMessage(on ? "Two-step sign-in on. Scan the code in your app to finish." : "Two-step sign-in off.")
                    }}
                  />
                </Row>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-8 pb-4">
                  <h2 className="text-base font-semibold">Where you’re signed in</h2>
                  {sessions.length > 1 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSessions(sessions.filter((s) => s.current))
                        setMessage("Signed out of all other devices.")
                      }}
                    >
                      Sign out everywhere else
                    </Button>
                  )}
                </div>
                <ul className="border-t">
                  {sessions.map((s) => {
                    const Icon = s.phone ? Smartphone : Laptop
                    return (
                      <li key={s.id} className="flex items-center gap-4 border-b py-4">
                        <Icon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium">
                            {s.device}
                            {s.current && <span className="ml-2 rounded-full border px-2 py-0.5 text-xs font-normal">This device</span>}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {s.place} · {s.when}
                          </p>
                        </div>
                        {!s.current && (
                          <Button
                            variant="outline"
                            size="sm"
                            aria-label={`Sign out of ${s.device}`}
                            onClick={() => {
                              setSessions(sessions.filter((x) => x.id !== s.id))
                              setMessage(`Signed out of ${s.device}.`)
                            }}
                          >
                            Sign out
                          </Button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
            <p role="status" className="mt-4 min-h-5 text-sm text-muted-foreground">
              {message}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
