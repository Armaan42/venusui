"use client"

import * as React from "react"
import type * as THREE_NS from "three"

import { cn } from "@/lib/utils"

import { memories, projects, type MemoryId } from "./rewind-room-data"
import { createScreen, type ScreenState } from "./rewind-room-screen"
import {
  dialCanvas,
  floorCanvas,
  glowCanvas,
  leafCanvas,
  planksCanvas,
  postcardCanvas,
  printCanvas,
  recordLabelCanvas,
  rugCanvas,
  seeded,
  spineCanvas,
  tapeSpineCanvas,
  TV_FRONT,
  TV_PARTS,
  tvFrontCanvas,
  vcrCanvas,
  type TvPart,
} from "./rewind-room-textures"

/** Things in the room you can click: the memories, the TV and the lamp. */
export type ObjectId = MemoryId | "tv" | "lamp"
/** Everything with an element laid over it: the objects, the TV's buttons and glass, and the sticky note on the set. */
export type TargetId = ObjectId | `tv-${TvPart}` | "tv-glass" | "tv-note"

/** Where the camera is: the whole room, the TV up close, or the screen filling the view. */
export type View = "room" | "tv" | "screen"

export type RoomHandle = {
  view: (view: View) => void
  /** Steps back from a lean towards something, if there was one. */
  leanOut: () => void
  setLamp: (on: boolean) => void
  /** What the TV shows. The scene keeps the tape's position itself. */
  setScreen: (state: Omit<ScreenState, "position">) => void
  /** Moves the tape along by some seconds. */
  seek: (seconds: number) => void
  highlight: (id: ObjectId | null) => void
  /** Pans so an object is in view, for keyboard focus on narrow screens. */
  reveal: (id: ObjectId) => void
  /** Plays the VHS warm-up: the picture fades in and the tape settles. */
  intro: () => Promise<void>
}

export type RoomReady = { ok: true; cutouts: Partial<Record<MemoryId, string>> } | { ok: false }

type Props = {
  handleRef: React.RefObject<RoomHandle | null>
  /** Elements laid over things in the room, kept in place every frame. */
  targets: React.RefObject<Map<TargetId, HTMLElement>>
  /** The handwriting font family, for the tape labels. */
  hand: string
  onReady: (result: RoomReady) => void
  /** How far the room has got with loading, from 0 to 1. */
  onProgress: (amount: number) => void
  /** The room leant in towards a spot, or stepped back. */
  onLean: (leaning: boolean) => void
  className?: string
}

const ROOM_HALF = 3.05

/** The default view: wide enough to show both shelves on a landscape screen, panning on a portrait one. */
function roomView(aspect: number) {
  const distance = 4.7
  // Portrait screens start closer on the TV and pan to see the rest.
  const want = aspect >= 1 ? 6 : 2.5
  const fov = Math.min(62, Math.max(36, (2 * Math.atan(want / 2 / (distance * aspect)) * 180) / Math.PI))
  const halfWidth = distance * Math.tan(((fov / 2) * Math.PI) / 180) * aspect
  const portrait = aspect < 1
  return {
    x: 0,
    y: portrait ? 1.15 : 1.3,
    z: distance,
    lx: 0,
    ly: portrait ? 0.95 : 1.16,
    lz: 0,
    fov,
    panLimit: Math.max(0, ROOM_HALF - halfWidth),
  }
}

/** The TV's position, the size of its body, and where its glass sits. */
const TV = { x: -0.05, y: 0.87, z: 0.3, w: 0.8, h: 0.62, d: 0.5 }
const GLASS = { w: 0.62, h: 0.42, y: 0.049, z: 0.268 }

/** Frames a rectangle facing the camera so it fills a share of the view. */
function frameRect(cx: number, cy: number, z: number, w: number, h: number, fillW: number, fillH: number, aspect: number, fov: number) {
  const tan = Math.tan(((fov / 2) * Math.PI) / 180)
  const distance = Math.max(h / fillH / (2 * tan), w / fillW / (2 * tan * aspect))
  return { x: cx, y: cy, z: z + distance, lx: cx, ly: cy, lz: z, fov }
}

