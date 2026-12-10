import { SankeyDiagram } from "@/registry/default/ui/sankey-diagram"

// A made-up month of visitors to a shop, from where they came in to whether they bought.
const nodes = [
  { id: "search", label: "Search" },
  { id: "social", label: "Social" },
  { id: "email", label: "Email" },
  { id: "product", label: "Product page" },
  { id: "left", label: "Left" },
  { id: "basket", label: "Basket" },
  { id: "bought", label: "Bought" },
  { id: "abandoned", label: "Abandoned" },
]
const links = [
  { source: "search", target: "product", value: 5200 },
  { source: "social", target: "product", value: 3100 },
  { source: "email", target: "product", value: 1700 },
  { source: "product", target: "basket", value: 3400 },
  { source: "product", target: "left", value: 6600 },
  { source: "basket", target: "bought", value: 2100 },
  { source: "basket", target: "abandoned", value: 1300 },
]

export default function SankeyDiagramDemo() {
  return (
    <div className="w-full max-w-3xl rounded-xl border bg-card p-5 text-card-foreground">
      <h3 className="font-semibold tracking-tight">Where November’s visitors went</h3>
      <p className="mb-4 text-sm text-muted-foreground">10,000 visits, from how they arrived to whether they bought.</p>
      <SankeyDiagram
        nodes={nodes}
        links={links}
        label="Visitor flow from source to purchase, November"
        formatValue={(v) => v.toLocaleString("en-GB")}
      />
    </div>
  )
}
