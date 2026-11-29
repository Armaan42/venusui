"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

interface VideoTextProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The video seen through the letters. Muted and looping. */
  src: string
  /** The words. Keep them short and bold; the video only shows inside the letters. */
  children: string
  /** Which element the words are. */
  as?: "h1" | "h2" | "h3" | "p"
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

interface Word {
  text: string
  x: number
  y: number
}

/** Where each word sits inside `box`, read from the real text so the canvas matches it exactly. */
function layoutWords(heading: HTMLElement, box: DOMRect): Word[] {
  const words: Word[] = []
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? ""
    for (const match of text.matchAll(/\S+/g)) {
      range.setStart(node, match.index)
      range.setEnd(node, match.index + match[0].length)
      const rect = range.getBoundingClientRect()
      words.push({ text: match[0], x: rect.left - box.left, y: rect.top - box.top })
    }
  }
  return words
}

/**
 * Big words with video playing inside the letters. The words stay real text
 * (selectable, searchable and read by screen readers); a canvas over them
 * draws each video frame cut to the exact shape of the letters, so it works
 * on any background. Until the video is ready, the words show as normal text.
 */
function VideoText({ src, children, as: Tag = "h2", className, ...props }: VideoTextProps) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const headingRef = React.useRef<HTMLElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const [ready, setReady] = React.useState(false)
  const reduce = useReducedMotion()

  React.useEffect(() => {
    const root = rootRef.current
    const heading = headingRef.current
    const canvas = canvasRef.current
    const video = videoRef.current
    const ctx = canvas?.getContext("2d")
    if (!root || !heading || !canvas || !video || !ctx) return

    let words: Word[] = []
    let font = ""
    let letterSpacing = "0px"
    let ascent = 0
    let width = 0
    let height = 0
    let frame = 0

    const measure = () => {
      const box = root.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      width = box.width
      height = box.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const style = getComputedStyle(heading)
      font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing
      ctx.font = font
      // A word's box starts at the top of the font's ascent, so the baseline is that far down.
      ascent = ctx.measureText("M").fontBoundingBoxAscent
      words = layoutWords(heading, box)
    }

    const draw = () => {
      if (video.readyState < 2 || !width) return false
      ctx.globalCompositeOperation = "source-over"
      ctx.clearRect(0, 0, width, height)
      // Cover the box with the frame, like object-fit: cover.
      const scale = Math.max(width / video.videoWidth, height / video.videoHeight)
      const w = video.videoWidth * scale
      const h = video.videoHeight * scale
      ctx.drawImage(video, (width - w) / 2, (height - h) / 2, w, h)
      // Keep only the parts of the frame inside the letters.
      ctx.globalCompositeOperation = "destination-in"
      ctx.font = font
      if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = letterSpacing
      ctx.textBaseline = "alphabetic"
      ctx.fillStyle = "#000"
      for (const word of words) ctx.fillText(word.text, word.x, word.y + ascent)
      return true
    }

    const loop = () => {
      if (draw()) setReady(true)
      frame = requestAnimationFrame(loop)
    }

    const observer = new ResizeObserver(() => {
      measure()
      draw()
    })
    observer.observe(root)
    // Fonts can load after the first measure; measure again when they do.
    document.fonts?.ready.then(() => {
      measure()
      draw()
    })

    if (reduce) {
      // One still frame, no movement.
      video.pause()
      const still = () => {
        measure()
        if (draw()) setReady(true)
      }
      video.addEventListener("loadeddata", still)
      if (video.readyState >= 2) still()
      return () => {
        observer.disconnect()
        video.removeEventListener("loadeddata", still)
      }
    }

    video.play().catch(() => {})
    measure()
    frame = requestAnimationFrame(loop)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [reduce, children])

  return (
    <div ref={rootRef} data-slot="video-text" className={cn("relative", className)} {...props}>
      {/* The source video is never shown; the canvas reads its frames. */}
      <video
        ref={videoRef}
        src={src}
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        className="hidden"
      />
      <Tag
        ref={headingRef as React.Ref<HTMLHeadingElement & HTMLParagraphElement>}
        className={cn("m-0 transition-colors duration-500", ready && "text-transparent")}
      >
        {children}
      </Tag>
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
    </div>
  )
}

export { VideoText }
