import { EventCalendar } from "@/registry/default/ui/event-calendar"

export default function EventCalendarDemo() {
  return (
    <div className="w-full max-w-3xl">
      <EventCalendar
        defaultMonth="2026-12"
        events={[
          { id: "1", title: "Design review", start: "2026-12-02T10:00" },
          { id: "2", title: "Sprint planning", start: "2026-12-07T09:30", color: "#00a888" },
          { id: "3", title: "Dentist", start: "2026-12-09T16:15", color: "#f2a600" },
          { id: "4", title: "Team offsite", start: "2026-12-14", end: "2026-12-15", color: "#8e5bd8" },
          { id: "5", title: "Release 4.2", start: "2026-12-16T14:00" },
          { id: "6", title: "Retro", start: "2026-12-16T16:00", color: "#00a888" },
          { id: "7", title: "1:1 with Priya", start: "2026-12-16T11:00" },
          { id: "8", title: "Year-end party", start: "2026-12-18T18:30", color: "#e24d8b" },
          { id: "9", title: "Office closed", start: "2026-12-24", end: "2026-12-26", color: "#8a8f98" },
        ]}
      />
    </div>
  )
}
