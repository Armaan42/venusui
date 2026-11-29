import { StackingCards, type StackingCard } from "@/registry/default/ui/stacking-cards"

export const meta = {
  title: "How a subscription works",
  description: "Stacking cards explaining a coffee subscription in four steps, each card sliding over the last as the visitor scrolls.",
}

// Slow Hours Coffee is a made-up roastery.
const steps = [
  {
    title: "Choose your coffee",
    text: "Tell us how you brew and what you like. We suggest two or three beans to start.",
    photo: "1447933601403-0c6688de566e",
    alt: "A close-up of dark roasted coffee beans",
    tone: "bg-[#2b1d14] text-[#f6eadf]",
  },
  {
    title: "We roast it that week",
    text: "Every bag is roasted in the days before it ships, never more than a fortnight old.",
    photo: "1464822759023-fed622ff2c3b",
    alt: "Forested mountain slopes below snowy peaks",
    tone: "bg-[#e9dcc8] text-[#2b1d14]",
  },
  {
    title: "It arrives through your door",
    text: "Letterbox-sized bags every two, three or four weeks. Skip or pause any time.",
    photo: "1517248135467-4c7edcad34c4",
    alt: "A café with wooden tables and warm lights",
    tone: "bg-[#c8d6c2] text-[#17251a]",
  },
  {
    title: "Brew it and tell us",
    text: "Rate each bag and the next one gets closer to your perfect cup.",
    photo: "1495474472287-4d71bcdd2085",
    alt: "Hands holding cups of coffee with latte art",
    tone: "bg-[#f3e3b5] text-[#2b1d14]",
  },
]

const cards: StackingCard[] = steps.map((step, i) => ({
  id: step.title,
  className: `${step.tone} border-transparent`,
  content: (
    <div className="grid gap-6 p-6 sm:grid-cols-[1fr_minmax(0,16rem)] sm:p-10">
      <div className="flex flex-col justify-between gap-10">
        <span className="text-sm font-medium tabular-nums">Step {i + 1} of 4</span>
        <div>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{step.title}</h2>
          <p className="mt-3 max-w-md text-lg">{step.text}</p>
        </div>
      </div>
      <img
        src={`https://images.unsplash.com/photo-${step.photo}?w=600&h=700&fit=crop&auto=format&q=80`}
        alt={step.alt}
        className="aspect-[6/7] w-full rounded-2xl object-cover"
      />
    </div>
  ),
}))

export default function CoffeeSubscription() {
  return (
    <div className="bg-background px-4 pt-16 pb-[50vh] text-foreground">
      <div className="mx-auto max-w-3xl">
        <p className="text-sm font-semibold tracking-tight">Slow Hours Coffee</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-6xl">How it works</h1>
        <p className="mt-4 mb-12 max-w-md text-lg text-muted-foreground">Fresh coffee, roasted for you and sent when you need it.</p>
        <StackingCards cards={cards} top={32} offset={16} />
      </div>
    </div>
  )
}
