import { Barometer } from "@/registry/default/ui/barometer"

export default function BarometerDemo() {
  return <Barometer value={1018} trend="rising" defaultReference={1012} />
}
