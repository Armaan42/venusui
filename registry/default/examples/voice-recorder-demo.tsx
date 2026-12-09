import { VoiceRecorder } from "@/registry/default/ui/voice-recorder"

export default function VoiceRecorderDemo() {
  return <VoiceRecorder className="w-full max-w-md" maxDuration={60} />
}
