"use client"

import * as React from "react"
import { LayoutDashboard, Package, ReceiptText, Users } from "lucide-react"

import { cn } from "@/lib/utils"
import { DateRangePicker, type DateRangePreset } from "@/registry/default/ui/date-range-picker"

import { dateOf, dayOf, LAST, lastDays, shopName } from "./shop-dashboard-data"
import { before, dayLabel, everything, spanLabel } from "./shop-dashboard-metrics"
import { useShop, type ShopPage } from "./shop-dashboard-site"

const pages: { page: ShopPage; label: string; icon: typeof Users }[] = [
  { page: "overview", label: "Overview", icon: LayoutDashboard },
  { page: "orders", label: "Orders", icon: ReceiptText },
  { page: "products", label: "Products", icon: Package },
  { page: "customers", label: "Customers", icon: Users },
]

// Counted back from the last day of data. With live data, use the date the picker passes in instead.
const presets: DateRangePreset[] = [
  { label: "Last 7 days", range: () => lastDays(7) },
  { label: "Last 30 days", range: () => lastDays(30) },
  { label: "Last 45 days", range: () => lastDays(45) },
  { label: "All 90 days", range: () => ({ from: dateOf(0), to: dateOf(LAST) }) },
]

function Mark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 text-[var(--shop-accent)]">
      <path d="M4 21V11a8 8 0 0 1 16 0v10h-4V11a4 4 0 0 0-8 0v10z" fill="currentColor" />
    </svg>
  )
}

/** The frame around every page: the menu, the page title and the dates. */
export function ShopDashboardShell({
  page,
  title,
  compares = false,
  actions,
  children,
}: {
  page: ShopPage
  title: string
  /** Whether the page shows changes against the days before. */
  compares?: boolean
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  const { href, span, setSpan } = useShop()
  const earlier = before(span)

  return (
    <div className="flex min-h-svh bg-muted/40 text-foreground">
      <aside className="sticky top-0 hidden h-svh w-56 shrink-0 flex-col border-r bg-background p-3 md:flex">
        <a
          href={href("overview")}
          className="flex items-center gap-2.5 rounded-md px-2 py-2 font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Mark />
          {shopName}
        </a>
        <nav aria-label="Main" className="mt-5">
          <ul className="space-y-0.5 text-sm">
            {pages.map((item) => (
              <li key={item.page}>
                <a
                  href={href(item.page)}
                  aria-current={item.page === page ? "page" : undefined}
                  className="flex h-9 items-center gap-2.5 rounded-md px-2.5 text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-muted aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                >
                  <item.icon aria-hidden="true" className="size-4" />
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p className="mt-auto px-2.5 pb-1 text-xs text-muted-foreground">Data up to {dayLabel(LAST)}</p>
      </aside>

      <div className="min-w-0 flex-1 pb-20 md:pb-0">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 px-4 pt-6 sm:px-8 sm:pt-8">
          <div>
            <p className="flex items-center gap-2 text-sm font-medium md:hidden">
              <Mark />
              {shopName}
            </p>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight md:mt-0">{title}</h1>
            <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
              {spanLabel(span)}
              {compares && earlier ? `, compared with ${spanLabel(earlier)}` : ""}
            </p>
          </div>
          <div className="flex w-full flex-wrap items-end gap-2 sm:w-auto">
            <DateRangePicker
              label="Dates"
              locale="en-GB"
              value={{ from: dateOf(span.from), to: dateOf(span.to) }}
              onValueChange={(range) => setSpan(range ? { from: dayOf(range.from), to: dayOf(range.to) } : everything)}
              presets={presets}
              min={dateOf(0)}
              max={dateOf(LAST)}
              className="w-full max-w-none sm:w-64 [&>p]:sr-only"
            />
            {actions}
          </div>
        </header>
        <main className="space-y-4 px-4 py-6 sm:px-8">{children}</main>
      </div>

      {/* On phones the menu is a bar at the bottom, in reach of a thumb. */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-4">
          {pages.map((item) => (
            <li key={item.page}>
              <a
                href={href(item.page)}
                aria-current={item.page === page ? "page" : undefined}
                className={cn(
                  "flex h-14 flex-col items-center justify-center gap-1 text-xs text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                  "aria-[current=page]:font-medium aria-[current=page]:text-foreground",
                )}
              >
                <item.icon aria-hidden="true" className="size-5" />
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
