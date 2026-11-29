import { defineItem } from "../define.ts"

export default defineItem({
  name: "comment-thread",
  type: "registry:ui",
  title: "Comment Thread",
  description: "A discussion with nested replies, emoji reactions, editing and deleting, and replies that fold away.",
  version: "0.1.0",
  releasedAt: "2026-11-30",
  categories: ["interactive", "data-display"],
  dependencies: ["lucide-react"],
  files: [{ path: "registry/default/ui/comment-thread.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      {
        name: "defaultComments",
        type: "ThreadComment[]",
        description: "The comments to start with: `{ id, author, body, createdAt, reactions?, replies? }`.",
      },
      {
        name: "currentUser",
        type: "{ name: string; avatar?: string }",
        description: "The person writing. They can edit and delete their own comments. Required.",
      },
      { name: "reactions", type: "{ emoji: string; label: string }[]", description: "The emoji people can react with. Defaults to four." },
      {
        name: "maxDepth",
        type: "number",
        default: "2",
        description: "How deep replies nest. Deeper replies join their parent's thread and mention who they answer.",
      },
      { name: "placeholder", type: "string", default: '"Add a comment…"', description: "Placeholder in the main box." },
      { name: "onAdd", type: "(comment, parentId) => void", description: "Called with each new comment, to save it." },
      { name: "onEdit", type: "(id, body) => void", description: "Called when someone saves an edit." },
      { name: "onDelete", type: "(id) => void", description: "Called when someone deletes a comment." },
      { name: "onReact", type: "(id, emoji, reacted) => void", description: "Called when someone adds or removes a reaction." },
    ],
    extends: "Only the props above, plus `className`.",
    requirements: ["`lucide-react` for the reaction icon. The CLI installs it.", "React 19 and Tailwind CSS v4."],
    customization: [
      "Save changes through the `on…` callbacks. The thread updates straight away, so it feels instant while the request runs.",
      'A deleted comment with replies stays as "This comment was deleted" so the replies keep their context.',
      "Give authors an `avatar` URL for photos. Without one, they get their initials on a colour picked from their name.",
    ],
    accessibility: [
      "Each comment is an article named by its author and time. Replies are nested lists.",
      "Reactions are toggle buttons that say how many people reacted, and whether you did.",
      "Ctrl+Enter (⌘+Enter on a Mac) posts and Escape cancels a reply or edit. Deleting asks first, with focus on Keep.",
      'Times show the date on the server, then switch to "5 minutes ago" in the browser, so the page never mismatches while loading.',
    ],
    troubleshooting: [
      {
        problem: "Edit and Delete don't show on my comments.",
        solution:
          "They appear when a comment's `author.name` matches `currentUser.name`. Compare by a user id in your own copy if names can repeat.",
      },
    ],
  },
})
