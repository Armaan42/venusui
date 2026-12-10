import { FunnelChart } from "@/registry/default/ui/funnel-chart"

export default function FunnelChartDemo() {
  return (
    <div className="w-full max-w-xl">
      <FunnelChart
        label="Newsletter sign-ups in November"
        steps={[
          { label: "Visited the landing page", value: 12400 },
          { label: "Opened the form", value: 3180 },
          { label: "Sent the form", value: 1460 },
          { label: "Confirmed their email", value: 1102 },
        ]}
      />
    </div>
  )
}
