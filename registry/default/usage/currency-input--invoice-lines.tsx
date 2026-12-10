"use client"

import * as React from "react"

import { CurrencyInput } from "@/registry/default/ui/currency-input"

export const meta = {
  title: "Invoice lines",
  description: "Currency inputs in an invoice editor, one per line, with the total updating as prices change.",
}

// The client and work are made up.
const LINES = [
  { id: "l1", text: "Brand workshop, half day", price: 950 as number | null },
  { id: "l2", text: "Logo refinements", price: 1400 as number | null },
  { id: "l3", text: "Print-ready files", price: 320 as number | null },
]

export default function InvoiceLines() {
  const [lines, setLines] = React.useState(LINES)
  const subtotal = lines.reduce((sum, l) => sum + (l.price ?? 0), 0)
  const vat = Math.round(subtotal * 0.2 * 100) / 100
  const money = (n: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(n)

  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-2xl rounded-xl border p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-xl font-semibold tracking-tight">Invoice INV-0219</h1>
          <p className="text-sm text-muted-foreground">To Harbour Clinic · due 9 Jan 2027</p>
        </div>
        <ul className="mt-6 grid gap-4">
          {lines.map((line, i) => (
            <li key={line.id} className="grid gap-2 border-t pt-4 sm:grid-cols-[1fr_11rem] sm:items-end">
              <p className="text-sm">{line.text}</p>
              <CurrencyInput
                label={`Price for line ${i + 1}`}
                value={line.price}
                onValueChange={(price) => setLines(lines.map((l) => (l.id === line.id ? { ...l, price } : l)))}
                min={0}
                step={10}
              />
            </li>
          ))}
        </ul>
        <dl className="mt-6 grid gap-1 border-t pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="tabular-nums">{money(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">VAT at 20%</dt>
            <dd className="tabular-nums">{money(vat)}</dd>
          </div>
          <div className="flex justify-between pt-1 text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{money(subtotal + vat)}</dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
