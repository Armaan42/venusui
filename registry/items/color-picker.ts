import { defineItem } from "../define.ts"

export default defineItem({
  name: "color-picker",
  type: "registry:ui",
  title: "Color Picker",
  description:
    "A colour picker with a colour area, hue slider, hex field, swatches and an eyedropper, that also says whether white or black text reads better on the colour.",
  version: "0.1.0",
  releasedAt: "2026-12-08",
  categories: ["inputs", "forms"],
  dependencies: ["lucide-react"],
  files: [{ path: "registry/default/ui/color-picker.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      { name: "value / defaultValue", type: "string", default: '"#22a05a"', description: "A hex colour, controlled or not." },
      { name: "onValueChange", type: "(hex: string) => void", description: "Called with the new colour as it changes." },
      { name: "label", type: "string", default: '"Colour"', description: "Visible label above the field." },
      {
        name: "swatches",
        type: "(string | { value: string; label?: string })[]",
        description: "Quick picks under the picker. Give them labels for screen readers.",
      },
      { name: "inline", type: "boolean", default: "false", description: "Show the panel on the page instead of in a pop-up." },
    ],
    extends: "Takes all `<div>` props.",
    requirements: ["`lucide-react` for icons. The CLI installs it.", "React 19 and Tailwind CSS v4."],
    customization: [
      'Pass your brand colours as `swatches` with labels, e.g. `{ value: "#22a05a", label: "Brand green" }`.',
      "The contrast line uses the WCAG formula: 4.5:1 or more passes for body text, 3:1 for large text.",
      "The eyedropper button only appears in browsers that support picking from the screen, currently Chrome and Edge.",
    ],
    accessibility: [
      "The colour area and hue bar are sliders. The area announces both saturation and brightness: Left and Right change saturation, Up and Down change brightness. Hold Shift for bigger steps.",
      "The hex field accepts 3 or 6 digits with or without #, and marks itself invalid until the code is complete.",
      "Swatches are toggle buttons that say which one is chosen. Escape closes the pop-up and returns focus.",
    ],
    troubleshooting: [
      {
        problem: "Dragging to black or grey resets the hue.",
        solution: "It doesn't here: hue and saturation are kept separately, so you can drag back out of black to the same colour.",
      },
    ],
  },
})
