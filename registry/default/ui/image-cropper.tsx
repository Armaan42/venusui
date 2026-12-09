"use client"

import * as React from "react"
import { Crop, ZoomIn, ZoomOut } from "lucide-react"

import { cn } from "@/lib/utils"

interface CropArea {
  /** In pixels of the original image. */
  x: number
  y: number
  width: number
  height: number
}

interface CropAspect {
  label: string
  /** Width divided by height, e.g. 4 / 5. */
  value: number
}

interface ImageCropperProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "onChange"> {
  src: string
  alt: string
  /** Shapes to choose from. The first is selected to start with. */
  aspects?: CropAspect[]
  /** The most you can zoom in, as a multiple of the starting size. */
  maxZoom?: number
  /** Longest side of the exported image, in pixels. */
  maxOutputSize?: number
  /** Called with the cropped image and the area it came from when Crop is pressed. */
  onCrop?: (image: Blob, area: CropArea) => void
  /** Called whenever the crop area changes. */
  onAreaChange?: (area: CropArea) => void
}

const DEFAULT_ASPECTS: CropAspect[] = [
  { label: "Square", value: 1 },
  { label: "4:5", value: 4 / 5 },
  { label: "16:9", value: 16 / 9 },
]

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/**
 * Crop a photo to a fixed shape: drag the photo under the frame, zoom with the
 * slider, scroll wheel or keyboard, pick a shape, then export the crop.
 */
