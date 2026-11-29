"use client"

import * as React from "react"
import { PartyPopper } from "lucide-react"

import { ConfettiButton } from "@/registry/default/ui/confetti-burst"

export default function ConfettiBurstDemo() {
  const [done, setDone] = React.useState(false)
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <ConfettiButton onClick={() => setDone(true)}>
        <PartyPopper aria-hidden="true" className="size-4" />
        Publish site
      </ConfettiButton>
      <p role="status" className="min-h-5 text-sm text-muted-foreground">
        {done ? "Your site is live." : ""}
      </p>
    </div>
  )
}
