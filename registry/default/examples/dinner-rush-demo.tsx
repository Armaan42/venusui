"use client"

import { Newsreader } from "next/font/google"

import { DinnerRush } from "@/registry/default/blocks/dinner-rush/components/dinner-rush"

const serif = Newsreader({ subsets: ["latin"], variable: "--font-rush" })

export default function Page() {
  return (
    <div className={serif.variable}>
      <DinnerRush />
    </div>
  )
}
