import * as React from "react"
import * as THREE from "three"
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js"
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js"
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js"
import { OutputPass } from "three/addons/postprocessing/OutputPass.js"
import { RenderPass } from "three/addons/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js"

import {
  box,
  buildCar,
  buildFigure,
  buildGun,
  buildTyre,
  buildTyreStack,
  materials,
  pose,
  setRod,
} from "@/registry/default/blocks/pit-stop/components/pit-stop-models"
import { palette, stopAt, TYRE_RADIUS, type PitPlan, type StopFrame } from "@/registry/default/blocks/pit-stop/components/pit-stop-scene"
import { easeInOut, span } from "@/registry/default/ui/scroll-story"

/** Where the camera is: following the story, or watching the front left corner for the game. */
export type Shot = "story" | "corner"

/* --------------------------------------------------------------------- camera */

interface Key {
  t: number
  /** The point the camera looks at. */
  target: [number, number, number]
  /** Where the camera is around that point: the angle in degrees (0 is in front of the car, 90 the garage side), how far, and how high. */
  angle: number
  distance: number
  height: number
}

/**
 * The story's camera, keyed to seconds of the stop: low down the lane as the car comes in, over the pit
 * wall as it stops, round the nose into the garage, round the back, then overhead as it goes.
 */
const STORY_KEYS: Key[] = [
  { t: -3.2, target: [-6, 0.6, 0], angle: -10, distance: 17, height: 2.3 },
  { t: -1.0, target: [-2, 0.5, 0], angle: -15, distance: 11, height: 2.5 },
  { t: 0, target: [0, 0.3, 0], angle: -45, distance: 10, height: 4.2 },
  { t: 0.55, target: [1, 0.4, -0.3], angle: -20, distance: 7.8, height: 2.6 },
  { t: 1.1, target: [0.3, 0.45, 0], angle: 70, distance: 7.5, height: 2.9 },
  { t: 1.7, target: [0, 0.3, 0], angle: 160, distance: 7, height: 4.0 },
  { t: 2.15, target: [0.5, 0, 0], angle: 100, distance: 2.5, height: 15 },
  { t: 2.7, target: [2, 0, 0], angle: -60, distance: 10, height: 8 },
  { t: 4, target: [4, 0, 0], angle: -40, distance: 13, height: 7 },
]

/** On narrow screens the camera stands further out, so it circles by the pit wall side, where there are no garage walls to get behind. */
const NARROW_KEYS: Key[] = STORY_KEYS.map((key) => (key.t === 1.1 ? { ...key, angle: -5 } : key.t === 1.7 ? { ...key, angle: -165 } : key))

/** The camera at `t`, orbiting between keys; `back` moves it further out for narrow screens. */
function cameraAt(keys: Key[], t: number, back: number) {
  let index = 0
  while (index < keys.length - 2 && t > keys[index + 1].t) index++
  const a = keys[index]
  const b = keys[index + 1]
  const k = easeInOut(span(t, a.t, b.t))
  const mixed = (p: number, q: number) => p + (q - p) * k
  const target = new THREE.Vector3(...a.target).lerp(new THREE.Vector3(...b.target), k)
  const angle = (mixed(a.angle, b.angle) * Math.PI) / 180
  const distance = mixed(a.distance, b.distance) * back
  // Further out it also goes higher, so it stays above the garage walls as it circles.
  const height = target.y + (mixed(a.height, b.height) - target.y) * back + (back - 1) * 4
  const position = new THREE.Vector3(target.x + Math.cos(angle) * distance, height, target.z + Math.sin(angle) * distance)
  return { position, target }
}

/* ---------------------------------------------------------------------- world */

/** A seeded random number generator, so every visit looks the same. */
function seeded(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
}

