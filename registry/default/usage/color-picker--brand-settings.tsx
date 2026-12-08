"use client"

import * as React from "react"

import { ColorPicker } from "@/registry/default/ui/color-picker"

export const meta = {
  title: "Workspace brand colour",
  description: "A colour picker in workspace settings: the chosen colour previews live on a button, a badge and an email header.",
}

/** Black or white, whichever reads better on the colour. */
function ink(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#000000" : "#ffffff"
}

// The workspace is made up.
export default function BrandSettings() {
  const [brand, setBrand] = React.useState("#0f766e")
  const on = ink(brand)
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-3xl">
        <p className="text-sm text-muted-foreground">Settings · Brightwater Studio</p>
        <h1 className="text-2xl font-semibold tracking-tight">Brand</h1>
        <div className="mt-6 grid gap-8 md:grid-cols-[auto_1fr]">
          <ColorPicker
            label="Brand colour"
            value={brand}
            onValueChange={setBrand}
            swatches={[
              { value: "#0f766e", label: "Teal" },
              { value: "#1d4ed8", label: "Royal blue" },
              { value: "#b91c1c", label: "Brick red" },
              { value: "#7c3aed", label: "Violet" },
              { value: "#c2410c", label: "Burnt orange" },
              { value: "#171717", label: "Charcoal" },
            ]}
          />
          <section aria-label="Preview" className="space-y-4">
            <p className="text-sm font-medium">Preview</p>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex h-10 items-center rounded-md px-4 text-sm font-medium" style={{ background: brand, color: on }}>
                Book a session
              </span>
              <span className="rounded-full px-2.5 py-1 text-xs font-medium" style={{ background: brand, color: on }}>
                New
              </span>
            </div>
            <div className="overflow-hidden rounded-lg border">
              <div className="px-5 py-4 text-sm font-semibold" style={{ background: brand, color: on }}>
                Brightwater Studio
              </div>
              <div className="space-y-2 px-5 py-4 text-sm">
                <p className="font-medium">Your session is booked</p>
                <p className="text-muted-foreground">Thursday at 10:00 with Ines. We&apos;ll send a reminder the day before.</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
