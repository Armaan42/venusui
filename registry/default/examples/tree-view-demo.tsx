"use client"

import * as React from "react"

import { TreeView, type TreeNode } from "@/registry/default/ui/tree-view"

const files: TreeNode[] = [
  {
    id: "app",
    label: "app",
    children: [
      { id: "app/layout.tsx", label: "layout.tsx" },
      { id: "app/page.tsx", label: "page.tsx" },
      {
        id: "app/settings",
        label: "settings",
        children: [
          { id: "app/settings/page.tsx", label: "page.tsx" },
          { id: "app/settings/billing.tsx", label: "billing.tsx" },
        ],
      },
    ],
  },
  {
    id: "components",
    label: "components",
    children: [
      { id: "components/header.tsx", label: "header.tsx" },
      { id: "components/sidebar.tsx", label: "sidebar.tsx" },
      { id: "components/ui", label: "ui", children: [{ id: "components/ui/button.tsx", label: "button.tsx" }] },
    ],
  },
  { id: "public", label: "public", children: [] },
  { id: "package.json", label: "package.json" },
  { id: "README.md", label: "README.md" },
]

export default function TreeViewDemo() {
  const [file, setFile] = React.useState("app/page.tsx")
  return (
    <div className="w-full max-w-sm rounded-xl border bg-card p-2 text-card-foreground">
      <TreeView data={files} label="Project files" defaultExpanded={["app"]} selectedId={file} onSelect={(node) => setFile(node.id)} />
      <p className="border-t px-2 pt-2 mt-2 font-mono text-xs text-muted-foreground" aria-live="polite">
        {file}
      </p>
    </div>
  )
}
