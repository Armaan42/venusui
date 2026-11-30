"use client"

import * as React from "react"

import { orders as allOrders, statuses, type Order, type OrderStatus } from "./shop-dashboard-data"
import { last30, type Span } from "./shop-dashboard-metrics"

export type ShopPage = "overview" | "orders" | "products" | "customers"

/** The default routes. Pass your own `href` to the provider to change them. */
export function defaultShopHref(page: ShopPage, query = "") {
  return `${page === "overview" ? "/" : `/${page}`}${query ? `?${query}` : ""}`
}

interface ShopState {
  href: (page: ShopPage, query?: string) => string
  orders: Order[]
  span: Span
  setSpan: (span: Span) => void
  setStatus: (orderId: string, status: OrderStatus) => void
}

const ShopContext = React.createContext<ShopState | null>(null)

/**
 * Holds what the pages share: the orders, the chosen dates and how to link.
 * Put it in the layout around your pages so the dates and any changes to
 * orders survive moving between them. A page without one makes its own.
 */
export function ShopDashboardProvider({
  href = defaultShopHref,
  children,
}: {
  href?: (page: ShopPage, query?: string) => string
  children: React.ReactNode
}) {
  const [span, setSpan] = React.useState<Span>(last30)
  const [changed, setChanged] = React.useState<Record<string, OrderStatus>>({})
  const orders = React.useMemo(() => allOrders.map((o) => (changed[o.id] ? { ...o, status: changed[o.id] } : o)), [changed])
  const setStatus = React.useCallback((id: string, status: OrderStatus) => setChanged((all) => ({ ...all, [id]: status })), [])
  const value = React.useMemo(() => ({ href, orders, span, setSpan, setStatus }), [href, orders, span, setStatus])
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>
}

/** Uses the provider around the page, or wraps the page in its own. */
export function WithShop({ children }: { children: React.ReactNode }) {
  return React.useContext(ShopContext) ? children : <ShopDashboardProvider>{children}</ShopDashboardProvider>
}

export function useShop() {
  const shop = React.useContext(ShopContext)
  if (!shop) throw new Error("useShop must be used inside ShopDashboardProvider")
  return shop
}

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange)
  return () => window.removeEventListener("popstate", onChange)
}

/** One value from the address, e.g. `status` in `?status=Processing`. Empty on the server. */
export function useQueryValue(key: string) {
  const search = React.useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => "",
  )
  return new URLSearchParams(search).get(key) ?? ""
}

export const isStatus = (value: string): value is OrderStatus => (statuses as string[]).includes(value)
