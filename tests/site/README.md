# Site tests

Browser checks run against a production build. Start one first:

```sh
NEXT_PUBLIC_SITE_URL=https://venusui.com npm run build
npx next start -p 3211
```

Then, with `BASE_URL=http://localhost:3211`:

| File | What it checks |
|---|---|
| `foundation-check.mjs` | Header, phone menu, footer links, homepage hero and theme switching, in light and dark at three widths. |
| `discovery-check.mjs` | Search, filters, category chips and empty states on the Components, Blocks and Templates listings. |
| `qa-sweep.mjs` | Every page in the sitemap and every preview: status, console errors, overflow, duplicate ids, broken images, unnamed controls and internal links, then each theme at three widths. `ONLY=/a,/b` limits it to some pages, `SKIP_A=1` and `SKIP_B=1` skip a pass. |
| `batch6-check.mjs` | Command Menu, Context Menu, Tree View, Color Picker, Resizable Panels, Mention Input, Time Picker and Notification Inbox: every page in both themes and two widths with axe, then their keyboard and pointer behaviour. `PAGES=0` skips the page sweep, `ONLY=name,name` limits it. |

Each prints `N/M passed` and exits with 1 if anything failed. Screenshots go to `tests/site/shots/`, which git ignores.

On the dev server, set `DEV=1` for `batch6-check.mjs`: Next.js logs a notice on every preview page in development that the production build doesn't.

The first three were kept outside the repo until December 2026 and were lost when that folder was cleared. They were rebuilt from the history of every change made to them and give the same results as before on the same code.
