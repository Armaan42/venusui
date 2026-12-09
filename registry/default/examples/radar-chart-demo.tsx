import { RadarChart } from "@/registry/default/ui/radar-chart"

export default function RadarChartDemo() {
  return (
    <RadarChart
      label="Tasting notes for two coffees, scored out of 5"
      axes={["Sweetness", "Acidity", "Body", "Bitterness", "Aroma", "Finish"]}
      series={[
        { label: "Guji, washed", values: [4, 4.5, 2.5, 1.5, 5, 4] },
        { label: "Cerrado, natural", values: [3.5, 2, 4.5, 3, 3, 3.5] },
      ]}
      max={5}
    />
  )
}
