import { EmojiReactions } from "@/registry/default/ui/emoji-reactions"

export const meta = {
  title: "Team updates feed",
  description: "Emoji reactions under posts in a team's internal updates feed.",
}

// The team and the posts are made up.
const posts = [
  {
    author: "Kwame Asante",
    role: "Engineering",
    time: "Today, 09:12",
    text: "Search is now about three times faster on large workspaces. Thanks to everyone who sent slow queries our way.",
    reactions: [
      { emoji: "🚀", label: "Rocket", count: 9, reacted: true },
      { emoji: "🙏", label: "Folded hands", count: 4 },
    ],
  },
  {
    author: "Lena Kovač",
    role: "People team",
    time: "Yesterday, 16:40",
    text: "The office is closed from 24 December to 1 January. Enjoy the break, and please log your leave by Friday.",
    reactions: [
      { emoji: "🎉", label: "Party popper", count: 15 },
      { emoji: "❤️", label: "Red heart", count: 6, reacted: true },
      { emoji: "👀", label: "Eyes", count: 2 },
    ],
  },
  {
    author: "Diego Ramírez",
    role: "Design",
    time: "Monday, 11:05",
    text: "New icons are in the library. The old ones stay until the end of January, then they go.",
    reactions: [{ emoji: "👍", label: "Thumbs up", count: 5 }],
  },
]

export default function TeamUpdate() {
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-tight">Updates</h1>
        <ul className="mt-6 space-y-3">
          {posts.map((post) => (
            <li key={post.author} className="rounded-xl border bg-card p-5 text-card-foreground">
              <p className="text-sm">
                <span className="font-medium">{post.author}</span>{" "}
                <span className="text-muted-foreground">
                  · {post.role} · {post.time}
                </span>
              </p>
              <p className="mt-2 text-sm leading-relaxed">{post.text}</p>
              <EmojiReactions className="mt-3" defaultValue={post.reactions} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
