import { defineItem } from "../define.ts"

export default defineItem({
  "name": "signup-01",
  "type": "registry:block",
  "title": "Sign-up Form",
  "description": "A centred sign-up card with a password strength meter and terms you must accept, which you connect to your auth provider.",
  "version": "0.1.0",
  "releasedAt": "2026-12-10",
  "categories": [
    "auth"
  ],
  "registryDependencies": [
    "button"
  ],
  "internalDependencies": [
    "password-input"
  ],
  "files": [
    {
      "path": "registry/default/blocks/signup-01/components/signup-01.tsx",
      "type": "registry:component"
    }
  ],
  "pageDocs": {
    "props": [
      {
        "name": "onSubmit",
        "type": "(details: { name: string; email: string; password: string }) => Promise<void> | void",
        "description": "Creates the account. Throw an Error with a message to show it. Without it, submitting says the form isn’t connected."
      }
    ],
    "extends": "Only the prop above.",
    "requirements": [
      "shadcn `button` and VenusUI `password-input`. The CLI installs both."
    ],
    "customization": [
      "Create the account in `onSubmit` with Supabase, Auth.js or your own API, then redirect.",
      "Never log or store passwords yourself; let your auth provider handle them."
    ],
    "accessibility": [
      "Labelled fields with the right `autocomplete` values, and the terms error is linked to its checkbox.",
      "Errors from `onSubmit` are announced."
    ],
    "troubleshooting": [
      {
        "problem": "Submitting says the form isn’t connected.",
        "solution": "Pass an `onSubmit` handler. The block never pretends to create an account."
      },
      {
        "problem": "Something looks different from the preview.",
        "solution": "Blocks use your project’s theme and your own shadcn components, so they follow your styles."
      }
    ]
  }
})
