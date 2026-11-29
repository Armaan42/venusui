"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface StackingCard {
  id: string
  content: React.ReactNode
  /** Classes for this card, e.g. its background colour. */
  className?: string
}

interface StackingCardsProps extends Omit<React.ComponentProps<"ol">, "children"> {
  cards: StackingCard[]
  /** Where the first card sticks, in pixels from the top of the screen. */
  top?: number
  /** How much lower each next card sticks, in pixels, so the edges of the ones below show. */
  offset?: number
  /** How much a card shrinks for each card stacked on top of it. */
  shrink?: number
}

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)")
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

function useReducedMotion() {
  return React.useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  )
}

/**
 * Cards that stack up as you scroll. Each card sticks near the top of the
 * screen, a little lower than the one before; the next card slides over it,
 * and the ones underneath shrink and dim slightly, like a pile of cards.
 */
function StackingCards({ cards, top = 96, offset = 20, shrink = 0.05, className, ...props }: StackingCardsProps) {
  const itemRefs = React.useRef<(HTMLLIElement | null)[]>([])
  const reduce = useReducedMotion()

  React.useEffect(() => {
    if (reduce) {
      itemRefs.current.forEach((li) => {
        const card = li?.firstElementChild as HTMLElement | null
        if (card) card.style.transform = card.style.filter = ""
      })
      return
    }
    let frame = 0
    const update = () => {
      frame = 0
      const items = itemRefs.current
      // How far each card has slid over the one before it, from 0 to 1.
      const covered = items.map((li, i) => {
        if (!li || i === 0) return 0
        const prev = items[i - 1]
        if (!prev) return 0
        const height = prev.offsetHeight
        const stuckAt = top + i * offset
        return Math.min(1, Math.max(0, (stuckAt + height - li.getBoundingClientRect().top) / height))
      })
      items.forEach((li, i) => {
        const card = li?.firstElementChild as HTMLElement | null
        if (!card) return
        const above = covered.slice(i + 1).reduce((sum, c) => sum + c, 0)
        card.style.transform = `scale(${(1 - above * shrink).toFixed(4)})`
        card.style.filter = above > 0 ? `brightness(${(1 - Math.min(above, 3) * 0.06).toFixed(3)})` : ""
      })
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    update()
    return () => {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      cancelAnimationFrame(frame)
    }
  }, [cards.length, top, offset, shrink, reduce])

  return (
    <ol data-slot="stacking-cards" className={cn("m-0 list-none p-0", className)} {...props}>
      {cards.map((card, i) => (
        <li
          key={card.id}
          ref={(el) => {
            itemRefs.current[i] = el
          }}
          className="sticky mb-[12vh] last:mb-0"
          style={{ top: top + i * offset }}
        >
          <div
            className={cn(
              "origin-top overflow-hidden rounded-3xl border bg-card text-card-foreground shadow-[0_-8px_30px_-12px_rgb(0_0_0/0.25)] will-change-transform",
              card.className,
            )}
          >
            {card.content}
          </div>
        </li>
      ))}
    </ol>
  )
}

export { StackingCards }
