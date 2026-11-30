import { categories, customerById, dateOf, LAST, productById, products, type Category, type Order } from "./shop-dashboard-data"

/** First and last day, both included, as days since the data starts. */
export interface Span {
  from: number
  to: number
}

export const everything: Span = { from: 0, to: LAST }
export const last30: Span = { from: LAST - 29, to: LAST }
export const lengthOf = (span: Span) => span.to - span.from + 1

/** The same number of days just before, or null when the data doesn't go back that far. */
export function before(span: Span): Span | null {
  const from = span.from - lengthOf(span)
  return from < 0 ? null : { from, to: span.from - 1 }
}

export const within = (orders: Order[], span: Span) => orders.filter((o) => o.day >= span.from && o.day <= span.to)
const kept = (order: Order) => order.status !== "Returned"

// Fixed locales, so the server and the browser always write numbers and dates the same way.
const whole = new Intl.NumberFormat("en-IE", { maximumFractionDigits: 0 })
const cents = new Intl.NumberFormat("en-IE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export const count = (n: number) => whole.format(n)
export const money = (n: number) => `€${whole.format(n)}`
export const moneyExact = (n: number) => `€${cents.format(n)}`
export const percent = (share: number) => `${(share * 100).toFixed(1)}%`
export const dayLabel = (day: number) => `${dateOf(day).getDate()} ${months[dateOf(day).getMonth()]}`
export const spanLabel = (span: Span) => (span.from === span.to ? dayLabel(span.from) : `${dayLabel(span.from)} – ${dayLabel(span.to)}`)

export interface Totals {
  /** Money from orders that weren't returned. */
  sales: number
  /** Every order placed, returned or not. */
  orders: number
  /** Sales divided by the orders that weren't returned. */
  average: number
  /** Share of the orders that arrived which were sent back. Orders on their way don't count, or recent days would look better than they are. */
  returnRate: number
  arrived: number
  returned: number
}

export function totals(list: Order[]): Totals {
  const good = list.filter(kept)
  const sales = good.reduce((sum, o) => sum + o.total, 0)
  const returned = list.length - good.length
  const arrived = returned + list.filter((o) => o.status === "Delivered").length
  return {
    sales,
    orders: list.length,
    average: good.length ? sales / good.length : 0,
    returnRate: arrived ? returned / arrived : 0,
    arrived,
    returned,
  }
}

/** Totals for each day of the span, in order. */
export function daily(orders: Order[], span: Span) {
  const days: Order[][] = Array.from({ length: lengthOf(span) }, () => [])
  for (const order of within(orders, span)) days[order.day - span.from].push(order)
  return days.map(totals)
}

export function salesByCategory(list: Order[]) {
  const sums = new Map<Category, number>(categories.map((c) => [c, 0]))
  for (const order of list.filter(kept))
    for (const line of order.lines) {
      const product = productById.get(line.productId)!
      sums.set(product.category, sums.get(product.category)! + product.price * line.quantity)
    }
  return categories.map((category) => ({ category, sales: sums.get(category)! }))
}

export function salesByProduct(list: Order[]) {
  const units = new Map<string, number>()
  for (const order of list.filter(kept))
    for (const line of order.lines) units.set(line.productId, (units.get(line.productId) ?? 0) + line.quantity)
  return products.map((product) => ({ product, units: units.get(product.id) ?? 0, sales: (units.get(product.id) ?? 0) * product.price }))
}

/** The day each new customer first ordered. People who bought before the data starts are never new. */
export function firstOrders(orders: Order[]) {
  const first = new Map<string, string>()
  for (const order of orders)
    if (!customerById.get(order.customerId)!.existing && !first.has(order.customerId)) first.set(order.customerId, order.id)
  return new Set(first.values())
}

export function byCustomer(list: Order[]) {
  const rows = new Map<string, { orders: number; spent: number; last: number }>()
  for (const order of list) {
    const row = rows.get(order.customerId) ?? { orders: 0, spent: 0, last: -1 }
    rows.set(order.customerId, {
      orders: row.orders + 1,
      spent: row.spent + (kept(order) ? order.total : 0),
      last: Math.max(row.last, order.day),
    })
  }
  return [...rows].map(([id, row]) => ({ customer: customerById.get(id)!, ...row })).sort((a, b) => b.spent - a.spent)
}

export type StockLevel = "Out of stock" | "Low" | "In stock"
export const stockLevel = (p: { stock: number; reorderAt: number }): StockLevel =>
  p.stock === 0 ? "Out of stock" : p.stock <= p.reorderAt ? "Low" : "In stock"

/** Orders still waiting to be sent three or more days after they were placed. */
export const lateOrders = (orders: Order[]) => orders.filter((o) => o.status === "Processing" && LAST - o.day >= 3)

/** Orders as a spreadsheet file. Values that a spreadsheet could run as a formula are made plain text. */
export function toCsv(list: Order[]) {
  const cell = (value: string | number) => {
    const text = typeof value === "string" && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value)
    return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
  }
  const rows = list.map((o) => {
    const customer = customerById.get(o.customerId)!
    const items = o.lines.map((l) => `${l.quantity} x ${productById.get(l.productId)!.name}`).join("; ")
    const d = dateOf(o.day)
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    return [o.id, date, customer.name, customer.city, items, o.status, o.total]
  })
  return [["Order", "Date", "Customer", "City", "Items", "Status", "Total (EUR)"], ...rows].map((r) => r.map(cell).join(",")).join("\r\n")
}
