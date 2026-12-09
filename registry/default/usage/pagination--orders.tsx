"use client"

import * as React from "react"

import { Pagination } from "@/registry/default/ui/pagination"

export const meta = {
  title: "Orders list",
  description: "An online shop's orders table with pages and a page-size choice underneath.",
}

// The shop, customers and orders are made up.
const names = [
  "Amara Okafor",
  "Liam Byrne",
  "Sofia Rossi",
  "Kenji Mori",
  "Hannah Weiss",
  "Diego Alvarez",
  "Freya Lund",
  "Omar Haddad",
  "Chloé Martin",
  "Ravi Shah",
]
const states = ["Paid", "Shipped", "Delivered", "Refunded"]
const orders = Array.from({ length: 243 }, (_, i) => {
  const n = 18420 - i
  return {
    id: `#${n}`,
    customer: names[(i * 7) % names.length],
    date: new Date(Date.UTC(2026, 11, 10) - i * 4.2 * 3600 * 1000).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }),
    status: states[(i * 3) % 11 === 0 ? 3 : i < 12 ? 0 : i < 40 ? 1 : 2],
    total: ((i * 37) % 180) + 14.5,
  }
})

export default function Orders() {
  const [page, setPage] = React.useState(1)
  const [size, setSize] = React.useState(20)
  const rows = orders.slice((page - 1) * size, page * size)
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm text-muted-foreground">Little Fern Plants · Admin</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Orders</h1>
        <div className="mt-6 overflow-x-auto rounded-xl border" tabIndex={0} role="region" aria-label="Orders">
          <table className="w-full min-w-[36rem] text-sm">
            <thead className="bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  Order
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  Customer
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  Date
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  Status
                </th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} className="border-t">
                  <td className="px-4 py-2.5 font-medium tabular-nums">{o.id}</td>
                  <td className="px-4 py-2.5">{o.customer}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{o.date}</td>
                  <td className="px-4 py-2.5">{o.status}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">£{o.total.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination
          className="mt-4"
          total={orders.length}
          page={page}
          onPageChange={setPage}
          pageSize={size}
          onPageSizeChange={(next) => {
            setSize(next)
            setPage(1)
          }}
          itemName="orders"
        />
      </div>
    </div>
  )
}
