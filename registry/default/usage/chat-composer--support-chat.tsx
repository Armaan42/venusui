"use client"

import * as React from "react"

import { ChatComposer } from "@/registry/default/ui/chat-composer"

export const meta = {
  title: "Support chat",
  description: "A parcel company's help chat, where a customer can describe a problem and attach a photo of the damage.",
}

// The company, agent and conversation are made up.
type Message = { id: number; who: "agent" | "me"; text: string; files?: string[] }

export default function SupportChat() {
  const [messages, setMessages] = React.useState<Message[]>([
    { id: 1, who: "agent", text: "Hi, I'm Tomás from Parcelpoint. What can I help with today?" },
    { id: 2, who: "me", text: "My parcel arrived this morning but the box was crushed and one mug is broken." },
    { id: 3, who: "agent", text: "Sorry about that. Could you send a photo of the box and the label? I'll start a claim straight away." },
  ])
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto flex max-w-2xl flex-col rounded-xl border bg-card text-card-foreground">
        <header className="border-b px-5 py-3">
          <h1 className="font-semibold tracking-tight">Parcelpoint help</h1>
          <p className="text-sm text-muted-foreground">Tomás usually replies in a few minutes</p>
        </header>
        <ol className="flex flex-col gap-3 p-5" aria-label="Conversation">
          {messages.map((m) => (
            <li
              key={m.id}
              className={
                m.who === "me"
                  ? "max-w-[80%] self-end rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground"
                  : "max-w-[80%] rounded-lg bg-muted px-3 py-2 text-sm"
              }
            >
              <span className="sr-only">{m.who === "me" ? "You: " : "Tomás: "}</span>
              {m.text}
              {m.files?.length ? <span className="mt-1 block text-xs opacity-80">{m.files.join(", ")}</span> : null}
            </li>
          ))}
        </ol>
        <div className="border-t p-3">
          <ChatComposer
            label="Message Parcelpoint"
            placeholder="Describe the problem"
            accept="image/*,.pdf"
            maxFiles={4}
            onSend={({ text, files }) => {
              setMessages((list) => [
                ...list,
                { id: list.length + 1, who: "me", text: text || "Sent attachments", files: files.map((f) => f.name) },
              ])
            }}
          />
        </div>
      </div>
    </div>
  )
}
