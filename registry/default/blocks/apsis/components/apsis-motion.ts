"use client"

import * as React from "react"

/** Small shared hooks: reduced motion, being on screen, scroll progress and the graphics card. */

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)")
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

/** Reduced motion, read the same way on the server and on first paint. */
export function useReducedMotion() {
  return React.useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  )
}

/** True once the element has come within `margin` of the screen, and stays true. */
export function useSeen<T extends Element>(ref: React.RefObject<T | null>, margin = "0px 0px -15% 0px") {
  const [seen, setSeen] = React.useState(false)
  React.useEffect(() => {
    const element = ref.current
    if (!element || seen) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setSeen(true)
          observer.disconnect()
        }
      },
      { rootMargin: margin },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, margin, seen])
  return seen
}

/** True while the element is on screen (or within `margin` of it). */
export function useOnScreen<T extends Element>(ref: React.RefObject<T | null>, margin = "0px") {
  const [on, setOn] = React.useState(false)
  React.useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => setOn(!!entry?.isIntersecting), { rootMargin: margin })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, margin])
  return on
}

/**
 * Calls `onProgress` with how far the page has scrolled through `ref`: 0 when
 * its top meets the top of the screen, 1 when its bottom meets the bottom.
 * Runs on scroll and resize only, never every frame.
 */
export function useScrollThrough<T extends HTMLElement>(ref: React.RefObject<T | null>, onProgress: (progress: number) => void) {
  const latest = React.useRef(onProgress)
  React.useEffect(() => {
    latest.current = onProgress
  })
  React.useEffect(() => {
    const element = ref.current
    if (!element) return
    let frame = 0
    const measure = () => {
      frame = 0
      const rect = element.getBoundingClientRect()
      const travel = Math.max(1, rect.height - window.innerHeight)
      latest.current(Math.min(1, Math.max(0, -rect.top / travel)))
    }
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener("scroll", queue, { passive: true })
    window.addEventListener("resize", queue)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", queue)
      window.removeEventListener("resize", queue)
    }
  }, [ref])
}

let software: boolean | undefined

/**
 * True when the browser has no graphics card to draw with (a virtual machine,
 * a blocked driver, or WebGL turned off). Asked once, then remembered. Heavy
 * shaders emulated in software take seconds a frame and stall every tab, so
 * those machines get a still picture instead.
 */
export function softwareRendering() {
  if (software !== undefined) return software
  try {
    const gl = document.createElement("canvas").getContext("webgl2")
    if (!gl) return (software = true)
    const info = gl.getExtension("WEBGL_debug_renderer_info")
    const chip = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    gl.getExtension("WEBGL_lose_context")?.loseContext()
    return (software = /swiftshader|llvmpipe|software|basic render/i.test(chip))
  } catch {
    return (software = true)
  }
}

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
export const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount
/** 0 before `start`, 1 after `end`, eased in between. */
export const span = (value: number, start: number, end: number) => {
  const t = clamp01((value - start) / (end - start))
  return t * t * (3 - 2 * t)
}
