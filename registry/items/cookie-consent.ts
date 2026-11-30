import { defineItem } from "../define.ts"

export default defineItem({
  name: "cookie-consent",
  type: "registry:ui",
  title: "Cookie Consent",
  description:
    "A cookie banner with equal Accept and Reject buttons, a preferences panel with a switch per category, and a hook to read the answer.",
  version: "0.1.1",
  releasedAt: "2026-11-30",
  categories: ["interactive", "forms"],
  dependencies: ["lucide-react"],
  files: [{ path: "registry/default/ui/cookie-consent.tsx", type: "registry:ui" }],
  pageDocs: {
    props: [
      {
        name: "categories",
        type: "{ id: string; label: string; description: string; required?: boolean }[]",
        description: "The kinds of cookie you use. Defaults to strictly necessary, preferences, analytics and marketing.",
      },
      { name: "storageKey", type: "string", default: '"cookie-consent"', description: "The localStorage key the answer is saved under." },
      { name: "title", type: "string", default: '"We use cookies"', description: "The banner's heading." },
      { name: "description", type: "ReactNode", description: "The banner's text. Say plainly what you use cookies for." },
      { name: "policyHref", type: "string", description: "Link to your cookie or privacy policy." },
      {
        name: "onConsentChange",
        type: "(choices: Record<string, boolean>) => void",
        description: "Called with the choices whenever they're saved.",
      },
      {
        name: "useCookieConsent(storageKey?)",
        type: "hook",
        description: "The saved choices, kept up to date: `undefined` on the server, `null` before anyone chooses.",
      },
      { name: "openCookieSettings(storageKey?)", type: "function", description: "Opens the preferences panel, e.g. from a footer link." },
      { name: "getCookieConsent(storageKey?)", type: "function", description: "Reads the saved choices once, outside React." },
      { name: "resetCookieConsent(storageKey?)", type: "function", description: "Forgets the answer so the banner shows again." },
    ],
    extends: "Only the props above, plus `className` for the banner.",
    requirements: ["`lucide-react` for the close icon. The CLI installs it.", "React 19 and Tailwind CSS v4."],
    customization: [
      "Load analytics only when `useCookieConsent()?.analytics` is true, and remove it if that changes.",
      'Put a "Cookie settings" link in your footer that calls `openCookieSettings()`, so people can change their mind.',
      "List only the categories you really use, with a sentence each on what they do.",
    ],
    accessibility: [
      "The banner is a labelled region at the end of the page. It doesn't steal focus or block the page.",
      "It reserves its own height at the bottom of the page, so it never hides the last links, such as your footer.",
      "The preferences panel is a native modal `dialog` with real switches, each named and described by its category.",
      "With reduced motion the banner appears without sliding.",
    ],
    troubleshooting: [
      {
        problem: "The banner never shows.",
        solution:
          "An answer is already saved for this site. Call `resetCookieConsent()` or clear the `cookie-consent` key in localStorage.",
      },
      {
        problem: "Does this make my site legally compliant?",
        solution:
          "It gives you the pieces: no optional cookies until someone agrees, and equal Accept and Reject buttons. What you need depends on where you and your visitors are, so check the rules that apply to you.",
      },
    ],
  },
})