const VHS_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uShift: { value: 0.003 },
    uGrain: { value: 0.07 },
    uScan: { value: 0.07 },
    uVignette: { value: 1 },
    uWarp: { value: 1 },
    uFade: { value: 0 },
    uRes: { value: [1, 1] },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime, uShift, uGrain, uScan, uVignette, uWarp, uFade;
    uniform vec2 uRes;
    varying vec2 vUv;
    float rand(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 uv = vUv;
      float line = floor(uv.y * uRes.y / 4.0);
      float tear = (rand(vec2(line, floor(uTime * 20.0))) - 0.5) * 0.014 * uWarp;
      float band = 1.0 - smoothstep(0.0, 0.035, abs(fract(uv.y * 0.6 + uTime * 0.045) - 0.5));
      uv.x += tear + band * 0.0035;
      vec2 c = uv - 0.5;
      float d = dot(c, c);
      vec2 off = c * (uShift + uWarp * 0.012) * (0.4 + d * 3.0);
      vec3 col = vec3(texture2D(tDiffuse, uv + off).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - off).b);
      col += band * 0.025;
      float scan = 0.5 + 0.5 * sin(vUv.y * uRes.y * 1.5708);
      col *= 1.0 - uScan * scan;
      col += (rand(vUv * uRes + fract(uTime * 7.0) * 91.0) - 0.5) * uGrain;
      col *= mix(1.0, smoothstep(0.92, 0.12, d * 1.8), uVignette);
      gl_FragColor = vec4(col * uFade, 1.0);
    }`,
}

/**
 * A wood-panelled living room at night, drawn with three.js: a CRT with a
 * built-in tape deck on a low stand, shelves either side, an armchair, a
 * floor lamp and a rug. The camera sits still and drifts a little with the
 * mouse; it leans towards wherever you click, and moves in to the TV and
 * then right up to its glass. Every object, and every button on the TV, has
 * an element laid over it so it works with a pointer, touch and the
 * keyboard. The picture goes through a VHS pass (colour fringing, scanlines,
 * grain, tracking). three, GSAP and the post-processing load when the room
 * mounts.
 */
export function RoomScene({ handleRef, targets, hand, onReady, onProgress, onLean, className }: Props) {
  const ref = React.useRef<HTMLDivElement>(null)
  const callbacks = React.useRef({ onReady, onProgress, onLean })
  React.useEffect(() => {
    callbacks.current = { onReady, onProgress, onLean }
  })

  React.useEffect(() => {
    const host = ref.current
    if (!host) return
    let disposed = false
    let cleanup = () => {}

    const start = async () => {
      callbacks.current.onProgress(0.15)
      const [THREE, { gsap }, { RoundedBoxGeometry }, { EffectComposer }, { RenderPass }, { ShaderPass }, { OutputPass }] =
        await Promise.all([
          import("three"),
          import("gsap"),
          import("three/addons/geometries/RoundedBoxGeometry.js"),
          import("three/addons/postprocessing/EffectComposer.js"),
          import("three/addons/postprocessing/RenderPass.js"),
          import("three/addons/postprocessing/ShaderPass.js"),
          import("three/addons/postprocessing/OutputPass.js"),
        ])
      if (disposed) return
      callbacks.current.onProgress(0.45)
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      const small = Math.min(host.clientWidth, host.clientHeight) < 600
      const T = (seconds: number) => (reduce ? 0 : seconds)

      let renderer: THREE_NS.WebGLRenderer
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          powerPreference: "high-performance",
        })
      } catch {
        callbacks.current.onReady({ ok: false })
        return
      }
      // Without a graphics card the browser draws in software: skip the shadows and keep the resolution down.
      const gl = renderer.getContext()
      const info = gl.getExtension("WEBGL_debug_renderer_info")
      const software = /swiftshader|llvmpipe|software|basic render/i.test(
        String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)),
      )
      const pixelRatio = software ? 1 : Math.min(window.devicePixelRatio, small ? 1.5 : 1.75)
      renderer.setPixelRatio(pixelRatio)
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.15
      renderer.shadowMap.enabled = !software
      renderer.shadowMap.type = THREE.PCFSoftShadowMap
      renderer.domElement.style.width = "100%"
      renderer.domElement.style.height = "100%"
      renderer.domElement.setAttribute("aria-hidden", "true")
      host.appendChild(renderer.domElement)

      const scene = new THREE.Scene()
      scene.background = new THREE.Color("#070504")
      const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 40)

      const texture = (source: HTMLCanvasElement, repeat?: [number, number]) => {
        const t = new THREE.CanvasTexture(source)
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 8
        if (repeat) {
          t.wrapS = t.wrapT = THREE.RepeatWrapping
          t.repeat.set(...repeat)
        }
        return t
      }
      const standard = (color: string, roughness = 0.8, extra: THREE_NS.MeshStandardMaterialParameters = {}) =>
        new THREE.MeshStandardMaterial({
          color,
          roughness,
          metalness: 0,
          ...extra,
        })
      const add = (
        parent: THREE_NS.Object3D,
        geometry: THREE_NS.BufferGeometry,
        material: THREE_NS.Material | THREE_NS.Material[],
        position: [number, number, number] = [0, 0, 0],
        rotation: [number, number, number] = [0, 0, 0],
      ) => {
        const mesh = new THREE.Mesh(geometry, material)
        mesh.position.set(...position)
        mesh.rotation.set(...rotation)
        mesh.castShadow = true
        mesh.receiveShadow = true
        parent.add(mesh)
        return mesh
      }
      const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
      const rounded = (w: number, h: number, d: number, r = 0.01) => new RoundedBoxGeometry(w, h, d, 3, r)
      const cylinder = (top: number, bottom: number, height: number, segments = 32, open = false) =>
        new THREE.CylinderGeometry(top, bottom, height, segments, 1, open)

      const objects = new Map<ObjectId, THREE_NS.Group>()
      // Some objects are aimed at by their main part: the lamp by its shade.
      const focusParts = new Map<ObjectId, THREE_NS.Object3D[]>()
      const group = (id?: ObjectId, position: [number, number, number] = [0, 0, 0], rotationY = 0) => {
        const g = new THREE.Group()
        g.position.set(...position)
        g.rotation.y = rotationY
        scene.add(g)
        if (id) objects.set(id, g)
        return g
      }

      // ------------------------------------------------------------ room shell
      const wallTexture = texture(planksCanvas(), [8, 1.6])
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.4), standard("#ffffff", 0.82, { map: wallTexture }))
      wall.position.set(0, 1.7, 0)
      wall.receiveShadow = true
      scene.add(wall)
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), standard("#ffffff", 0.7, { map: texture(floorCanvas(), [3, 2.4]) }))
      floor.rotation.x = -Math.PI / 2
      floor.position.set(0, 0, 3.5)
      floor.receiveShadow = true
      scene.add(floor)
      const trim = standard("#24150c", 0.6)
      add(scene, box(9, 0.1, 0.025), trim, [0, 0.05, 0.012])
      add(scene, box(9, 0.06, 0.06), trim, [0, 3.0, 0.03])
      const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.95), standard("#ffffff", 0.98, { map: texture(rugCanvas()) }))
      rug.rotation.x = -Math.PI / 2
      rug.position.set(0.15, 0.006, 1.5)
      rug.receiveShadow = true
      scene.add(rug)

      // ------------------------------------------------------------ TV stand
      const walnut = standard("#5b3720", 0.55)
      const walnutDark = standard("#3a2213", 0.6)
      add(scene, box(2.1, 0.045, 0.48), walnut, [0, 0.54, 0.3])
      add(scene, box(2.06, 0.035, 0.46), walnut, [0, 0.15, 0.3])
      add(scene, box(0.045, 0.43, 0.48), walnut, [-1.03, 0.345, 0.3])
      add(scene, box(0.045, 0.43, 0.48), walnut, [1.03, 0.345, 0.3])
      add(scene, box(2.06, 0.4, 0.02), walnutDark, [0, 0.34, 0.075])
      add(scene, box(0.035, 0.37, 0.44), walnut, [0.12, 0.34, 0.3])
      for (const [x, z] of [
        [-0.95, 0.12],
        [0.95, 0.12],
        [-0.95, 0.48],
        [0.95, 0.48],
      ])
        add(scene, cylinder(0.022, 0.014, 0.14, 12), walnutDark, [x, 0.065, z], [z > 0.3 ? 0.12 : -0.12, 0, x > 0 ? -0.1 : 0.1])
      const vcrSide = standard("#2c2b29", 0.45, { metalness: 0.3 })
      add(group("vcr", [-0.42, 0.214, 0.32]), box(0.52, 0.09, 0.32), [
        vcrSide,
        vcrSide,
        vcrSide,
        vcrSide,
        standard("#ffffff", 0.5, { map: texture(vcrCanvas()) }),
        vcrSide,
      ])
      // Magazines and sleeves in the right-hand cubby.
      ;["#c2b59b", "#29384a", "#9b3d2a", "#d8cfbd"].forEach((color, i) =>
        add(
          scene,
          box(0.34, 0.012, 0.26),
          standard(color, 0.9),
          [0.55 + (i % 2) * 0.02, 0.174 + i * 0.013, 0.31],
          [0, (i - 1.5) * 0.06, 0],
        ),
      )

      // ------------------------------------------------------------ TV
      const screen = createScreen()
      const screenTexture = new THREE.CanvasTexture(screen.canvas)
      screenTexture.colorSpace = THREE.SRGBColorSpace
      const screenState: ScreenState = {
        mode: "idle",
        project: null,
        show: "film",
        position: 0,
      }
      screen.paint(screenState, 0)
      {
        const tv = group("tv", [-0.05, 0.87, 0.3])
        const plastic = standard("#1f1d1c", 0.5)
        add(tv, rounded(0.8, 0.62, 0.5, 0.035), [
          plastic,
          plastic,
          plastic,
          plastic,
          standard("#ffffff", 0.55, { map: texture(tvFrontCanvas()) }),
          plastic,
        ])
        add(tv, rounded(0.58, 0.46, 0.3, 0.06), plastic, [0, 0.02, -0.33])
        const tube = new THREE.PlaneGeometry(0.62, 0.42, 24, 16)
        const positions = tube.attributes.position
        for (let i = 0; i < positions.count; i++) {
          const x = positions.getX(i) / 0.31
          const y = positions.getY(i) / 0.21
          positions.setZ(i, 0.016 * (1 - (x * x + y * y) / 2))
        }
        tube.computeVertexNormals()
        const glass = new THREE.Mesh(
          tube,
          new THREE.MeshBasicMaterial({
            map: screenTexture,
            toneMapped: false,
          }),
        )
        glass.position.set(0, 0.049, 0.252)
        tv.add(glass)
        // A faint sheen across the glass.
        const sheen = new THREE.Mesh(
          tube.clone(),
          new THREE.MeshBasicMaterial({
            map: texture(glowCanvas("rgba(255,255,255,0.5)")),
            transparent: true,
            opacity: 0.07,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        )
        sheen.position.set(-0.08, 0.1, 0.256)
        sheen.scale.set(0.7, 0.6, 1)
        tv.add(sheen)
        // Rabbit-ear antenna.
        const metal = standard("#a9a7a1", 0.3, { metalness: 0.9 })
        add(tv, new THREE.SphereGeometry(0.05, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), standard("#151414", 0.4), [0.08, 0.31, -0.05])
        add(tv, cylinder(0.004, 0.004, 0.55, 6), metal, [0.0, 0.55, -0.05], [0, 0, 0.42])
        add(tv, cylinder(0.004, 0.004, 0.6, 6), metal, [0.19, 0.58, -0.05], [0, 0, -0.38])
      }

      // ------------------------------------------------------------ tapes
      {
        const tapes = group("tapes", [0.68, 0.5625, 0.36])
        const shell = standard("#141316", 0.5)
        projects.forEach((project, i) => {
          const spine = standard("#ffffff", 0.6, {
            map: texture(tapeSpineCanvas(project.title, project.channel, hand, project.palette[2])),
          })
          add(
            tapes,
            box(0.19, 0.025, 0.105),
            [shell, shell, shell, shell, spine, shell],
            [((i * 37) % 7) * 0.004 - 0.012, 0.0125 + i * 0.0255, 0],
            [0, ((i * 53) % 9) * 0.012 - 0.05, 0],
          )
        })
      }

      // ------------------------------------------------------------ telephone
      {
        const phone = group("phone", [-0.7, 0.5625, 0.34], 0.35)
        const red = standard("#b03f28", 0.32)
        const base = add(phone, cylinder(0.085, 0.12, 0.085, 4), red, [0, 0.0425, 0], [0, Math.PI / 4, 0])
        base.scale.set(1.25, 1, 1)
        focusParts.set("phone", [base])
        add(
          phone,
          cylinder(0.052, 0.052, 0.012, 36),
          [red, standard("#ffffff", 0.4, { map: texture(dialCanvas()) }), red],
          [0, 0.07, 0.065],
          [0.62, 0, 0],
        )
        const handset = new THREE.Group()
        handset.position.set(0, 0.112, -0.005)
        phone.add(handset)
        focusParts.get("phone")!.push(handset)
        add(handset, new THREE.CapsuleGeometry(0.02, 0.17, 6, 14), red, [0, 0, 0], [0, 0, Math.PI / 2])
        for (const x of [-0.1, 0.1]) add(handset, cylinder(0.034, 0.028, 0.04, 20), red, [x, -0.018, 0])
        // Coiled cord out of the side.
        const coil: THREE_NS.Vector3[] = []
        for (let i = 0; i <= 160; i++) {
          const t = i / 160
          const a = t * Math.PI * 2 * 14
          coil.push(
            new THREE.Vector3(
              -0.15 - t * 0.12 + Math.cos(a) * 0.012,
              0.03 + Math.sin(a) * 0.012 - Math.sin(t * Math.PI) * 0.03,
              0.02 - t * 0.06,
            ),
          )
        }
        add(phone, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 300, 0.0035, 6), red)
      }

      // ------------------------------------------------------------ shelves
      const shelfWood = standard("#4b2e1b", 0.6)
      const bracket = standard("#16100b", 0.5, { metalness: 0.4 })
      for (const x of [-1.95, 1.95])
        for (const y of [1.38, 2.02]) {
          add(scene, box(1.42, 0.035, 0.27), shelfWood, [x, y, 0.135]).castShadow = false
          for (const bx of [-0.5, 0.5]) add(scene, box(0.025, 0.09, 0.2), bracket, [x + bx, y - 0.06, 0.1]).castShadow = false
        }
      const random = seeded(11)
      const bookColors = ["#3b2a2a", "#2c3346", "#5a4a2a", "#6b2f27", "#2a3a36", "#40322a", "#2b2b38", "#8a6b3c", "#33262e"]
      const pages = standard("#6f6352", 0.95)
      const books = (x0: number, y: number, count: number) => {
        let x = x0
        for (let i = 0; i < count; i++) {
          const w = 0.025 + random() * 0.025
          const h = 0.2 + random() * 0.08
          const d = 0.15 + random() * 0.05
          const color = bookColors[Math.floor(random() * bookColors.length)]
          const side = standard(color, 0.75)
          const spine = standard("#ffffff", 0.75, {
            map: texture(spineCanvas(color, random() > 0.5 ? "#c9b48a" : "#a58450", random)),
          })
          add(
            scene,
            box(w, h, d),
            [pages, pages, side, side, spine, side],
            [x + w / 2, y + h / 2 + 0.0175, 0.13],
            [0, 0, i === count - 1 ? -0.12 : 0],
          )
          x += w + 0.003
        }
      }
      books(1.3, 2.02, 9)
      books(-1.98, 2.02, 4)

      // Framed print, leaning against the wall.
      {
        const print = group("print", [-2.3, 2.04, 0.1])
        print.rotation.x = -0.1
        add(print, box(0.42, 0.52, 0.03), standard("#24160d", 0.5), [0, 0.26, 0])
        add(print, new THREE.PlaneGeometry(0.36, 0.46), standard("#ece6d8", 0.9), [0, 0.26, 0.0155])
        add(print, new THREE.PlaneGeometry(0.29, 0.36), standard("#ffffff", 0.85, { map: texture(printCanvas()) }), [0, 0.27, 0.016])
      }

      // Pothos in a terracotta pot, trailing over the shelf edge.
      {
        const plant = group("plant", [-1.5, 2.0375, 0.14])
        add(plant, cylinder(0.085, 0.065, 0.15, 24), standard("#9b553a", 0.85), [0, 0.075, 0])
        add(plant, cylinder(0.08, 0.08, 0.01, 24), standard("#2a1a10", 1), [0, 0.145, 0])
        const leafMaterial = new THREE.MeshStandardMaterial({
          map: texture(leafCanvas()),
          alphaTest: 0.5,
          side: THREE.DoubleSide,
          roughness: 0.6,
        })
        const leafGeometry = new THREE.PlaneGeometry(0.07, 0.07)
        const vineMaterial = standard("#4d6b35", 0.8)
        const leafRandom = seeded(5)
        const vines: [number, number, number][][] = [
          [
            [0, 0.15, 0],
            [0.05, 0.2, 0.06],
            [0.12, 0.1, 0.12],
            [0.16, -0.15, 0.14],
            [0.14, -0.42, 0.15],
          ],
          [
            [0, 0.15, 0],
            [-0.06, 0.24, 0.02],
            [-0.14, 0.18, 0.08],
            [-0.2, -0.05, 0.12],
            [-0.22, -0.28, 0.13],
          ],
          [
            [0, 0.15, 0],
            [0.02, 0.3, 0.0],
            [0.05, 0.38, -0.02],
          ],
          [
            [0, 0.15, 0],
            [-0.03, 0.27, 0.05],
            [-0.09, 0.33, 0.04],
          ],
          [
            [0, 0.15, 0],
            [0.1, 0.2, 0.0],
            [0.2, 0.14, 0.04],
            [0.27, 0.0, 0.1],
          ],
        ]
        for (const vine of vines) {
          const curve = new THREE.CatmullRomCurve3(vine.map(([x, y, z]) => new THREE.Vector3(x, y, z)))
          add(plant, new THREE.TubeGeometry(curve, 30, 0.0035, 5), vineMaterial)
          const count = Math.round(curve.getLength() / 0.045)
          for (let i = 1; i <= count; i++) {
            const point = curve.getPoint(i / (count + 0.5))
            const leaf = add(
              plant,
              leafGeometry,
              leafMaterial,
              [point.x, point.y, point.z],
              [leafRandom() * 0.8 - 0.4, leafRandom() * 1.4 - 0.7, (i % 2 ? 1 : -1) * (0.5 + leafRandom() * 0.8)],
            )
            leaf.scale.setScalar(0.75 + leafRandom() * 0.6)
          }
        }
      }

      // Film camera.
      {
        const cam = group("camera", [-2.32, 1.3975, 0.14], 0.38)
        const leather = standard("#161514", 0.85)
        const chrome = standard("#c2c0ba", 0.28, { metalness: 0.85 })
        add(cam, rounded(0.15, 0.08, 0.055, 0.008), leather, [0, 0.04, 0])
        add(cam, box(0.152, 0.022, 0.057), chrome, [0, 0.09, 0])
        add(cam, box(0.04, 0.03, 0.045), chrome, [0, 0.112, 0])
        add(cam, cylinder(0.03, 0.032, 0.05, 28), chrome, [0, 0.045, 0.05], [Math.PI / 2, 0, 0])
        add(cam, cylinder(0.024, 0.024, 0.01, 28), standard("#0a0b10", 0.08, { metalness: 0.6 }), [0, 0.045, 0.076], [Math.PI / 2, 0, 0])
        add(cam, cylinder(0.009, 0.009, 0.012, 16), chrome, [0.05, 0.107, 0])
      }

      // Sketchbooks with a pencil on top.
      {
        const stack = group("sketchbooks", [-1.92, 1.3975, 0.135])
        ;["#2d3b33", "#8b3a2b", "#20262f", "#b48a4a"].forEach((color, i) =>
          add(
            stack,
            rounded(0.24, 0.024, 0.17, 0.004),
            standard(color, 0.85),
            [((i * 31) % 5) * 0.006 - 0.012, 0.012 + i * 0.025, 0],
            [0, (i - 1.5) * 0.07, 0],
          ),
        )
        add(stack, box(0.008, 0.026, 0.172), standard("#151515", 0.6), [0.08, 0.088, 0], [0, 0.04, 0])
        add(stack, cylinder(0.004, 0.004, 0.17, 6), standard("#d9a93a", 0.5), [-0.02, 0.106, 0.03], [0, 0.5, Math.PI / 2])
      }

      // The lopsided mug.
      {
        const mug = group("mug", [-1.5, 1.3975, 0.15])
        const glaze = standard("#6f8f86", 0.35)
        add(mug, cylinder(0.045, 0.041, 0.1, 28), glaze, [0, 0.05, 0], [0, 0, 0.04])
        add(mug, new THREE.TorusGeometry(0.026, 0.008, 10, 24), glaze, [0.05, 0.052, 0])
        add(mug, cylinder(0.04, 0.04, 0.004, 24), standard("#2a160b", 0.2), [0.002, 0.09, 0])
      }

      // Record player with a spinning record, and sleeves leaning beside it.
      let record: THREE_NS.Mesh
      {
        const player = group("records", [1.75, 1.3975, 0.14])
        add(player, rounded(0.42, 0.075, 0.32, 0.008), standard("#6b4226", 0.5), [0, 0.0375, 0])
        add(player, box(0.4, 0.004, 0.3), standard("#1b1a19", 0.6), [0, 0.077, 0])
        add(player, cylinder(0.13, 0.13, 0.012, 40), standard("#2a2a2a", 0.4, { metalness: 0.5 }), [-0.05, 0.085, 0])
        const vinyl = standard("#0e0e0e", 0.3)
        record = add(
          player,
          cylinder(0.125, 0.125, 0.004, 48),
          [vinyl, standard("#ffffff", 0.35, { map: texture(recordLabelCanvas()) }), vinyl],
          [-0.05, 0.093, 0],
        )
        const arm = standard("#cfcdc6", 0.25, { metalness: 0.8 })
        add(player, cylinder(0.016, 0.016, 0.03, 16), arm, [0.15, 0.095, -0.09])
        add(player, cylinder(0.004, 0.004, 0.2, 8), arm, [0.1, 0.11, -0.02], [Math.PI / 2, 0, 0.55])
        add(player, box(0.02, 0.01, 0.03), arm, [0.045, 0.107, 0.07], [0, 0.55, 0])
        ;["#e2483d", "#e8e2d4", "#24476b"].forEach((color, i) =>
          add(scene, box(0.006, 0.3, 0.3), standard(color, 0.8), [1.33 + i * 0.03, 1.4 + 0.15, 0.13], [0, 0, 0.16 - i * 0.05]),
        )
      }

      // Postcard leaning on the books, and a vase.
      {
        const card = group("postcard", [2.05, 2.0375, 0.09])
        card.rotation.x = -0.18
        add(card, new THREE.PlaneGeometry(0.3, 0.2), standard("#ffffff", 0.7, { map: texture(postcardCanvas()) }), [0, 0.1, 0])
        const vase = new THREE.LatheGeometry(
          [
            [0.0, 0],
            [0.05, 0],
            [0.07, 0.06],
            [0.06, 0.14],
            [0.03, 0.2],
            [0.035, 0.24],
          ].map(([x, y]) => new THREE.Vector2(x, y)),
          32,
        )
        add(scene, vase, standard("#2f5e5a", 0.35), [2.45, 2.0375, 0.13])
      }

      // Headphones dropped on the rug.
      {
        const phones = group("headphones", [0.85, 0.008, 1.3], -0.5)
        const black = standard("#1a1a1c", 0.5)
        add(phones, new THREE.TorusGeometry(0.09, 0.011, 10, 32, Math.PI), black, [0, 0.03, 0], [-Math.PI / 2 + 0.25, 0, 0])
        for (const x of [-0.09, 0.09]) {
          add(phones, cylinder(0.045, 0.045, 0.03, 28), black, [x, 0.03, 0.005], [0, 0, Math.PI / 2])
          add(
            phones,
            new THREE.TorusGeometry(0.035, 0.012, 10, 28),
            standard("#d8743a", 0.9),
            [x - Math.sign(x) * 0.02, 0.03, 0.005],
            [0, Math.PI / 2, 0],
          )
        }
      }

      // Floor lamp.
      const shadeMaterial = new THREE.MeshStandardMaterial({
        color: "#eadbb9",
        emissive: "#ffc27a",
        emissiveIntensity: 1.1,
        roughness: 0.9,
        side: THREE.DoubleSide,
      })
      {
        const lamp = group("lamp", [2.0, 0, 0.85])
        const brass = standard("#8a6a3a", 0.35, { metalness: 0.8 })
        add(lamp, cylinder(0.15, 0.17, 0.03, 32), standard("#1a1714", 0.5, { metalness: 0.5 }), [0, 0.015, 0])
        add(lamp, cylinder(0.011, 0.011, 1.56, 10), brass, [0, 0.8, 0])
        const shade = add(lamp, cylinder(0.16, 0.23, 0.3, 40, true), shadeMaterial, [0, 1.7, 0])
        shade.castShadow = false
        add(
          lamp,
          new THREE.SphereGeometry(0.04, 16, 12),
          new THREE.MeshBasicMaterial({ color: "#fff1d6", toneMapped: false }),
          [0, 1.63, 0],
        )
        focusParts.set("lamp", [shade])
      }

      // Armchair in the foreground, turned towards the TV.
      {
        const chair = group("armchair", [-1.3, 0, 2.35], 2.5)
        const fabric = standard("#59603c", 0.95)
        const frame = standard("#3b2414", 0.5)
        // Aimed at by its cushions; the frame reaches right out of the picture.
        focusParts.set("armchair", [
          add(chair, rounded(0.7, 0.14, 0.66, 0.05), fabric, [0, 0.42, 0]),
          add(chair, rounded(0.68, 0.62, 0.13, 0.05), fabric, [0, 0.78, -0.33], [-0.2, 0, 0]),
        ])
        for (const x of [-0.39, 0.39]) {
          add(chair, box(0.06, 0.04, 0.74), frame, [x, 0.58, 0.02])
          add(chair, box(0.045, 0.6, 0.045), frame, [x, 0.3, 0.33], [0.12, 0, 0])
          add(chair, box(0.045, 0.62, 0.045), frame, [x, 0.33, -0.3], [-0.18, 0, 0])
          add(chair, box(0.05, 0.05, 0.64), frame, [x, 0.33, 0])
        }
      }

      // ------------------------------------------------------------ light
      const hemi = new THREE.HemisphereLight("#ffd8b0", "#1c100a", 0.55)
      scene.add(hemi)
      const moon = new THREE.DirectionalLight("#8ea4e0", 0.35)
      moon.position.set(-4, 3, 5)
      scene.add(moon)
      const lampLight = new THREE.PointLight("#ffb46b", 7, 8, 1.5)
      lampLight.position.set(2.0, 1.66, 0.85)
      lampLight.castShadow = !software
      lampLight.shadow.mapSize.set(small ? 512 : 1024, small ? 512 : 1024)
      lampLight.shadow.bias = -0.002
      lampLight.shadow.radius = 4
      scene.add(lampLight)
      const shelfLight = new THREE.PointLight("#ffbf80", 1.2, 4, 2)
      shelfLight.position.set(-1.9, 2.6, 0.8)
      scene.add(shelfLight)
      const white = new THREE.Color("#ffffff")
      const tvLight = new THREE.PointLight("#6f8cff", 1.6, 4.5, 1.6)
      tvLight.position.set(-0.05, 0.92, 1.0)
      scene.add(tvLight)
      const wallGlow = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 2.6),
        new THREE.MeshBasicMaterial({
          map: texture(glowCanvas("rgba(255,170,90,0.55)")),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0.35,
        }),
      )
      wallGlow.position.set(2.0, 1.75, 0.012)
      scene.add(wallGlow)

      // Dust drifting through the lamplight.
      const dustCount = 160
      const dustPositions = new Float32Array(dustCount * 3)
      const dustRandom = seeded(29)
      for (let i = 0; i < dustCount; i++) {
        dustPositions.set([1.4 + dustRandom() * 2.2, 0.3 + dustRandom() * 2.2, 0.3 + dustRandom() * 1.6], i * 3)
      }
      const dustGeometry = new THREE.BufferGeometry()
      dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3))
      const dust = new THREE.Points(
        dustGeometry,
        new THREE.PointsMaterial({
          color: "#ffd9a8",
          size: 0.008,
          transparent: true,
          opacity: 0.6,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      )
      scene.add(dust)

      // ------------------------------------------------------------ post
      const composer = new EffectComposer(renderer)
      composer.setPixelRatio(pixelRatio)
      composer.addPass(new RenderPass(scene, camera))
      composer.addPass(new OutputPass())
      const vhs = new ShaderPass({
        ...VHS_SHADER,
        uniforms: THREE.UniformsUtils.clone(VHS_SHADER.uniforms),
      })
      composer.addPass(vhs)
      const u = vhs.uniforms as Record<string, { value: number | number[] }>
      if (reduce) {
        u.uWarp.value = 0
        u.uGrain.value = 0.04
      }
      callbacks.current.onProgress(0.7)

      // ------------------------------------------------------------ hover
      // Hovering warms an object's materials slightly. They start with no glow, so leaving sets it back to zero.
      const glows = new Map<ObjectId, THREE_NS.MeshStandardMaterial[]>()
      for (const [id, g] of objects) {
        const list = new Set<THREE_NS.MeshStandardMaterial>()
        g.traverse((child) => {
          const mesh = child as THREE_NS.Mesh
          if (!mesh.isMesh) return
          for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
            const m = material as THREE_NS.MeshStandardMaterial
            if (!m.isMeshStandardMaterial || m === shadeMaterial) continue
            m.emissive.set("#ffb874")
            m.emissiveIntensity = 0
            list.add(m)
          }
        })
        glows.set(id, [...list])
      }
      let highlighted: ObjectId | null = null
      const highlight = (id: ObjectId | null) => {
        if (id === highlighted) return
        if (highlighted)
          gsap.to(glows.get(highlighted) ?? [], {
            emissiveIntensity: 0,
            duration: T(0.25),
            overwrite: true,
          })
        highlighted = id
        if (id)
          gsap.to(glows.get(id) ?? [], {
            emissiveIntensity: 0.09,
            duration: T(0.25),
            overwrite: true,
          })
      }

      // ------------------------------------------------------------ targets
      // Eight corners for each thing with an element over it; projected every frame.
      const corners = new Map<TargetId, THREE_NS.Vector3[]>()
      const boxCorners = (b: THREE_NS.Box3) => {
        const list: THREE_NS.Vector3[] = []
        for (const x of [b.min.x, b.max.x])
          for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) list.push(new THREE.Vector3(x, y, z))
        return list
      }
      // Parts inside groups need their world positions worked out before they're measured.
      scene.updateMatrixWorld(true)
      for (const [id, g] of objects) {
        const b = new THREE.Box3()
        for (const part of focusParts.get(id) ?? [g]) b.expandByObject(part)
        // The TV's own target is its body, not the aerial.
        if (id === "tv")
          b.set(
            new THREE.Vector3(TV.x - TV.w / 2, TV.y - TV.h / 2, TV.z - TV.d / 2),
            new THREE.Vector3(TV.x + TV.w / 2, TV.y + TV.h / 2, TV.z + TV.d / 2),
          )
        corners.set(id, boxCorners(b))
      }
      // A rectangle on the TV's front, from pixels on its texture.
      const front = TV.z + TV.d / 2 + 0.003
      const frontRect = (x: number, y: number, w: number, h: number) => {
        const toX = (px: number) => TV.x + (px / TV_FRONT.width - 0.5) * TV.w
        const toY = (py: number) => TV.y + (0.5 - py / TV_FRONT.height) * TV.h
        return [
          new THREE.Vector3(toX(x), toY(y), front),
          new THREE.Vector3(toX(x + w), toY(y), front),
          new THREE.Vector3(toX(x), toY(y + h), front),
          new THREE.Vector3(toX(x + w), toY(y + h), front),
        ]
      }
      for (const [part, rect] of Object.entries(TV_PARTS) as [TvPart, [number, number, number, number]][])
        corners.set(`tv-${part}`, frontRect(...rect))
      corners.set("tv-note", frontRect(470, 440, 130, 44))
      corners.set("tv-glass", [
        new THREE.Vector3(TV.x - GLASS.w / 2, TV.y + GLASS.y - GLASS.h / 2, TV.z + GLASS.z),
        new THREE.Vector3(TV.x + GLASS.w / 2, TV.y + GLASS.y + GLASS.h / 2, TV.z + GLASS.z),
      ])

      const projected = new THREE.Vector3()
      const layoutTargets = (width: number, height: number) => {
        const map = targets.current
        if (!map) return
        for (const [id, list] of corners) {
          const el = map.get(id)
          if (!el) continue
          let minX = Infinity
          let minY = Infinity
          let maxX = -Infinity
          let maxY = -Infinity
          let behind = false
          for (const corner of list) {
            projected.copy(corner).project(camera)
            if (projected.z > 1) behind = true
            const px = ((projected.x + 1) / 2) * width
            const py = ((1 - projected.y) / 2) * height
            minX = Math.min(minX, px)
            maxX = Math.max(maxX, px)
            minY = Math.min(minY, py)
            maxY = Math.max(maxY, py)
          }
          // Something partly off the edge is trimmed to the part you can see, so its middle is on screen.
          if (!behind && maxX > 0 && minX < width && maxY > 0 && minY < height) {
            minX = Math.max(0, minX)
            maxX = Math.min(width, maxX)
            minY = Math.max(0, minY)
            maxY = Math.min(height, maxY)
          }
          // At least 32px across, so small things stay easy to hit.
          const w = Math.max(32, maxX - minX)
          const h = Math.max(32, maxY - minY)
          const x = (minX + maxX) / 2 - w / 2
          const y = (minY + maxY) / 2 - h / 2
          el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
          el.style.width = `${Math.round(w)}px`
          el.style.height = `${Math.round(h)}px`
          const off = behind || x + w < 0 || x > width || y + h < 0 || y > height
          if (off) el.dataset.offscreen = ""
          else delete el.dataset.offscreen
        }
      }

      // ------------------------------------------------------------ camera
      const look = new THREE.Vector3()
      const cam = { ...roomView(1.6), pan: 0 }
      let panLimit = 0
      let panTarget = 0
      let view: View = "room"
      let leaning = false

      const viewFor = (next: View) => {
        const aspect = camera.aspect
        const portrait = aspect < 1
        if (next === "tv") {
          // The set in the middle, a little high so the caption below has room.
          const v = frameRect(TV.x, TV.y, TV.z + TV.d / 2, TV.w, TV.h, portrait ? 0.9 : 0.62, portrait ? 0.5 : 0.66, aspect, 34)
          return { ...v, y: v.y - 0.04, ly: v.ly - 0.04, pan: 0 }
        }
        if (next === "screen")
          return {
            ...frameRect(TV.x, TV.y + GLASS.y, TV.z + GLASS.z, GLASS.w, GLASS.h, 0.94, 0.86, aspect, 30),
            pan: 0,
          }
        const r = roomView(aspect)
        return {
          x: r.x,
          y: r.y,
          z: r.z,
          lx: r.lx,
          ly: r.ly,
          lz: r.lz,
          fov: r.fov,
        }
      }
      // Camera moves run on the clock rather than on frames, so a slow device still arrives on time.
      // The host says whether the camera is moving, for anything that needs to wait for it.
      type CamKey = keyof typeof cam
      let flight: { from: typeof cam; to: Partial<typeof cam>; start: number; ms: number } | null = null
      host.dataset.camera = "still"
      const moveTo = (target: Partial<typeof cam>, duration: number) => {
        flight = { from: { ...cam }, to: target, start: performance.now(), ms: T(duration) * 1000 }
        host.dataset.camera = "moving"
      }
      const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
      const fly = () => {
        if (!flight) return
        const k = flight.ms ? Math.min(1, (performance.now() - flight.start) / flight.ms) : 1
        const e = easeInOut(k)
        for (const key of Object.keys(flight.to) as CamKey[]) cam[key] = flight.from[key] + (flight.to[key]! - flight.from[key]) * e
        if (k === 1) {
          flight = null
          host.dataset.camera = "still"
        }
      }
      const setLeaning = (next: boolean) => {
        if (leaning === next) return
        leaning = next
        callbacks.current.onLean(next)
      }

      // Leaning in: the camera moves part of the way towards the spot and looks right at it.
      const raycaster = new THREE.Raycaster()
      const leanIn = (clientX: number, clientY: number) => {
        const rect = host.getBoundingClientRect()
        const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
        raycaster.setFromCamera(ndc, camera)
        const hit = raycaster.intersectObjects(scene.children, true).find((h) => (h.object as THREE_NS.Mesh).isMesh && h.object !== dust)
        if (!hit) return
        const home = viewFor("room")
        const from = new THREE.Vector3(home.x + cam.pan, home.y, home.z)
        const spot = hit.point
        const amount = Math.min(0.55, Math.max(0.3, 1 - 2.2 / from.distanceTo(spot)))
        const pos = from.clone().lerp(spot, amount)
        moveTo(
          {
            x: pos.x - cam.pan,
            y: pos.y,
            z: pos.z,
            lx: spot.x - cam.pan,
            ly: spot.y,
            lz: spot.z,
            fov: home.fov,
          },
          1.4,
        )
        setLeaning(true)
      }
      const leanOut = () => {
        if (!leaning) return
        moveTo(viewFor("room"), 1.1)
        setLeaning(false)
      }

      // ------------------------------------------------------------ lamp
      let lampOn = true
      const setLamp = (on: boolean) => {
        if (on === lampOn) return
        lampOn = on
        const d = T(0.35)
        const lit = (level: number) => {
          lampLight.intensity = 7 * level
          shadeMaterial.emissiveIntensity = 0.02 + 1.08 * level
          ;(wallGlow.material as THREE_NS.MeshBasicMaterial).opacity = 0.35 * level
        }
        if (on && !reduce) {
          // A tired bulb: it flickers before it settles.
          const flicker = { level: 0 }
          gsap
            .timeline({ onUpdate: () => lit(flicker.level) })
            .to(flicker, { level: 0.7, duration: 0.05 })
            .to(flicker, { level: 0.05, duration: 0.06 })
            .to(flicker, { level: 0.9, duration: 0.05 }, "+=0.08")
            .to(flicker, { level: 0.2, duration: 0.05 })
            .to(flicker, { level: 1, duration: 0.25 }, "+=0.06")
        } else {
          gsap.to(lampLight, { intensity: on ? 7 : 0, duration: d })
          gsap.to(shadeMaterial, {
            emissiveIntensity: on ? 1.1 : 0.02,
            duration: d,
          })
          gsap.to(wallGlow.material, { opacity: on ? 0.35 : 0, duration: d })
        }
        gsap.to(shelfLight, { intensity: on ? 1.2 : 0.15, duration: d })
        gsap.to(hemi, { intensity: on ? 0.55 : 0.12, duration: d })
        gsap.to(moon, { intensity: on ? 0.35 : 0.5, duration: d })
        gsap.to(dust.material, { opacity: on ? 0.6 : 0.12, duration: d })
      }

      // ------------------------------------------------------------ cut-outs
      // Each memory photographed on its own against nothing, for the notes and the notebook.
      const cutouts: Partial<Record<MemoryId, string>> = {}
      try {
        const size = 360
        const photographer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          preserveDrawingBuffer: true,
        })
        photographer.setSize(size, size, false)
        photographer.setPixelRatio(1)
        photographer.outputColorSpace = THREE.SRGBColorSpace
        photographer.toneMapping = THREE.ACESFilmicToneMapping
        photographer.toneMappingExposure = 1.25
        photographer.setClearColor(0x000000, 0)
        const background = scene.background
        scene.background = null
        const shown = new Map(scene.children.map((child) => [child, child.visible]))
        const key = new THREE.DirectionalLight("#fff1dc", 2.2)
        const fill = new THREE.AmbientLight("#ffe6cc", 0.9)
        scene.add(key, fill)
        const shot = new THREE.PerspectiveCamera(26, 1, 0.01, 20)
        for (const memory of memories) {
          const g = objects.get(memory.id)
          if (!g) continue
          for (const child of scene.children)
            child.visible = child === g || child === key || child === fill || (child as THREE_NS.Light).isLight === true
          const sphere = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere())
          const low = sphere.center.y < 0.3 && memory.id !== "armchair"
          const dir = new THREE.Vector3(0.18, low ? 1.1 : 0.32, 1).normalize()
          const distance = (sphere.radius / Math.sin(((shot.fov / 2) * Math.PI) / 180)) * 1.02
          shot.position.copy(sphere.center).addScaledVector(dir, distance)
          shot.lookAt(sphere.center)
          key.position.copy(shot.position).add(new THREE.Vector3(-1, 1.5, 0.5))
          key.target.position.copy(sphere.center)
          key.target.updateMatrixWorld()
          photographer.render(scene, shot)
          cutouts[memory.id] = photographer.domElement.toDataURL("image/png")
        }
        for (const [child, visible] of shown) child.visible = visible
        scene.remove(key, fill)
        key.dispose()
        fill.dispose()
        scene.background = background
        photographer.dispose()
        photographer.forceContextLoss()
      } catch {
        // Notes still open without their picture.
      }
      if (disposed) return
      callbacks.current.onProgress(1)

      // ------------------------------------------------------------ pointer
      const aim = { x: 0, y: 0 }
      let mouseLook = false
      let drag: { x: number; pan: number } | null = null
      let press: { x: number; y: number; at: number; type: string } | null = null
      const onPointerMove = (event: PointerEvent) => {
        const rect = host.getBoundingClientRect()
        if (event.pointerType === "mouse") {
          aim.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2
          aim.y = ((event.clientY - rect.top) / rect.height - 0.5) * 2
          mouseLook = true
        } else if (drag && view === "room" && !leaning) {
          const visibleWidth = 2 * cam.z * Math.tan((cam.fov * Math.PI) / 360) * camera.aspect
          panTarget = Math.max(-panLimit, Math.min(panLimit, drag.pan - ((event.clientX - drag.x) / rect.width) * visibleWidth))
        }
      }
      const onPointerDown = (event: PointerEvent) => {
        press = {
          x: event.clientX,
          y: event.clientY,
          at: event.timeStamp,
          type: event.pointerType,
        }
        if (event.pointerType !== "mouse") drag = { x: event.clientX, pan: panTarget }
      }
      // A tap or click that didn't drag: on touch it goes to the nearest thing within reach, otherwise the room leans.
      const onPointerUp = (event: PointerEvent) => {
        drag = null
        const was = press
        press = null
        if (!was || event.target !== renderer.domElement) return
        if (Math.hypot(event.clientX - was.x, event.clientY - was.y) > 8 || event.timeStamp - was.at > 600) return
        if (was.type !== "mouse") {
          let best: HTMLElement | null = null
          let bestDistance = 44
          for (const el of targets.current?.values() ?? []) {
            if (!(el instanceof HTMLButtonElement) || el.dataset.offscreen !== undefined || el.closest("[inert]")) continue
            const r = el.getBoundingClientRect()
            if (!r.width) continue
            const dx = Math.max(r.left - event.clientX, 0, event.clientX - r.right)
            const dy = Math.max(r.top - event.clientY, 0, event.clientY - r.bottom)
            const d = Math.hypot(dx, dy)
            if (d < bestDistance) {
              bestDistance = d
              best = el
            }
          }
          if (best) {
            best.click()
            return
          }
        }
        if (view !== "room") return
        if (leaning) leanOut()
        else leanIn(event.clientX, event.clientY)
      }
      const onPointerCancel = () => {
        drag = null
        press = null
      }
      window.addEventListener("pointermove", onPointerMove, { passive: true })
      host.addEventListener("pointerdown", onPointerDown)
      window.addEventListener("pointerup", onPointerUp)
      window.addEventListener("pointercancel", onPointerCancel)

      // ------------------------------------------------------------ warm-up
      // The picture fades in over 1.4s while the tape's warp settles, timed by the clock.
      let warmUp: { start: number; done: () => void } | null = null
      const warm = () => {
        if (!warmUp) return
        const t = reduce ? 10 : (performance.now() - warmUp.start) / 1000
        const fade = Math.min(1, t / 1.4)
        u.uFade.value = fade * fade
        const settle = Math.min(1, Math.max(0, (t - 0.3) / 1.6))
        u.uWarp.value = reduce ? 0 : 1 + (0.08 - 1) * (1 - (1 - settle) ** 2)
        if (fade === 1 && settle === 1) {
          warmUp.done()
          warmUp = null
        }
      }

      // ------------------------------------------------------------ handle
      handleRef.current = {
        view: (next) => {
          if (next === view) return
          const from = view
          view = next
          setLeaning(false)
          moveTo(viewFor(next), next === "screen" || from === "screen" ? 1.2 : 1.6)
        },
        leanOut,
        setLamp,
        setScreen: (state) => {
          if (state.project?.id !== screenState.project?.id || state.show !== screenState.show) screenState.position = 0
          screenState.mode = state.mode
          screenState.project = state.project
          screenState.show = state.show
        },
        seek: (seconds) => {
          screenState.position = Math.max(0, screenState.position + seconds)
        },
        highlight,
        reveal: (id) => {
          if (view !== "room" || leaning || panLimit === 0) return
          const center = new THREE.Box3().setFromObject(objects.get(id)!).getCenter(new THREE.Vector3())
          mouseLook = false
          panTarget = Math.max(-panLimit, Math.min(panLimit, center.x * 0.9))
        },
        intro: () =>
          new Promise<void>((resolve) => {
            warmUp = { start: performance.now(), done: resolve }
          }),
      }

      // ------------------------------------------------------------ loop
      let width = 1
      let height = 1
      const resize = () => {
        width = host.clientWidth
        height = host.clientHeight
        if (!width || !height) return
        renderer.setSize(width, height, false)
        composer.setSize(width, height)
        const size = renderer.getDrawingBufferSize(new THREE.Vector2())
        u.uRes.value = [size.x, size.y]
        camera.aspect = width / height
        panLimit = roomView(camera.aspect).panLimit
        panTarget = Math.max(-panLimit, Math.min(panLimit, panTarget))
        flight = null
        host.dataset.camera = "still"
        if (leaning) setLeaning(false)
        Object.assign(cam, viewFor(view))
      }
      const resizeObserver = new ResizeObserver(resize)
      resizeObserver.observe(host)
      resize()

      const sway = { x: 0, y: 0 }
      let frame = 0
      let lastPaint = 0
      let lastTick = 0
      let visible = true
      const tick = (ms: number) => {
        const now = ms / 1000
        const elapsed = lastTick ? now - lastTick : 0
        const dt = Math.min(0.1, elapsed)
        lastTick = now
        // Easing towards a target by the clock: the same glide at any frame rate.
        const follow = (rate: number) => (reduce ? 1 : 1 - Math.exp(-elapsed * rate))
        // The tape moves while it plays, races while it winds, and holds still when paused.
        const speed = { play: 1, rew: -12, ff: 12 }[screenState.mode as "play" | "rew" | "ff"] ?? 0
        screenState.position = Math.max(0, screenState.position + dt * speed)
        if (!reduce) {
          sway.x += (aim.x - sway.x) * follow(3)
          sway.y += (aim.y - sway.y) * follow(3)
          record.rotation.y = -now * 3.5
          const p = dust.geometry.attributes.position as THREE_NS.BufferAttribute
          for (let i = 0; i < dustCount; i++) {
            let y = p.getY(i) + 0.0009 * Math.sin(i + now * 0.4)
            if (y > 2.6) y = 0.3
            p.setY(i, y)
            p.setX(i, p.getX(i) + Math.sin(now * 0.3 + i) * 0.0003)
          }
          p.needsUpdate = true
        }
        // Mouse look pans the room on screens too narrow to show it all.
        const roaming = view === "room" && !leaning
        if (mouseLook && roaming) panTarget = aim.x * panLimit
        if (roaming) cam.pan += (panTarget - cam.pan) * follow(5)
        else if (view !== "room") cam.pan += (0 - cam.pan) * follow(5)
        // Close to the TV the camera holds still, so its buttons stay put under the pointer.
        const swayScale = view === "room" ? 1 : 0
        const swayX = sway.x * 0.12 * swayScale
        const swayY = sway.y * 0.06 * swayScale
        fly()
        camera.position.set(cam.x + cam.pan + swayX, cam.y - swayY, cam.z)
        look.set(cam.lx + cam.pan + swayX * 0.4, cam.ly - swayY * 0.4, cam.lz)
        camera.lookAt(look)
        camera.fov = cam.fov
        camera.updateProjectionMatrix()
        // The TV's picture at 30 frames a second, and its light on the room.
        if (now - lastPaint > 1 / 30) {
          lastPaint = now
          screen.paint(screenState, now)
          screenTexture.needsUpdate = true
          const mode = screenState.mode
          const flicker = reduce ? 0 : Math.random() * 0.25
          const noisy = mode === "search" || mode === "rew" || mode === "ff" || mode === "eject"
          tvLight.intensity = mode === "off" ? 0 : noisy ? 1.1 + flicker * 2 : mode === "idle" ? 1.6 : 1.2 + flicker
          // Blue for the empty screen, grey static, and a tint from the film's background otherwise.
          tvLight.color.set(mode === "idle" || !screenState.project ? "#4f6dff" : noisy ? "#c8d0ff" : screenState.project.palette[0])
          tvLight.color.lerp(white, 0.45)
        }
        u.uTime.value = reduce ? 0 : now
        warm()
        layoutTargets(width, height)
        composer.render()
        if (visible && !document.hidden) frame = requestAnimationFrame(tick)
      }
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
        cancelAnimationFrame(frame)
        if (visible) frame = requestAnimationFrame(tick)
      })
      io.observe(host)
      const onVisibility = () => {
        cancelAnimationFrame(frame)
        if (visible && !document.hidden) frame = requestAnimationFrame(tick)
      }
      document.addEventListener("visibilitychange", onVisibility)
      frame = requestAnimationFrame(tick)
      callbacks.current.onReady({ ok: true, cutouts })

      cleanup = () => {
        cancelAnimationFrame(frame)
        io.disconnect()
        resizeObserver.disconnect()
        document.removeEventListener("visibilitychange", onVisibility)
        window.removeEventListener("pointermove", onPointerMove)
        host.removeEventListener("pointerdown", onPointerDown)
        window.removeEventListener("pointerup", onPointerUp)
        window.removeEventListener("pointercancel", onPointerCancel)
        warmUp?.done()
        scene.traverse((object) => {
          const mesh = object as THREE_NS.Mesh
          mesh.geometry?.dispose()
          const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []
          for (const material of materials) {
            ;(material as THREE_NS.MeshStandardMaterial).map?.dispose()
            material.dispose()
          }
        })
        composer.dispose()
        renderer.dispose()
        renderer.domElement.remove()
        handleRef.current = null
      }
    }

    void start()
    return () => {
      disposed = true
      cleanup()
    }
  }, [handleRef, targets, hand])

  return <div ref={ref} className={cn("absolute inset-0 touch-none", className)} />
}