function canvasTexture(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (ctx) paint(ctx)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** Asphalt: dark, with a fine speckle of lighter and darker stones. */
function asphaltTexture() {
  const random = seeded(7)
  const texture = canvasTexture(512, 512, (ctx) => {
    ctx.fillStyle = "#121415"
    ctx.fillRect(0, 0, 512, 512)
    for (let index = 0; index < 22000; index++) {
      const shade = 10 + Math.floor(random() * 26)
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 3})`
      ctx.fillRect(random() * 512, random() * 512, 1 + random() * 1.6, 1 + random() * 1.6)
    }
  })
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(16, 7)
  return texture
}

/** Rubber laid down by cars braking into their boxes: streaks along the lane. */
function skidTexture() {
  const random = seeded(11)
  const texture = canvasTexture(1024, 64, (ctx) => {
    for (let index = 0; index < 60; index++) {
      const y = 8 + random() * 48
      const start = random() * 1024
      const gradient = ctx.createLinearGradient(start, 0, start + 200 + random() * 500, 0)
      const alpha = 0.15 + random() * 0.35
      gradient.addColorStop(0, "rgba(0,0,0,0)")
      gradient.addColorStop(0.3, `rgba(0,0,0,${alpha})`)
      gradient.addColorStop(1, "rgba(0,0,0,0)")
      ctx.fillStyle = gradient
      ctx.fillRect(start, y, 700, 1 + random() * 3)
    }
  })
  texture.wrapS = THREE.RepeatWrapping
  texture.repeat.set(6, 1)
  return texture
}

/** A soft dark blob, for the shadow right under the car where the light can't reach. */
function contactTexture() {
  return canvasTexture(256, 128, (ctx) => {
    const gradient = ctx.createRadialGradient(128, 64, 4, 128, 64, 128)
    gradient.addColorStop(0, "rgba(0,0,0,0.75)")
    gradient.addColorStop(0.55, "rgba(0,0,0,0.45)")
    gradient.addColorStop(1, "rgba(0,0,0,0)")
    ctx.fillStyle = gradient
    ctx.save()
    ctx.scale(1, 0.5)
    ctx.fillRect(0, 0, 256, 256)
    ctx.restore()
  })
}

/** The team's name on the garage's back wall. */
function wallTexture() {
  return canvasTexture(1024, 160, (ctx) => {
    ctx.fillStyle = "#15181a"
    ctx.fillRect(0, 0, 1024, 160)
    ctx.fillStyle = palette.go
    ctx.fillRect(0, 150, 1024, 4)
    ctx.fillStyle = "#d9dcd9"
    ctx.font = "600 64px system-ui, sans-serif"
    ctx.textBaseline = "middle"
    ctx.fillText("VIREO RACING", 48, 78)
  })
}

/** The pit box in 3D. Call `render` with a moment of the stop whenever it should be drawn. */
export class PitWorld {
  private renderer: THREE.WebGLRenderer
  private composer: EffectComposer
  private occlusion: GTAOPass
  /** 2 draws with ambient occlusion and bloom, 1 with bloom only, 0 straight to the screen. */
  private quality = 2
  private frames = 0
  private slowFrames = 0
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(34, 1, 0.1, 140)
  private m = materials()
  private car: THREE.Group
  private contact: THREE.Mesh
  private tyres = new Map<string, THREE.Group>()
  private figures = new Map<string, THREE.Group>()
  private guns = new Map<string, THREE.Group>()
  private hoses = new Map<string, THREE.Mesh>()
  private bars = new Map<string, THREE.Mesh>()
  private releaseLight: THREE.PointLight
  private release: THREE.Group
  private environment: THREE.WebGLRenderTarget
  private width = 1
  private height = 1

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" })
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 0.92
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    const background = new THREE.Color(palette.asphalt)
    this.scene.background = background
    this.scene.fog = new THREE.Fog(background, 22, 60)

    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.environment = pmrem.fromScene(new RoomEnvironment(), 0.04)
    pmrem.dispose()
    this.scene.environment = this.environment.texture
    this.scene.environmentIntensity = 0.3

    this.buildLane()
    this.buildGarage()
    this.buildLights()
    this.car = buildCar(this.m)
    this.car.traverse((node) => {
      node.castShadow = true
      node.receiveShadow = true
    })
    this.scene.add(this.car)
    this.contact = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 2.6),
      new THREE.MeshBasicMaterial({ map: contactTexture(), transparent: true, depthWrite: false }),
    )
    this.contact.rotation.x = -Math.PI / 2
    this.contact.position.y = 0.006
    this.contact.renderOrder = 1
    this.scene.add(this.contact)

    // The overhead gantry the guns' air lines hang from, with the release light out over the nose.
    this.release = new THREE.Group()
    const steel = this.m.steel
    for (const x of [-1.9, 1.9]) this.release.add(box(steel, [0.14, 0.14, 6.6], [x, 3.75, 0.1]))
    for (const z of [-2.9, 0, 3.0]) this.release.add(box(steel, [3.94, 0.12, 0.12], [0, 3.75, z]))
    this.release.add(box(steel, [2.3, 0.12, 0.12], [3.0, 3.75, 0]))
    for (const [x, z] of [
      [1.9, -1.6],
      [1.9, 1.6],
      [-1.9, -1.6],
      [-1.9, 1.6],
    ]) {
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 20), this.m.gun)
      reel.rotation.x = Math.PI / 2
      reel.position.set(x, 3.6, z)
      this.release.add(reel)
    }
    this.release.add(box(steel, [0.04, 0.5, 0.04], [4.05, 3.45, 0]))
    this.release.add(box(this.m.chest, [0.22, 0.42, 0.7], [4.05, 3.0, 0], undefined, 0.03))
    for (const z of [-0.2, 0.2]) {
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.1, 28), this.m.lens)
      lens.rotation.y = -Math.PI / 2
      lens.position.set(3.935, 3.0, z)
      this.release.add(lens)
    }
    this.releaseLight = new THREE.PointLight(palette.go, 0, 8, 2)
    this.releaseLight.position.set(3.6, 3.0, 0)
    this.release.add(this.releaseLight)
    this.release.traverse((node) => (node.castShadow = true))
    this.scene.add(this.release)

    // Rendered with ambient occlusion for the soft dark where things meet, and a little bloom on the lights.
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })
    this.composer = new EffectComposer(this.renderer, target)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.occlusion = new GTAOPass(this.scene, this.camera, 1, 1)
    this.occlusion.blendIntensity = 0.9
    this.occlusion.updateGtaoMaterial({ radius: 0.5, distanceExponent: 1.2, thickness: 1, scale: 1.1, samples: 12, distanceFallOff: 1 })
    this.composer.addPass(this.occlusion)
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.26, 0.45, 1.05))
    this.composer.addPass(new OutputPass())
  }

  private add(mesh: THREE.Object3D, shadows: "cast" | "receive" | "both" | "none" = "both") {
    mesh.traverse((node) => {
      node.castShadow = shadows === "cast" || shadows === "both"
      node.receiveShadow = shadows === "receive" || shadows === "both"
    })
    this.scene.add(mesh)
    return mesh
  }

  private paintLine(x0: number, x1: number, z0: number, z1: number) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(x1 - x0) || 0.08, Math.abs(z1 - z0) || 0.08), this.m.line)
    line.rotation.x = -Math.PI / 2
    line.position.set((x0 + x1) / 2, 0.004, (z0 + z1) / 2)
    this.add(line, "receive")
  }

  private buildLane() {
    const m = this.m
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 36),
      new THREE.MeshStandardMaterial({ map: asphaltTexture(), roughness: 0.88, color: "#ffffff" }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.position.z = 1
    this.add(ground, "receive")

    // Rubber streaks where cars brake into their boxes, along each wheel's line.
    const skid = new THREE.MeshBasicMaterial({ map: skidTexture(), transparent: true, opacity: 0.55, depthWrite: false })
    for (const z of [-0.85, 0.85]) {
      const streak = new THREE.Mesh(new THREE.PlaneGeometry(90, 0.5), skid)
      streak.rotation.x = -Math.PI / 2
      streak.position.set(0, 0.003, z)
      this.scene.add(streak)
    }

    // The fast lane's edge, dashed; the box; and where each wheel should stop.
    for (let x = -45; x < 45; x += 1.6) this.paintLine(x, x + 0.9, -2.6, -2.6)
    this.paintLine(-45, 45, -3.95, -3.95)
    this.paintLine(-4.2, -4.2, -2.6, 3.2)
    this.paintLine(4.2, 4.2, -2.6, 3.2)
    this.paintLine(3.6, 3.6, -1.2, 1.2)
    for (const x of [1.6, -1.6])
      for (const z of [-0.85, 0.85]) {
        this.paintLine(x - 0.5, x + 0.5, z, z)
        this.paintLine(x, x, z - 0.3, z + 0.3)
      }

    // The pit wall, with a catch fence above it.
    this.add(box(m.wall, [90, 1.05, 0.4], [0, 0.525, -4.35]))
    this.add(box(m.steel, [90, 0.06, 0.06], [0, 1.08, -4.35]), "none")
    for (let x = -44; x <= 44; x += 4) this.add(box(m.steel, [0.06, 2.6, 0.06], [x, 2.35, -4.4]), "cast")
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(90, 2.5), m.fence)
    fence.position.set(0, 2.35, -4.4)
    this.scene.add(fence)
  }

  private buildGarage() {
    const m = this.m
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 4.4), m.garageFloor)
    floor.rotation.x = -Math.PI / 2
    floor.position.set(0, 0.002, 5.4)
    this.add(floor, "receive")
    this.paintLine(-45, 45, 3.2, 3.2)
    this.add(box(m.garageWall, [90, 4.2, 0.2], [0, 2.1, 7.6]), "receive")
    for (const x of [-32.5, -19.5, -6.5, 6.5, 19.5, 32.5]) this.add(box(m.garageWall, [0.2, 4.2, 4.4], [x, 2.1, 5.4]))
    for (const x of [-26, -13, 0, 13, 26]) for (const z of [4.4, 6.4]) this.scene.add(box(m.strip, [8.5, 0.05, 0.16], [x, 4.0, z]))

    // Our garage: the team's name on the back wall, screens, tyre stacks in blankets and tool chests.
    const name = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.0), new THREE.MeshStandardMaterial({ map: wallTexture(), roughness: 0.7 }))
    name.position.set(-1.2, 2.9, 7.49)
    name.rotation.y = Math.PI
    this.scene.add(name)
    for (const x of [3.2, 4.6]) this.scene.add(box(m.screen, [1.2, 0.7, 0.05], [x, 2.6, 7.46], undefined, 0.02))
    for (const [x, z, count] of [
      [-5.3, 4.4, 4],
      [-5.3, 5.3, 3],
      [-4.4, 6.8, 4],
      [5.4, 4.6, 3],
    ]) {
      const stack = buildTyreStack(m, count)
      stack.position.set(x, 0, z)
      this.add(stack)
    }
    for (const x of [1.4, 2.7]) this.add(box(m.chest, [1.1, 1.0, 0.55], [x, 0.5, 7.15], undefined, 0.04))
  }

  private buildLights() {
    this.scene.add(new THREE.HemisphereLight("#c4ccd0", "#0b0d0f", 0.25))
    // One pool of light over the box; everything else falls away into the dark.
    const key = new THREE.SpotLight("#fffdf8", 300, 30, 0.5, 0.8, 2)
    key.position.set(0.6, 10.5, 1.4)
    key.target.position.set(0.3, 0, 0.3)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.bias = -0.0003
    key.shadow.normalBias = 0.02
    key.shadow.radius = 4
    key.shadow.camera.near = 4
    key.shadow.camera.far = 20
    this.scene.add(key, key.target)
    const garage = new THREE.SpotLight("#eef2f0", 32, 16, 1.1, 1, 2)
    garage.position.set(0, 3.9, 5.8)
    garage.target.position.set(0, 0, 1.5)
    this.scene.add(garage, garage.target)
    const rim = new THREE.DirectionalLight("#a7bac6", 0.8)
    rim.position.set(-2, 5, -10)
    this.scene.add(rim)
  }

  resize(width: number, height: number, ratio: number) {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(this.width, this.height, false)
    this.composer.setPixelRatio(ratio)
    this.composer.setSize(this.width, this.height)
  }

  private keep<T extends THREE.Object3D>(store: Map<string, T>, id: string, make: () => T) {
    let object = store.get(id)
    if (!object) {
      object = make()
      store.set(id, object)
      this.add(object, "cast")
    }
    object.visible = true
    return object
  }

  private place(frame: StopFrame, t: number) {
    this.car.position.set(frame.carX, 0.06 * frame.lift, 0)
    this.contact.position.x = frame.carX - 0.2
    ;(this.contact.material as THREE.MeshBasicMaterial).opacity = 1 - 0.35 * frame.lift

    const used = new Set<THREE.Object3D>()
    for (const at of frame.tyres) {
      const tyre = this.keep(this.tyres, at.id, () => buildTyre(this.m, at.fresh))
      tyre.traverse((node) => (node.receiveShadow = true))
      tyre.position.set(at.x, at.y, at.z)
      tyre.rotation.set(0, 0, at.onCar ? -frame.carX / TYRE_RADIUS : 0)
      const nut = tyre.getObjectByName("nut")
      if (nut) nut.rotation.y = 0
      used.add(tyre)
    }

    for (const person of frame.crew) {
      const figure = this.keep(this.figures, person.id, () => buildFigure(this.m))
      figure.position.set(person.at.x, 0, person.at.z)
      figure.rotation.y = Math.atan2(person.facing.x - person.at.x, person.facing.z - person.at.z)
      pose(figure, person.pose, person.handUp, this.m)
      used.add(figure)
    }

    for (const gun of frame.guns) {
      // The gun points from the gunner's hands at the hub; on the nut, its socket sits on the wheel's face.
      const hub = new THREE.Vector3(gun.to.x, gun.hubY, gun.to.z)
      const hands = new THREE.Vector3(gun.from.x, 0.62, gun.from.z)
      const toward = new THREE.Vector3().subVectors(hub, hands)
      const reach = toward.length()
      toward.normalize()
      const tool = this.keep(this.guns, gun.id, () => buildGun(this.m))
      const front = gun.engaged ? reach - 0.2 : 0.45
      tool.position.copy(hands).addScaledVector(toward, front - 0.27)
      if (!gun.engaged) tool.position.y -= 0.12
      tool.lookAt(tool.position.clone().add(toward))
      used.add(tool)
      if (gun.spinning) {
        for (const tyre of this.tyres.values()) {
          if (tyre.visible && tyre.position.distanceTo(hub) < 0.05) {
            const nut = tyre.getObjectByName("nut")
            if (nut) nut.rotation.y = t * 55
          }
        }
      }
      // Its air line runs up to a reel on the gantry, sagging on the way.
      const back = tool.position.clone().addScaledVector(toward, -0.16)
      const reel = new THREE.Vector3(Math.sign(gun.to.x - frame.carX || 1) * 1.9, 3.55, Math.sign(gun.to.z) * 1.6)
      const sag = back.clone().lerp(reel, 0.5)
      sag.y = Math.min(back.y, reel.y) + 0.35
      sag.z += Math.sign(gun.to.z) * 0.5
      const hose = this.keep(this.hoses, gun.id, () => new THREE.Mesh(new THREE.BufferGeometry(), this.m.hose))
      hose.geometry.dispose()
      hose.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(back, sag, reel), 24, 0.022, 6)
      used.add(hose)
    }

    for (const bar of frame.jacks) {
      const mesh = this.keep(this.bars, bar.id, () => new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 10), this.m.steel))
      setRod(mesh, new THREE.Vector3(bar.from.x, bar.from.y, bar.from.z), new THREE.Vector3(bar.to.x, bar.to.y, bar.to.z))
      used.add(mesh)
    }

    for (const store of [this.tyres, this.figures, this.guns, this.hoses, this.bars] as Map<string, THREE.Object3D>[])
      for (const object of store.values()) object.visible = used.has(object)

    this.release.visible = frame.light !== null
    this.m.lens.emissive.set(frame.light ? palette.go : "#5a5f62")
    this.m.lens.emissiveIntensity = frame.light ? 4 : 0.15
    this.releaseLight.intensity = frame.light ? 8 : 0
  }

  /** Draws the pit box at `t` seconds after the car stops. */
  render(t: number, plan: PitPlan, shot: Shot) {
    this.place(stopAt(t, plan), t)
    const narrow = this.width < 640
    const tall = this.height > this.width
    const camera = this.camera
    camera.aspect = this.width / this.height
    if (shot === "corner") {
      // Inside the pit wall, so its fence posts never cut across the corner.
      camera.fov = narrow ? 50 : 40
      camera.position.set(4.3, 4.3, -3.9)
      camera.lookAt(0.9, 0.35, -0.5)
      camera.clearViewOffset()
    } else {
      // On a narrow or tall screen the camera stands further back so the whole car fits.
      const back = tall ? 1.6 : narrow ? 1.3 : 1
      const { position, target } = cameraAt(back > 1 ? NARROW_KEYS : STORY_KEYS, t, back)
      // Once the car pulls away, the camera turns to follow it down the lane.
      const follow = this.car.position.x > 0 ? this.car.position.x * 0.7 : 0
      position.x += follow
      target.x += follow
      camera.fov = tall ? 42 : 34
      camera.position.copy(position)
      camera.lookAt(target)
      // Keep the car in the upper part of the frame, clear of the lines of text underneath.
      camera.setViewOffset(this.width, this.height, 0, this.height * 0.12, this.width, this.height)
    }
    camera.updateProjectionMatrix()
    const began = performance.now()
    if (this.quality > 0) this.composer.render()
    else this.renderer.render(this.scene, this.camera)
    this.adapt(performance.now() - began)
  }

  /**
   * On a slow device, steps down: first the ambient occlusion goes, then the bloom, so the game keeps time.
   * The first few frames are skipped, as they include compiling the shaders.
   */
  private adapt(took: number) {
    if (++this.frames <= 2 || this.quality === 0) return
    this.slowFrames = took > 200 ? 3 : took > 50 ? this.slowFrames + 1 : 0
    if (this.slowFrames < 3) return
    this.slowFrames = 0
    this.quality--
    this.occlusion.enabled = this.quality === 2
  }

  dispose() {
    this.scene.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        node.geometry.dispose()
        const material = node.material as THREE.Material & { map?: THREE.Texture | null }
        material.map?.dispose()
        material.dispose()
      }
    })
    for (const pass of this.composer.passes) pass.dispose()
    this.composer.dispose()
    this.environment.dispose()
    this.renderer.dispose()
  }
}

/**
 * Keeps a `PitWorld` on a canvas for as long as the component is mounted, sized to the canvas. Set
 * `redrawRef.current` to whatever draws the current frame; it runs again after every resize.
 */
export function usePitWorld(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const worldRef = React.useRef<PitWorld | null>(null)
  const redrawRef = React.useRef<(() => void) | null>(null)
  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let world: PitWorld
    try {
      world = new PitWorld(canvas)
    } catch {
      // No WebGL: the page still works, with the story in words only.
      return
    }
    worldRef.current = world
    const size = () => {
      world.resize(canvas.clientWidth, canvas.clientHeight, Math.min(window.devicePixelRatio || 1, 1.5))
      redrawRef.current?.()
    }
    size()
    const sizes = new ResizeObserver(size)
    sizes.observe(canvas)
    return () => {
      sizes.disconnect()
      worldRef.current = null
      world.dispose()
    }
  }, [canvasRef])
  return { worldRef, redrawRef }
}
