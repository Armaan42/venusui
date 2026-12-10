import { defineItem } from "../define.ts"

export default defineItem({
  name: "chat-composer",
  type: "registry:ui",
  title: "Chat Composer",
  description: "A message box that grows with its text and takes attachments by button, drag and drop or paste.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["inputs", "forms"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/chat-composer.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "onSend",
        type: "(message: { text: string; files: File[] }) => void | Promise<void>",
        description: "Called with the message. Return a promise to keep the composer busy until it settles.",
      },
      {
        name: "label",
        type: "string",
        description: "Names the text box for screen readers. Defaults to “Message”.",
      },
      {
        name: "placeholder",
        type: "string",
        description: "Shown while the box is empty.",
      },
      {
        name: "maxLength",
        type: "number",
        description: "Longest message, in characters. Defaults to 2000.",
      },
      {
        name: "accept",
        type: "string",
        description: "File types offered, as for `<input accept>`.",
      },
      {
        name: "maxFiles",
        type: "number",
        description: "Most files one message can carry. Defaults to 5.",
      },
      {
        name: "maxFileSize",
        type: "number",
        description: "Largest file allowed, in bytes. Defaults to 20 MB.",
      },
      {
        name: "disabled",
        type: "boolean",
        description: "Turns the composer off.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: [
      "A character count appears once a message passes 80% of the limit.",
      "Images show a thumbnail; other files show their name and size.",
    ],
    accessibility: [
      "Enter sends and Shift + Enter starts a new line; Enter is ignored while an input method is composing.",
      "Files that are refused, and why, are shown under the box and announced.",
    ],
    troubleshooting: [
      {
        problem: "Dropped files are ignored.",
        solution: "They're refused when over `maxFileSize`, past `maxFiles` or not matching `accept`; the reason is shown under the box.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
