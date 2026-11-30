"use client"

import * as React from "react"
import { Pause, Play } from "lucide-react"

import { cn } from "@/lib/utils"

interface AudioWaveformProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "onPlay" | "onPause" | "onEnded"> {
  src: string
  title: string
  /** A second line under the title, e.g. the artist or the date. */
  subtitle?: string
  /**
   * Loudness values from 0 to 1 to draw, oldest first. Without them the
   * player reads the file and works them out, which needs the file on your
   * own site or served with CORS headers.
   */
  peaks?: number[]
  /** Playback speeds to cycle through. Pass an empty array to hide the button. */
  rates?: number[]
  /** Height of the waveform in pixels. */
  height?: number
  onPlay?: () => void
  onPause?: () => void
  onEnded?: () => void
}

const BAR = 3
const GAP = 2
const DETAIL = 480
const PLAY_EVENT = "audio-waveform-play"

const peakCache = new Map<string, Promise<number[]>>()

/** Reads an audio file and returns DETAIL loudness values between 0 and 1. */
function loadPeaks(src: string) {
  let pending = peakCache.get(src)
  if (!pending) {
    pending = fetch(src)
      .then((response) => {
        if (!response.ok) throw new Error(`Couldn't load ${src}`)
        return response.arrayBuffer()
      })
      .then((data) => new OfflineAudioContext(1, 1, 44_100).decodeAudioData(data))
      .then((buffer) => {
        const channel = buffer.getChannelData(0)
        const size = Math.max(1, Math.floor(channel.length / DETAIL))
        const peaks: number[] = []
        for (let i = 0; i < DETAIL; i++) {
          let max = 0
          for (let j = i * size, end = Math.min(channel.length, j + size); j < end; j++) {
            const v = Math.abs(channel[j])
            if (v > max) max = v
          }
          peaks.push(max)
        }
        const top = Math.max(...peaks) || 1
        return peaks.map((p) => p / top)
      })
    pending.catch(() => peakCache.delete(src))
    peakCache.set(src, pending)
  }
  return pending
}

/** Resamples peaks to `count` bars, keeping the loudest value in each group. */
function toBars(peaks: number[], count: number) {
  if (count <= 0 || peaks.length === 0) return []
  return Array.from({ length: count }, (_, i) => {
    const start = Math.floor((i / count) * peaks.length)
    const end = Math.max(start + 1, Math.floor(((i + 1) / count) * peaks.length))
    let max = 0
    for (let j = start; j < end; j++) max = Math.max(max, peaks[j])
    return max
  })
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00"
  const s = Math.floor(seconds)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const rest = String(s % 60).padStart(2, "0")
  return h ? `${h}:${String(m).padStart(2, "0")}:${rest}` : `${m}:${rest}`
}

function spokenTime(seconds: number) {
  const s = Math.floor(Number.isFinite(seconds) ? seconds : 0)
  const m = Math.floor(s / 60)
  const parts = [m && `${m} minute${m === 1 ? "" : "s"}`, `${s % 60} second${s % 60 === 1 ? "" : "s"}`].filter(Boolean)
  return parts.join(" ")
}

/**
 * An audio player whose waveform is the seek bar: click or drag anywhere on it
 * to jump, or focus it and use the arrow keys. It reads the file to draw the
 * waveform, offers playback speeds and pauses any other player on the page
 * when it starts.
 */
