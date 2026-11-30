"use client"

import * as React from "react"

import { DataTable, type DataTableColumn } from "@/registry/default/ui/data-table"

import { categories, products, type Category, type Product } from "./shop-dashboard-data"
import { count, money, salesByProduct, spanLabel, stockLevel, within } from "./shop-dashboard-metrics"
import { Choices, Figure, Panel, ProductPhoto, StockBadge } from "./shop-dashboard-parts"
import { ShopDashboardShell } from "./shop-dashboard-shell"
import { useQueryValue, useShop, WithShop } from "./shop-dashboard-site"

type Filter = "All" | Category
const filters: Filter[] = ["All", ...categories]
type Row = { product: Product; units: number; sales: number }

const columns: DataTableColumn<Row>[] = [
  {
    key: "name",
    header: "Product",
    sortable: true,
    value: (r) => r.product.name,
    cell: (r) => (
      <span className="flex items-center gap-3">
        <ProductPhoto product={r.product} />
        <span className="font-medium">{r.product.name}</span>
      </span>
    ),
  },
  { key: "category", header: "Category", sortable: true, value: (r) => r.product.category },
  { key: "price", header: "Price", sortable: true, align: "right", value: (r) => r.product.price, cell: (r) => money(r.product.price) },
  { key: "units", header: "Sold", sortable: true, align: "right", value: (r) => r.units, cell: (r) => count(r.units) },
  { key: "sales", header: "Sales", sortable: true, align: "right", value: (r) => r.sales, cell: (r) => money(r.sales) },
  { key: "stock", header: "In stock", sortable: true, align: "right", value: (r) => r.product.stock, cell: (r) => count(r.product.stock) },
  {
    key: "level",
    header: "Stock level",
    sortable: true,
    value: (r) => stockLevel(r.product),
    cell: (r) => <StockBadge level={stockLevel(r.product)} />,
  },
]

/** The Products page: what sold in the chosen dates, and what's left of it. */
export function ShopDashboardProducts() {
  return (
    <WithShop>
      <Products />
    </WithShop>
  )
}

function Products() {
  const { orders, span } = useShop()
  const asked = useQueryValue("stock") === "low"
  const [filter, setFilter] = React.useState<Filter>("All")
  const [picked, setPicked] = React.useState<boolean | null>(null)
  const restock = picked ?? asked

  const rows = React.useMemo(() => salesByProduct(within(orders, span)).sort((a, b) => b.sales - a.sales), [orders, span])
  const shown = rows.filter(
    (r) => (filter === "All" || r.product.category === filter) && (!restock || stockLevel(r.product) !== "In stock"),
  )
  const value = products.reduce((sum, p) => sum + p.price * p.stock, 0)

  return (
    <ShopDashboardShell page="products" title="Products">
      <div className="grid gap-4 sm:grid-cols-3">
        <Figure label="Items sold" value={count(rows.reduce((n, r) => n + r.units, 0))} />
        <Figure label="Need restocking" value={`${products.filter((p) => stockLevel(p) !== "In stock").length} of ${products.length}`} />
        <Figure label="Stock on the shelf, at sale price" value={money(value)} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Choices label="Filter by category" options={filters} value={filter} onChange={setFilter} />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={restock}
            onChange={(event) => setPicked(event.target.checked)}
            className="size-4 accent-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          Only what needs restocking
        </label>
      </div>
      <Panel title={filter === "All" ? "All products" : filter} note={`Sold and sales are for ${spanLabel(span)}. Stock is as of today.`}>
        <DataTable
          key={`${filter}-${restock}`}
          rows={shown}
          columns={columns}
          getRowId={(r) => r.product.id}
          label="Products"
          searchPlaceholder="Search products"
          pageSize={15}
          emptyText="No products match these filters."
          className="[&>[role=region]]:max-h-none"
        />
      </Panel>
    </ShopDashboardShell>
  )
}
