"use client"

import * as React from "react"
import { Check, ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"

interface ChecklistStep {
  id: string
  title: string
  description?: string
  /** A button inside the open step, e.g. "Connect bank". */
  action?: { label: string; href?: string; onClick?: () => void }
}

interface OnboardingChecklistProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  steps: ChecklistStep[]
  title?: string
  /** Ids of finished steps, when controlled. */
  completed?: string[]
  defaultCompleted?: string[]
  onCompletedChange?: (completed: string[]) => void
  /** Called from the button shown once every step is done. Without it, the button isn't shown. */
  onDismiss?: () => void
}

/**
 * Setup steps with progress. One step is open at a time; ticking a step off opens
 * the next unfinished one. The whole list folds down to its progress bar.
 */
function OnboardingChecklist({
  steps,
  title = "Get started",
  completed,
  defaultCompleted = [],
  onCompletedChange,
  onDismiss,
  className,
  ...props
}: OnboardingChecklistProps) {
  const [own, setOwn] = React.useState(defaultCompleted)
  const done = completed ?? own
  const [open, setOpen] = React.useState<string | null>(
    () => steps.find((s) => !(completed ?? defaultCompleted).includes(s.id))?.id ?? null,
  )
  const [expanded, setExpanded] = React.useState(true)
  const [status, setStatus] = React.useState("")
  const id = React.useId()

  const count = steps.filter((s) => done.includes(s.id)).length
  const all = count === steps.length && steps.length > 0

  const toggle = (step: ChecklistStep) => {
    const finishing = !done.includes(step.id)
    const next = finishing ? [...done, step.id] : done.filter((d) => d !== step.id)
    if (completed === undefined) setOwn(next)
    onCompletedChange?.(next)
    const left = steps.filter((s) => !next.includes(s.id))
    if (finishing) {
      setOpen(left.find((s) => steps.indexOf(s) > steps.indexOf(step))?.id ?? left[0]?.id ?? null)
      setStatus(left.length ? `${step.title} done. ${steps.length - left.length} of ${steps.length} finished.` : "Every step is done.")
    } else setStatus(`${step.title} marked as not done.`)
  }

  return (
    <section
      data-slot="onboarding-checklist"
      aria-labelledby={`${id}-title`}
      className={cn("w-full max-w-md rounded-xl border bg-card text-card-foreground shadow-sm", className)}
      {...props}
    >
      <div className="flex items-start gap-3 p-4">
        <div className="min-w-0 flex-1">
          <h2 id={`${id}-title`} className="font-semibold tracking-tight">
            {all ? "You're all set" : title}
          </h2>
          <div className="mt-2 flex items-center gap-3">
            <div
              role="progressbar"
              aria-label="Setup progress"
              aria-valuemin={0}
              aria-valuemax={steps.length}
              aria-valuenow={count}
              aria-valuetext={`${count} of ${steps.length} steps done`}
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out motion-reduce:transition-none"
                style={{ width: `${steps.length ? (count / steps.length) * 100 : 0}%` }}
              />
            </div>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {count} of {steps.length}
            </span>
          </div>
        </div>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={`${id}-list`}
          aria-label={expanded ? "Hide steps" : "Show steps"}
          onClick={() => setExpanded((e) => !e)}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ChevronDown
            aria-hidden="true"
            className={cn("size-4 transition-transform motion-reduce:transition-none", !expanded && "-rotate-90")}
          />
        </button>
      </div>

      <div id={`${id}-list`} hidden={!expanded}>
        <ol className="border-t">
          {steps.map((step, i) => {
            const isDone = done.includes(step.id)
            const isOpen = open === step.id
            return (
              <li key={step.id} className="border-b last:border-b-0">
                <div className="flex items-center gap-3 px-4 py-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isDone}
                    aria-label={`Done: ${step.title}`}
                    onClick={() => toggle(step)}
                    className={cn(
                      "grid size-5 shrink-0 place-items-center rounded-full border-2 outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none",
                      isDone ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40 hover:border-primary",
                    )}
                  >
                    {isDone && <Check aria-hidden="true" className="size-3" strokeWidth={3} />}
                  </button>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`${id}-step-${i}`}
                    onClick={() => setOpen(isOpen ? null : step.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-sm text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate font-medium",
                        isDone && "text-muted-foreground line-through decoration-muted-foreground/60",
                      )}
                    >
                      {step.title}
                    </span>
                    {(step.description || step.action) && (
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          "size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none",
                          isOpen && "rotate-180",
                        )}
                      />
                    )}
                  </button>
                </div>
                {(step.description || step.action) && (
                  <div id={`${id}-step-${i}`} hidden={!isOpen} className="pr-4 pb-4 pl-12">
                    {step.description && <p className="text-sm text-muted-foreground">{step.description}</p>}
                    {step.action &&
                      (step.action.href ? (
                        <a
                          href={step.action.href}
                          onClick={step.action.onClick}
                          className="mt-3 inline-flex h-8 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                          {step.action.label}
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={step.action.onClick}
                          className="mt-3 inline-flex h-8 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                          {step.action.label}
                        </button>
                      ))}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
        {all && onDismiss && (
          <div className="border-t p-4">
            <button
              type="button"
              onClick={onDismiss}
              className="inline-flex h-9 items-center rounded-md border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              Hide this checklist
            </button>
          </div>
        )}
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>
    </section>
  )
}

export { OnboardingChecklist }
export type { ChecklistStep, OnboardingChecklistProps }
