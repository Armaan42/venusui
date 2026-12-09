"use client"

import * as React from "react"
import { Mic, Pause, Play, Square, Trash2 } from "lucide-react"

import { cn } from "@/lib/utils"

interface VoiceRecorderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Recording stops by itself after this many seconds. */
  maxDuration?: number
  /** Called when a recording finishes, with the audio and its length in seconds. */
  onRecordingComplete?: (audio: Blob, seconds: number) => void
  /** Called when the recording is deleted. */
  onDelete?: () => void
}

type Phase = "idle" | "requesting" | "recording" | "recorded" | "error"

const BARS = 40
const MIME_TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"]

const clock = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

/** Squeeze a list of levels into `count` bars, keeping each slice's loudest moment. */
function toBars(levels: number[], count: number) {
  if (levels.length === 0) return Array(count).fill(0.04)
  return Array.from({ length: count }, (_, i) => {
    const from = Math.floor((i / count) * levels.length)
    const to = Math.max(from + 1, Math.floor(((i + 1) / count) * levels.length))
    return Math.max(0.04, ...levels.slice(from, to))
  })
}

/**
 * Record a voice note from the microphone, with a live level meter and timer,
 * then play it back or delete it. If microphone access is blocked it says how
 * to allow it.
 */
function VoiceRecorder({ maxDuration = 120, onRecordingComplete, onDelete, className, ...props }: VoiceRecorderProps) {
  const [phase, setPhase] = React.useState<Phase>("idle")
  const [error, setError] = React.useState("")
  const [elapsed, setElapsed] = React.useState(0)
  const [live, setLive] = React.useState<number[]>([])
  const [recording, setRecording] = React.useState<{ url: string; seconds: number; bars: number[] } | null>(null)
  const [playing, setPlaying] = React.useState(false)
  const [position, setPosition] = React.useState(0)
  const [status, setStatus] = React.useState("")

  const audio = React.useRef<HTMLAudioElement>(null)
  const session = React.useRef<{
    stream: MediaStream
    context: AudioContext
    recorder: MediaRecorder
    frame: number
    levels: number[]
  } | null>(null)
  const urlRef = React.useRef<string | null>(null)

  const teardown = () => {
    const s = session.current
    if (!s) return
    cancelAnimationFrame(s.frame)
    s.stream.getTracks().forEach((track) => track.stop())
    void s.context.close().catch(() => {})
    session.current = null
  }

  React.useEffect(
    () => () => {
      const s = session.current
      if (s && s.recorder.state !== "inactive") s.recorder.stop()
      teardown()
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    },
    [],
  )

  const stop = () => {
    const s = session.current
    if (s && s.recorder.state !== "inactive") s.recorder.stop()
  }

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setPhase("error")
      setError("This browser can't record audio.")
      return
    }
    setPhase("requesting")
    setStatus("Waiting for microphone access…")
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    } catch (err) {
      const name = err instanceof DOMException ? err.name : ""
      setPhase("error")
      const message =
        name === "NotAllowedError" || name === "SecurityError"
          ? "Microphone access is blocked. Allow it in your browser's site settings, then try again."
          : name === "NotFoundError"
            ? "No microphone was found. Plug one in and try again."
            : "Couldn't start the microphone. Check that no other app is using it."
      setError(message)
      setStatus(message)
      return
    }

    const context = new AudioContext()
    const analyser = context.createAnalyser()
    analyser.fftSize = 1024
    context.createMediaStreamSource(stream).connect(analyser)
    const mimeType = MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type))
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
    const chunks: Blob[] = []
    const levels: number[] = []
    const samples = new Float32Array(analyser.fftSize)
    const startedAt = performance.now()
    let lastSample = 0

    recorder.ondataavailable = (event) => event.data.size > 0 && chunks.push(event.data)
    recorder.onstop = () => {
      const seconds = Math.min(maxDuration, (performance.now() - startedAt) / 1000)
      teardown()
      const blob = new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" })
      const url = URL.createObjectURL(blob)
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      urlRef.current = url
      setRecording({ url, seconds, bars: toBars(levels, BARS) })
      setPosition(0)
      setPhase("recorded")
      setStatus(`Recording stopped at ${clock(seconds)}.`)
      onRecordingComplete?.(blob, seconds)
    }

    const tick = (now: number) => {
      const s = session.current
      if (!s) return
      analyser.getFloatTimeDomainData(samples)
      let sum = 0
      for (const v of samples) sum += v * v
      // Loudness on a gentle curve, so quiet speech still shows.
      const level = Math.min(1, Math.sqrt(Math.sqrt(sum / samples.length)) * 1.6)
      if (now - lastSample > 60) {
        lastSample = now
        levels.push(level)
        setLive(levels.slice(-BARS))
        const seconds = (now - startedAt) / 1000
        setElapsed(seconds)
        if (seconds >= maxDuration) return stop()
      }
      s.frame = requestAnimationFrame(tick)
    }

    session.current = { stream, context, recorder, frame: requestAnimationFrame(tick), levels }
    recorder.start(250)
    setElapsed(0)
    setLive([])
    setPhase("recording")
    setStatus("Recording.")
  }

  const remove = () => {
    audio.current?.pause()
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = null
    setRecording(null)
    setPlaying(false)
    setPhase("idle")
    setStatus("Recording deleted.")
    onDelete?.()
  }

  const togglePlay = () => {
    const el = audio.current
    if (!el) return
    if (el.paused) void el.play().catch(() => setStatus("Couldn't play the recording."))
    else el.pause()
  }

  const bars = phase === "recorded" && recording ? recording.bars : toBars(live, BARS)
  const played = recording && recording.seconds > 0 ? Math.min(1, position / recording.seconds) : 0

  const iconButton =
    "inline-flex size-10 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"

  return (
    <div
      data-slot="voice-recorder"
      className={cn("w-full max-w-md rounded-xl border bg-card p-3 text-card-foreground", className)}
      {...props}
    >
      <div className="flex items-center gap-3">
        {phase === "recorded" ? (
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? "Pause" : "Play recording"}
            className={cn(iconButton, "bg-primary text-primary-foreground hover:bg-primary/90")}
          >
            {playing ? (
              <Pause aria-hidden="true" className="size-4 fill-current" />
            ) : (
              <Play aria-hidden="true" className="size-4 translate-x-px fill-current" />
            )}
          </button>
        ) : phase === "recording" ? (
          <button
            type="button"
            onClick={stop}
            aria-label="Stop recording"
            className={cn(iconButton, "bg-red-600 text-white hover:bg-red-700")}
          >
            <Square aria-hidden="true" className="size-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="button"
            onClick={start}
            disabled={phase === "requesting"}
            aria-label={phase === "error" ? "Try recording again" : "Start recording"}
            className={cn(iconButton, "bg-primary text-primary-foreground hover:bg-primary/90")}
          >
            <Mic aria-hidden="true" className="size-4" />
          </button>
        )}

        <div aria-hidden="true" className="flex h-10 min-w-0 flex-1 items-center gap-[3px]">
          {bars.map((level, i) => {
            const lit = phase === "recording" || (phase === "recorded" && i / BARS < played)
            return (
              <span
                key={i}
                className={cn(
                  "w-full min-w-0.5 flex-1 rounded-full transition-[height] duration-75 motion-reduce:transition-none",
                  phase === "recording" ? "bg-red-500" : lit ? "bg-primary" : "bg-muted-foreground/35",
                )}
                style={{ height: `${Math.max(8, level * 100)}%` }}
              />
            )
          })}
        </div>

        <span className="w-[5.5rem] shrink-0 text-right font-mono text-xs text-muted-foreground tabular-nums">
          {phase === "recording" ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-red-500 motion-safe:animate-pulse" />
              {clock(elapsed)}
            </span>
          ) : phase === "recorded" && recording ? (
            `${clock(position)} / ${clock(recording.seconds)}`
          ) : (
            `0:00 / ${clock(maxDuration)}`
          )}
        </span>

        {phase === "recorded" && (
          <button
            type="button"
            onClick={remove}
            aria-label="Delete recording"
            className={cn(iconButton, "size-9 text-muted-foreground hover:bg-muted hover:text-foreground")}
          >
            <Trash2 aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>

      {phase === "error" && <p className="mt-2 text-sm text-destructive">{error}</p>}
      {recording && (
        <audio
          ref={audio}
          src={recording.url}
          preload="auto"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
          onEnded={() => {
            setPlaying(false)
            setPosition(0)
          }}
          className="hidden"
        />
      )}
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}

export { VoiceRecorder }
export type { VoiceRecorderProps }
