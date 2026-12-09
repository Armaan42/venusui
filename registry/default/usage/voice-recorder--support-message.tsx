import { Button } from "@/components/ui/button"
import { VoiceRecorder } from "@/registry/default/ui/voice-recorder"

export const meta = {
  title: "Support voice message",
  description: "A voice recorder in a support form, so a customer can describe a problem out loud instead of typing it.",
}

// The company is made up.
export default function SupportMessage() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-lg">
        <p className="text-sm text-muted-foreground">Kettle & Co. · Help</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Tell us what happened</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Leave a voice message of up to two minutes. Someone from the team replies within a working day.
        </p>
        <form className="mt-6 space-y-5">
          <div className="space-y-2">
            <label htmlFor="support-order" className="text-sm font-medium">
              Order number
            </label>
            <input
              id="support-order"
              defaultValue="KC-58213"
              className="flex h-9 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">Voice message</p>
            <VoiceRecorder maxDuration={120} />
          </div>
          <Button type="submit">Send to support</Button>
        </form>
      </div>
    </div>
  )
}
