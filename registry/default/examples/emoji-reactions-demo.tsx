import { EmojiReactions } from "@/registry/default/ui/emoji-reactions"

export default function EmojiReactionsDemo() {
  return (
    <div className="w-full max-w-md rounded-xl border bg-card p-5 text-card-foreground">
      <p className="text-sm">
        <span className="font-medium">Priya Nair</span> <span className="text-muted-foreground">· 10:42</span>
      </p>
      <p className="mt-1 text-sm">The new onboarding flow is live for everyone. Sign-ups are up 18% since Monday.</p>
      <EmojiReactions
        className="mt-3"
        defaultValue={[
          { emoji: "🎉", label: "Party popper", count: 12, reacted: true },
          { emoji: "👍", label: "Thumbs up", count: 7 },
          { emoji: "🚀", label: "Rocket", count: 3 },
        ]}
      />
    </div>
  )
}
