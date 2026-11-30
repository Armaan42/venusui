"use client"

import * as React from "react"

import { AreaChart } from "@/registry/default/ui/area-chart"
import { DonutChart } from "@/registry/default/ui/donut-chart"

import { customerById, LAST, products } from "./shop-dashboard-data"
import {
  before,
  count,
  daily,
  dayLabel,
  everything,
  lateOrders,
  lengthOf,
  money,
  percent,
  salesByCategory,
  salesByProduct,
  spanLabel,
  stockLevel,
  totals,
  within,
} from "./shop-dashboard-metrics"
import { Change, Figure, Panel, ProductPhoto, StatusBadge, StockBadge } from "./shop-dashboard-parts"
import { ShopDashboardShell } from "./shop-dashboard-shell"
import { useShop, WithShop } from "./shop-dashboard-site"

const link =
  "shrink-0 rounded-sm text-sm font-medium whitespace-nowrap underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"

/** The Overview page. Every number on it is worked out from the orders in the chosen dates. */
export function ShopDashboard() {
  return (
    <WithShop>
      <Overview />
    </WithShop>
  )
}

function Overview() {
  const { orders, span, setSpan, href } = useShop()

  const view = React.useMemo(() => {
    const list = within(orders, span)
    const earlier = before(span)
    const days = daily(orders, span)
    const earlierDays = earlier ? daily(orders, earlier) : null
    return {
      list,
      earlier,
      days,
      now: totals(list),
      then: earlier ? totals(within(orders, earlier)) : null,
      chart: days.map((d, i) => ({ day: dayLabel(span.from + i), current: d.sales, previous: earlierDays?.[i].sales ?? 0 })),
      categories: salesByCategory(list),
      top: salesByProduct(list)
        .sort((a, b) => b.sales - a.sales)
        .slice(0, 6),
      latest: list.slice(-6).reverse(),
    }
  }, [orders, span])

  // These are about right now, so they don't change with the dates.
  const late = lateOrders(orders)
  const restock = products.filter((p) => stockLevel(p) !== "In stock").sort((a, b) => a.stock - b.stock)
  const labels = view.days.map((_, i) => dayLabel(span.from + i))
  const period = spanLabel(span)
  const { now, then } = view
  const most = Math.max(1, view.top[0].sales)

  return (
    <ShopDashboardShell page="overview" title="Overview" compares>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Figure
          label="Sales"
          value={money(now.sales)}
          change={<Change now={now.sales} then={then?.sales ?? null} />}
          trend={{ data: view.days.map((d) => d.sales), labels, label: `Sales per day, ${period}`, format: money }}
        />
        <Figure
          label="Orders"
          value={count(now.orders)}
          change={<Change now={now.orders} then={then?.orders ?? null} />}
          trend={{ data: view.days.map((d) => d.orders), labels, label: `Orders per day, ${period}`, format: count }}
        />
        <Figure
          label="Average order"
          value={money(now.average)}
          change={<Change now={now.average} then={then?.average ?? null} />}
          trend={{ data: view.days.map((d) => d.average), labels, label: `Average order per day, ${period}`, format: money }}
        />
        <Figure
          label="Return rate"
          value={percent(now.returnRate)}
          change={<Change now={now.returnRate} then={then?.returnRate ?? null} goodWhen="down" points />}
          note={`${count(now.returned)} of the ${count(now.arrived)} orders that arrived were sent back`}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Panel title="Sales over time" note={view.earlier ? `${period}, with the ${lengthOf(span)} days before` : period}>
          {lengthOf(span) > 1 ? (
            <AreaChart
              data={view.chart}
              xKey="day"
              xLabel="Day"
              label={`Sales per day, ${period}`}
              formatValue={money}
              height={340}
              series={[
                { key: "current", label: "These dates", color: "var(--shop-accent)" },
                ...(view.earlier ? [{ key: "previous", label: "The days before", color: "var(--shop-earlier)" }] : []),
              ]}
            />
          ) : (
            <p className="py-24 text-center text-sm text-muted-foreground">Pick two days or more to see how sales change.</p>
          )}
        </Panel>
        <Panel title="Sales by category" note={period}>
          <DonutChart
            label={`Sales by category, ${period}`}
            totalLabel="Sales"
            formatValue={money}
            legend="bottom"
            data={view.categories.map((c) => ({ label: c.category, value: c.sales }))}
          />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Needs attention" note="As of today, whatever dates are chosen">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="text-sm font-medium">
              {late.length === 0
                ? "No orders are waiting too long"
                : `${late.length} ${late.length === 1 ? "order has" : "orders have"} waited three days or more`}
            </h3>
            {/* Late orders may be older than the chosen dates; widen them so the list shows every one. */}
            <a
              href={href("orders", "status=Processing")}
              onClick={() => late.some((o) => o.day < span.from || o.day > span.to) && setSpan(everything)}
              className={link}
            >
              See processing
            </a>
          </div>
          <ul className="mt-2 divide-y text-sm">
            {late.slice(0, 3).map((order) => (
              <li key={order.id} className="flex gap-4 py-2">
                <span className="w-14 tabular-nums">{order.id}</span>
                <span className="min-w-0 flex-1 truncate">{customerById.get(order.customerId)!.name}</span>
                <span className="text-muted-foreground tabular-nums">{LAST - order.day} days</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-baseline justify-between gap-4">
            <h3 className="text-sm font-medium">
              {restock.length === 0 ? "Everything is well stocked" : `${restock.length} products need restocking`}
            </h3>
            <a href={href("products", "stock=low")} className={link}>
              See stock
            </a>
          </div>
          <ul className="mt-2 divide-y text-sm">
            {restock.slice(0, 4).map((product) => (
              <li key={product.id} className="flex items-center gap-4 py-2">
                <span className="min-w-0 flex-1 truncate">{product.name}</span>
                <span className="text-muted-foreground tabular-nums">{product.stock} left</span>
                <StockBadge level={stockLevel(product)} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          title="Best sellers"
          note={period}
          action={
            <a href={href("products")} className={link}>
              All products
            </a>
          }
        >
          <ol className="space-y-3.5">
            {view.top.map(({ product, units, sales }) => (
              <li key={product.id} className="flex items-center gap-3 text-sm">
                <ProductPhoto product={product} />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-3">
                    <span className="truncate">{product.name}</span>
                    <span className="font-medium tabular-nums">{money(sales)}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-3">
                    <div aria-hidden="true" className="h-1.5 flex-1 rounded-full bg-muted">
                      <div className="h-full rounded-full bg-[var(--shop-accent)]" style={{ width: `${(sales / most) * 100}%` }} />
                    </div>
                    <span className="w-16 text-right text-xs text-muted-foreground tabular-nums">{count(units)} sold</span>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <Panel
        title="Latest orders"
        note={period}
        action={
          <a href={href("orders")} className={link}>
            All orders
          </a>
        }
      >
        <ul className="divide-y text-sm">
          {view.latest.map((order) => (
            <li key={order.id} className="flex items-center gap-4 py-2.5 first:pt-0 last:pb-0">
              <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:gap-4">
                <span className="w-14 shrink-0 text-muted-foreground tabular-nums sm:font-medium sm:text-foreground">{order.id}</span>
                <span className="order-first truncate sm:order-none">{customerById.get(order.customerId)!.name}</span>
              </div>
              <span className="hidden w-16 text-muted-foreground sm:block">{dayLabel(order.day)}</span>
              <span className="w-24">
                <StatusBadge status={order.status} />
              </span>
              <span className="w-16 text-right font-medium tabular-nums">{money(order.total)}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </ShopDashboardShell>
  )
}
