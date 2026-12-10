import { defineItem } from "../define.ts"

export default defineItem({
  "name": "sankey-diagram",
  "type": "registry:ui",
  "title": "Sankey Diagram",
  "description": "Shows how amounts flow from stage to stage, such as visitors through a signup or money through a budget, with ribbons to scale.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "charts",
    "data-display"
  ],
  "files": [
    {
      "path": "registry/default/ui/sankey-diagram.tsx",
      "type": "registry:ui"
    }
  ],
  "pageDocs": {
    "props": [
      {
        "name": "nodes",
        "type": "{ id: string; label: string; color?: string }[]",
        "description": "The stages. Columns are worked out from the links."
      },
      {
        "name": "links",
        "type": "{ source: string; target: string; value: number }[]",
        "description": "Flows between nodes. Loops aren't supported."
      },
      {
        "name": "label",
        "type": "string",
        "description": "What the diagram shows. Names it and its table for screen readers."
      },
      {
        "name": "height",
        "type": "number",
        "description": "Height in pixels. The width fills the container. Defaults to 360."
      },
      {
        "name": "formatValue",
        "type": "(value: number) => string",
        "description": "Formats flow values."
      }
    ],
    "extends": "All `<div>` props; `className` sets the size.",
    "requirements": [
      "React 19 and Tailwind CSS v4."
    ],
    "customization": [
      "Each node sits one column after the furthest node flowing into it; end points line up in the last column.",
      "Hovering a node lights up every flow in and out of it."
    ],
    "accessibility": [
      "The diagram is focusable: Up and Down move within a column, Left and Right to the nearest stage in the next one, and each stage's flows in and out are announced.",
      "A hidden table lists every flow."
    ],
    "troubleshooting": [
      {
        "problem": "Labels overlap.",
        "solution": "Make the diagram taller, or combine small stages into an “Other” node."
      },
      {
        "problem": "Something looks different from the preview.",
        "solution": "Components use your project’s theme tokens, so surrounding colours and radius follow your styles."
      }
    ]
  }
})
