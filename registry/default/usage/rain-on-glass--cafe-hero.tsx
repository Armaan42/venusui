import { Button } from "@/components/ui/button"
import { RainOnGlass } from "@/registry/default/ui/rain-on-glass"

export const meta = {
  title: "Café hero",
  description: "Rain on glass over a café's dining room at the top of its homepage, with the opening hours laid on top.",
}

// The café is made up.
export default function CafeHero() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-5xl">
        <RainOnGlass
          className="aspect-[4/5] rounded-2xl sm:aspect-[16/9]"
          src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=2000&h=1300&fit=crop&auto=format&q=80"
          alt="The dining room: wooden tables, black chairs and warm pendant lights"
        >
          <div className="pointer-events-none flex size-full flex-col justify-end bg-gradient-to-t from-black/65 via-black/10 to-transparent p-6 text-white sm:p-10">
            <p className="text-sm text-white/85">Copper Kettle · Leith</p>
            <h1 className="mt-1 max-w-lg text-3xl font-semibold tracking-tight sm:text-4xl">Come in out of the rain.</h1>
            <p className="mt-2 max-w-md text-sm text-white/90">Soup until it runs out, coffee until 6. Open every day from 8.</p>
            <div className="pointer-events-auto mt-5">
              <Button className="bg-white text-stone-900 hover:bg-white/90">Book a table</Button>
            </div>
          </div>
        </RainOnGlass>
      </div>
    </div>
  )
}
