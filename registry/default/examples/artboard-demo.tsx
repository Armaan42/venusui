"use client"

import { Bricolage_Grotesque, Geist_Mono } from "next/font/google"

import { ArtboardHome } from "@/registry/default/blocks/artboard/components/artboard"

const sans = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-artboard" })
const mono = Geist_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-artboard-mono" })

export default function Page() {
  return (
    <div className={`${sans.variable} ${mono.variable}`}>
      <ArtboardHome />
    </div>
  )
}
