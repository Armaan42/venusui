import { SankeyDiagram } from "@/registry/default/ui/sankey-diagram"

export const meta = {
  title: "Household budget",
  description: "A Sankey diagram in a budgeting app showing where a month's income went, from pay to each kind of spending.",
}

// The household and amounts are made up.
const nodes = [
  { id: "salary", label: "Salary" },
  { id: "freelance", label: "Freelance" },
  { id: "income", label: "Income" },
  { id: "home", label: "Home" },
  { id: "living", label: "Living" },
  { id: "saving", label: "Saving" },
  { id: "rent", label: "Rent" },
  { id: "bills", label: "Bills" },
  { id: "food", label: "Food" },
  { id: "travel", label: "Travel" },
  { id: "fun", label: "Going out" },
  { id: "pension", label: "Pension" },
  { id: "pot", label: "Holiday pot" },
]
const links = [
  { source: "salary", target: "income", value: 2900 },
  { source: "freelance", target: "income", value: 650 },
  { source: "income", target: "home", value: 1520 },
  { source: "income", target: "living", value: 1080 },
  { source: "income", target: "saving", value: 950 },
  { source: "home", target: "rent", value: 1250 },
  { source: "home", target: "bills", value: 270 },
  { source: "living", target: "food", value: 520 },
  { source: "living", target: "travel", value: 210 },
  { source: "living", target: "fun", value: 350 },
  { source: "saving", target: "pension", value: 600 },
  { source: "saving", target: "pot", value: 350 },
]
const pounds = (v: number) => `£${v.toLocaleString("en-GB")}`

export default function HouseholdBudget() {
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm text-muted-foreground">November</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">£3,550 in, £950 put away</h1>
        <section className="mt-6 rounded-xl border bg-card p-5">
          <h2 className="font-semibold tracking-tight">Where it went</h2>
          <p className="mb-4 text-sm text-muted-foreground">Rent is still the biggest single cost, at 35% of income.</p>
          <SankeyDiagram nodes={nodes} links={links} label="November income and where it went" formatValue={pounds} height={420} />
        </section>
      </div>
    </div>
  )
}
