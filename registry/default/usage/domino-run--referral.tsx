"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { DominoRun } from "@/registry/default/ui/domino-run"

export const meta = {
  title: "Referral page",
  description: "A domino run on a referral page: one invite sets off the chain, and the last domino reveals the reward.",
}

// The app and the reward are made up.
export default function Referral() {
  const [done, setDone] = React.useState(false)

  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-sm text-muted-foreground">Ledgerly · Invite friends</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">One invite starts a chain</h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">
          When a friend you invite opens an account, you both get a month of Ledgerly Plus. Push the first domino to see what ten invites
          add up to.
        </p>
        <DominoRun className="mt-8" count={10} onComplete={() => setDone(true)} />
        <div className="mt-6 rounded-xl border bg-card p-5 text-left text-card-foreground">
          {done ? (
            <>
              <p className="font-medium">Ten friends, ten free months.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Invite ten people who join and Ledgerly Plus is free for the next ten months.
              </p>
            </>
          ) : (
            <>
              <p className="font-medium">Your invite link</p>
              <p className="mt-1 font-mono text-sm text-muted-foreground">ledgerly.app/join/r-7Q2M</p>
            </>
          )}
          <Button className="mt-4">Copy invite link</Button>
        </div>
      </div>
    </div>
  )
}
