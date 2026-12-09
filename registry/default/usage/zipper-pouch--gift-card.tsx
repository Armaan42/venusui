import { Button } from "@/components/ui/button"
import { ZipperPouch } from "@/registry/default/ui/zipper-pouch"

export const meta = {
  title: "Gift card reveal",
  description: "A zipper pouch on a gift email's landing page: unzip it to take out the card and its code.",
}

// The shop, the sender and the code are made up.
export default function GiftCard() {
  return (
    <div className="min-h-svh bg-[#f4efe6] px-4 py-8 text-stone-900 sm:px-8">
      <div className="mx-auto max-w-md text-center">
        <p className="text-sm text-stone-600">From Sam, with love</p>
        <h1 className="mt-1 font-serif text-3xl tracking-tight">Something for the garden</h1>
        <ZipperPouch label="Gift pouch" className="mx-auto mt-8">
          <div className="rounded-lg bg-white p-4 text-left shadow-lg">
            <p className="text-sm text-stone-600">Thornbury Garden Centre</p>
            <p className="text-2xl font-semibold tabular-nums">£40.00</p>
            <p className="mt-2 font-mono text-sm tracking-wider">TGC-93KD-1LPX</p>
            <Button size="sm" className="mt-3 bg-stone-900 text-white hover:bg-stone-800">
              Add to wallet
            </Button>
          </div>
        </ZipperPouch>
        <p className="mt-6 text-sm text-balance text-stone-600">“Happy birthday! I hear the bulbs are early this year.” — Sam</p>
      </div>
    </div>
  )
}
