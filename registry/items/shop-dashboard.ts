import { defineItem } from "../define.ts"

const parts = ["", "-orders", "-order-panel", "-products", "-customers", "-shell", "-parts", "-site"]

export default defineItem({
  name: "shop-dashboard",
  type: "registry:block",
  title: "Shop Dashboard",
  description:
    "A four-page dashboard for an online shop: Overview, Orders, Products and Customers. Pick any dates and every figure, chart and table is worked out again from the same orders. Filter and search orders, open one, mark it as shipped or download the list.",
  version: "0.1.0",
  releasedAt: "2026-11-30",
  categories: ["templates"],
  dependencies: ["lucide-react"],
  internalDependencies: ["area-chart", "donut-chart", "sparkline", "data-table", "date-range-picker"],
  // The shop's green, the grey for earlier days, and the second line on Customers.
  cssVars: {
    light: { "shop-accent": "oklch(0.5 0.11 160)", "shop-earlier": "oklch(0.6 0.01 260)", "shop-second": "#c2410c" },
    dark: { "shop-accent": "oklch(0.7 0.13 160)", "shop-earlier": "oklch(0.62 0.01 260)", "shop-second": "#e76624" },
  },
  files: [
    ...parts.map((part) => ({
      path: `registry/default/blocks/shop-dashboard/components/shop-dashboard${part}.tsx`,
      type: "registry:component" as const,
    })),
    { path: "registry/default/blocks/shop-dashboard/components/shop-dashboard-data.ts", type: "registry:component" },
    { path: "registry/default/blocks/shop-dashboard/components/shop-dashboard-metrics.ts", type: "registry:component" },
  ],
  pageDocs: {
    props: [
      {
        name: "ShopDashboardProvider",
        type: "component",
        description: "Holds the orders, dates and links the pages share. Put it in the layout around them.",
      },
      {
        name: "href",
        type: '(page: "overview" | "orders" | "products" | "customers", query?: string) => string',
        description: "On the provider: how to link to each page. Defaults to `/`, `/orders`, `/products` and `/customers`.",
      },
    ],
    extends:
      "The pages take no props: `ShopDashboard`, `ShopDashboardOrders`, `ShopDashboardProducts` and `ShopDashboardCustomers`. Render each from its own route.",
    requirements: [
      "`lucide-react` for icons, and five other items from this registry: Area Chart, Donut Chart, Sparkline, Data Table and Date Range Picker. The CLI installs them all.",
      "React 19 and Tailwind CSS v4, with a `cn` helper at `@/lib/utils`.",
      "An internet connection for the sample product photos, which load from a remote image CDN.",
    ],
    customization: [
      "Use your own data by replacing `products`, `customers` and `orders` in `shop-dashboard-data.ts`. Nothing on screen is typed in by hand; the sums are in `shop-dashboard-metrics.ts`.",
      "Saving is yours to add: Mark as shipped changes the order until the page is reloaded. Call your API from `setStatus` in `shop-dashboard-site.tsx`.",
      "The sample data is fixed to 1 September to 29 November 2026. For live data, change `dateOf`, `dayOf` and `DAYS`, and the date presets in `shop-dashboard-shell.tsx`.",
      "Change the colours with `--shop-accent`, `--shop-earlier` and `--shop-second`.",
      "Wrap your routes in one `ShopDashboardProvider` in their layout, so the dates stay put between pages. In Next.js, use `next/link` in place of the `<a>` tags for that.",
      "Oakline, its products, customers and orders are all made up.",
    ],
    accessibility: [
      "Changes are shown with an arrow and said in words (Up or Down), never by colour alone.",
      "Charts can be read with the arrow keys, and each has its data as a table or a full description for screen readers.",
      "An order opens in a modal dialog: focus moves to its title, Escape closes it, and focus goes back to the order you opened.",
      "Filters are toggle buttons that say whether they're on, with the number of orders beside each status.",
      "On phones the menu is a bar at the bottom, and wide tables scroll inside their own box.",
    ],
    troubleshooting: [
      {
        problem: "The dates go back to the last 30 days when I change page.",
        solution:
          "Put `ShopDashboardProvider` in the layout around the pages and use your router's links. A page without one starts its own.",
      },
      {
        problem: "Photos don't show up.",
        solution:
          "They load from `images.unsplash.com`. Check your Content Security Policy (`img-src`), or use your own in `shop-dashboard-data.ts`.",
      },
      {
        problem: "Lint warns about `<img>` elements.",
        solution: "Next.js suggests `next/image`. The template uses `<img>` so it works in any React app; switch if you like.",
      },
    ],
  },
})
