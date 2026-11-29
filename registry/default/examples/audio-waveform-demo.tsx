import { AudioWaveform } from "@/registry/default/ui/audio-waveform"

export default function AudioWaveformDemo() {
  return <AudioWaveform src="/media/track-night-bus.webm" title="Night Bus" subtitle="Late Rooms" className="max-w-xl" />
}
