"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { PasswordInput } from "@/registry/default/ui/password-input"

interface Signup01Props {
  /**
   * Creates the account, e.g. by calling your auth provider. Throw an Error with
   * a user-facing message to show it. Without it, the form says it isn't connected.
   */
  onSubmit?: (details: { name: string; email: string; password: string }) => Promise<void> | void
}

const inputClass =
  "h-10 w-full rounded-lg border bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"

/**
 * A centred sign-up card: name, email, a password with a strength meter, and
 * terms you must accept. Uses native validation and announces errors.
 */
export function Signup01({ onSubmit }: Signup01Props) {
  const [status, setStatus] = React.useState<{ busy: boolean; message?: string }>({ busy: false })
  const [termsError, setTermsError] = React.useState(false)
  const nameId = React.useId()
  const emailId = React.useId()
  const passwordId = React.useId()
  const termsId = React.useId()

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    if (!data.get("terms")) {
      setTermsError(true)
      return
    }
    if (!onSubmit) {
      setStatus({ busy: false, message: "This form isn’t connected yet. Pass an onSubmit handler to create accounts." })
      return
    }
    setStatus({ busy: true })
    try {
      await onSubmit({
        name: String(data.get("name") ?? "").trim(),
        email: String(data.get("email") ?? "").trim(),
        password: String(data.get("password") ?? ""),
      })
      setStatus({ busy: false })
    } catch (error) {
      setStatus({ busy: false, message: error instanceof Error ? error.message : "We couldn’t create your account. Please try again." })
    }
  }

  return (
    <section className="flex min-h-[40rem] items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-sm sm:p-8">
        <span aria-hidden="true" className="mx-auto block size-8 rounded-lg bg-foreground" />
        <h1 className="mt-5 text-center text-xl font-semibold tracking-tight">Create your account</h1>
        <p className="mt-1 text-center text-sm text-muted-foreground">Free for 14 days. No card needed.</p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor={nameId} className="text-sm font-medium">
              Full name
            </label>
            <input id={nameId} name="name" type="text" autoComplete="name" required className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor={emailId} className="text-sm font-medium">
              Work email
            </label>
            <input id={emailId} name="email" type="email" autoComplete="email" required className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor={passwordId} className="text-sm font-medium">
              Password
            </label>
            <PasswordInput id={passwordId} name="password" autoComplete="new-password" minLength={10} required showStrength />
          </div>
          <div className="space-y-1">
            <div className="flex items-start gap-2">
              <input
                id={termsId}
                name="terms"
                type="checkbox"
                aria-invalid={termsError || undefined}
                aria-describedby={termsError ? `${termsId}-error` : undefined}
                onChange={(event) => event.target.checked && setTermsError(false)}
                className="mt-0.5 size-4 shrink-0 accent-foreground"
              />
              <label htmlFor={termsId} className="text-sm text-muted-foreground">
                I agree to the{" "}
                <a href="#terms" className="font-medium text-foreground underline underline-offset-4">
                  terms
                </a>{" "}
                and{" "}
                <a href="#privacy" className="font-medium text-foreground underline underline-offset-4">
                  privacy notice
                </a>
                .
              </label>
            </div>
            {termsError && (
              <p id={`${termsId}-error`} role="alert" className="pl-6 text-sm text-destructive">
                Accept the terms to continue.
              </p>
            )}
          </div>
          <Button type="submit" className="w-full" disabled={status.busy}>
            {status.busy ? "Creating account…" : "Create account"}
          </Button>
          <p role="status" className="min-h-5 text-sm text-muted-foreground">
            {status.message ?? ""}
          </p>
        </form>
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <a href="#signin" className="font-medium text-foreground underline-offset-4 hover:underline">
            Sign in
          </a>
        </p>
      </div>
    </section>
  )
}
