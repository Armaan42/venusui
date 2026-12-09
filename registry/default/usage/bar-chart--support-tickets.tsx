import { BarChart } from "@/registry/default/ui/bar-chart"

export const meta = {
  title: "Support team report",
  description: "A stacked bar chart on a help desk's weekly report, splitting each week's tickets by channel.",
}

// The help desk and its numbers are made up.
const weeks = [
  { week: "Oct 13", email: 142, chat: 96, phone: 31 },
  { week: "Oct 20", email: 128, chat: 104, phone: 27 },
  { week: "Oct 27", email: 151, chat: 119, phone: 35 },
  { week: "Nov 3", email: 137, chat: 131, phone: 22 },
  { week: "Nov 10", email: 119, chat: 142, phone: 25 },
  { week: "Nov 17", email: 124, chat: 156, phone: 19 },
  { week: "Nov 24", email: 108, chat: 163, phone: 21 },
  { week: "Dec 1", email: 113, chat: 171, phone: 18 },
]

const facts = [
  { label: "Tickets last week", value: "302", note: "+10 on the week before" },
  { label: "First reply", value: "38 min", note: "Median, all channels" },
  { label: "Solved on first reply", value: "61%", note: "Up from 57% in October" },
]

export default function SupportTickets() {
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm text-muted-foreground">Fernhill Help Desk · Weekly report</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Tickets by channel</h1>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.label} className="rounded-xl border bg-card p-4 text-card-foreground">
              <p className="text-sm text-muted-foreground">{fact.label}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{fact.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{fact.note}</p>
            </div>
          ))}
        </div>
        <section className="mt-3 rounded-xl border bg-card p-5 text-card-foreground">
          <h2 className="font-semibold tracking-tight">New tickets per week</h2>
          <p className="mb-4 text-sm text-muted-foreground">Chat has overtaken email since early November.</p>
          <BarChart
            data={weeks}
            xKey="week"
            xLabel="Week starting"
            layout="stacked"
            label="New support tickets per week by channel, October 13 to December 1"
            series={[
              { key: "email", label: "Email" },
              { key: "chat", label: "Chat" },
              { key: "phone", label: "Phone" },
            ]}
          />
        </section>
      </div>
    </div>
  )
}
