"use client"

import { CookieConsent, openCookieSettings, type CookieCategory } from "@/registry/default/ui/cookie-consent"

export const meta = {
  title: "Bakery website",
  description:
    "A cookie banner on a neighbourhood bakery's site that only uses two kinds of cookie, with a footer link to change the choice later.",
}

// The bakery is made up. It only lists the cookies it really uses. Its colours are fixed, so it stays light in dark mode.
const categories: CookieCategory[] = [
  {
    id: "necessary",
    label: "Strictly necessary",
    description: "Keep your pre-order basket and protect the order form.",
    required: true,
  },
  {
    id: "analytics",
    label: "Visit counts",
    description: "Tell us which pages people read, like the weekend menu, so we know what to keep up to date.",
  },
]

export default function BakeryWebsite() {
  return (
    <div className="light flex min-h-svh flex-col bg-[#fbf7f1] text-stone-900">
      <header className="flex items-center justify-between px-5 py-4 sm:px-10">
        <span className="font-serif text-xl">Halden Bakery</span>
        <nav aria-label="Main" className="flex gap-5 text-sm">
          <a href="#" className="underline-offset-4 hover:underline">
            Menu
          </a>
          <a href="#" className="underline-offset-4 hover:underline">
            Pre-order
          </a>
          <a href="#" className="underline-offset-4 hover:underline">
            Visit
          </a>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-16 sm:px-10">
        <h1 className="font-serif text-4xl leading-tight sm:text-5xl">Bread from the oven at seven, every morning.</h1>
        <p className="mt-5 max-w-xl text-lg text-stone-700">
          Sourdough, rye and cardamom buns, baked on Mill Street since 2014. Pre-order by 6pm for the next morning.
        </p>
        <dl className="mt-10 grid gap-6 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-medium">Opening hours</dt>
            <dd className="mt-1 text-stone-700">Tuesday to Sunday, 7:00 – 15:00</dd>
          </div>
          <div>
            <dt className="font-medium">This weekend</dt>
            <dd className="mt-1 text-stone-700">Pumpkin seed loaf and apple custard tarts</dd>
          </div>
        </dl>
      </main>
      <footer className="flex flex-wrap gap-x-6 gap-y-2 border-t border-stone-200 px-5 py-6 text-sm text-stone-700 sm:px-10">
        <span>© 2026 Halden Bakery</span>
        <a href="#" className="underline underline-offset-4">
          Privacy
        </a>
        <button type="button" onClick={() => openCookieSettings("halden-cookies")} className="underline underline-offset-4">
          Cookie settings
        </button>
      </footer>
      <CookieConsent
        storageKey="halden-cookies"
        categories={categories}
        title="Cookies, the other kind"
        description="We use a few to keep your pre-order basket working. With your OK, we'd also count visits to see which pages are useful."
        policyHref="#"
      />
    </div>
  )
}
