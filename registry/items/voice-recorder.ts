import { defineItem } from "../define.ts"

export default defineItem({
  name: "voice-recorder",
  type: "registry:ui",
  title: "Voice Recorder",
  description: "Records from the microphone with a live level meter, then plays back or deletes the clip.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["inputs", "interactive"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/voice-recorder.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "maxDuration",
        type: "number",
        description: "Recording stops after this many seconds. Defaults to 120.",
      },
      {
        name: "onRecordingComplete",
        type: "(audio: Blob, seconds: number) => void",
        description: "Called with the audio and its length.",
      },
      {
        name: "onDelete",
        type: "() => void",
        description: "Called when the recording is deleted.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: ["Upload the blob from `onRecordingComplete`; its type is whichever format the browser records (WebM or MP4)."],
    accessibility: [
      "Every control is a labelled button, and the state (recording, stopped, playing) is announced.",
      "Blocked or missing microphones get a plain message and a Try again button.",
    ],
    troubleshooting: [
      {
        problem: "Recording never starts.",
        solution: "Microphones need a secure page (https or localhost) and the visitor's permission.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
