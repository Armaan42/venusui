"use client"

import * as React from "react"

import { JsonViewer } from "@/registry/default/ui/json-viewer"

export const meta = {
  title: "Webhook log",
  description: "A JSON viewer in a developer dashboard showing the payload of whichever webhook delivery you pick.",
}

// The events and payloads are made up.
const DELIVERIES = [
  {
    id: "evt_01",
    type: "parcel.delivered",
    time: "10:42:07",
    status: 200,
    payload: {
      id: "evt_01",
      type: "parcel.delivered",
      created: "2026-12-10T10:42:07Z",
      data: { parcel: "PP-4471-0932", signedBy: "D. ITO", photo: true, location: { lat: 53.797, lng: -1.548 } },
    },
  },
  {
    id: "evt_02",
    type: "parcel.out_for_delivery",
    time: "07:15:51",
    status: 200,
    payload: {
      id: "evt_02",
      type: "parcel.out_for_delivery",
      created: "2026-12-10T07:15:51Z",
      data: { parcel: "PP-4471-0932", window: { from: "10:00", to: "12:00" }, driver: "Route 14" },
    },
  },
  {
    id: "evt_03",
    type: "label.created",
    time: "Yesterday",
    status: 500,
    payload: {
      id: "evt_03",
      type: "label.created",
      created: "2026-12-09T16:03:22Z",
      data: {
        parcel: "PP-4471-0932",
        service: "tracked-48",
        weightGrams: 1240,
        retries: [
          { at: "16:03:22", status: 500 },
          { at: "16:08:22", status: 500 },
        ],
      },
    },
  },
]

export default function WebhookLog() {
  const [picked, setPicked] = React.useState(DELIVERIES[0].id)
  const delivery = DELIVERIES.find((d) => d.id === picked)!
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-[18rem_1fr]">
        <section className="rounded-xl border bg-card p-2">
          <h1 className="px-2 pt-1 pb-2 font-semibold tracking-tight">Webhook deliveries</h1>
          <ul className="grid gap-1">
            {DELIVERIES.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  aria-pressed={picked === d.id}
                  onClick={() => setPicked(d.id)}
                  className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-muted/50 aria-pressed:font-medium"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono text-xs">{d.type}</span>
                    <span className="block text-xs text-muted-foreground">{d.time}</span>
                  </span>
                  <span className={d.status === 200 ? "text-xs text-muted-foreground" : "text-xs font-medium text-destructive"}>
                    {d.status === 200 ? "200 OK" : `${d.status} failed`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        <JsonViewer
          key={delivery.id}
          data={delivery.payload}
          label={`Payload of ${delivery.type}`}
          rootName="event"
          defaultExpandDepth={2}
        />
      </div>
    </div>
  )
}
