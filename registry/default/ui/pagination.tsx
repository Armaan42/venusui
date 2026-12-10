"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

interface PaginationProps extends Omit<React.HTMLAttributes<HTMLElement>, "children"> {
  /** How many items there are in all. */
  total: number
  /** The current page, from 1, when controlled. */
  page?: number
  defaultPage?: number
  onPageChange?: (page: number) => void
  /** Items per page, when controlled. */
  pageSize?: number
  defaultPageSize?: number
  onPageSizeChange?: (pageSize: number) => void
  /** Choices for items per page. Pass an empty list to hide the picker. */
  pageSizes?: number[]
  /** Page numbers shown either side of the current one. */
  siblings?: number
  /** What's being paged, for the summary, e.g. "orders". */
  itemName?: string
}

const n = (value: number) => value.toLocaleString("en-US")

/** Page numbers with gaps, always keeping the first, last and the current page's neighbours. */
function pages(current: number, count: number, siblings: number): (number | "gap")[] {
  const slots = siblings * 2 + 5
  if (count <= slots) return Array.from({ length: count }, (_, i) => i + 1)
  const left = Math.max(current - siblings, 2)
  const right = Math.min(current + siblings, count - 1)
  const showLeftGap = left > 3
  const showRightGap = right < count - 2
  if (!showLeftGap) return [...Array.from({ length: siblings * 2 + 3 }, (_, i) => i + 1), "gap", count]
  if (!showRightGap) return [1, "gap", ...Array.from({ length: siblings * 2 + 3 }, (_, i) => count - siblings * 2 - 2 + i)]
  return [1, "gap", ...Array.from({ length: right - left + 1 }, (_, i) => left + i), "gap", count]
}

/**
 * Page numbers with gaps, previous and next, a page-size picker and a field to
 * jump straight to a page. On small screens it shows "Page 3 of 65" instead of
 * every number.
 */
function Pagination({
  total,
  page,
  defaultPage = 1,
  onPageChange,
  pageSize,
  defaultPageSize = 20,
  onPageSizeChange,
  pageSizes = [10, 20, 50, 100],
  siblings = 1,
  itemName = "results",
  className,
  ...props
}: PaginationProps) {
  const [ownPage, setOwnPage] = React.useState(defaultPage)
  const [ownSize, setOwnSize] = React.useState(defaultPageSize)
  const size = pageSize ?? ownSize
  const count = Math.max(1, Math.ceil(total / size))
  const current = Math.min(Math.max(1, page ?? ownPage), count)
  const [jump, setJump] = React.useState("")
  const id = React.useId()

  const go = (next: number) => {
    const clamped = Math.min(Math.max(1, next), count)
    if (page === undefined) setOwnPage(clamped)
    if (clamped !== current) onPageChange?.(clamped)
  }

  const resize = (next: number) => {
    // Keep the first item on screen in view after changing the page size.
    const firstItem = (current - 1) * size
    const nextPage = Math.floor(firstItem / next) + 1
    if (pageSize === undefined) setOwnSize(next)
    onPageSizeChange?.(next)
    go(Math.min(nextPage, Math.max(1, Math.ceil(total / next))))
  }

  const from = total ? (current - 1) * size + 1 : 0
  const to = Math.min(total, current * size)
  const button =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-md px-2 text-sm tabular-nums outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"

  return (
    <nav
      data-slot="pagination"
      aria-label="Pagination"
      className={cn("flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm", className)}
      {...props}
    >
      <p className="text-muted-foreground tabular-nums" aria-live="polite">
        {total ? (
          <>
            <span className="font-medium text-foreground">
              {n(from)}–{n(to)}
            </span>{" "}
            of {n(total)} {itemName}
          </>
        ) : (
          `No ${itemName}`
        )}
      </p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Previous page"
          disabled={current <= 1}
          onClick={() => go(current - 1)}
          className={cn(button, "gap-1 pr-3")}
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
          <span className="max-sm:sr-only">Previous</span>
        </button>
        <ul className="flex items-center gap-1 max-sm:hidden">
          {pages(current, count, siblings).map((p, i) =>
            p === "gap" ? (
              <li key={`gap-${i}`} aria-hidden="true" className="w-6 text-center text-muted-foreground">
                …
              </li>
            ) : (
              <li key={p}>
                <button
                  type="button"
                  aria-label={`Page ${p}`}
                  aria-current={p === current ? "page" : undefined}
                  onClick={() => go(p)}
                  className={cn(button, p === current && "border bg-background font-medium shadow-xs hover:bg-background")}
                >
                  {p}
                </button>
              </li>
            ),
          )}
        </ul>
        <span className="px-2 text-muted-foreground tabular-nums sm:hidden">
          Page {current} of {n(count)}
        </span>
        <button
          type="button"
          aria-label="Next page"
          disabled={current >= count}
          onClick={() => go(current + 1)}
          className={cn(button, "gap-1 pl-3")}
        >
          <span className="max-sm:sr-only">Next</span>
          <ChevronRight aria-hidden="true" className="size-4" />
        </button>
      </div>

      <div className="flex items-center gap-4">
        {pageSizes.length > 0 && (
          <label className="flex items-center gap-2 text-muted-foreground">
            Per page
            <select
              value={size}
              onChange={(event) => resize(Number(event.target.value))}
              className="h-9 rounded-md border bg-background px-2 text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {pageSizes.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        )}
        {count > 7 && (
          <form
            className="flex items-center gap-2 max-md:hidden"
            onSubmit={(event) => {
              event.preventDefault()
              const target = Number(jump)
              if (Number.isFinite(target) && target >= 1) go(Math.round(target))
              setJump("")
            }}
          >
            <label htmlFor={`${id}-jump`} className="text-muted-foreground">
              Go to
            </label>
            <input
              id={`${id}-jump`}
              inputMode="numeric"
              pattern="[0-9]*"
              value={jump}
              placeholder={String(current)}
              onChange={(event) => setJump(event.target.value.replace(/\D/g, ""))}
              aria-describedby={`${id}-of`}
              className="h-9 w-16 rounded-md border bg-background px-2 text-center tabular-nums outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <span id={`${id}-of`} className="sr-only">
              of {count} pages
            </span>
          </form>
        )}
      </div>
    </nav>
  )
}

export { Pagination }
export type { PaginationProps }
