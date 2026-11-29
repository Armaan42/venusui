import { defineItem } from "../define.ts"

export default defineItem({
  name: "video-text",
  type: "registry:ui",
  title: "Video Text",
  description: "Big words with a video playing inside the letters, drawn in your own font and working on any background.",
  version: "0.1.0",
  releasedAt: "2026-11-28",
  categories: ["text", "effects"],
  files: [{ path: "registry/default/ui/video-text.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      { name: "src", type: "string", description: "The video seen through the letters. It plays muted on a loop. Required." },
      { name: "children", type: "string", description: "The words, as plain text. Required." },
      { name: "as", type: '"h1" | "h2" | "h3" | "p"', default: '"h2"', description: "Which element the words are." },
    ],
    extends: "All `<div>` props except `children`. Set the type size on it, e.g. `text-[18vw] font-black leading-none`.",
    requirements: ["React 19 and Tailwind CSS v4. No other packages."],
    customization: [
      "Use very large, heavy type: the video only shows inside the letters, so thick letters show more of it.",
      "Bright, busy footage reads best. Any background works, light, dark or a photo, because only the letters are drawn.",
      "Host the video yourself or on a CDN; a short loop of a few seconds is plenty.",
    ],
    accessibility: [
      "The words stay real text: selectable, found by search and read by screen readers. The canvas and the video are hidden from them.",
      "Until the video is ready, and if it can't load, the words show as normal text.",
      "The video is muted and loops; with reduced motion the letters show one still frame.",
    ],
    troubleshooting: [
      {
        problem: "The letters look slightly different from my text.",
        solution:
          "The canvas draws with the heading's computed font. If a web font loads late, it redraws when fonts are ready; check the font is loaded on the page.",
      },
    ],
  },
})
