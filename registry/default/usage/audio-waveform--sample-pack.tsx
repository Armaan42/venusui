import { AudioWaveform } from "@/registry/default/ui/audio-waveform"

export const meta = {
  title: "Sample pack store",
  description: "Waveform players on a music producer's sample pack page: preview each loop, and starting one pauses the others.",
}

// The producer and the pack are made up. The loops are original recordings made for VenusUI.
const loops = [
  { src: "/media/track-night-bus.webm", title: "Night Bus", details: "84 BPM · A minor · Keys, bass, drums" },
  { src: "/media/track-glasshouse.webm", title: "Glasshouse", details: "70 BPM · D major · Pads, plucks" },
  { src: "/media/track-tin-roof.webm", title: "Tin Roof", details: "118 BPM · E minor · House, keys" },
]

export default function SamplePack() {
  return (
    <div className="min-h-svh bg-background px-4 py-10 text-foreground sm:px-8">
      <div className="mx-auto max-w-2xl">
        <p className="text-sm text-muted-foreground">Late Rooms</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">After Hours loop pack</h1>
        <p className="mt-3 text-muted-foreground">
          32 loops for lo-fi, ambient and house, each as stems and a full mix. Royalty-free for your own releases.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <p className="text-2xl font-semibold tracking-tight">€24</p>
          <a
            href="#"
            className="inline-flex h-10 items-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Buy the pack
          </a>
          <p className="text-sm text-muted-foreground">WAV, 24-bit · 1.2 GB</p>
        </div>
        <h2 className="mt-10 text-sm font-medium">Preview 3 of 32 loops</h2>
        <ul className="mt-3 space-y-3">
          {loops.map((loop) => (
            <li key={loop.title}>
              <AudioWaveform src={loop.src} title={loop.title} subtitle={loop.details} rates={[]} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
