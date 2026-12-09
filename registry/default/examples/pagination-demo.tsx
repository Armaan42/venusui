import { Pagination } from "@/registry/default/ui/pagination"

export default function PaginationDemo() {
  return (
    <div className="w-full max-w-3xl">
      <Pagination total={1284} defaultPage={4} />
    </div>
  )
}
