import { GanttChart } from "@/registry/default/ui/gantt-chart"

export default function GanttChartDemo() {
  return (
    <div className="w-full max-w-3xl">
      <GanttChart
        label="Website refresh"
        today="2026-12-09"
        defaultTasks={[
          { id: "research", name: "Interviews", start: "2026-11-30", end: "2026-12-04", progress: 1 },
          { id: "sitemap", name: "New sitemap", start: "2026-12-03", end: "2026-12-08", progress: 1 },
          { id: "design", name: "Page designs", start: "2026-12-07", end: "2026-12-18", progress: 0.4 },
          { id: "copy", name: "Rewrite copy", start: "2026-12-10", end: "2026-12-22", progress: 0.1 },
          { id: "build", name: "Build pages", start: "2026-12-16", end: "2027-01-08" },
          { id: "launch", name: "Launch", start: "2027-01-11", end: "2027-01-11" },
        ]}
      />
    </div>
  )
}
