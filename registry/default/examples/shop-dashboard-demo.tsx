"use client"

import * as React from "react"

import { ShopDashboard } from "@/registry/default/blocks/shop-dashboard/components/shop-dashboard"
import { ShopDashboardCustomers } from "@/registry/default/blocks/shop-dashboard/components/shop-dashboard-customers"
import { ShopDashboardOrders } from "@/registry/default/blocks/shop-dashboard/components/shop-dashboard-orders"
import { ShopDashboardProducts } from "@/registry/default/blocks/shop-dashboard/components/shop-dashboard-products"
import {
  ShopDashboardProvider,
  useQueryValue,
  type ShopPage,
} from "@/registry/default/blocks/shop-dashboard/components/shop-dashboard-site"

const pages: Record<ShopPage, () => React.ReactElement> = {
  overview: ShopDashboard,
  orders: ShopDashboardOrders,
  products: ShopDashboardProducts,
  customers: ShopDashboardCustomers,
}

export default function Page() {
  const requested = useQueryValue("page")
  const theme = useQueryValue("theme")
  const page: ShopPage = Object.hasOwn(pages, requested) ? (requested as ShopPage) : "overview"

  const href = React.useCallback(
    (target: ShopPage, query = "") => {
      const params = new URLSearchParams(query)
      params.set("page", target)
      if (theme) params.set("theme", theme)
      return `?${params}`
    },
    [theme],
  )

  const go = (event: React.MouseEvent) => {
    const link = (event.target as Element).closest("a")
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (!link.getAttribute("href")?.startsWith("?")) return
    event.preventDefault()
    window.history.pushState(null, "", link.href)
    window.dispatchEvent(new PopStateEvent("popstate"))
    window.scrollTo(0, 0)
  }

  const Current = pages[page]
  return (
    <ShopDashboardProvider href={href}>
      <div onClick={go}>
        <Current key={page} />
      </div>
    </ShopDashboardProvider>
  )
}
