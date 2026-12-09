import { Button } from "@/components/ui/button"
import { Kaleidoscope } from "@/registry/default/ui/kaleidoscope"

export const meta = {
  title: "Flower shop hero",
  description: "A kaleidoscope of poppies beside the headline of a florist's homepage.",
}

// The shop is made up.
export default function FlowerShop() {
  return (
    <div className="min-h-svh bg-[#fbf6ee] px-4 py-8 text-stone-900 sm:px-8">
      <div className="mx-auto grid max-w-5xl items-center gap-10 py-10 md:grid-cols-2">
        <div>
          <p className="text-sm text-stone-600">Marigold & Fern · Bristol</p>
          <h1 className="mt-2 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
            Seasonal flowers, picked on Thursday, with you by Friday.
          </h1>
          <p className="mt-4 max-w-md text-stone-600">
            Each week&apos;s bunch is built around what our growers have most of. This week: Californian poppies, ranunculus and eucalyptus.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button className="bg-stone-900 text-white hover:bg-stone-800">Order this week&apos;s bunch · £38</Button>
            <Button variant="outline" className="border-stone-300 bg-transparent text-stone-900 hover:bg-stone-100 hover:text-stone-900">
              See subscriptions
            </Button>
          </div>
        </div>
        <Kaleidoscope
          className="mx-auto"
          src="https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=1000&h=1000&fit=crop&auto=format&q=80"
          alt="Orange poppies against a blue sky"
        />
      </div>
    </div>
  )
}
