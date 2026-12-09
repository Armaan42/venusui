import { ZipperPouch } from "@/registry/default/ui/zipper-pouch"

export default function ZipperPouchDemo() {
  return (
    <ZipperPouch label="Gift pouch" className="w-full max-w-sm">
      <div className="rounded-lg border bg-card p-4 text-card-foreground shadow-md">
        <p className="text-sm text-muted-foreground">Gift card</p>
        <p className="text-2xl font-semibold tabular-nums">£25.00</p>
        <p className="mt-2 font-mono text-sm tracking-wider">HLDN-4K7Q-28MX</p>
      </div>
    </ZipperPouch>
  )
}
