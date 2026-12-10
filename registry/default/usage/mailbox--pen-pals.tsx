import { Mailbox } from "@/registry/default/ui/mailbox"

export const meta = {
  title: "Pen pal club",
  description: "A pen pal club's letters page: new letters wait in the mailbox until they are opened.",
}

// The club, members and letters are made up.
export default function PenPals() {
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-3xl">
        <p className="text-sm text-muted-foreground">Slow Post Club</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Your letters</h1>
        <div className="mt-6 rounded-xl border bg-card p-5 text-card-foreground sm:p-6">
          <Mailbox
            name="Rosa"
            defaultRead={["oskar"]}
            messages={[
              {
                id: "keiko",
                from: "Keiko in Sapporo",
                subject: "The first snow came early",
                date: "4 Dec",
                body: "Dear Rosa,\n\nThe first snow came on Tuesday and my little brother has already built three snowmen in the yard. I am learning to make your grandmother's lentil soup from the recipe you sent. Mine is too salty but I will try again.\n\nWrite soon and tell me about your exams!\n\nKeiko",
              },
              {
                id: "amadou",
                from: "Amadou in Dakar",
                subject: "Football, and a question",
                date: "7 Dec",
                body: "Hello Rosa,\n\nOur team won the school cup on Saturday, 2–1. I did not score but I made the pass for the second goal.\n\nMy question: what do people in your town eat at New Year? We are making a list for a class project.\n\nAmadou",
              },
              {
                id: "oskar",
                from: "Oskar in Tartu",
                subject: "Pressed leaves",
                date: "21 Nov",
                body: "Hi Rosa,\n\nI've put three pressed leaves in this letter, from the maple outside my window. The red one was the last to fall.\n\nOskar",
              },
            ]}
          />
        </div>
      </div>
    </div>
  )
}
