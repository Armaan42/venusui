import { defineItem } from "../define.ts"

export default defineItem({
  "name": "currency-input",
  "type": "registry:ui",
  "title": "Currency Input",
  "description": "A money field that formats as you leave it, understands separators and shorthand like “2.5k”, and can offer a currency menu.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "inputs",
    "forms"
  ],
  "files": [
    {
      "path": "registry/default/ui/currency-input.tsx",
      "type": "registry:ui"
    }
  ],
  "pageDocs": {
    "props": [
      {
        "name": "label",
        "type": "string",
        "description": "Visible label above the field."
      },
      {
        "name": "value",
        "type": "number | null",
        "description": "The amount, or null when empty, when controlled."
      },
      {
        "name": "defaultValue",
        "type": "number | null",
        "description": "Starting amount when uncontrolled."
      },
      {
        "name": "onValueChange",
        "type": "(value: number | null) => void",
        "description": "Called with the new amount once it's entered."
      },
      {
        "name": "currency",
        "type": "string",
        "description": "ISO 4217 code, e.g. \"GBP\" or \"JPY\". Sets the symbol and decimal places. Defaults to \"GBP\"."
      },
      {
        "name": "currencies",
        "type": "string[]",
        "description": "Offer these currencies in a menu beside the amount."
      },
      {
        "name": "onCurrencyChange",
        "type": "(currency: string) => void",
        "description": "Called when another currency is picked."
      },
      {
        "name": "locale",
        "type": "string",
        "description": "Decides separators and where the symbol goes. Defaults to \"en-GB\"."
      },
      {
        "name": "min",
        "type": "number",
        "description": "Smallest allowed amount."
      },
      {
        "name": "max",
        "type": "number",
        "description": "Largest allowed amount."
      },
      {
        "name": "step",
        "type": "number",
        "description": "Amount the arrow keys add or take away. Shift moves ten times as far. Defaults to 1."
      }
    ],
    "extends": "All `<input>` props except `value`, `defaultValue`, `onChange`, `type`, `min`, `max` and `step`.",
    "requirements": [
      "React 19 and Tailwind CSS v4."
    ],
    "customization": [
      "`parseAmount` is exported, so you can read pasted amounts the same way elsewhere.",
      "Amounts are rounded to the currency's decimal places, so yen never shows pence."
    ],
    "accessibility": [
      "A labelled text field with a decimal keypad on phones; Up and Down change the amount.",
      "Errors appear when you leave the field, are linked to it, and Escape puts back the last good amount."
    ],
    "troubleshooting": [
      {
        "problem": "“1.250” is read as one and a quarter.",
        "solution": "Separators follow `locale`. Set it to the visitor's locale, e.g. \"de-DE\", where a dot groups thousands."
      },
      {
        "problem": "Something looks different from the preview.",
        "solution": "Components use your project’s theme tokens, so surrounding colours and radius follow your styles."
      }
    ]
  }
})
