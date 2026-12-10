"use client"

import * as React from "react"

import { TransferList } from "@/registry/default/ui/transfer-list"

// Made-up teammates.
const people = [
  { id: "p1", label: "Priya Natarajan", description: "Design" },
  { id: "p2", label: "Leo Brandt", description: "Engineering" },
  { id: "p3", label: "Dana Ito", description: "Support" },
  { id: "p4", label: "Marta Silva", description: "Engineering" },
  { id: "p5", label: "Sam Okoro", description: "Product" },
  { id: "p6", label: "Aiko Mori", description: "Design" },
  { id: "p7", label: "Tomás Rivera", description: "Sales" },
  { id: "p8", label: "Grace Lin", description: "Finance", disabled: true },
]

export default function TransferListDemo() {
  const [team, setTeam] = React.useState(["p2", "p3"])
  return (
    <div className="w-full max-w-2xl">
      <TransferList items={people} value={team} onValueChange={setTeam} titles={["Everyone", "On this project"]} max={6} />
    </div>
  )
}
