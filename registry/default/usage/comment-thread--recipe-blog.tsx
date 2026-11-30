import { CommentThread, type ThreadComment } from "@/registry/default/ui/comment-thread"

export const meta = {
  title: "Recipe blog comments",
  description: "A comment thread under a recipe post, where readers swap tips and the author answers questions.",
}

// The blog, the readers and the comments are made up.
const comments: ThreadComment[] = [
  {
    id: "c1",
    author: { name: "Hannah Price" },
    body: "Made this on Sunday with spelt flour instead of wholemeal. Needed about 20 ml more water, but the crumb was lovely.",
    createdAt: "2026-11-22T18:05:00Z",
    reactions: { "❤️": ["Ines Duarte", "Wren Abbott", "Kofi Mensah"], "👍": ["Tariq Hassan"] },
    replies: [
      {
        id: "c1-r1",
        author: { name: "Ines Duarte" },
        body: "Thanks for the tip! Spelt drinks more water, so that makes sense. Did you keep the same proving time?",
        createdAt: "2026-11-22T19:31:00Z",
        replies: [
          {
            id: "c1-r1-r1",
            author: { name: "Hannah Price" },
            body: "About 30 minutes less. It was a warm kitchen though.",
            createdAt: "2026-11-22T20:02:00Z",
            reactions: { "👍": ["Ines Duarte"] },
          },
        ],
      },
    ],
  },
  {
    id: "c2",
    author: { name: "Tariq Hassan" },
    body: "Can the dough go in the fridge overnight after shaping? I'd love fresh bread for breakfast without getting up at five.",
    createdAt: "2026-11-27T07:48:00Z",
    replies: [
      {
        id: "c2-r1",
        author: { name: "Ines Duarte" },
        body: "Yes. Cover it and give it 10 to 14 hours in the fridge, then bake straight from cold. Add 5 minutes to the lid-on time.",
        createdAt: "2026-11-27T09:15:00Z",
        reactions: { "🎉": ["Tariq Hassan"] },
      },
    ],
  },
]

export default function RecipeBlog() {
  return (
    <div className="min-h-svh bg-background px-4 py-10 text-foreground sm:px-8">
      <article className="mx-auto max-w-2xl">
        <p className="text-sm text-muted-foreground">Bread · By Ines Duarte · 12 min read</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">An easy everyday wholemeal loaf</h1>
        <p className="mt-4 leading-relaxed text-muted-foreground">
          No starter, no stand mixer: just flour, water, salt and a little yeast, with a long slow rise doing most of the work. It keeps for
          four days and toasts beautifully.
        </p>
        <div className="mt-8 rounded-xl border bg-muted/40 p-5 text-sm">
          <p className="font-medium">You&apos;ll need</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
            <li>500 g wholemeal bread flour</li>
            <li>375 ml lukewarm water</li>
            <li>10 g salt and 4 g dried yeast</li>
          </ul>
        </div>
      </article>
      <div className="mx-auto mt-12 max-w-2xl border-t pt-8">
        <CommentThread
          defaultComments={comments}
          currentUser={{ name: "Wren Abbott" }}
          placeholder="Ask a question or share how it went…"
        />
      </div>
    </div>
  )
}
