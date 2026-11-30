"use client"

import * as React from "react"

import { AreaChart } from "@/registry/default/ui/area-chart"
import { DataTable, type DataTableColumn } from "@/registry/default/ui/data-table"

import type { Customer } from "./shop-dashboard-data"
import {
  before,
  byCustomer,
  count,
  dayLabel,
  firstOrders,
  lengthOf,
  money,
  percent,
  spanLabel,
  within,
  type Span,
} from "./shop-dashboard-metrics"
import { Change, Figure, Panel } from "./shop-dashboard-parts"
import { ShopDashboardShell } from "./shop-dashboard-shell"
import { useShop, WithShop } from "./shop-dashboard-site"

type Row = { customer: Customer; orders: number; spent: number; last: number }

const columns: DataTableColumn<Row>[] = [
  { key: "name", header: "Customer", sortable: true, value: (r) => r.customer.name, className: "font-medium" },
  { key: "city", header: "City", sortable: true, value: (r) => r.customer.city },
  { key: "orders", header: "Orders", sortable: true, align: "right", value: (r) => r.orders },
  { key: "spent", header: "Spent", sortable: true, align: "right", value: (r) => r.spent, cell: (r) => money(r.spent) },
  { key: "last", header: "Last order", sortable: true, value: (r) => r.last, cell: (r) => dayLabel(r.last) },
]

/** The Customers page: who bought in the chosen dates, and whether it was their first time. */
export function ShopDashboardCustomers() {
  return (
    <WithShop>
      <Customers />
    </WithShop>
  )
}

function Customers() {
  const { orders, span } = useShop()

  const view = React.useMemo(() => {
    const first = firstOrders(orders)
    const summary = (s: Span) => {
      const list = within(orders, s)
      const rows = byCustomer(list)
      const fresh = list.filter((o) => first.has(o.id)).length
      return { list, rows, customers: rows.length, fresh, again: rows.length ? rows.filter((r) => r.orders > 1).length / rows.length : 0 }
    }
    const earlier = before(span)
    const now = summary(span)
    const chart = Array.from({ length: lengthOf(span) }, (_, i) => ({ day: dayLabel(span.from + i), fresh: 0, returning: 0 }))
    for (const order of now.list) chart[order.day - span.from][first.has(order.id) ? "fresh" : "returning"]++
    return { now, then: earlier ? summary(earlier) : null, chart }
  }, [orders, span])

  const { now, then } = view
  const period = spanLabel(span)

  return (
    <ShopDashboardShell page="customers" title="Customers" compares>
      <div className="grid gap-4 sm:grid-cols-3">
        <Figure
          label="Customers who ordered"
          value={count(now.customers)}
          change={<Change now={now.customers} then={then?.customers ?? null} />}
        />
        <Figure label="First-time customers" value={count(now.fresh)} change={<Change now={now.fresh} then={then?.fresh ?? null} />} />
        <Figure
          label="Ordered more than once"
          value={percent(now.again)}
          change={<Change now={now.again} then={then?.again ?? null} points />}
        />
      </div>
      <Panel title="Orders from new and returning customers" note={period}>
        {lengthOf(span) > 1 ? (
          <AreaChart
            data={view.chart}
            xKey="day"
            xLabel="Day"
            label={`Orders per day from new and returning customers, ${period}`}
            height={240}
            series={[
              { key: "returning", label: "Returning", color: "var(--shop-accent)" },
              { key: "fresh", label: "First order", color: "var(--shop-second)" },
            ]}
          />
        ) : (
          <p className="py-20 text-center text-sm text-muted-foreground">Pick two days or more to see how this changes.</p>
        )}
      </Panel>
      <Panel title="Customers" note={`Orders and spending for ${period}. Returned orders don't count towards spending.`}>
        <DataTable
          rows={now.rows}
          columns={columns}
          getRowId={(r) => r.customer.id}
          label="Customers"
          searchPlaceholder="Name or city"
          pageSize={10}
          emptyText="No customers match."
        />
      </Panel>
    </ShopDashboardShell>
  )
}
