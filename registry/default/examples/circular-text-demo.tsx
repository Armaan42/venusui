import { ArrowUpRight, Sparkles } from "lucide-react"

import { CircularText } from "@/registry/default/ui/circular-text"

export default function CircularTextDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-12">
      <a href="#" aria-label="Start a project" className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <CircularText text="Start a project • Start a project • " size={168}>
          <span className="grid size-16 place-items-center rounded-full bg-primary text-primary-foreground">
            <ArrowUpRight aria-hidden="true" className="size-6" />
          </span>
        </CircularText>
      </a>
      <CircularText text="Made with care • Since 2014 • " size={140} duration={24} reverse className="text-muted-foreground">
        <Sparkles aria-hidden="true" className="size-6 text-foreground" />
      </CircularText>
    </div>
  )
}
