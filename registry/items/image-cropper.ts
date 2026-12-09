import { defineItem } from "../define.ts"

export default defineItem({
  name: "image-cropper",
  type: "registry:ui",
  title: "Image Cropper",
  description: "Frame a photo by dragging and zooming, pick a shape, then export the crop as an image.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["inputs", "interactive"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/image-cropper.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "src",
        type: "string",
        description: "The photo to crop.",
      },
      {
        name: "alt",
        type: "string",
        description: "What the photo shows.",
      },
      {
        name: "aspects",
        type: "{ label: string; value: number }[]",
        description: "Shapes to choose from. Defaults to Square, 4:5 and 16:9.",
      },
      {
        name: "maxZoom",
        type: "number",
        description: "The most you can zoom in. Defaults to 4.",
      },
      {
        name: "maxOutputSize",
        type: "number",
        description: "Longest side of the exported image in pixels. Defaults to 2048.",
      },
      {
        name: "onCrop",
        type: "(image: Blob, area: CropArea) => void",
        description: "Called with a JPEG and the area it came from when Crop is pressed.",
      },
      {
        name: "onAreaChange",
        type: "(area: CropArea) => void",
        description: "Called whenever the crop area changes.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: ["Pass one aspect to hide the shape picker, e.g. a square for profile photos."],
    accessibility: [
      "The photo is focusable: arrow keys move it (Shift for one pixel), + and − zoom.",
      "A zoom slider and a live size readout sit under the frame.",
    ],
    troubleshooting: [
      {
        problem: "Crop does nothing for a photo from another site.",
        solution:
          "The image host must send CORS headers, or the browser blocks reading the pixels. Serve the image yourself or use a host that allows it.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
