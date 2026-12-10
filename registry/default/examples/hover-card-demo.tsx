import { HoverCard } from "@/registry/default/ui/hover-card"

export default function HoverCardDemo() {
  return (
    <p className="max-w-md text-sm leading-6 text-muted-foreground">
      The new booking flow was designed by{" "}
      <HoverCard
        align="start"
        trigger={
          <a href="#people/priya" className="font-medium text-foreground underline underline-offset-4">
            Priya Natarajan
          </a>
        }
      >
        <span className="flex items-center gap-3">
          <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-full bg-muted text-sm font-medium">
            PN
          </span>
          <span>
            <span className="block font-medium">Priya Natarajan</span>
            <span className="block text-muted-foreground">Product designer · Lisbon</span>
          </span>
        </span>
        <span className="mt-3 block text-muted-foreground">Works on booking and payments. Joined in March 2024.</span>
        <span className="mt-3 flex gap-4">
          <a href="#people/priya" className="font-medium underline-offset-4 hover:underline">
            View profile
          </a>
          <a href="#messages/priya" className="font-medium underline-offset-4 hover:underline">
            Message
          </a>
        </span>
      </HoverCard>{" "}
      and shipped to every clinic last week.
    </p>
  )
}
