import { defineItem } from "../define.ts"

export default defineItem({
  name: "audio-waveform",
  type: "registry:ui",
  title: "Audio Waveform Player",
  description:
    "An audio player whose waveform is the seek bar: click or drag to jump, read times on hover, change the speed, and only one plays at a time.",
  version: "0.1.1",
  releasedAt: "2026-11-30",
  categories: ["interactive", "data-display"],
  dependencies: ["lucide-react"],
  files: [{ path: "registry/default/ui/audio-waveform.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      { name: "src", type: "string", description: "The audio file. Required." },
      { name: "title", type: "string", description: "Shown above the waveform and used to name the controls. Required." },
      { name: "subtitle", type: "string", description: "A second line, e.g. the artist or the date." },
      {
        name: "peaks",
        type: "number[]",
        description: "Loudness values from 0 to 1 to draw. Without them the player reads the file and works them out.",
      },
      {
        name: "rates",
        type: "number[]",
        default: "[1, 1.5, 2]",
        description: "Speeds the speed button cycles through. Pass `[]` to hide it.",
      },
      { name: "height", type: "number", default: "44", description: "Height of the waveform in pixels." },
      { name: "onPlay / onPause / onEnded", type: "() => void", description: "Called as playback starts, pauses and finishes." },
    ],
    extends: "Takes all `<div>` props.",
    requirements: ["`lucide-react` for the play and pause icons. The CLI installs it.", "React 19 and Tailwind CSS v4."],
    customization: [
      "Work out `peaks` once when a file is uploaded and store them, so long files don't have to be downloaded to draw.",
      "Put several in a list, e.g. episodes or samples. Starting one pauses the others.",
      "The waveform takes its colours from your theme's foreground and muted colours.",
    ],
    accessibility: [
      "The waveform is a slider. Arrow keys skip 5 seconds, Page Up and Page Down a tenth, Home and End the ends, and Space plays or pauses.",
      'It reads the position as "1 minute 5 seconds of 3 minutes 20 seconds".',
      "Play, pause and speed are buttons named after the track, so several players on one page are easy to tell apart.",
    ],
    troubleshooting: [
      {
        problem: "The waveform stays as flat bars, but it plays.",
        solution:
          "The browser couldn't read the file to draw it, usually because it's on another site without CORS headers. Pass `peaks`, or serve the file from your own site.",
      },
    ],
  },
})