function ImageCropper({
  src,
  alt,
  aspects = DEFAULT_ASPECTS,
  maxZoom = 4,
  maxOutputSize = 2048,
  onCrop,
  onAreaChange,
  className,
  ...props
}: ImageCropperProps) {
  const stage = React.useRef<HTMLDivElement>(null)
  const image = React.useRef<HTMLImageElement>(null)
  const [size, setSize] = React.useState({ w: 0, h: 0 })
  const [natural, setNatural] = React.useState({ w: 0, h: 0 })
  const [aspect, setAspect] = React.useState(0)
  const [zoom, setZoom] = React.useState(1)
  const [pan, setPan] = React.useState({ x: 0, y: 0 })
  const [dragging, setDragging] = React.useState(false)
  const [status, setStatus] = React.useState("")
  const drag = React.useRef<{ x: number; y: number; pan: { x: number; y: number } } | null>(null)
  const zoomId = React.useId()

  React.useEffect(() => {
    const el = stage.current
    if (!el) return
    const observer = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // The page shouldn't scroll while the wheel zooms the photo, so this listener can't be passive.
  React.useEffect(() => {
    const el = stage.current
    if (!el) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      setZoom((z) => clamp(z * Math.exp(-event.deltaY * 0.0015), 1, maxZoom))
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
  }, [maxZoom])

  const ratio = aspects[aspect]?.value ?? 1
  const margin = 24
  const winW = Math.max(0, Math.min(size.w - margin * 2, (size.h - margin * 2) * ratio))
  const winH = winW / ratio
  const ready = natural.w > 0 && winW > 0
  const base = ready ? Math.max(winW / natural.w, winH / natural.h) : 1
  const scale = base * zoom
  const imgW = natural.w * scale
  const imgH = natural.h * scale
  // The photo always covers the frame: clamp the pan to the room it has.
  const limitX = Math.max(0, (imgW - winW) / 2)
  const limitY = Math.max(0, (imgH - winH) / 2)
  const panX = clamp(pan.x, -limitX, limitX)
  const panY = clamp(pan.y, -limitY, limitY)

  const area: CropArea = ready
    ? {
        x: Math.round((imgW / 2 - panX - winW / 2) / scale),
        y: Math.round((imgH / 2 - panY - winH / 2) / scale),
        width: Math.round(winW / scale),
        height: Math.round(winH / scale),
      }
    : { x: 0, y: 0, width: 0, height: 0 }

  const areaKey = `${area.x},${area.y},${area.width},${area.height}`
  const onAreaChangeRef = React.useRef(onAreaChange)
  React.useEffect(() => {
    onAreaChangeRef.current = onAreaChange
  })
  React.useEffect(() => {
    if (!ready) return
    const [x, y, width, height] = areaKey.split(",").map(Number)
    onAreaChangeRef.current?.({ x, y, width, height })
  }, [areaKey, ready])

  const measure = (img: HTMLImageElement) =>
    setNatural((prev) =>
      prev.w === img.naturalWidth && prev.h === img.naturalHeight ? prev : { w: img.naturalWidth, h: img.naturalHeight },
    )

  const move = (dx: number, dy: number) => setPan({ x: clamp(panX + dx, -limitX, limitX), y: clamp(panY + dy, -limitY, limitY) })

  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = event.shiftKey ? 1 : 10
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    if (event.key in moves) {
      event.preventDefault()
      move(...moves[event.key])
    } else if (event.key === "+" || event.key === "=") {
      event.preventDefault()
      setZoom((z) => clamp(z * 1.1, 1, maxZoom))
    } else if (event.key === "-" || event.key === "_") {
      event.preventDefault()
      setZoom((z) => clamp(z / 1.1, 1, maxZoom))
    }
  }

  const crop = () => {
    const img = image.current
    if (!img || !ready) return
    const fit = Math.min(1, maxOutputSize / Math.max(area.width, area.height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(area.width * fit)
    canvas.height = Math.round(area.height * fit)
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height)
    try {
      canvas.toBlob(
        (blob) => {
          if (!blob) return setStatus("Couldn't export the crop.")
          onCrop?.(blob, area)
          setStatus(`Cropped to ${canvas.width.toLocaleString("en-US")} × ${canvas.height.toLocaleString("en-US")} pixels.`)
        },
        "image/jpeg",
        0.92,
      )
    } catch {
      // The image's server doesn't allow reading its pixels (no CORS headers).
      setStatus("This image's server doesn't allow exporting it from the browser.")
    }
  }

  return (
    <div data-slot="image-cropper" className={cn("flex w-full max-w-xl flex-col gap-3", className)} {...props}>
      <div
        ref={stage}
        role="group"
        tabIndex={0}
        aria-label={`Crop ${alt}. Drag or use the arrow keys to move the photo, and plus or minus to zoom.`}
        aria-describedby={`${zoomId}-size`}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          if (event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = { x: event.clientX, y: event.clientY, pan: { x: panX, y: panY } }
          setDragging(true)
        }}
        onPointerMove={(event) => {
          const start = drag.current
          if (!start) return
          setPan({
            x: clamp(start.pan.x + event.clientX - start.x, -limitX, limitX),
            y: clamp(start.pan.y + event.clientY - start.y, -limitY, limitY),
          })
        }}
        onPointerUp={() => {
          drag.current = null
          setDragging(false)
        }}
        onPointerCancel={() => {
          drag.current = null
          setDragging(false)
        }}
        className={cn(
          "relative aspect-[4/3] w-full touch-none overflow-hidden rounded-lg bg-neutral-900 outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50",
          dragging ? "cursor-grabbing" : "cursor-grab",
        )}
      >
        <img
          ref={(img) => {
            image.current = img
            // A cached image can finish loading before React attaches onLoad.
            if (img?.complete && img.naturalWidth) measure(img)
          }}
          src={src}
          alt=""
          crossOrigin="anonymous"
          draggable={false}
          onLoad={(event) => measure(event.currentTarget)}
          className={cn("absolute top-0 left-0 max-w-none origin-top-left", !ready && "opacity-0")}
          style={{
            width: imgW || undefined,
            height: imgH || undefined,
            transform: `translate(${size.w / 2 + panX - imgW / 2}px, ${size.h / 2 + panY - imgH / 2}px)`,
          }}
        />
        {ready && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-[2px] shadow-[0_0_0_9999px_rgb(0_0_0/0.55)] outline outline-white/85"
            style={{ left: (size.w - winW) / 2, top: (size.h - winH) / 2, width: winW, height: winH }}
          >
            <div
              className={cn(
                "absolute inset-0 transition-opacity duration-200 motion-reduce:transition-none",
                dragging ? "opacity-100" : "opacity-0",
              )}
            >
              <span className="absolute inset-y-0 left-1/3 w-px bg-white/45" />
              <span className="absolute inset-y-0 left-2/3 w-px bg-white/45" />
              <span className="absolute inset-x-0 top-1/3 h-px bg-white/45" />
              <span className="absolute inset-x-0 top-2/3 h-px bg-white/45" />
            </div>
          </div>
        )}
        {!ready && <div aria-hidden="true" className="absolute inset-0 animate-pulse bg-neutral-800 motion-reduce:animate-none" />}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {aspects.length > 1 && (
          <div role="group" aria-label="Shape" className="flex rounded-md border bg-background p-0.5">
            {aspects.map((a, i) => (
              <button
                key={a.label}
                type="button"
                aria-pressed={aspect === i}
                onClick={() => setAspect(i)}
                className="h-8 rounded-[5px] px-3 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-muted aria-pressed:text-foreground"
              >
                {a.label}
              </button>
            ))}
          </div>
        )}
        <div className="flex min-w-40 flex-1 items-center gap-2">
          <label htmlFor={zoomId} className="sr-only">
            Zoom
          </label>
          <ZoomOut aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <input
            id={zoomId}
            type="range"
            min={1}
            max={maxZoom}
            step={0.01}
            value={zoom}
            aria-valuetext={`${Math.round(zoom * 100)}%`}
            onChange={(event) => setZoom(Number(event.target.value))}
            className="h-1.5 w-full cursor-pointer accent-foreground"
          />
          <ZoomIn aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </div>
        <button
          type="button"
          onClick={crop}
          disabled={!ready}
          className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
        >
          <Crop aria-hidden="true" className="size-4" />
          Crop
        </button>
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
        <span id={`${zoomId}-size`} className="tabular-nums">
          {ready ? `${area.width.toLocaleString("en-US")} × ${area.height.toLocaleString("en-US")} px` : "Loading photo…"}
        </span>
        <span role="status">{status}</span>
      </div>
    </div>
  )
}

export { ImageCropper }
export type { ImageCropperProps, CropArea, CropAspect }
