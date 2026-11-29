import { CustomCursor } from "@/registry/default/ui/custom-cursor"

const works = [
  { id: "1586023492125-27b2c045efd7", title: "Ochre chair", alt: "A yellow armchair beside a floor lamp" },
  { id: "1618221195710-dd6b41faaea6", title: "Harbour sofa", alt: "A grey sofa in a bright living room" },
  { id: "1524758631624-e2822e304c36", title: "Studio lounge", alt: "A bright lounge with soft chairs" },
]

export default function CustomCursorDemo() {
  return (
    <CustomCursor className="w-full max-w-3xl rounded-3xl border bg-background p-6 sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <p className="font-medium">Move your mouse around</p>
        <a href="#" className="text-sm underline underline-offset-4">
          All work
        </a>
      </div>
      <ul className="mt-6 grid list-none gap-4 p-0 sm:grid-cols-3">
        {works.map((work) => (
          <li key={work.id}>
            <a href="#" data-cursor="View" className="block rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              <img
                src={`https://images.unsplash.com/photo-${work.id}?w=500&h=600&fit=crop&auto=format&q=80`}
                alt={work.alt}
                className="aspect-[5/6] w-full rounded-2xl object-cover"
              />
              <span className="mt-2 block text-sm font-medium">{work.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </CustomCursor>
  )
}
