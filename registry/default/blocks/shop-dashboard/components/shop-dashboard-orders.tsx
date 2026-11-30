"use client"

import * as React from "react"
import { Download } from "lucide-react"

import { DataTable, type DataTableColumn } from "@/registry/default/ui/data-table"

import { customerById, dateOf, statuses, type Order, type OrderStatus } from "./shop-dashboard-data"
import { dayLabel, moneyExact, toCsv, within } from "./shop-dashboard-metrics"
import { ShopDashboardOrderPanel } from "./shop-dashboard-order-panel"
import { Choices, Panel, StatusBadge } from "./shop-dashboard-parts"
import { ShopDashboardShell } from "./shop-dashboard-shell"
import { isStatus, useQueryValue, useShop, WithShop } from "./shop-dashboard-site"

type Filter = "All" | OrderStatus
const filters: Filter[] = ["All", ...statuses]

const itemCount = (order: Order) => order.lines.reduce((n, line) => n + line.quantity, 0)

/** The Orders page: filter by status, search, sort, open one, or download the list. */
export function ShopDashboardOrders() {
  return (
    <WithShop>
      <Orders />
    </WithShop>
  )
}

function Orders() {
  const { orders, span } = useShop()
  const asked = useQueryValue("status")
  const [picked, setPicked] = React.useState<Filter | null>(null)
  const [openId, setOpenId] = React.useState<string | null>(null)
  const filter: Filter = picked ?? (isStatus(asked) ? asked : "All")

  const list = React.useMemo(() => within(orders, span).reverse(), [orders, span])
  const shown = React.useMemo(() => (filter === "All" ? list : list.filter((o) => o.status === filter)), [list, filter])
  const counts = React.useMemo(
    () => Object.fromEntries(filters.map((f) => [f, f === "All" ? list.length : list.filter((o) => o.status === f).length])),
    [list],
  )

  const columns = React.useMemo<DataTableColumn<Order>[]>(
    () => [
      {
        key: "id",
        header: "Order",
        sortable: true,
        cell: (o) => (
          <button
            type="button"
            onClick={() => setOpenId(o.id)}
            className="rounded-sm font-medium tabular-nums underline decoration-foreground/30 underline-offset-4 outline-none hover:decoration-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="sr-only">Open order </span>
            {o.id}
          </button>
        ),
      },
      { key: "day", header: "Date", sortable: true, value: (o) => o.day, cell: (o) => dayLabel(o.day) },
      { key: "customer", header: "Customer", sortable: true, value: (o) => customerById.get(o.customerId)!.name },
      { key: "items", header: "Items", sortable: true, align: "right", value: itemCount },
      { key: "status", header: "Status", sortable: true, cell: (o) => <StatusBadge status={o.status} /> },
      { key: "total", header: "Total", sortable: true, align: "right", value: (o) => o.total, cell: (o) => moneyExact(o.total) },
    ],
    [],
  )

  const download = () => {
    const url = URL.createObjectURL(new Blob(["﻿", toCsv(shown)], { type: "text/csv;charset=utf-8" }))
    const a = document.createElement("a")
    const name = (day: number) => dayLabel(day).replace(" ", "-").toLowerCase()
    a.href = url
    a.download = `orders-${name(span.from)}-to-${name(span.to)}-${dateOf(span.to).getFullYear()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <ShopDashboardShell
      page="orders"
      title="Orders"
      actions={
        <button
          type="button"
          onClick={download}
          disabled={shown.length === 0}
          className="inline-flex h-10 items-center gap-2 rounded-lg border bg-background px-3.5 text-sm font-medium shadow-xs outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
        >
          <Download aria-hidden="true" className="size-4" />
          Download CSV
        </button>
      }
    >
      <Choices label="Filter by status" options={filters} value={filter} onChange={setPicked} counts={counts} />
      <Panel
        title={filter === "All" ? "All orders" : `${filter} orders`}
        note={`Open an order to see what's in it${filter === "Processing" ? " and mark it as shipped" : ""}.`}
      >
        <DataTable
          // A new filter starts again from the first page.
          key={filter}
          rows={shown}
          columns={columns}
          getRowId={(o) => o.id}
          label="Orders"
          searchPlaceholder="Order number or customer"
          pageSize={10}
          emptyText="No orders match. Try other dates or another status."
        />
      </Panel>
      <ShopDashboardOrderPanel order={orders.find((o) => o.id === openId) ?? null} onClose={() => setOpenId(null)} />
    </ShopDashboardShell>
  )
}
