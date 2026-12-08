import { defineItem } from "../define.ts"

export default defineItem({
  name: "command-menu",
  type: "registry:ui",
  title: "Command Menu",
  description:
    "A ⌘K command palette: type to search grouped pages and actions, with ranked results, highlighted matches and full keyboard control.",
  version: "0.1.0",
  releasedAt: "2026-12-08",
  categories: ["navigation", "interactive"],
  dependencies: ["lucide-react"],
  files: [{ path: "registry/default/ui/command-menu.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      { name: "open", type: "boolean", description: "Whether the menu is open. Required." },
      {
        name: "onOpenChange",
        type: "(open: boolean) => void",
        description: "Called to open or close it: ⌘K, Escape, a click outside, or choosing an item. Required.",
      },
      {
        name: "groups",
        type: "{ heading: string; items: CommandItem[] }[]",
        description:
          "The items, in groups. Each item has `id`, `label`, and optionally `keywords`, `icon`, `shortcut`, `href`, `onSelect` and `disabled`. Required.",
      },
      { name: "onSelect", type: "(item) => void", description: "Called with whichever item is chosen, e.g. to navigate with your router." },
      { name: "hotkey", type: "boolean", default: "true", description: "Open and close with ⌘K (Ctrl+K on Windows) anywhere on the page." },
      { name: "placeholder", type: "string", default: '"Type a command or search…"', description: "Placeholder in the search box." },
      { name: "emptyText", type: "string", default: '"No results"', description: "Shown when nothing matches." },
      { name: "label", type: "string", default: '"Command menu"', description: "Names the dialog for screen readers." },
    ],
    extends: "Only the props above, plus `className` for the dialog.",
    requirements: ["`lucide-react` for icons. The CLI installs it.", "React 19 and Tailwind CSS v4."],
    customization: [
      'Add `keywords` so items are found by other words, e.g. "billing" and "invoice" for a Payments page.',
      "In Next.js, pass `onSelect={(item) => item.href && router.push(item.href)}` so pages open without a full reload.",
      "Put an item's own action in its `onSelect`, e.g. toggling dark mode, and leave `href` out.",
      "Results are ranked: names that start with what you typed come first, then words that start with it, then anywhere in the name, then keywords.",
    ],
    accessibility: [
      "It's a native modal `dialog`. Focus goes to the search box and stays in the dialog, and Escape closes it and returns focus.",
      "The search box is a combobox: Up and Down move through results, Page Up and Page Down jump to the ends, and Enter chooses. Home and End still move within the text.",
      "The number of results is announced as you type.",
    ],
    troubleshooting: [
      {
        problem: "⌘K opens the browser's own search instead.",
        solution:
          "Make sure the menu is on the page and `hotkey` isn't false. It handles the shortcut before the browser does on most pages.",
      },
    ],
  },
})
