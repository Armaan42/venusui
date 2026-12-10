"use client"

import * as React from "react"
import { Check, ChevronDown, Search } from "lucide-react"

import { cn } from "@/lib/utils"

interface PhoneCountry {
  /** ISO 3166 code, e.g. "GB". */
  code: string
  name: string
  /** Without the plus, e.g. "44". */
  dial: string
  /** "#" stands for a digit, e.g. "#### ######". */
  pattern: string
  /** Fewest digits that make a whole number, when it can be shorter than the pattern. */
  min?: number
  /** A number written the local way starts with this 0, which is dropped. */
  trunk?: boolean
  example: string
}

const COUNTRIES: PhoneCountry[] = [
  { code: "GB", name: "United Kingdom", dial: "44", pattern: "#### ######", trunk: true, example: "7700 900123" },
  { code: "US", name: "United States", dial: "1", pattern: "(###) ###-####", example: "(201) 555-0123" },
  { code: "CA", name: "Canada", dial: "1", pattern: "(###) ###-####", example: "(613) 555-0145" },
  { code: "IE", name: "Ireland", dial: "353", pattern: "## ### ####", trunk: true, example: "85 012 3456" },
  { code: "IN", name: "India", dial: "91", pattern: "##### #####", trunk: true, example: "81234 56789" },
  { code: "AU", name: "Australia", dial: "61", pattern: "### ### ###", trunk: true, example: "412 345 678" },
  { code: "NZ", name: "New Zealand", dial: "64", pattern: "## ### ####", min: 8, trunk: true, example: "21 123 4567" },
  { code: "DE", name: "Germany", dial: "49", pattern: "#### #######", min: 10, trunk: true, example: "1512 3456789" },
  { code: "FR", name: "France", dial: "33", pattern: "# ## ## ## ##", trunk: true, example: "6 12 34 56 78" },
  { code: "ES", name: "Spain", dial: "34", pattern: "### ## ## ##", example: "612 34 56 78" },
  { code: "IT", name: "Italy", dial: "39", pattern: "### ### ####", min: 9, example: "312 345 6789" },
  { code: "NL", name: "Netherlands", dial: "31", pattern: "# ########", trunk: true, example: "6 12345678" },
  { code: "PT", name: "Portugal", dial: "351", pattern: "### ### ###", example: "912 345 678" },
  { code: "SE", name: "Sweden", dial: "46", pattern: "##-### ## ##", trunk: true, example: "70-123 45 67" },
  { code: "BR", name: "Brazil", dial: "55", pattern: "(##) #####-####", example: "(11) 96123-4567" },
  { code: "MX", name: "Mexico", dial: "52", pattern: "## #### ####", example: "55 1234 5678" },
  { code: "JP", name: "Japan", dial: "81", pattern: "##-####-####", trunk: true, example: "90-1234-5678" },
  { code: "SG", name: "Singapore", dial: "65", pattern: "#### ####", example: "8123 4567" },
  { code: "AE", name: "United Arab Emirates", dial: "971", pattern: "## ### ####", trunk: true, example: "50 123 4567" },
  { code: "ZA", name: "South Africa", dial: "27", pattern: "## ### ####", trunk: true, example: "71 123 4567" },
  { code: "NG", name: "Nigeria", dial: "234", pattern: "### ### ####", trunk: true, example: "802 123 4567" },
  { code: "KE", name: "Kenya", dial: "254", pattern: "### ######", trunk: true, example: "712 123456" },
]

interface PhoneInputProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "onChange"> {
  /** The number in international form, e.g. "+447700900123", when controlled. */
  value?: string
  defaultValue?: string
  onValueChange?: (value: string, details: { country: string; valid: boolean }) => void
  /** Country chosen at first, by ISO code. */
  defaultCountry?: string
  /** Limit and order the country list, by ISO code. */
  countries?: string[]
  /** Visible label above the field. */
  label?: string
  required?: boolean
}

const slots = (pattern: string) => pattern.split("").filter((ch) => ch === "#").length

function format(digits: string, pattern: string) {
  let out = ""
  let i = 0
  for (const ch of pattern) {
    if (i >= digits.length) break
    if (ch === "#") out += digits[i++]
    else out += ch
  }
  // A pattern that opens with "(" shows it as soon as the first digit arrives.
  return out
}

