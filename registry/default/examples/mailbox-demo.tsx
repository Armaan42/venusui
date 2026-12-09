import { Mailbox } from "@/registry/default/ui/mailbox"

export default function MailboxDemo() {
  return (
    <div className="w-full max-w-2xl">
      <Mailbox
        name="No. 14"
        messages={[
          {
            id: "postcard",
            from: "Aunt Ruth",
            subject: "Greetings from the coast",
            date: "3 Dec",
            body: "The sea has been wild all week and I love it. Found a heron on the harbour wall every morning.\n\nHome on the 12th. Save me a mince pie.",
          },
          {
            id: "library",
            from: "Elm Street Library",
            subject: "Your reserved book is in",
            date: "8 Dec",
            body: "The book you reserved is waiting at the front desk. We'll keep it for you until 20 December.",
          },
        ]}
      />
    </div>
  )
}
