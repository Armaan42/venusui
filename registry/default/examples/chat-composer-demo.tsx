import { ChatComposer } from "@/registry/default/ui/chat-composer"

export default function ChatComposerDemo() {
  return (
    <div className="w-full max-w-xl">
      <ChatComposer placeholder="Message #design" accept="image/*,.pdf" />
    </div>
  )
}
