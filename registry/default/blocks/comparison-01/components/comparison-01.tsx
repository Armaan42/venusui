"use client"

import * as React from "react"
import { Check, Minus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// The product, prices and features are made up. Replace them with your own.
interface Plan {
  id: string
  name: string
  summary: string
  monthly: number
  yearly: number
  cta: string
  recommended?: boolean
}

const PLANS: Plan[] = [
  { id: "starter", name: "Starter", summary: "For one practitioner getting started.", monthly: 0, yearly: 0, cta: "Start free" },
  {
    id: "team",
    name: "Team",
    summary: "For clinics with a front desk.",
    monthly: 12,
    yearly: 10,
    cta: "Start 14-day trial",
    recommended: true,
  },
  { id: "clinic", name: "Clinic", summary: "For several sites and stricter rules.", monthly: 24, yearly: 20, cta: "Talk to us" },
]

type Cell = boolean | string

const GROUPS: { title: string; rows: { feature: string; values: [Cell, Cell, Cell] }[] }[] = [
  {
    title: "Scheduling",
    rows: [
      { feature: "Online booking page", values: [true, true, true] },
      { feature: "Staff calendars", values: ["1", "Up to 15", "Unlimited"] },
      { feature: "Appointment reminders", values: ["Email", "Email and text", "Email and text"] },
      { feature: "Waitlist", values: [false, true, true] },
      { feature: "Several locations", values: [false, false, true] },
    ],
  },
  {
    title: "Payments",
    rows: [
      { feature: "Invoices", values: [true, true, true] },
      { feature: "Deposits at booking", values: [false, true, true] },
      { feature: "Payouts", values: ["Weekly", "Daily", "Daily"] },
    ],
  },
  {
    title: "Team and security",
    rows: [
      { feature: "Roles and permissions", values: [false, "Standard", "Custom"] },
      { feature: "Single sign-on", values: [false, false, true] },
      { feature: "Audit log", values: [false, "30 days", "1 year"] },
      { feature: "Support", values: ["Email", "Email, reply in 1 day", "Named contact"] },
    ],
  },
]

const price = (plan: Plan, yearly: boolean) => {
  const amount = yearly ? plan.yearly : plan.monthly
  return amount === 0 ? "£0" : `£${amount}`
}

function Value({ value }: { value: Cell }) {
  if (value === true)
    return (
      <>
        <Check aria-hidden="true" className="mx-auto size-4" />
        <span className="sr-only">Included</span>
      </>
    )
  if (value === false)
    return (
      <>
        <Minus aria-hidden="true" className="mx-auto size-4 text-muted-foreground" />
        <span className="sr-only">Not included</span>
      </>
    )
  return <span>{value}</span>
}

/**
 * A plan comparison table with a monthly or yearly price switch, a header that
 * stays in view, and one plan at a time on small screens.
 */
export function Comparison01() {
  const [yearly, setYearly] = React.useState(true)
  const [mobilePlan, setMobilePlan] = React.useState(1)

  const column = (i: number) => (i === mobilePlan ? "" : "hidden sm:table-cell")

  return (
    <section aria-labelledby="comparison-01-title" className="bg-background px-4 py-16 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 id="comparison-01-title" className="text-3xl font-semibold tracking-tight">
              Compare plans
            </h2>
            <p className="mt-2 text-muted-foreground">Prices are per staff member. Change or cancel at any time.</p>
          </div>
          <div role="radiogroup" aria-label="Billing period" className="inline-flex rounded-md border p-0.5">
            {[
              { label: "Monthly", value: false },
              { label: "Yearly · 2 months free", value: true },
            ].map((option) => (
              <button
                key={option.label}
                type="button"
                role="radio"
                aria-checked={yearly === option.value}
                onClick={() => setYearly(option.value)}
                className="h-8 rounded-[5px] px-3 text-sm text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-checked:bg-foreground aria-checked:text-background"
              >
                {option.label}
              </button>
            ))}
          </div>
        </header>

        <div role="group" aria-label="Show plan" className="mt-8 grid grid-cols-3 gap-1 rounded-md border p-0.5 sm:hidden">
          {PLANS.map((plan, i) => (
            <button
              key={plan.id}
              type="button"
              aria-pressed={mobilePlan === i}
              onClick={() => setMobilePlan(i)}
              className="h-8 rounded-[5px] text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:bg-accent aria-pressed:font-medium"
            >
              {plan.name}
            </button>
          ))}
        </div>

        <table className="mt-4 w-full table-fixed border-separate border-spacing-0 text-sm sm:mt-10">
          <caption className="sr-only">Tidewell plans compared, prices {yearly ? "billed yearly" : "billed monthly"}</caption>
          <colgroup>
            <col className="w-[46%] sm:w-[28%]" />
            {PLANS.map((plan, i) => (
              <col key={plan.id} className={column(i)} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <td className="sticky top-0 z-10 border-b bg-background" />
              {PLANS.map((plan, i) => (
                <th
                  key={plan.id}
                  scope="col"
                  className={cn("sticky top-0 z-10 border-b bg-background px-3 pt-2 pb-4 text-left align-top font-normal", column(i))}
                >
                  <span className="flex items-center gap-2 text-base font-semibold">
                    {plan.name}
                    {plan.recommended && <span className="rounded-full border px-2 py-0.5 text-xs font-medium">Most chosen</span>}
                  </span>
                  <span className="mt-1 hidden text-muted-foreground lg:block">{plan.summary}</span>
                  <span className="mt-3 block">
                    <span className="text-2xl font-semibold tracking-tight tabular-nums">{price(plan, yearly)}</span>
                    <span className="text-muted-foreground"> / month</span>
                  </span>
                  <Button asChild size="sm" variant={plan.recommended ? "default" : "outline"} className="mt-3 w-full">
                    <a href={`#signup?plan=${plan.id}`}>{plan.cta}</a>
                  </Button>
                </th>
              ))}
            </tr>
          </thead>
          {GROUPS.map((group) => (
            <tbody key={group.title}>
              <tr>
                <th scope="colgroup" colSpan={4} className="pt-8 pb-2 text-left font-semibold">
                  {group.title}
                </th>
              </tr>
              {group.rows.map((row) => (
                <tr key={row.feature}>
                  <th scope="row" className="border-t py-3 pr-3 text-left font-normal text-muted-foreground">
                    {row.feature}
                  </th>
                  {row.values.map((value, i) => (
                    <td key={PLANS[i].id} className={cn("border-t px-3 py-3 text-center", column(i))}>
                      <Value value={value} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
        <p className="mt-8 text-sm text-muted-foreground">
          Prices exclude VAT. Yearly plans are billed once, at {yearly ? "the" : "a"} lower monthly rate.
        </p>
      </div>
    </section>
  )
}
