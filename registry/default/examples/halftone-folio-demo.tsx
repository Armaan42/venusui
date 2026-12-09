"use client"

import * as React from "react"
import { Inter_Tight, JetBrains_Mono, Unbounded } from "next/font/google"

import { HalftoneFolio, HalftoneProjects } from "@/registry/default/blocks/halftone-folio/components/halftone-folio"
import type { FolioPage } from "@/registry/default/blocks/halftone-folio/components/halftone-folio-nav"

const display = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display",
})
const wide = Unbounded({ subsets: ["latin"], weight: ["800"], variable: "--font-wide" })
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono" })

// In your app the home page is `/` and the projects page is `/projects`, and
// the links need no setup. This preview shows both at one address instead:
// `?page=projects` opens Projects.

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
  const page: FolioPage = new URLSearchParams(search).get("page") === "projects" ? "projects" : "home"

  const href = React.useCallback(
    (target: FolioPage, hash = "") => {
      const params = new URLSearchParams(search)
      if (target === "home") params.delete("page")
      else params.set("page", target)
      const query = params.toString()
      return `${query ? `?${query}` : "?"}${hash}`
    },
    [search],
  )

  return (
    <div className={`${display.variable} ${wide.variable} ${mono.variable}`}>
      {page === "projects" ? <HalftoneProjects href={href} /> : <HalftoneFolio href={href} />}
    </div>
  )
}
