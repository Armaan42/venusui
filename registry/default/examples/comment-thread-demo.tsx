import { CommentThread, type ThreadComment } from "@/registry/default/ui/comment-thread"

// The people and the project are made up.
const comments: ThreadComment[] = [
  {
    id: "1",
    author: { name: "Priya Raman" },
    body: "The new checkout layout is much clearer. Can we move the delivery estimate above the payment options? People ask about it before they pay.",
    createdAt: "2026-11-28T09:12:00Z",
    reactions: { "👍": ["Tom Ashby", "Lena Fischer"], "👀": ["Marco Silva"] },
    replies: [
      {
        id: "1-1",
        author: { name: "Tom Ashby" },
        body: "Agreed. I'll try it in the next build and we can check the numbers on Friday.",
        createdAt: "2026-11-28T10:03:00Z",
        reactions: { "🎉": ["Priya Raman"] },
      },
      {
        id: "1-2",
        author: { name: "Lena Fischer" },
        body: 'If it moves up, the estimate should show the date, not "3–5 days". Dates are easier to plan around.',
        createdAt: "2026-11-28T11:40:00Z",
      },
    ],
  },
  {
    id: "2",
    author: { name: "Marco Silva" },
    body: "Small one: the promo code field is easy to miss on phones. A text link that opens it might be enough.",
    createdAt: "2026-11-29T15:26:00Z",
    reactions: { "👍": ["Priya Raman"] },
  },
]

export default function CommentThreadDemo() {
  return (
    <div className="w-full max-w-2xl">
      <CommentThread defaultComments={comments} currentUser={{ name: "Sam Okafor" }} />
    </div>
  )
}
