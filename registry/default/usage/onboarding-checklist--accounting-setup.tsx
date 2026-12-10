"use client"

import * as React from "react"

import { OnboardingChecklist } from "@/registry/default/ui/onboarding-checklist"

export const meta = {
  title: "Accounting setup",
  description: "The home screen of a bookkeeping app for a new business, with the setup checklist beside the first numbers.",
}

// The app, business and figures are made up.
export default function AccountingSetup() {
  const [hidden, setHidden] = React.useState(false)
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm text-muted-foreground">Ledgerly · Hollow Oak Pottery</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Good morning, June</h1>
        <div className="mt-6 grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_22rem]">
          <section className="rounded-xl border bg-card p-5 text-card-foreground">
            <h2 className="font-semibold tracking-tight">This month</h2>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-muted-foreground">Money in</dt>
                <dd className="text-lg font-semibold tabular-nums">£3,482.00</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Money out</dt>
                <dd className="text-lg font-semibold tabular-nums">£1,126.40</dd>
              </div>
            </dl>
            <p className="mt-6 text-sm text-muted-foreground">Connect your bank to fill this in automatically.</p>
          </section>
          {!hidden && (
            <OnboardingChecklist
              className="rounded-xl border bg-card p-5 text-card-foreground"
              title="Get set up"
              defaultCompleted={["business"]}
              onDismiss={() => setHidden(true)}
              steps={[
                { id: "business", title: "Add your business details", description: "Name, address and VAT number for your invoices." },
                {
                  id: "bank",
                  title: "Connect your bank",
                  description: "Transactions arrive every morning, ready to sort.",
                  action: { label: "Connect bank" },
                },
                {
                  id: "invoice",
                  title: "Send your first invoice",
                  description: "Use your logo and a payment link.",
                  action: { label: "Create invoice" },
                },
                {
                  id: "receipts",
                  title: "Snap a receipt",
                  description: "Photograph a receipt and we'll read the total and date.",
                  action: { label: "Upload receipt" },
                },
                {
                  id: "accountant",
                  title: "Invite your accountant",
                  description: "They get their own login and can't change your settings.",
                  action: { label: "Send invite" },
                },
              ]}
            />
          )}
        </div>
      </div>
    </div>
  )
}
