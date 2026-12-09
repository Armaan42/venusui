"use client"

import * as React from "react"

import { PhoneInput } from "@/registry/default/ui/phone-input"

export const meta = {
  title: "Delivery details",
  description: "A checkout step asking for a delivery address and a phone number the courier can text.",
}

// The shop and order are made up.
const field = "h-9 w-full min-w-0 rounded-md border bg-background px-3 font-normal"

export default function DeliveryDetails() {
  const [phone, setPhone] = React.useState({ value: "", valid: false })
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-lg">
        <p className="text-sm text-muted-foreground">Step 2 of 3</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Where should we deliver?</h1>
        <form className="mt-6 grid gap-4 rounded-xl border bg-card p-5 text-card-foreground" onSubmit={(event) => event.preventDefault()}>
          <label className="grid gap-1.5 text-sm font-medium">
            Full name
            <input className={field} autoComplete="name" defaultValue="Eleanor Vance" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Address
            <input className={field} autoComplete="street-address" defaultValue="Flat 3, 27 Holloway Road" />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="grid gap-1.5 text-sm font-medium">
              Town
              <input className={field} autoComplete="address-level2" defaultValue="London" />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Postcode
              <input className={field} autoComplete="postal-code" defaultValue="N7 8JG" />
            </label>
          </div>
          <div>
            <PhoneInput defaultCountry="GB" required onValueChange={(value, { valid }) => setPhone({ value, valid })} />
            <p className="mt-1.5 text-sm text-muted-foreground">The courier texts you a one-hour window on the day.</p>
          </div>
          <button
            type="submit"
            disabled={!phone.valid}
            className="mt-2 inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            Continue to payment
          </button>
        </form>
      </div>
    </div>
  )
}
