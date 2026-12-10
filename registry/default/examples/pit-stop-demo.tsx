"use client"

import { Inter_Tight } from "next/font/google"

import { PitStop } from "@/registry/default/blocks/pit-stop/components/pit-stop"

const sans = Inter_Tight({ subsets: ["latin"], variable: "--font-pit" })

export default function Page() {
  return (
    <div className={sans.variable}>
      <PitStop />
    </div>
  )
}
