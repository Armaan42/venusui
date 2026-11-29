import { StackingCards, type StackingCard } from "@/registry/default/ui/stacking-cards"

const steps = [
  {
    title: "Tell us what you need",
    text: "A short call about your goals, your users and your deadline.",
    tone: "bg-amber-100 text-amber-950",
  },
  { title: "We sketch and test", text: "Rough screens in a week, tried with five real users.", tone: "bg-sky-100 text-sky-950" },
  {
    title: "We design and build",
    text: "Working pages every Friday, in a shared channel with your team.",
    tone: "bg-emerald-100 text-emerald-950",
  },
  { title: "You launch and grow", text: "We stay on for the numbers that matter after launch.", tone: "bg-violet-100 text-violet-950" },
]

const cards: StackingCard[] = steps.map((step, i) => ({
  id: step.title,
  className: `${step.tone} border-transparent`,
  content: (
    <div className="flex min-h-72 flex-col justify-between p-8 sm:p-10">
      <span className="text-sm font-medium tabular-nums opacity-70">0{i + 1}</span>
      <div>
        <h3 className="text-3xl font-semibold tracking-tight sm:text-4xl">{step.title}</h3>
        <p className="mt-2 max-w-md opacity-80">{step.text}</p>
      </div>
    </div>
  ),
}))

export default function StackingCardsDemo() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-10 pb-[40vh]">
      <p className="mb-8 text-center text-muted-foreground">Scroll down to stack the cards.</p>
      <StackingCards cards={cards} top={40} />
    </div>
  )
}
