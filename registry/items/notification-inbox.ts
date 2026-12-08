import { defineItem } from "../define.ts"

export default defineItem({
  name: "notification-inbox",
  type: "registry:ui",
  title: "Notification Inbox",
  description:
    "A bell with an unread count that opens a list of notifications: open, mark read or unread, dismiss, mark all as read, and switch to Unread.",
  version: "0.1.0",
  releasedAt: "2026-12-08",
  categories: ["interactive", "data-display"],
  dependencies: ["lucide-react"],
  files: [{ path: "registry/default/ui/notification-inbox.tsx", type: "registry:ui" }],
  css: {
    // The bell swings once when there's something unread.
    "@keyframes inbox-ring": {
      "0%, 100%": { transform: "rotate(0)" },
      "15%": { transform: "rotate(14deg)" },
      "30%": { transform: "rotate(-12deg)" },
      "45%": { transform: "rotate(8deg)" },
      "60%": { transform: "rotate(-5deg)" },
      "75%": { transform: "rotate(2deg)" },
    },
  },
  pageDocs: {
    props: [
      {
        name: "defaultItems",
        type: "InboxNotification[]",
        description: "The notifications: `id`, `title`, `createdAt`, and optionally `body`, `read`, `href`, `actor` and `icon`.",
      },
      { name: "onItemsChange", type: "(items) => void", description: "Called with the list after every change, to save it." },
      { name: "onOpenItem", type: "(item) => void", description: "Called when one is opened, instead of following its `href`." },
      { name: "align", type: '"start" | "end"', default: '"end"', description: "Which side of the bell the panel lines up with." },
    ],
    extends: "Only the props above, plus `className`.",
    requirements: ["`lucide-react` for icons. The CLI installs it.", "React 19 and Tailwind CSS v4."],
    customization: [
      "Save changes from `onItemsChange` to your server so read states carry across devices.",
      "Give notifications an `actor` for a person's initials or photo, or an `icon` for system messages.",
      "In Next.js, pass `onOpenItem={(n) => n.href && router.push(n.href)}` to open pages without a full reload.",
    ],
    accessibility: [
      "The bell says how many are unread, and the count is announced when it changes.",
      "Unread notifications say so to screen readers as well as showing a dot and bold text.",
      "Each has its own Mark as read and Dismiss buttons, named after it. After dismissing, focus moves to the next one.",
      "Escape closes the panel and returns focus to the bell. With reduced motion the bell doesn't swing.",
    ],
    troubleshooting: [
      {
        problem: 'Times say a date instead of "5 minutes ago" at first.',
        solution:
          "Times are shown as dates while the page loads, then switch once the browser knows the time, so the server and browser always match.",
      },
    ],
  },
})
