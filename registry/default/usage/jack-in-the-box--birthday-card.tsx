import { JackInTheBox } from "@/registry/default/ui/jack-in-the-box"

export const meta = {
  title: "Birthday card",
  description: "An online birthday card for a six-year-old, with a jack-in-the-box to wind up.",
}

// The family and message are made up.
export default function BirthdayCard() {
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-md rounded-xl border bg-card p-6 text-center text-card-foreground sm:p-8">
        <h1 className="text-3xl font-semibold tracking-tight">Happy birthday, Milo!</h1>
        <p className="mt-2 text-muted-foreground">Six today. Turn the handle and see who comes out to say hello.</p>
        <div className="mt-6 flex justify-center">
          <JackInTheBox />
        </div>
        <p className="mt-6 leading-relaxed">
          We can&apos;t wait to see you on Saturday. Grandad has been practising his magic tricks all week.
        </p>
        <p className="mt-3 text-muted-foreground">Love from Nana and Grandad</p>
      </div>
    </div>
  )
}
