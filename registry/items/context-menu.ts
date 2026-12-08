import { defineItem } from "../define.ts"

export default defineItem({
  name: "context-menu",
  type: "registry:ui",
  title: "Context Menu",
  description:
    "A right-click menu for any area, with icons, shortcuts, checkboxes and sub-menus. It also opens with a long press or the keyboard, and stays on screen.",
  version: "0.1.0",
  releasedAt: "2026-12-08",
  categories: ["navigation", "interactive"],
  dependencies: ["lucide-react"],
  files: [{ path: "registry/default/ui/context-menu.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      { name: "children", type: "ReactElement", description: "The area that opens the menu, e.g. a card or a file row. Required." },
      {
        name: "items",
        type: "ContextMenuEntry[]",
        description:
          'The menu. Items take `label`, `icon`, `shortcut`, `onSelect`, `disabled`, `destructive` and `items` for a sub-menu. Also `{ type: "checkbox", label, checked, onCheckedChange }`, `{ type: "label", label }` and `{ type: "separator" }`. Required.',
      },
      { name: "label", type: "string", default: '"Actions"', description: "Names the menu for screen readers." },
      { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when the menu opens and closes." },
    ],
    extends: "The child keeps its own props and handlers; the menu adds its own alongside them.",
    requirements: ["`lucide-react` for icons. The CLI installs it.", "React 19 and Tailwind CSS v4."],
    customization: [
      "Mark actions like Delete as `destructive` so they show in red.",
      "Group related actions with a `label` entry and split groups with a `separator`.",
      "Checkbox items stay open when toggled, so several can be changed in a row.",
      "Shortcuts are only shown, not wired up. Handle the keys yourself if the action should work without the menu.",
    ],
    accessibility: [
      "It opens with a right-click, a long press on touch screens, or the Menu key or Shift+F10 when the area is focused. The area is made focusable for that.",
      "Up and Down move through items, Home and End jump to the ends, typing a letter jumps to an item, Right opens a sub-menu and Left closes it.",
      "Escape closes the menu and returns focus to the area. A click elsewhere, scrolling or resizing also closes it.",
      "Checkbox items say whether they're on, and disabled items are announced as unavailable.",
    ],
    troubleshooting: [
      {
        problem: "My own ref on the child stops working.",
        solution:
          "The menu sets the child's ref to find it for refocusing. Wrap the child in a `div` and put your ref on the inner element.",
      },
    ],
  },
})
