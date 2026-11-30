import * as React from "react"
import { ArrowDown, ArrowUp, Minus } from "lucide-react"

import { cn } from "@/lib/utils"
import { Sparkline } from "@/registry/default/ui/sparkline"

import type { OrderStatus, Product } from "./shop-dashboard-data"
import type { StockLevel } from "./shop-dashboard-metrics"

/** A titled panel. */
export function Panel({
  title,
  note,
  action,
  className,
  children,
}: {
  title: string
  note?: string
  action?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  const id = React.useId()
  return (
    <section aria-labelledby={id} className={cn("min-w-0 rounded-xl border bg-card p-5 text-card-foreground", className)}>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 id={id} className="font-medium tracking-tight">
            {title}
          </h2>
          {note ? <p className="mt-0.5 text-sm text-muted-foreground">{note}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

/** The change against the period before: an arrow, the amount and, for screen readers, the direction in words. */
export function Change({
  now,
  then,
  goodWhen = "up",
  points,
}: {
  now: number
  then: number | null
  goodWhen?: "up" | "down"
  points?: boolean
}) {
  if (then === null || (!points && then === 0)) return <span className="text-muted-foreground">Nothing earlier to compare</span>
  const raw = points ? (now - then) * 100 : ((now - then) / then) * 100
  const amount = Math.abs(raw).toFixed(1)
  const flat = amount === "0.0"
  const up = raw > 0
  const good = flat ? null : up === (goodWhen === "up")
  const Icon = flat ? Minus : up ? ArrowUp : ArrowDown
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-medium",
        good === null ? "text-muted-foreground" : good ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400",
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      <span className="sr-only">{flat ? "No change:" : up ? "Up" : "Down"}</span>
      {amount}
      {points ? " pts" : "%"}
    </span>
  )
}

/** A headline number with its change and, if given, its trend. */
export function Figure({
  label,
  value,
  change,
  note,
  trend,
}: {
  label: string
  value: string
  change?: React.ReactNode
  /** A line of plain text under the change. */
  note?: string
  trend?: { data: number[]; labels: string[]; label: string; format: (value: number) => string }
}) {
  return (
    <div className="flex min-w-0 flex-col rounded-xl border bg-card p-5 text-card-foreground">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1.5 text-2xl font-semibold tracking-tight">{value}</p>
      {change ? <p className="mt-1 text-xs">{change}</p> : null}
      {note ? <p className="mt-1 text-xs text-muted-foreground">{note}</p> : null}
      {trend ? (
        <div className="mt-auto pt-4">
          <Sparkline
            data={trend.data}
            labels={trend.labels}
            label={trend.label}
            formatValue={trend.format}
            color="var(--shop-accent)"
            className="h-9"
          />
        </div>
      ) : null}
    </div>
  )
}

const statusTone: Record<OrderStatus, string> = {
  Processing: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  Shipped: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  Delivered: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  Returned: "bg-muted text-foreground",
}

const stockTone: Record<StockLevel, string> = {
  "In stock": "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  Low: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  "Out of stock": "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
}

const badge = "inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap"

export const StatusBadge = ({ status }: { status: OrderStatus }) => <span className={cn(badge, statusTone[status])}>{status}</span>
export const StockBadge = ({ level }: { level: StockLevel }) => <span className={cn(badge, stockTone[level])}>{level}</span>

/** The name always sits beside the photo, so the photo itself is decorative. */
export function ProductPhoto({ product, className }: { product: Product; className?: string }) {
  return <img src={product.photo} alt="" loading="lazy" className={cn("size-10 shrink-0 rounded-md bg-muted object-cover", className)} />
}

/** A row of choices where one is on. */
export function Choices<T extends string>({
  label,
  options,
  value,
  onChange,
  counts,
}: {
  label: string
  options: readonly T[]
  value: T
  onChange: (value: T) => void
  counts?: Record<string, number>
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className="h-8 rounded-full border px-3 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
        >
          {option} {counts ? <span className="ml-0.5 tabular-nums opacity-80">{counts[option] ?? 0}</span> : null}
        </button>
      ))}
    </div>
  )
}
