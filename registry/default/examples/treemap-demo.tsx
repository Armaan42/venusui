import { Treemap } from "@/registry/default/ui/treemap"

const money = (value: number) => `£${value.toLocaleString("en-GB")}`

export default function TreemapDemo() {
  return (
    <div className="w-full max-w-2xl">
      <Treemap
        label="Spending in November"
        formatValue={money}
        height={320}
        data={[
          {
            label: "Home",
            children: [
              { label: "Rent", value: 1450 },
              { label: "Energy", value: 140 },
              { label: "Internet", value: 38 },
            ],
          },
          {
            label: "Food",
            children: [
              { label: "Groceries", value: 520 },
              { label: "Eating out", value: 210 },
            ],
          },
          {
            label: "Getting about",
            children: [
              { label: "Train pass", value: 165 },
              { label: "Bike repair", value: 40 },
            ],
          },
          {
            label: "Fun",
            children: [
              { label: "Concert", value: 85 },
              { label: "Books", value: 34 },
              { label: "Streaming", value: 22 },
            ],
          },
        ]}
      />
    </div>
  )
}
