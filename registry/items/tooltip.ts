import { defineItem } from "../define.ts"

export default defineItem({
  "name": "tooltip",
  "type": "registry:ui",
  "title": "Tooltip",
  "description": "A short label that appears when you hover over or focus a control, stays while the pointer is on it, and hides with Escape.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "data-display",
    "interactive"
  ],
  "files": [
    {
      "path": "registry/default/ui/tooltip.tsx",
      "type": "registry:ui"
    }
  ],
  "css": {
    "@keyframes tooltip-in": {
      "from": {
        "opacity": "0",
        "transform": "scale(0.96)"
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
        "name": "content",
        "type": "React.ReactNode",
        "description": "A short description of the trigger. Plain text reads best."
      },
      {
        "name": "children",
        "type": "React.ReactElement",
        "description": "One focusable element, such as an icon button."
      },
      {
        "name": "side",
        "type": "\"top\" | \"bottom\" | \"left\" | \"right\"",
        "description": "Preferred side. It flips when there's no room. Defaults to \"top\"."
      },
      {
        "name": "delay",
        "type": "number",
        "description": "Milliseconds of hovering before it shows. Defaults to 500."
      },
      {
        "name": "className",
        "type": "string",
        "description": "Styles the tooltip."
      }
    ],
    "extends": "No other props.",
    "requirements": [
      "React 19 and Tailwind CSS v4."
    ],
    "customization": [
      "Once one tooltip has closed, the next opens at once, so moving along a toolbar feels quick.",
      "Keep content short. For links or longer text, use Hover Card."
    ],
    "accessibility": [
      "The trigger is described by the tooltip even while it's hidden, so screen readers always get it.",
      "It shows on keyboard focus, stays while hovered (WCAG 1.4.13), and Escape hides it."
    ],
    "troubleshooting": [
      {
        "problem": "Nothing shows on a phone.",
        "solution": "Touch screens have no hover. Don't put anything only in a tooltip that people need to complete a task."
      },
      {
        "problem": "Something looks different from the preview.",
        "solution": "Components use your project’s theme tokens, so surrounding colours and radius follow your styles."
      }
    ]
  }
})
