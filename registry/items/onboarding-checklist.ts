import { defineItem } from "../define.ts"

export default defineItem({
  name: "onboarding-checklist",
  type: "registry:ui",
  title: "Onboarding Checklist",
  description: "Setup steps with a progress bar. Finishing one opens the next, and the list folds away once everything is done.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["data-display", "interactive"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/onboarding-checklist.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "steps",
        type: "ChecklistStep[]",
        description: "Steps with `id`, `title`, and optional `description` and `action` ({ label, href?, onClick? }).",
      },
      {
        name: "title",
        type: "string",
        description: "Heading above the progress bar. Defaults to “Get started”.",
      },
      {
        name: "completed",
        type: "string[]",
        description: "Ids of finished steps, when controlled.",
      },
      {
        name: "defaultCompleted",
        type: "string[]",
        description: "Ids already finished at first.",
      },
      {
        name: "onCompletedChange",
        type: "(completed: string[]) => void",
        description: "Called when a step is ticked or unticked.",
      },
      {
        name: "onDismiss",
        type: "() => void",
        description: "Called from the button shown once every step is done. Without it, the button isn't shown.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: ["Store `completed` on your server so progress follows the person between devices."],
    accessibility: [
      "Each step's tick is a checkbox named after the step; the step itself is a disclosure button.",
      "Progress is announced as steps are finished.",
    ],
    troubleshooting: [
      {
        problem: "The checklist won't go away.",
        solution: "Pass `onDismiss` and hide the checklist there; the component never unmounts itself.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
