"use client"

import { Newsreader } from "next/font/google"

import { Changeover } from "@/registry/default/blocks/changeover/components/changeover"

const serif = Newsreader({ subsets: ["latin"], variable: "--font-changeover" })

export default function Page() {
  return (
    <div className={serif.variable}>
      <Changeover />
    </div>
  )
}
