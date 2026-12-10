import { defineItem } from "../define.ts"

export default defineItem({
  "name": "hover-card",
  "type": "registry:ui",
  "title": "Hover Card",
  "description": "A preview card that appears when you hover over or focus a link, such as a profile, and stays open while you move into it.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "data-display",
    "interactive"
  ],
  "files": [
    {
      "path": "registry/default/ui/hover-card.tsx",
      "type": "registry:ui"
    }
  ],
  "css": {
    "@keyframes hover-card-in": {
      "from": {
        "opacity": "0",
        "transform": "translateY(4px) scale(0.98)"
      },
      "to": {
        "opacity": "1",
        "transform": "none"
      }
    }
  },
  "pageDocs": {
    "props": [
      {
        "name": "trigger",
        "type": "React.ReactElement",
        "description": "The link or button that shows the card. It must be focusable."
      },
      {
        "name": "children",
        "type": "React.ReactNode",
        "description": "The card content."
      },
      {
        "name": "openDelay",
        "type": "number",
        "description": "Milliseconds before it appears. Defaults to 500."
      },
      {
        "name": "closeDelay",
        "type": "number",
        "description": "Milliseconds before it hides once the pointer leaves. Defaults to 200."
      },
      {
        "name": "side",
        "type": "\"top\" | \"bottom\"",
        "description": "Preferred side. It flips when there's no room. Defaults to \"bottom\"."
      },
      {
        "name": "align",
        "type": "\"start\" | \"center\" | \"end\"",
        "description": "Alignment with the trigger. Defaults to \"center\"."
      },
      {
        "name": "className",
        "type": "string",
        "description": "Styles the card."
      }
    ],
    "extends": "No other props.",
    "requirements": [
      "React 19 and Tailwind CSS v4."
    ],
    "customization": [
      "The card is a `<span>`, so it can sit inside a paragraph; keep its content to inline elements there.",
      "Don't put anything in the card that isn't also reachable from the link's own page; touch screens don't hover."
    ],
    "accessibility": [
      "It opens on keyboard focus too, sits right after the trigger so Tab moves into its links, and Escape closes it.",
      "The trigger is described by the card while it's open."
    ],
    "troubleshooting": [
      {
        "problem": "Nothing appears on a phone.",
        "solution": "Touch screens have no hover. The trigger works as a normal link, so keep the same details on the page it opens."
      },
      {
        "problem": "Something looks different from the preview.",
        "solution": "Components use your project’s theme tokens, so surrounding colours and radius follow your styles."
      }
    ]
  }
})
