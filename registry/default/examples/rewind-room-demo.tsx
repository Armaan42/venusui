import { Caveat } from "next/font/google"

import { RewindRoom } from "@/registry/default/blocks/rewind-room/components/rewind-room"

const hand = Caveat({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-hand" })

export default function Page() {
  return (
    <div className={hand.variable}>
      <RewindRoom />
    </div>
  )
}
