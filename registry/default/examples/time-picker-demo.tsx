"use client"

import * as React from "react"

import { TimePicker } from "@/registry/default/ui/time-picker"

export default function TimePickerDemo() {
  const [time, setTime] = React.useState<string | null>("14:30")
  return (
    <div className="flex flex-wrap justify-center gap-8">
      <TimePicker
        label="Meeting time (Lisbon)"
        value={time}
        onValueChange={setTime}
        timeZone="Europe/Lisbon"
        compareZones={["America/New_York", "Asia/Kolkata", "Asia/Tokyo"]}
      />
      <TimePicker label="Reminder" defaultValue="09:00" hourCycle={12} step={30} />
    </div>
  )
}
