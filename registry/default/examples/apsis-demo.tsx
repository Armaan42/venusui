"use client"

import * as React from "react"
import { Geist, Geist_Mono } from "next/font/google"

import { ApsisAbout, ApsisHome, ApsisPricing } from "@/registry/default/blocks/apsis/components/apsis"
import type { ApsisPage } from "@/registry/default/blocks/apsis/components/apsis-nav"

const sans = Geist({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-apsis" })
const mono = Geist_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-apsis-mono" })

// In your app the pages are `/`, `/pricing` and `/about`, and the links need
// no setup. This preview shows all three at one address instead:
// `?page=pricing` and `?page=about` open the other pages.

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange)
  return () => window.removeEventListener("popstate", onChange)
}

export default function Page() {
  // The server render (and the first client render) is the home page; the URL decides after that.
  const search = React.useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => "",
  )
  const wanted = new URLSearchParams(search).get("page")
  const page: ApsisPage = wanted === "pricing" || wanted === "about" ? wanted : "home"

  const href = React.useCallback(
    (target: ApsisPage, hash = "") => {
      const params = new URLSearchParams(search)
      if (target === "home") params.delete("page")
      else params.set("page", target)
      const query = params.toString()
      return `${query ? `?${query}` : "?"}${hash}`
    },
    [search],
  )

  return (
    <div className={`${sans.variable} ${mono.variable}`}>
      {page === "pricing" ? <ApsisPricing href={href} /> : page === "about" ? <ApsisAbout href={href} /> : <ApsisHome href={href} />}
    </div>
  )
}
