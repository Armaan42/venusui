import { defineItem } from "../define.ts"

export default defineItem({
  name: "tree-view",
  type: "registry:ui",
  title: "Tree View",
  description:
    "A folder tree like a file explorer: folders open and close smoothly, items can be chosen, and it follows the standard tree keyboard pattern.",
  version: "0.1.0",
  releasedAt: "2026-12-08",
  categories: ["navigation", "data-display"],
  dependencies: ["lucide-react"],
  files: [{ path: "registry/default/ui/tree-view.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      {
        name: "data",
        type: "{ id: string; label: string; icon?: Component; children?: TreeNode[] }[]",
        description: "The tree. Nodes with `children` are folders. Required.",
      },
      { name: "label", type: "string", description: 'Names the tree for screen readers, e.g. "Project files". Required.' },
      { name: "defaultExpanded", type: "string[]", description: "Ids of folders open to start with." },
      { name: "selectedId / defaultSelectedId", type: "string | null", description: "The chosen item, controlled or not." },
      { name: "onSelect", type: "(node) => void", description: "Called when an item that isn't a folder is chosen." },
      {
        name: "onExpandedChange",
        type: "(ids: string[]) => void",
        description: "Called with the open folders whenever one opens or closes.",
      },
    ],
    extends: "Takes all `<ul>` props.",
    requirements: ["`lucide-react` for the folder, file and arrow icons. The CLI installs it.", "React 19 and Tailwind CSS v4."],
    customization: [
      "Give a node its own `icon`, e.g. a code icon for `.tsx` files.",
      "Keep `selectedId` in your state to show the chosen file elsewhere, such as an editor tab.",
      "Save `onExpandedChange` to remember which folders were open, and pass them back as `defaultExpanded`.",
    ],
    accessibility: [
      "It's a `tree` with `treeitem`s that say their level, position and whether they're open.",
      "Up and Down move, Right opens a folder or moves into it, Left closes it or moves to its parent, Home and End jump to the ends, Enter or Space chooses, and * opens every folder at that level.",
      "Typing letters jumps to the next item that starts with them.",
      "Closed folders can't be reached until opened. With reduced motion they open without sliding.",
    ],
    troubleshooting: [
      {
        problem: "Two items get chosen at once.",
        solution: "Ids must be unique across the whole tree, not just within a folder.",
      },
    ],
  },
})
