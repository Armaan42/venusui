import { defineItem } from "../define.ts"

export default defineItem({
  name: "pagination",
  type: "registry:ui",
  title: "Pagination",
  description: "Page numbers with gaps, previous and next, a results summary, a page-size picker and a jump to any page.",
  version: "0.1.0",
  releasedAt: "2026-12-10",
  categories: ["navigation"],
  dependencies: ["lucide-react"],
  files: [
    {
      path: "registry/default/ui/pagination.tsx",
      type: "registry:ui",
    },
  ],
  pageDocs: {
    props: [
      {
        name: "total",
        type: "number",
        description: "How many items there are in all.",
      },
      {
        name: "page",
        type: "number",
        description: "The current page, from 1, when controlled.",
      },
      {
        name: "defaultPage",
        type: "number",
        description: "The starting page.",
      },
      {
        name: "onPageChange",
        type: "(page: number) => void",
        description: "Called with the new page.",
      },
      {
        name: "pageSize",
        type: "number",
        description: "Items per page, when controlled.",
      },
      {
        name: "defaultPageSize",
        type: "number",
        description: "Items per page at first. Defaults to 20.",
      },
      {
        name: "onPageSizeChange",
        type: "(pageSize: number) => void",
        description: "Called when the page size changes.",
      },
      {
        name: "pageSizes",
        type: "number[]",
        description: "Choices for items per page. Pass an empty list to hide the picker.",
      },
      {
        name: "siblings",
        type: "number",
        description: "Page numbers either side of the current one. Defaults to 1.",
      },
      {
        name: "itemName",
        type: "string",
        description: "What's being paged, for the summary, e.g. “orders”.",
      },
    ],
    extends: "All `<nav>` props.",
    requirements: ["`lucide-react` for icons. React 19 and Tailwind CSS v4."],
    customization: [
      "“Go to page” appears when there are more than seven pages.",
      "On phones the numbers collapse to “Page X of N” between the arrows.",
    ],
    accessibility: [
      "It's a navigation landmark; the current page is marked with `aria-current`.",
      "Every button is named, e.g. “Page 4” or “Next page”.",
    ],
    troubleshooting: [
      {
        problem: "The page doesn't change when I click.",
        solution: "When you pass `page`, update it in `onPageChange`.",
      },
      {
        problem: "Something looks different from the preview.",
        solution: "Components use your project’s theme tokens, so surrounding colours and radius follow your styles.",
      },
    ],
  },
})
