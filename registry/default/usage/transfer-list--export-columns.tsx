"use client"

import * as React from "react"

import { TransferList } from "@/registry/default/ui/transfer-list"

export const meta = {
  title: "Export columns",
  description: "A transfer list in a CSV export dialog for choosing which columns to include.",
}

// The fields are made up.
const fields = [
  { id: "order-id", label: "Order number", disabled: true },
  { id: "date", label: "Order date" },
  { id: "customer", label: "Customer name" },
  { id: "email", label: "Email", description: "Personal data" },
  { id: "phone", label: "Phone", description: "Personal data" },
  { id: "items", label: "Items" },
  { id: "subtotal", label: "Subtotal" },
  { id: "discount", label: "Discount" },
  { id: "shipping", label: "Shipping" },
  { id: "tax", label: "VAT" },
  { id: "total", label: "Total" },
  { id: "status", label: "Status" },
  { id: "carrier", label: "Carrier" },
  { id: "tracking", label: "Tracking number" },
]

export default function ExportColumns() {
  const [columns, setColumns] = React.useState(["order-id", "date", "customer", "total", "status"])
  const [note, setNote] = React.useState("")
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-3xl rounded-xl border bg-card p-6">
        <h1 className="text-xl font-semibold tracking-tight">Export orders</h1>
        <p className="mt-1 text-sm text-muted-foreground">1,284 orders from November. The order number is always included.</p>
        <TransferList items={fields} value={columns} onValueChange={setColumns} titles={["Leave out", "Include"]} className="mt-6" />
        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t pt-5">
          <p role="status" className="mr-auto text-sm text-muted-foreground">
            {note}
          </p>
          <button
            type="button"
            onClick={() => setNote(`Preparing a CSV with ${columns.length} columns. We’ll email you when it’s ready.`)}
            className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            Export {columns.length} columns
          </button>
        </div>
      </div>
    </div>
  )
}
