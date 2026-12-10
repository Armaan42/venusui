"use client"

import * as React from "react"
import { CreditCard, Download } from "lucide-react"

import { Button } from "@/components/ui/button"
import { LineChart } from "@/registry/default/ui/line-chart"

// The plan, usage, card and invoices are made up. Load your own from your billing provider.
const PLAN = { name: "Team", seatPrice: 12, seats: 8, renews: "2027-01-01" }

const USAGE = [
  { label: "Text reminders", used: 1240, limit: 2000, unit: "" },
  { label: "Staff seats", used: 8, limit: 15, unit: "" },
  { label: "File storage", used: 3.2, limit: 10, unit: " GB" },
]

// Thirty days of text reminders: busy on weekdays, quiet at weekends.
const REMINDERS = Array.from({ length: 30 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 10, 10 + i))
  const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6
  return {
    day: date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
    sent: weekend ? 8 + ((i * 7) % 9) : 44 + ((i * 13) % 19),
  }
})

const INVOICES = [
  { id: "TW-2026-0012", date: "2026-12-01", amount: 96, status: "Paid" },
  { id: "TW-2026-0011", date: "2026-11-01", amount: 96, status: "Paid" },
  { id: "TW-2026-0010", date: "2026-10-01", amount: 84, status: "Paid" },
  { id: "TW-2026-0009", date: "2026-09-01", amount: 84, status: "Paid" },
  { id: "TW-2026-0008", date: "2026-08-01", amount: 72, status: "Refunded" },
]

const money = (n: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(n)
const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })

function Meter({ label, used, limit, unit }: (typeof USAGE)[number]) {
  const share = Math.min(1, used / limit)
  const text = `${used.toLocaleString("en-GB")}${unit} of ${limit.toLocaleString("en-GB")}${unit}`
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground tabular-nums">{text}</span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={used}
        aria-valuetext={text}
        className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
      >
        <div className={share >= 0.9 ? "h-full bg-destructive" : "h-full bg-primary"} style={{ width: `${share * 100}%` }} />
      </div>
    </div>
  )
}

/**
 * A billing page: the current plan, usage this month, a usage chart, the card
 * on file and past invoices.
 */
export function Billing01() {
  const [message, setMessage] = React.useState("")

  return (
    <section aria-labelledby="billing-01-title" className="bg-background px-4 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-5xl">
        <h1 id="billing-01-title" className="text-2xl font-semibold tracking-tight">
          Billing
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Your plan, what you’ve used this month, and past invoices.</p>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <div className="rounded-xl border bg-card p-6">
            <h2 className="text-sm font-medium text-muted-foreground">Current plan</h2>
            <p className="mt-2 text-2xl font-semibold tracking-tight">{PLAN.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {money(PLAN.seatPrice)} per seat × {PLAN.seats} seats ={" "}
              <span className="font-medium text-foreground">{money(PLAN.seatPrice * PLAN.seats)} a month</span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Renews on <time dateTime={PLAN.renews}>{longDate(PLAN.renews)}</time>.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setMessage("Plan options would open here.")}>
                Change plan
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setMessage("Cancellation would open here. Your data stays for 30 days.")}>
                Cancel plan
              </Button>
            </div>

            <div className="mt-8 border-t pt-6">
              <h2 className="text-sm font-medium text-muted-foreground">Payment method</h2>
              <div className="mt-3 flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-md border bg-muted">
                  <CreditCard aria-hidden="true" className="size-5 text-muted-foreground" />
                </span>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-medium">Card ending 4242</p>
                  <p className="break-words text-muted-foreground">Expires 08/2028 · billing@harbourclinic.example</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setMessage("A secure card form would open here.")}>
                  Update
                </Button>
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-medium text-muted-foreground">Usage this period</h2>
              <p className="text-sm text-muted-foreground">10 Nov – 9 Dec</p>
            </div>
            <div className="mt-4 grid gap-5">
              {USAGE.map((u) => (
                <Meter key={u.label} {...u} />
              ))}
            </div>
            <div className="mt-6 border-t pt-4">
              <LineChart
                label="Text reminders sent each day"
                data={REMINDERS}
                xKey="day"
                xLabel="Day"
                series={[{ key: "sent", label: "Reminders sent" }]}
                height={180}
                curve="linear"
              />
            </div>
          </div>
        </div>

        <div className="mt-10">
          <h2 className="text-lg font-semibold tracking-tight">Invoices</h2>
          <div className="relative mt-4 overflow-x-auto rounded-xl border" tabIndex={0} role="region" aria-label="Invoices">
            <table className="w-full min-w-[32rem] text-sm">
              <thead className="bg-muted/50 text-left text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Date
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Invoice
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Amount
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3">
                    <span className="sr-only">Download</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {INVOICES.map((invoice) => (
                  <tr key={invoice.id} className="border-t">
                    <td className="px-4 py-3">
                      <time dateTime={invoice.date}>{longDate(invoice.date)}</time>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{invoice.id}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{money(invoice.amount)}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full border px-2 py-0.5 text-xs">{invoice.status}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <a
                        href={`#invoices/${invoice.id}.pdf`}
                        aria-label={`Download invoice ${invoice.id} (PDF)`}
                        className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        <Download aria-hidden="true" className="size-4" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p role="status" className="mt-4 min-h-5 text-sm text-muted-foreground">
          {message}
        </p>
      </div>
    </section>
  )
}
