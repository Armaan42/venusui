"use client"

import * as React from "react"
import type * as THREE_NS from "three"

import { cn } from "@/lib/utils"

import { clamp01, easeInOut, fontOf, softwareRendering, useReducedMotion } from "./halftone-folio-canvas"
import { traceWord } from "./halftone-folio-trace"

/**
 * The studio's name in polished chrome. It sits dark and tipped back as it
 * comes up the screen, and the lights come on as you scroll it into view. The
 * letters are traced from the page's wide font, so any word works.
 *
 * Until the 3D version is ready the same word shows as flat silver type, and
 * it stays that way without WebGL or a graphics card: drawn in software, the
 * first frame of the letters takes seconds and stalls the whole page.
 */
export function ChromeWord({ word, className }: { word: string; className?: string }) {
  const host = React.useRef<HTMLDivElement>(null)
  const flat = React.useRef<HTMLSpanElement>(null)
  const [state, setState] = React.useState<"loading" | "ready" | "flat">("loading")
  const [aspect, setAspect] = React.useState(5.2)
  const reduce = useReducedMotion()

  React.useEffect(() => {
    const element = host.current
    const type = flat.current
    if (!element || !type) return
    let disposed = false
    let cleanup = () => {}

    ;(async () => {
      // three.js needs WebGL 2, and logs errors when it can't get it; ask first.
      const probe = document.createElement("canvas").getContext("webgl2")
      probe?.getExtension("WEBGL_lose_context")?.loseContext()
      if (!probe || softwareRendering()) {
        setState("flat")
        return
      }
      let THREE: typeof THREE_NS
      let RoomEnvironment: typeof import("three/addons/environments/RoomEnvironment.js").RoomEnvironment
      try {
        ;[THREE, { RoomEnvironment }] = await Promise.all([import("three"), import("three/addons/environments/RoomEnvironment.js")])
      } catch {
        if (!disposed) setState("flat")
        return
      }
      const family = fontOf(type)
      await document.fonts?.load(`800 100px ${family}`).catch(() => {})
      if (disposed) return

      let renderer: THREE_NS.WebGLRenderer
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" })
      } catch {
        setState("flat")
        return
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.domElement.setAttribute("aria-hidden", "true")
      renderer.domElement.className = "absolute inset-0 h-full w-full"

      // The word, traced from the canvas and extruded with a rounded edge.
      const traced = traceWord(word, family, 800, 240)
      if (!traced || traced.outlines.length === 0) {
        renderer.dispose()
        setState("flat")
        return
      }
      const unit = 1 / traced.height
      const toVec = ([x, y]: [number, number]) => new THREE.Vector2(x * unit, -y * unit)
      const shapes = traced.outlines.map(({ outer, holes }) => {
        const shape = new THREE.Shape(outer.map(toVec))
        shape.holes = holes.map((hole) => new THREE.Path(hole.map(toVec)))
        return shape
      })
      const geometry = new THREE.ExtrudeGeometry(shapes, {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.045,
        bevelSize: 0.028,
        bevelSegments: 6,
        curveSegments: 1,
      })
      geometry.center()
      geometry.computeVertexNormals()
      const wordWidth = traced.width * unit
      setAspect(wordWidth / 1.32)

      const scene = new THREE.Scene()
      const pmrem = new THREE.PMREMGenerator(renderer)
      const environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture
      scene.environment = environment
      // Polished metal under a clear lacquer.
      const material = new THREE.MeshPhysicalMaterial({
        color: "#dfe2e8",
        metalness: 1,
        roughness: 0.14,
        clearcoat: 0.5,
        clearcoatRoughness: 0.12,
      })
      const mesh = new THREE.Mesh(geometry, material)
      const pivot = new THREE.Group()
      pivot.add(mesh)
      scene.add(pivot)
      // A light that sweeps across the letters as they come into view.
      const sweep = new THREE.DirectionalLight("#ffffff", 0)
      scene.add(sweep)

      const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 100)
      const fit = () => {
        const rect = element.getBoundingClientRect()
        const w = Math.max(1, rect.width)
        const h = Math.max(1, rect.height)
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        const halfWidth = (wordWidth / 2) * 1.06
        const fovX = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect)
        camera.position.set(0, 0, halfWidth / Math.tan(fovX / 2) + 0.2)
        camera.updateProjectionMatrix()
      }
      element.appendChild(renderer.domElement)
      fit()
      // Compile the shaders now, in the background where the browser allows it,
      // rather than freezing the page the first time the letters scroll into view.
      let compiled = false
      renderer
        .compileAsync(scene, camera)
        .catch(() => {})
        .then(() => {
          compiled = true
          dirty = true
          start()
        })

      const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
      const move = (event: PointerEvent) => {
        const rect = element.getBoundingClientRect()
        pointer.tx = ((event.clientX - rect.left) / rect.width) * 2 - 1
        pointer.ty = ((event.clientY - rect.top) / rect.height) * 2 - 1
      }
      const leave = () => {
        pointer.tx = 0
        pointer.ty = 0
      }
      const section = element.parentElement ?? element
      section.addEventListener("pointermove", move)
      section.addEventListener("pointerleave", leave)

      let raf = 0
      let visible = false
      let last = 0
      let lit = 0
      // Only draw when something changed: the light, the tilt or the size.
      let dirty = true
      let drawn = ""
      let shown = false
      const still = window.matchMedia("(prefers-reduced-motion: reduce)")
      const tick = (now: number) => {
        raf = 0
        const dt = last ? Math.min((now - last) / 1000, 0.1) : 0.016
        last = now
        const rect = element.getBoundingClientRect()
        const vh = window.innerHeight || 1
        // Dark while the word is low on the screen; fully lit by the time it's two-thirds of the way up.
        const target = clamp01((vh - rect.top) / (vh * 0.75))
        lit += (target - lit) * (1 - Math.exp(-dt * 6))
        const p = easeInOut(lit)
        scene.environmentIntensity = 0.03 + 0.97 * p
        sweep.intensity = 2.4 * Math.sin(Math.PI * p)
        sweep.position.set(-6 + 12 * p, 3, 4)
        const calm = still.matches
        pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 4))
        pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 4))
        pivot.rotation.x = calm ? 0 : -(1 - p) * 0.55 + pointer.y * 0.08
        pivot.rotation.y = calm ? 0 : pointer.x * 0.14
        pivot.position.y = calm ? 0 : -(1 - p) * 0.12
        const state = `${p.toFixed(3)}:${pivot.rotation.x.toFixed(4)}:${pivot.rotation.y.toFixed(4)}`
        if (compiled && (dirty || state !== drawn)) {
          renderer.render(scene, camera)
          drawn = state
          dirty = false
          if (!shown) {
            shown = true
            setState("ready")
          }
        }
        element.dataset.lit = p > 0.98 ? "full" : p < 0.02 ? "dark" : "rising"
        if (visible && !document.hidden) raf = requestAnimationFrame(tick)
      }
      const start = () => {
        if (!raf && visible && !document.hidden) {
          last = 0
          raf = requestAnimationFrame(tick)
        }
      }
      const resize = new ResizeObserver(() => {
        fit()
        dirty = true
        start()
      })
      resize.observe(element)
      const seen = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
        start()
      })
      seen.observe(element)
      const wake = () => start()
      document.addEventListener("visibilitychange", wake)

      cleanup = () => {
        cancelAnimationFrame(raf)
        resize.disconnect()
        seen.disconnect()
        document.removeEventListener("visibilitychange", wake)
        section.removeEventListener("pointermove", move)
        section.removeEventListener("pointerleave", leave)
        geometry.dispose()
        material.dispose()
        environment.dispose()
        pmrem.dispose()
        renderer.dispose()
        renderer.domElement.remove()
      }
    })()

    return () => {
      disposed = true
      cleanup()
    }
  }, [word])

  return (
    <div ref={host} data-chrome={state} aria-hidden className={cn("relative w-full", className)} style={{ aspectRatio: `${aspect}` }}>
      <span
        ref={flat}
        className={cn(
          "absolute inset-0 grid place-items-center bg-[linear-gradient(180deg,#f4f5f7_0%,#9ea3ad_48%,#f7f8fa_52%,#6c717b_100%)] bg-clip-text font-[family-name:var(--font-wide,inherit)] text-[17vw] leading-none font-extrabold tracking-[-0.02em] text-transparent transition-opacity duration-700 [font-stretch:expanded]",
          state === "ready" && "opacity-0",
          state === "loading" && !reduce && "opacity-25",
        )}
      >
        {word}
      </span>
    </div>
  )
}
