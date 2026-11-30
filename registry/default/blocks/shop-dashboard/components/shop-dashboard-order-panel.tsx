"use client"

import * as React from "react"
import { X } from "lucide-react"

import { customerById, productById, type Order } from "./shop-dashboard-data"
import { dayLabel, moneyExact } from "./shop-dashboard-metrics"
import { ProductPhoto, StatusBadge } from "./shop-dashboard-parts"
import { useShop } from "./shop-dashboard-site"

/**
 * One order in a panel at the side of the screen. It's a native modal dialog:
 * focus moves to its title, Escape or a click outside closes it, and focus
 * goes back to the order that opened it.
 */
export function ShopDashboardOrderPanel({ order, onClose }: { order: Order | null; onClose: () => void }) {
  const dialogRef = React.useRef<HTMLDialogElement>(null)
  const titleRef = React.useRef<HTMLHeadingElement>(null)
  const { setStatus } = useShop()
  const titleId = React.useId()
  const customer = order ? customerById.get(order.customerId)! : null
  const id = order?.id

  React.useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (id && !dialog.open) {
      dialog.showModal()
      // showModal focuses the first button; start on the title, so it's read first.
      titleRef.current?.focus({ preventScroll: true })
    } else if (!id && dialog.open) {
      dialog.close()
    }
  }, [id])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && dialogRef.current?.close()}
      className="m-0 ml-auto h-dvh max-h-none w-[min(26rem,100vw)] max-w-none overflow-clip border-l bg-background p-0 text-start text-foreground shadow-xl backdrop:bg-black/40 open:transition-[translate] open:duration-200 open:starting:translate-x-8 motion-reduce:transition-none"
    >
      {order && customer ? (
        <div className="flex h-full flex-col">
          <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
            <div>
              <h2 ref={titleRef} id={titleId} tabIndex={-1} className="text-lg font-semibold tracking-tight outline-none">
                Order {order.id}
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">Placed on {dayLabel(order.day)}</p>
            </div>
            <button
              type="button"
              aria-label="Close order"
              onClick={() => dialogRef.current?.close()}
              className="-mr-1.5 grid size-8 place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 text-sm">
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-muted-foreground">Customer</dt>
                <dd className="mt-1 font-medium">{customer.name}</dd>
                <dd>{customer.city}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Status</dt>
                <dd className="mt-1" aria-live="polite">
                  <StatusBadge status={order.status} />
                </dd>
              </div>
            </dl>
            <div>
              <h3 className="font-medium">Items</h3>
              <ul className="mt-2 divide-y">
                {order.lines.map((line) => {
                  const product = productById.get(line.productId)!
                  return (
                    <li key={line.productId} className="flex items-center gap-3 py-2.5">
                      <ProductPhoto product={product} className="size-12" />
                      <div className="min-w-0 flex-1">
                        <p>{product.name}</p>
                        <p className="text-muted-foreground tabular-nums">
                          {line.quantity} × {moneyExact(product.price)}
                        </p>
                      </div>
                      <p className="tabular-nums">{moneyExact(product.price * line.quantity)}</p>
                    </li>
                  )
                })}
              </ul>
              <p className="flex justify-between border-t pt-3 font-medium">
                <span>Total</span>
                <span className="tabular-nums">{moneyExact(order.total)}</span>
              </p>
            </div>
          </div>
          {order.status === "Processing" ? (
            <div className="border-t px-5 py-4">
              <button
                type="button"
                onClick={() => {
                  setStatus(order.id, "Shipped")
                  // This button is about to go; keep focus in the panel.
                  titleRef.current?.focus()
                }}
                className="h-10 w-full rounded-md bg-primary text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                Mark as shipped
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </dialog>
  )
}