/** Splits an international number into its country and national digits, longest dial code first. */
function parse(value: string, list: PhoneCountry[]) {
  const digits = value.replace(/\D/g, "")
  const match = [...list].sort((a, b) => b.dial.length - a.dial.length).find((c) => digits.startsWith(c.dial))
  return match ? { country: match, national: digits.slice(match.dial.length) } : null
}

/**
 * A phone number field with a searchable country picker. It formats as you type
 * without moving the cursor, accepts pasted international numbers, and reports
 * the number in E.164 form.
 */
function PhoneInput({
  value,
  defaultValue,
  onValueChange,
  defaultCountry = "GB",
  countries,
  label = "Phone number",
  required,
  className,
  ...props
}: PhoneInputProps) {
  const list = React.useMemo(
    () => (countries ? countries.map((code) => COUNTRIES.find((c) => c.code === code)).filter((c): c is PhoneCountry => !!c) : COUNTRIES),
    [countries],
  )
  const [state, setState] = React.useState(() => {
    const parsed = defaultValue ? parse(defaultValue, list) : null
    return { country: parsed?.country.code ?? defaultCountry, national: parsed?.national ?? "" }
  })
  const controlled = value !== undefined ? parse(value, list) : null
  const country = list.find((c) => c.code === (controlled?.country.code ?? state.country)) ?? list[0]
  const national = controlled?.national ?? state.national
  const [touched, setTouched] = React.useState(false)
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [highlight, setHighlight] = React.useState(0)
  const input = React.useRef<HTMLInputElement>(null)
  const trigger = React.useRef<HTMLButtonElement>(null)
  const search = React.useRef<HTMLInputElement>(null)
  const root = React.useRef<HTMLDivElement>(null)
  const caret = React.useRef<number | null>(null)
  const id = React.useId()

  const max = slots(country.pattern)
  const min = country.min ?? max
  const valid = national.length >= min && national.length <= max
  const showError = touched && national.length > 0 && !valid

  const commit = (code: string, digits: string) => {
    const next = list.find((c) => c.code === code) ?? country
    const clipped = digits.slice(0, slots(next.pattern))
    setState({ country: next.code, national: clipped })
    const ok = clipped.length >= (next.min ?? slots(next.pattern))
    onValueChange?.(clipped ? `+${next.dial}${clipped}` : "", { country: next.code, valid: ok })
  }

  React.useLayoutEffect(() => {
    if (caret.current === null || !input.current) return
    input.current.setSelectionRange(caret.current, caret.current)
    caret.current = null
  })

  React.useEffect(() => {
    if (!open) return
    search.current?.focus()
    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", onDown)
    return () => document.removeEventListener("pointerdown", onDown)
  }, [open])

  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value
    const at = event.target.selectionStart ?? raw.length
    // A pasted or typed international number picks its own country.
    if (raw.trim().startsWith("+")) {
      const parsed = parse(raw, list)
      if (parsed) {
        commit(parsed.country.code, parsed.national)
        caret.current = format(parsed.national, parsed.country.pattern).length
        return
      }
    }
    let digitsBefore = raw.slice(0, at).replace(/\D/g, "").length
    let digits = raw.replace(/\D/g, "")
    // Deleting a space or bracket would only be put straight back, so delete the digit before it instead.
    if (digits === national && raw.length < format(national, country.pattern).length && digitsBefore > 0) {
      digits = digits.slice(0, digitsBefore - 1) + digits.slice(digitsBefore)
      digitsBefore -= 1
    }
    if (country.trunk && digits.startsWith("0")) {
      digits = digits.slice(1)
      digitsBefore = Math.max(0, digitsBefore - 1)
    }
    digits = digits.slice(0, max)
    commit(country.code, digits)
    // Put the cursor back after the same number of digits.
    const shown = format(digits, country.pattern)
    let pos = 0
    let seen = 0
    while (pos < shown.length && seen < digitsBefore) {
      if (/\d/.test(shown[pos])) seen++
      pos++
    }
    caret.current = pos
  }

  const filtered = list.filter((c) => {
    const q = query.trim().toLowerCase().replace(/^\+/, "")
    return !q || c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q || c.dial.startsWith(q)
  })

  const pick = (c: PhoneCountry) => {
    commit(c.code, national)
    setOpen(false)
    setQuery("")
    input.current?.focus()
  }

  const errorId = `${id}-error`
  return (
    <div ref={root} data-slot="phone-input" className={cn("relative w-full max-w-sm space-y-1.5", className)} {...props}>
      <label htmlFor={`${id}-input`} className="text-sm font-medium">
        {label}
      </label>
      <div
        className={cn(
          "flex h-9 items-stretch rounded-md border bg-background shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
          showError && "border-destructive focus-within:border-destructive focus-within:ring-destructive/20",
        )}
      >
        <button
          ref={trigger}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={`Country: ${country.name} +${country.dial}`}
          onClick={() => {
            setHighlight(Math.max(0, list.indexOf(country)))
            setOpen((o) => !o)
          }}
          className="flex shrink-0 items-center gap-1.5 rounded-l-md border-r px-2.5 text-sm outline-none hover:bg-muted focus-visible:bg-muted"
        >
          <span className="rounded-sm bg-muted px-1 font-mono text-[11px] font-semibold">{country.code}</span>
          <span className="tabular-nums">+{country.dial}</span>
          <ChevronDown aria-hidden="true" className="size-3.5 text-muted-foreground" />
        </button>
        <input
          ref={input}
          id={`${id}-input`}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          required={required}
          value={format(national, country.pattern)}
          placeholder={country.example}
          aria-invalid={showError || undefined}
          aria-describedby={showError ? errorId : undefined}
          onChange={onChange}
          onBlur={() => setTouched(true)}
          className="min-w-0 flex-1 rounded-r-md bg-transparent px-3 text-sm tabular-nums outline-none placeholder:text-muted-foreground"
        />
      </div>
      {showError && (
        <p id={errorId} className="text-sm text-destructive">
          {min === max ? `Enter all ${max} digits of a ${country.name} number.` : `Enter ${min} to ${max} digits for ${country.name}.`}
        </p>
      )}

      {open && (
        <div className="absolute top-[calc(100%+0.25rem)] left-0 z-30 w-72 overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-lg">
          <div className="flex items-center gap-2 border-b px-3">
            <Search aria-hidden="true" className="size-4 text-muted-foreground" />
            <input
              ref={search}
              role="combobox"
              aria-expanded="true"
              aria-controls={`${id}-list`}
              aria-activedescendant={filtered[highlight] ? `${id}-opt-${filtered[highlight].code}` : undefined}
              aria-label="Search countries"
              value={query}
              placeholder="Search countries"
              onChange={(event) => {
                setQuery(event.target.value)
                setHighlight(0)
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") setHighlight((h) => Math.min(filtered.length - 1, h + 1))
                else if (event.key === "ArrowUp") setHighlight((h) => Math.max(0, h - 1))
                else if (event.key === "Enter" && filtered[highlight]) pick(filtered[highlight])
                else if (event.key === "Escape" || event.key === "Tab") {
                  setOpen(false)
                  setQuery("")
                  if (event.key === "Escape") trigger.current?.focus()
                  if (event.key === "Tab") return
                } else return
                event.preventDefault()
              }}
              className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <ul id={`${id}-list`} role="listbox" aria-label="Countries" className="max-h-64 overflow-y-auto p-1">
            {filtered.map((c, i) => (
              <li
                key={c.code}
                id={`${id}-opt-${c.code}`}
                role="option"
                aria-selected={c.code === country.code}
                ref={(el) => {
                  if (el && i === highlight) el.scrollIntoView({ block: "nearest" })
                }}
                onPointerMove={() => setHighlight(i)}
                onClick={() => pick(c)}
                className={cn("flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm", i === highlight && "bg-muted")}
              >
                <span className="w-7 rounded-sm bg-muted text-center font-mono text-[11px] font-semibold">{c.code}</span>
                <span className="min-w-0 flex-1 truncate">{c.name}</span>
                <span className="text-muted-foreground tabular-nums">+{c.dial}</span>
                <Check aria-hidden="true" className={cn("size-4", c.code === country.code ? "opacity-100" : "opacity-0")} />
              </li>
            ))}
            {!filtered.length && <li className="px-2 py-6 text-center text-sm text-muted-foreground">No countries found</li>}
          </ul>
        </div>
      )}
    </div>
  )
}

export { PhoneInput }
export type { PhoneCountry, PhoneInputProps }