function AudioWaveform({
  src,
  title,
  subtitle,
  peaks: givenPeaks,
  rates = [1, 1.5, 2],
  height = 44,
  onPlay,
  onPause,
  onEnded,
  className,
  ...props
}: AudioWaveformProps) {
  const audioRef = React.useRef<HTMLAudioElement>(null)
  const waveRef = React.useRef<HTMLDivElement>(null)
  const playedRef = React.useRef<HTMLDivElement>(null)
  const dragging = React.useRef(false)
  const [loaded, setLoaded] = React.useState<{ src: string; peaks: number[] | null } | null>(null)
  const [width, setWidth] = React.useState(0)
  const [playing, setPlaying] = React.useState(false)
  const [duration, setDuration] = React.useState(0)
  const [second, setSecond] = React.useState(0)
  const [rate, setRate] = React.useState(rates[0] ?? 1)
  const [hover, setHover] = React.useState<number | null>(null)

  // Work out the waveform from the file unless peaks were given.
  React.useEffect(() => {
    if (givenPeaks) return
    let cancelled = false
    loadPeaks(src).then(
      (peaks) => !cancelled && setLoaded({ src, peaks }),
      () => !cancelled && setLoaded({ src, peaks: null }),
    )
    return () => {
      cancelled = true
    }
  }, [src, givenPeaks])

  React.useEffect(() => {
    const el = waveRef.current
    if (!el) return
    const observer = new ResizeObserver(() => setWidth(el.offsetWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Keep the duration in step with the file, including when it loaded before hydration.
  React.useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const sync = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0)
    const frame = requestAnimationFrame(sync)
    audio.addEventListener("loadedmetadata", sync)
    audio.addEventListener("durationchange", sync)
    return () => {
      cancelAnimationFrame(frame)
      audio.removeEventListener("loadedmetadata", sync)
      audio.removeEventListener("durationchange", sync)
    }
  }, [src])

  // While playing, move the played part every frame without re-rendering the bars.
  React.useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    let frame = 0
    const paint = () => {
      const share = audio.duration ? audio.currentTime / audio.duration : 0
      playedRef.current?.style.setProperty("--played", `${share * 100}%`)
      setSecond(Math.floor(audio.currentTime))
      if (!audio.paused) frame = requestAnimationFrame(paint)
    }
    frame = requestAnimationFrame(paint)
    const onSeeked = () => paint()
    audio.addEventListener("seeked", onSeeked)
    audio.addEventListener("timeupdate", onSeeked)
    return () => {
      cancelAnimationFrame(frame)
      audio.removeEventListener("seeked", onSeeked)
      audio.removeEventListener("timeupdate", onSeeked)
    }
  }, [playing])

  // Only one player plays at a time.
  React.useEffect(() => {
    const onOther = (event: Event) => {
      if ((event as CustomEvent).detail !== audioRef.current) audioRef.current?.pause()
    }
    window.addEventListener(PLAY_EVENT, onOther)
    return () => window.removeEventListener(PLAY_EVENT, onOther)
  }, [])

  const peaks = givenPeaks ?? (loaded?.src === src ? loaded.peaks : undefined)
  const count = Math.max(0, Math.floor((width + GAP) / (BAR + GAP)))
  const bars = peaks ? toBars(peaks, count) : Array.from({ length: count }, () => 0.18)
  const ready = peaks !== undefined

  const toggle = () => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: audio }))
      // Rejects when the file can't play or a pause interrupts it. The button follows the play and pause events either way.
      audio.play().catch(() => {})
    } else {
      audio.pause()
    }
  }

  const seekTo = (time: number) => {
    const audio = audioRef.current
    if (!audio || !duration) return
    audio.currentTime = Math.max(0, Math.min(duration, time))
    setSecond(Math.floor(audio.currentTime))
    playedRef.current?.style.setProperty("--played", `${(audio.currentTime / duration) * 100}%`)
  }

  const shareAt = (clientX: number) => {
    const rect = waveRef.current?.getBoundingClientRect()
    if (!rect || !rect.width) return 0
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const audio = audioRef.current
    if (!audio || !duration) return
    const now = audio.currentTime
    const moves: Record<string, number> = {
      ArrowRight: now + 5,
      ArrowUp: now + 5,
      ArrowLeft: now - 5,
      ArrowDown: now - 5,
      PageUp: now + duration / 10,
      PageDown: now - duration / 10,
      Home: 0,
      End: duration,
    }
    if (event.key in moves) {
      event.preventDefault()
      seekTo(moves[event.key])
    } else if (event.key === " " || event.key === "k") {
      event.preventDefault()
      toggle()
    }
  }

  const cycleRate = () => {
    const next = rates[(rates.indexOf(rate) + 1) % rates.length] ?? 1
    setRate(next)
    if (audioRef.current) audioRef.current.playbackRate = next
  }

  const bar = (value: number, i: number) => {
    const h = Math.max(3, Math.round(value * height))
    return <span key={i} className="w-[3px] shrink-0 rounded-full bg-current" style={{ height: h }} />
  }

  return (
    <div
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border bg-card p-3 text-start text-card-foreground sm:gap-4 sm:p-4",
        className,
      )}
      {...props}
    >
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => {
          setPlaying(true)
          onPlay?.()
        }}
        onPause={() => {
          setPlaying(false)
          onPause?.()
        }}
        onEnded={() => onEnded?.()}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? `Pause ${title}` : `Play ${title}`}
        className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground outline-none transition-transform hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95"
      >
        {playing ? <Pause className="size-4 fill-current" /> : <Play className="ml-0.5 size-4 fill-current" />}
      </button>
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex items-baseline justify-between gap-3">
          <p className="min-w-0 truncate text-sm">
            <span className="font-medium">{title}</span>
            {subtitle && <span className="text-muted-foreground"> · {subtitle}</span>}
          </p>
          <p className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {formatTime(second)} / {formatTime(duration)}
          </p>
        </div>
        <div
          ref={waveRef}
          role="slider"
          tabIndex={0}
          aria-label={`Seek ${title}`}
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={second}
          aria-valuetext={`${spokenTime(second)} of ${spokenTime(duration)}`}
          onKeyDown={onKeyDown}
          onPointerDown={(event) => {
            if (event.button !== 0) return
            dragging.current = true
            event.currentTarget.setPointerCapture(event.pointerId)
            seekTo(shareAt(event.clientX) * duration)
          }}
          onPointerMove={(event) => {
            const share = shareAt(event.clientX)
            if (event.pointerType === "mouse") setHover(share)
            if (dragging.current) seekTo(share * duration)
          }}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          onPointerLeave={() => setHover(null)}
          className="relative cursor-pointer touch-none rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          style={{ height }}
        >
          <div
            aria-hidden="true"
            className={cn(
              "absolute inset-0 flex items-center gap-[2px] overflow-hidden text-muted-foreground/35",
              !ready && "animate-pulse",
            )}
          >
            {bars.map(bar)}
          </div>
          <div
            ref={playedRef}
            aria-hidden="true"
            className="absolute inset-0 flex items-center gap-[2px] overflow-hidden text-foreground [clip-path:inset(0_calc(100%-var(--played,0%))_0_0)]"
          >
            {bars.map(bar)}
          </div>
          {hover !== null && duration > 0 && (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 w-px bg-foreground/40"
                style={{ left: `${hover * 100}%` }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-full mb-1.5 -translate-x-1/2 rounded bg-foreground px-1.5 py-0.5 text-[11px] font-medium text-background tabular-nums"
                style={{ left: `${Math.min(94, Math.max(6, hover * 100))}%` }}
              >
                {formatTime(hover * duration)}
              </span>
            </>
          )}
        </div>
      </div>
      {rates.length > 1 && (
        <button
          type="button"
          onClick={cycleRate}
          aria-label={`Playback speed ${rate}× for ${title}`}
          className="h-8 w-12 shrink-0 rounded-md border text-xs font-medium tabular-nums outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {rate}×
        </button>
      )}
    </div>
  )
}

export { AudioWaveform }
export type { AudioWaveformProps }
