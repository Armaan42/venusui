import { defineItem } from "../define.ts"

export default defineItem({
  name: "mailbox",
  type: "registry:ui",
  title: "Mailbox",
  description: "A roadside mailbox with its flag up while there's unread post. Open the door and pull out a letter to read it.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["interactive", "data-display"],
  files: [
    {
      path: "registry/default/ui/mailbox.tsx",
      type: "registry:ui",
    },
  ],
  css: {
    "@keyframes mailbox-unfold": {
      from: {
        transform: "perspective(700px) rotateX(-70deg)",
        opacity: "0",
      },
      to: {
        transform: "none",
        opacity: "1",
      },
    },
  },
  pageDocs: {
    props: [
      {
        name: "messages",
        type: "{ id: string; from: string; subject: string; body: string; date?: string }[]",
        description: "The letters. Separate paragraphs in `body` with a blank line.",
      },
      {
        name: "defaultRead",
        type: "string[]",
        description: "Ids of letters already read.",
      },
      {
        name: "onRead",
        type: "(id: string) => void",
        description: "Called the first time a letter is read.",
      },
      {
        name: "name",
        type: "string",
        description: "Painted on the side of the box. Keep it short.",
      },
      {
        name: "sound",
        type: "boolean",
        description: "The door's clunk and the rustle of paper. Defaults to true.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["React 19 and Tailwind CSS v4."],
    customization: ["Save ids from `onRead` and pass them back as `defaultRead` so the flag stays down on the next visit."],
    accessibility: [
      "Letters are buttons in a list, with unread ones marked; opening one moves focus to its heading.",
      "“Put it back” returns focus to the letter's envelope.",
    ],
    troubleshooting: [
      {
        problem: "The name runs off the box.",
        solution: "There's room for about twelve letters; use a house number or a first name.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
