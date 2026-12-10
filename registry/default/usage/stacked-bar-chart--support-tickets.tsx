import { StackedBarChart } from "@/registry/default/ui/stacked-bar-chart"

export const meta = {
  title: "Support tickets",
  description: "A stacked bar chart in a support dashboard splitting each week's tickets by channel.",
}

// The weeks and ticket counts are made up.
const weeks = [
  { week: "4 Nov", email: 212, chat: 168, phone: 64 },
  { week: "11 Nov", email: 198, chat: 190, phone: 58 },
  { week: "18 Nov", email: 240, chat: 236, phone: 71 },
  { week: "25 Nov", email: 310, chat: 298, phone: 92 },
  { week: "2 Dec", email: 226, chat: 244, phone: 60 },
  { week: "9 Dec", email: 204, chat: 251, phone: 55 },
]

export default function SupportTickets() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-semibold tracking-tight">Support</h1>
        <p className="mt-1 text-sm text-muted-foreground">Tickets opened each week, by channel.</p>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border p-5">
            <h2 className="font-semibold tracking-tight">Volume</h2>
            <p className="mb-4 text-sm text-muted-foreground">The Black Friday week was the busiest of the year.</p>
            <StackedBarChart
              data={weeks}
              xKey="week"
              xLabel="Week starting"
              label="Support tickets per week by channel"
              series={[
                { key: "email", label: "Email" },
                { key: "chat", label: "Chat" },
                { key: "phone", label: "Phone" },
              ]}
            />
          </section>
          <section className="rounded-xl border p-5">
            <h2 className="font-semibold tracking-tight">Mix</h2>
            <p className="mb-4 text-sm text-muted-foreground">Chat is now the most-used channel.</p>
            <StackedBarChart
              data={weeks}
              xKey="week"
              xLabel="Week starting"
              label="Share of support tickets per week by channel"
              mode="percent"
              series={[
                { key: "email", label: "Email" },
                { key: "chat", label: "Chat" },
                { key: "phone", label: "Phone" },
              ]}
            />
          </section>
        </div>
      </div>
    </div>
  )
}
