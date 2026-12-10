"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface CurrencyInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "value" | "defaultValue" | "onChange" | "type" | "min" | "max" | "step"
> {
  /** The amount, or null when empty, when controlled. */
  value?: number | null
  defaultValue?: number | null
  onValueChange?: (value: number | null) => void
  /** ISO 4217 code, e.g. "GBP", "EUR", "JPY". */
  currency?: string
  /** Offer these currencies in a menu beside the amount. */
  currencies?: string[]
  onCurrencyChange?: (currency: string) => void
  /** Decides separators and where the symbol goes, e.g. "en-GB" or "de-DE". */
  locale?: string
  /** Visible label above the field. */
  label: string
  min?: number
  max?: number
  /** Amount added or taken away by the arrow keys. Shift moves ten times as far. */
  step?: number
}

function formatParts(locale: string, currency: string) {
  const f = new Intl.NumberFormat(locale, { style: "currency", currency })
  const parts = f.formatToParts(1234.5)
  const symbol = parts.find((p) => p.type === "currency")?.value ?? currency
  const symbolFirst = parts.findIndex((p) => p.type === "currency") < parts.findIndex((p) => p.type === "integer")
  const group = parts.find((p) => p.type === "group")?.value ?? ","
  const decimal = parts.find((p) => p.type === "decimal")?.value ?? "."
  const digits = f.resolvedOptions().maximumFractionDigits ?? 2
  return { symbol, symbolFirst, group, decimal, digits }
}

/** Reads what people type: separators for the locale, a stray symbol, or a k / m shorthand. */
function parseAmount(text: string, group: string, decimal: string): number | null | "invalid" {
  let t = text.trim().toLowerCase().replace(/\s/g, "")
  if (!t) return null
  let multiplier = 1
  if (/[km]$/.test(t)) {
    multiplier = t.endsWith("k") ? 1_000 : 1_000_000
    t = t.slice(0, -1)
  }
  t = t.replace(/[^\d.,'-]/g, "")
  t = t.split(group === " " || group === " " ? " " : group).join("")
  if (decimal !== ".") t = t.replace(/\./g, "").replace(decimal, ".")
  else t = t.replace(/,/g, "")
  if (!/^-?\d*\.?\d*$/.test(t) || t === "" || t === "-" || t === ".") return "invalid"
  return Number(t) * multiplier
}

/**
 * A money field that formats as you leave it, understands typed separators and
 * shorthand like "2.5k", and can offer a currency menu.
 */
function CurrencyInput({
  value,
  defaultValue = null,
  onValueChange,
  currency = "GBP",
  currencies,
  onCurrencyChange,
  locale = "en-GB",
  label,
  min,
  max,
  step = 1,
  required,
  className,
  id: idProp,
  onFocus,
  onBlur,
  onKeyDown,
  ...props
}: CurrencyInputProps) {
  const [own, setOwn] = React.useState<number | null>(defaultValue)
  const amount = value !== undefined ? value : own
  const [draft, setDraft] = React.useState<string | null>(null)
  const [error, setError] = React.useState("")
  // A new currency changes the symbol and decimal places, so show the amount afresh.
  const [lastCurrency, setLastCurrency] = React.useState(currency)
  if (lastCurrency !== currency) {
    setLastCurrency(currency)
    setDraft(null)
  }
  const autoId = React.useId()
  const id = idProp ?? autoId
  const fmt = formatParts(locale, currency)
  const plain = (n: number) =>
    new Intl.NumberFormat(locale, { minimumFractionDigits: fmt.digits, maximumFractionDigits: fmt.digits }).format(n)
  const money = (n: number) => new Intl.NumberFormat(locale, { style: "currency", currency }).format(n)
  const round = (n: number) => Math.round(n * 10 ** fmt.digits) / 10 ** fmt.digits

  const commit = (next: number | null) => {
    if (value === undefined) setOwn(next)
    if (next !== amount) onValueChange?.(next)
  }

  const check = (n: number | null) => {
    if (n === null) return required ? "Enter an amount." : ""
    if (min !== undefined && n < min) return `Enter at least ${money(min)}.`
    if (max !== undefined && n > max) return `Enter no more than ${money(max)}.`
    return ""
  }

  const finish = () => {
    if (draft === null) return
    const parsed = parseAmount(draft, fmt.group, fmt.decimal)
    if (parsed === "invalid") {
      setError(`Enter an amount, like ${plain(1250)}.`)
      return
    }
    const next = parsed === null ? null : round(parsed)
    commit(next)
    setDraft(null)
    setError(check(next))
  }

  const shown = draft ?? (amount === null ? "" : plain(amount))
  const symbol = (
    <span aria-hidden="true" className="flex shrink-0 items-center px-3 text-sm text-muted-foreground">
      {fmt.symbol}
    </span>
  )

  return (
    <div data-slot="currency-input" className={cn("grid gap-2", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div
        className={cn(
          "flex h-9 w-full overflow-hidden rounded-md border border-input bg-transparent shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
          error && "border-destructive focus-within:border-destructive focus-within:ring-destructive/20",
        )}
      >
        {currencies && currencies.length > 0 && (
          <select
            aria-label="Currency"
            value={currency}
            onChange={(event) => onCurrencyChange?.(event.target.value)}
            className="shrink-0 border-r bg-muted/50 px-2 text-sm outline-none"
          >
            {currencies.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        )}
        {fmt.symbolFirst && symbol}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={shown}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onFocus={(event) => {
            // Keep text that didn't parse, so it can be corrected.
            if (draft === null) setDraft(amount === null ? "" : plain(amount))
            onFocus?.(event)
          }}
          onChange={(event) => {
            setDraft(event.target.value)
            if (error) setError("")
          }}
          onBlur={(event) => {
            finish()
            onBlur?.(event)
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event)
            if (event.key === "Enter") finish()
            else if (event.key === "Escape" && draft !== null) {
              setDraft(amount === null ? "" : plain(amount))
              setError("")
            } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
              event.preventDefault()
              const parsed = parseAmount(draft ?? "", fmt.group, fmt.decimal)
              const base = typeof parsed === "number" ? parsed : (amount ?? 0)
              let next = round(base + (event.key === "ArrowUp" ? 1 : -1) * step * (event.shiftKey ? 10 : 1))
              if (min !== undefined) next = Math.max(min, next)
              if (max !== undefined) next = Math.min(max, next)
              commit(next)
              setDraft(plain(next))
              setError("")
            }
          }}
          className={cn(
            "h-full min-w-0 flex-1 bg-transparent text-base tabular-nums outline-none placeholder:text-muted-foreground md:text-sm",
            fmt.symbolFirst ? "pr-3" : "pl-3",
          )}
          {...props}
        />
        {!fmt.symbolFirst && symbol}
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export { CurrencyInput, parseAmount }
export type { CurrencyInputProps }
