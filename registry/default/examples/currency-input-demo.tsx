"use client"

import * as React from "react"

import { CurrencyInput } from "@/registry/default/ui/currency-input"

export default function CurrencyInputDemo() {
  const [amount, setAmount] = React.useState<number | null>(1250)
  const [currency, setCurrency] = React.useState("GBP")
  return (
    <div className="grid w-full max-w-xs gap-3">
      <CurrencyInput
        label="Budget"
        value={amount}
        onValueChange={setAmount}
        currency={currency}
        currencies={["GBP", "EUR", "USD", "JPY"]}
        onCurrencyChange={setCurrency}
        min={100}
        max={50000}
        step={50}
        required
      />
      <p className="text-sm text-muted-foreground">
        {amount === null ? "No budget set." : `Saved as ${new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(amount)}.`}
      </p>
    </div>
  )
}
