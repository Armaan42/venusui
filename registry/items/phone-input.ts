import { defineItem } from "../define.ts"

export default defineItem({
  name: "phone-input",
  type: "registry:ui",
  title: "Phone Input",
  description: "A phone field with a searchable country list that formats as you type and gives back the number in international form.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["inputs", "forms"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/phone-input.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "value",
        type: "string",
        description: "The number in international form, e.g. “+447700900123”, when controlled.",
      },
      {
        name: "defaultValue",
        type: "string",
        description: "The starting number, in international form.",
      },
      {
        name: "onValueChange",
        type: "(value: string, details: { country: string; valid: boolean }) => void",
        description: "Called with the international number, the country and whether it's long enough.",
      },
      {
        name: "defaultCountry",
        type: "string",
        description: "Country chosen at first, by ISO code. Defaults to GB.",
      },
      {
        name: "countries",
        type: "string[]",
        description: "Limit and order the country list, by ISO code.",
      },
      {
        name: "label",
        type: "string",
        description: "Visible label above the field. Defaults to “Phone number”.",
      },
      {
        name: "required",
        type: "boolean",
        description: "Marks the field as required.",
      },
    ],
    extends: "All `<div>` props; `className` sets the size.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: [
      "Pasting a number that starts with + picks the country for you.",
      "A leading 0 written the local way is dropped from the international number.",
    ],
    accessibility: [
      "The country picker is a searchable list box: type to filter, arrows to move, Enter to choose.",
      "A number that is too short is flagged when you leave the field, not while typing.",
    ],
    troubleshooting: [
      {
        problem: "My country isn't in the list.",
        solution: "The list covers 22 common countries. Add entries to `COUNTRIES` in the component with the dial code and pattern.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
