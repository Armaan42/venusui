"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import { memories, type Memory, type MemoryId } from "./rewind-room-data"
import { HAND } from "./rewind-room-paper"

const PER_PAGE = 6

type Props = {
  open: boolean
  onClose: () => void
  found: MemoryId[]
  cutouts: Partial<Record<MemoryId, string>>
  photos: Partial<Record<NonNullable<Memory["photo"]>, string>>
  /** Opens a memory from its page. */
  onOpen: (id: MemoryId) => void
  /** Lets every memory be opened, found or not: for when the room can't be drawn. */
  openAll?: boolean
  onForget: () => void
}

/**
 * The memories found so far, stuck into a notebook: two pages of numbered
 * spaces on a card folder. Found notes show their object with a caption, and
 * found photos are taped in. The rest are blurred shapes or blank polaroids.
 * On a phone it shows one page at a time.
 */
export function Notebook({ open, onClose, found, cutouts, photos, onOpen, openAll, onForget }: Props) {
  const ref = React.useRef<HTMLDialogElement>(null)
  const [page, setPage] = React.useState(0)
  React.useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const pages = [memories.slice(0, PER_PAGE), memories.slice(PER_PAGE, PER_PAGE * 2)]
  const button =
    "rounded px-2 py-1 font-mono text-[11px] font-semibold tracking-[0.14em] uppercase focus-visible:ring-2 focus-visible:ring-[#5a3b14] focus-visible:outline-none"

  return (
    <dialog
      ref={ref}
      aria-labelledby="rr-notebook-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="m-auto max-h-[94dvh] w-[min(1040px,calc(100vw-1.5rem))] overflow-y-auto bg-transparent p-0 text-[#3a2a16] backdrop:bg-black/70"
    >
      <div className="rounded-xl bg-[#c9a467] p-2 shadow-[0_30px_80px_rgba(0,0,0,0.7)] sm:p-3 motion-safe:animate-[rr-drop_0.5s_ease-out]">
        <div className="relative grid rounded-lg bg-[#f1e6cb] md:grid-cols-2">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-10 -translate-x-1/2 bg-[linear-gradient(90deg,transparent,rgba(90,60,20,0.25)_48%,rgba(90,60,20,0.35)_50%,rgba(90,60,20,0.25)_52%,transparent)] md:block"
          />
          {pages.map((list, p) => (
            <section key={p} aria-label={`Page ${p + 1}`} className={cn("p-5 sm:p-8", p !== page && "hidden md:block")}>
              <div className="flex items-baseline justify-between gap-4">
                {p === 0 ? (
                  <h2 id="rr-notebook-title" className={cn("text-4xl", HAND)}>
                    Memories
                  </h2>
                ) : (
                  <span aria-hidden />
                )}
                <p className={cn("text-3xl", HAND, p === 0 && "md:hidden")}>
                  {found.length} of {memories.length}
                </p>
              </div>
              <ol className="mt-5 grid grid-cols-2 border-t border-[#cbb78f] sm:grid-cols-3" start={p * PER_PAGE + 1}>
                {list.map((memory, i) => {
                  const n = p * PER_PAGE + i + 1
                  return (
                    <li
                      key={memory.id}
                      className="relative min-h-40 border-r border-b border-[#cbb78f] p-2 nth-[2n]:max-sm:border-r-0 sm:nth-[3n]:border-r-0"
                    >
                      <span aria-hidden className="absolute top-2 left-2 font-mono text-[10px] font-semibold text-[#6b5434]">
                        {String(n).padStart(2, "0")}
                      </span>
                      <Cell
                        memory={memory}
                        n={n}
                        isFound={found.includes(memory.id)}
                        canOpen={openAll || found.includes(memory.id)}
                        cutout={cutouts[memory.id]}
                        photo={memory.photo ? photos[memory.photo] : undefined}
                        onOpen={() => onOpen(memory.id)}
                      />
                    </li>
                  )
                })}
              </ol>
            </section>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-2 text-[#2a1b08]">
          <div className="flex items-center gap-1 md:hidden">
            <button type="button" className={button} disabled={page === 0} onClick={() => setPage(0)}>
              ← Page 1
            </button>
            <button type="button" className={button} disabled={page === 1} onClick={() => setPage(1)}>
              Page 2 →
            </button>
          </div>
          {found.length > 0 ? (
            <button type="button" className={cn(button, "normal-case tracking-normal underline underline-offset-4")} onClick={onForget}>
              Forget them all and start again
            </button>
          ) : (
            <span />
          )}
          <button type="button" className={button} onClick={onClose}>
            Close <span aria-hidden>✕</span>
          </button>
        </div>
      </div>
    </dialog>
  )
}

function Cell({
  memory,
  n,
  isFound,
  canOpen,
  cutout,
  photo,
  onOpen,
}: {
  memory: Memory
  n: number
  isFound: boolean
  canOpen: boolean
  cutout?: string
  photo?: string
  onOpen: () => void
}) {
  const picture =
    memory.kind === "photo" ? (
      <span className={cn("relative block w-20 bg-[#fbfaf6] p-1.5 pb-4 shadow-md", n % 2 ? "-rotate-3" : "rotate-2")}>
        <span aria-hidden className="absolute -top-2 left-1/2 h-3.5 w-10 -translate-x-1/2 rotate-2 bg-[#e1cf9f]/90" />
        {isFound && photo ? (
          <img src={photo} alt="" className="aspect-square w-full object-cover" />
        ) : (
          <span className="block aspect-square w-full bg-[#3b3128]" />
        )}
      </span>
    ) : cutout ? (
      <img src={cutout} alt="" className={cn("max-h-24 w-auto max-w-full", !isFound && "opacity-40 filter-[grayscale(1)_blur(7px)]")} />
    ) : (
      <span aria-hidden className={cn("text-5xl text-[#8a7350]", HAND)}>
        ?
      </span>
    )
  const caption = isFound && <span className={cn("mt-2 block text-center text-xl leading-none", HAND)}>{memory.title}</span>
  if (!canOpen)
    return (
      <div className="grid h-full place-items-center pt-4">
        {picture}
        <span className="sr-only">Memory {n}, not found yet</span>
      </div>
    )
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={isFound ? `Read ${memory.title}` : `Read memory ${n}, ${memory.object.toLowerCase()}`}
      className="grid h-full w-full place-items-center rounded pt-4 hover:bg-[#e7d9b6] focus-visible:ring-2 focus-visible:ring-[#5a3b14] focus-visible:outline-none"
    >
      <span className="flex flex-col items-center">
        {picture}
        {caption}
      </span>
    </button>
  )
}
