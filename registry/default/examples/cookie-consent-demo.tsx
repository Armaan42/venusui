"use client"

import { CookieConsent, openCookieSettings, resetCookieConsent, useCookieConsent } from "@/registry/default/ui/cookie-consent"

const KEY = "cookie-consent-demo"

export default function CookieConsentDemo() {
  const choices = useCookieConsent(KEY)
  const on = choices ? Object.entries(choices).filter(([, value]) => value) : []

  return (
    <div className="w-full max-w-md text-center">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {choices === undefined
          ? "Loading…"
          : choices === null
            ? "No answer saved yet. Choose in the banner."
            : `Saved: ${on.map(([id]) => id).join(", ")}.`}
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => openCookieSettings(KEY)}
          className="h-9 rounded-md border px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Cookie settings
        </button>
        <button
          type="button"
          onClick={() => resetCookieConsent(KEY)}
          className="h-9 rounded-md border px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Show the banner again
        </button>
      </div>
      <CookieConsent storageKey={KEY} policyHref="#" />
    </div>
  )
}
