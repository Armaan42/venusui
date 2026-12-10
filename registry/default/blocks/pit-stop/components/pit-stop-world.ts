import * as React from "react"
import * as THREE from "three"
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js"

import { palette, stopAt, TYRE_RADIUS, type PitPlan, type StopFrame } from "@/registry/default/blocks/pit-stop/components/pit-stop-scene"
import { easeInOut, span } from "@/registry/default/ui/scroll-story"

/** Where the camera is: following the story, or watching the front left corner for the game. */
export type Shot = "story" | "corner"

/* ------------------------------------------------------------------ materials */

function materials() {
  return {
    paint: new THREE.MeshPhysicalMaterial({ color: "#e4e7e3", roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 }),
    carbon: new THREE.MeshStandardMaterial({ color: "#111315", roughness: 0.45, metalness: 0.3 }),
    accent: new THREE.MeshStandardMaterial({ color: palette.go, roughness: 0.4 }),
    rubber: new THREE.MeshStandardMaterial({ color: "#121314", roughness: 0.92 }),
    rim: new THREE.MeshStandardMaterial({ color: "#2a2e31", roughness: 0.3, metalness: 0.85 }),
    nut: new THREE.MeshStandardMaterial({ color: "#c8cccd", roughness: 0.25, metalness: 0.9 }),
    oldBand: new THREE.MeshStandardMaterial({ color: "#7d8285", roughness: 0.6 }),
    suit: new THREE.MeshStandardMaterial({ color: "#2c3135", roughness: 0.75 }),
    helmet: new THREE.MeshPhysicalMaterial({ color: "#eceeec", roughness: 0.25, clearcoat: 1 }),
    helmetUp: new THREE.MeshStandardMaterial({ color: palette.go, emissive: palette.go, emissiveIntensity: 0.6, roughness: 0.3 }),
    tool: new THREE.MeshStandardMaterial({ color: "#3a3f43", roughness: 0.4, metalness: 0.6 }),
    line: new THREE.MeshStandardMaterial({ color: "#a7aca9", roughness: 0.8 }),
    wall: new THREE.MeshStandardMaterial({ color: "#232629", roughness: 0.9 }),
    garageFloor: new THREE.MeshStandardMaterial({ color: "#141719", roughness: 0.6 }),
    garageWall: new THREE.MeshStandardMaterial({ color: "#181b1d", roughness: 0.9 }),
    strip: new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#f4f6f4", emissiveIntensity: 1.4 }),
    lens: new THREE.MeshStandardMaterial({ color: "#1b1e20", emissive: palette.go, emissiveIntensity: 0 }),
  }
}
type Materials = ReturnType<typeof materials>

/* -------------------------------------------------------------------- shapes */

interface Station {
  x: number
  /** Half width, and the bottom and top of the section. */
  w: number
  bottom: number
  top: number
}

/**
 * A smooth body through cross-sections along x. Each section is a superellipse: `power` 2 is an
 * ellipse, higher is boxier.
 */
function loft(stations: Station[], power = 3, around = 28, between = 4) {
  const rings: Station[] = []
  for (let index = 0; index < stations.length - 1; index++) {
    const a = stations[index]
    const b = stations[index + 1]
    for (let step = 0; step < between; step++) {
      const k = (1 - Math.cos((step / between) * Math.PI)) / 2
      const mixed = (key: keyof Station) => a[key] + (b[key] - a[key]) * k
      rings.push({ x: mixed("x"), w: mixed("w"), bottom: mixed("bottom"), top: mixed("top") })
    }
  }
  rings.push(stations[stations.length - 1])
  const positions: number[] = []
  const indices: number[] = []
  const e = 2 / power
  const curve = (v: number) => Math.sign(v) * Math.abs(v) ** e
  for (const ring of rings) {
    const middle = (ring.top + ring.bottom) / 2
    const half = (ring.top - ring.bottom) / 2
    for (let index = 0; index <= around; index++) {
      const angle = -Math.PI / 2 + (index / around) * Math.PI * 2
      positions.push(ring.x, middle + half * curve(Math.sin(angle)), ring.w * curve(Math.cos(angle)))
    }
  }
  const row = around + 1
  for (let r = 0; r < rings.length - 1; r++) {
    for (let index = 0; index < around; index++) {
      const a = r * row + index
      const b = a + row
      indices.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  // Close both ends.
  for (const [r, flip] of [
    [0, true],
    [rings.length - 1, false],
  ] as const) {
    const ring = rings[r]
    const centre = positions.length / 3
    positions.push(ring.x, (ring.top + ring.bottom) / 2, 0)
    for (let index = 0; index < around; index++) {
      const a = r * row + index
      if (flip) indices.push(centre, a + 1, a)
      else indices.push(centre, a, a + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const UP = new THREE.Vector3(0, 1, 0)
/** Places a unit-long, y-axis mesh as a rod from `a` to `b`. */
function setRod(mesh: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
  const direction = new THREE.Vector3().subVectors(b, a)
  const length = direction.length()
  mesh.position.copy(a).addScaledVector(direction, 0.5)
  mesh.quaternion.setFromUnitVectors(UP, direction.normalize())
  mesh.scale.set(1, length, 1)
}

function box(material: THREE.Material, size: [number, number, number], at: [number, number, number], rotation?: [number, number, number]) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material)
  mesh.position.set(...at)
  if (rotation) mesh.rotation.set(...rotation)
  return mesh
}

function rod(material: THREE.Material, radius: number, a: [number, number, number], b: [number, number, number]) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 8), material)
  setRod(mesh, new THREE.Vector3(...a), new THREE.Vector3(...b))
  return mesh
}

/** An open-wheel race car without its wheels, pointing along +x, its middle between the axles. */
function buildCar(m: Materials) {
  const car = new THREE.Group()
  const tub = loft(
    [
      { x: 3.05, w: 0.05, bottom: 0.15, top: 0.21 },
      { x: 2.7, w: 0.1, bottom: 0.13, top: 0.29 },
      { x: 2.2, w: 0.16, bottom: 0.11, top: 0.39 },
      { x: 1.6, w: 0.21, bottom: 0.1, top: 0.48 },
      { x: 1.0, w: 0.27, bottom: 0.08, top: 0.57 },
      { x: 0.5, w: 0.34, bottom: 0.06, top: 0.63 },
      { x: -0.4, w: 0.36, bottom: 0.05, top: 0.66 },
      { x: -1.0, w: 0.32, bottom: 0.05, top: 0.62 },
      { x: -1.6, w: 0.25, bottom: 0.06, top: 0.52 },
      { x: -2.2, w: 0.17, bottom: 0.08, top: 0.42 },
      { x: -2.55, w: 0.1, bottom: 0.12, top: 0.33 },
    ],
    2.6,
  )
  const sidepods = loft(
    [
      { x: 0.5, w: 0.38, bottom: 0.12, top: 0.42 },
      { x: 0.25, w: 0.7, bottom: 0.08, top: 0.5 },
      { x: -0.6, w: 0.7, bottom: 0.06, top: 0.48 },
      { x: -1.25, w: 0.5, bottom: 0.06, top: 0.38 },
      { x: -1.75, w: 0.3, bottom: 0.07, top: 0.3 },
    ],
    5,
  )
  const cover = loft(
    [
      { x: 0.3, w: 0.12, bottom: 0.5, top: 0.86 },
      { x: 0.0, w: 0.16, bottom: 0.5, top: 0.97 },
      { x: -0.6, w: 0.14, bottom: 0.5, top: 0.86 },
      { x: -1.5, w: 0.1, bottom: 0.44, top: 0.64 },
      { x: -2.35, w: 0.05, bottom: 0.34, top: 0.44 },
    ],
    2.4,
  )
  car.add(new THREE.Mesh(tub, m.paint), new THREE.Mesh(sidepods, m.paint), new THREE.Mesh(cover, m.paint))

  // The fin along the engine cover, in the accent colour.
  const fin = new THREE.Shape()
  fin.moveTo(-0.5, 0.9)
  fin.lineTo(-2.45, 0.86)
  fin.lineTo(-2.45, 0.52)
  fin.lineTo(-1.5, 0.6)
  fin.closePath()
  const finMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(fin, { depth: 0.014, bevelEnabled: false }), m.accent)
  finMesh.position.z = -0.007
  car.add(finMesh)

  // Cockpit, driver and halo.
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), m.carbon)
  cockpit.scale.set(0.42, 0.08, 0.21)
  cockpit.position.set(0.55, 0.62, 0)
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), m.accent)
  helmet.position.set(0.42, 0.7, 0)
  const halo = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        [
          [0.02, 0.64, -0.27],
          [0.2, 0.8, -0.26],
          [0.6, 0.83, -0.19],
          [0.86, 0.8, 0],
          [0.6, 0.83, 0.19],
          [0.2, 0.8, 0.26],
          [0.02, 0.64, 0.27],
        ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      ),
      40,
      0.024,
      8,
    ),
    m.carbon,
  )
  car.add(cockpit, helmet, halo, rod(m.carbon, 0.024, [0.86, 0.8, 0], [1.02, 0.56, 0]))

  // Floor, wings and mirrors.
  car.add(box(m.carbon, [3.5, 0.03, 1.45], [-0.55, 0.045, 0]))
  car.add(box(m.carbon, [0.38, 0.025, 1.9], [2.86, 0.09, 0]))
  car.add(box(m.carbon, [0.26, 0.02, 1.78], [2.68, 0.17, 0], [0, 0, 0.28]))
  for (const side of [-1, 1]) {
    car.add(box(m.accent, [0.5, 0.2, 0.016], [2.8, 0.14, side * 0.95]))
    car.add(box(m.carbon, [0.6, 0.48, 0.016], [-2.72, 0.78, side * 0.5]))
    car.add(rod(m.carbon, 0.012, [0.9, 0.58, side * 0.3], [0.95, 0.68, side * 0.48]))
    car.add(box(m.paint, [0.07, 0.06, 0.14], [0.95, 0.7, side * 0.52]))
    // Suspension arms out to each hub.
    for (const axle of [1.6, -1.6]) {
      const inner = axle > 0 ? 0.2 : 0.24
      car.add(rod(m.carbon, 0.016, [axle - 0.22, 0.42, side * inner], [axle, 0.42, side * 0.66]))
      car.add(rod(m.carbon, 0.016, [axle + 0.22, 0.2, side * inner], [axle, 0.24, side * 0.66]))
      car.add(rod(m.carbon, 0.016, [axle - 0.22, 0.2, side * inner], [axle, 0.24, side * 0.66]))
    }
  }
  car.add(box(m.carbon, [0.36, 0.03, 1.0], [-2.76, 0.93, 0]))
  car.add(box(m.carbon, [0.24, 0.025, 1.0], [-2.6, 1.02, 0], [0, 0, -0.3]))
  car.add(box(m.carbon, [0.1, 0.5, 0.03], [-2.62, 0.62, 0]))
  return car
}

/** A tyre on its rim, axle along z, with a coloured band on both sidewalls: the accent for new, grey for old. */
function buildTyre(m: Materials, fresh: boolean) {
  const tyre = new THREE.Group()
  const half = 0.19
  const profile = [
    [0.22, -half],
    [0.32, -half],
    [0.35, -half + 0.03],
    [TYRE_RADIUS, -half + 0.07],
    [TYRE_RADIUS, half - 0.07],
    [0.35, half - 0.03],
    [0.32, half],
    [0.22, half],
  ].map(([r, y]) => new THREE.Vector2(r, y))
  const rubber = new THREE.Mesh(new THREE.LatheGeometry(profile, 40), m.rubber)
  rubber.rotation.x = Math.PI / 2
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, half * 1.9, 28, 1, true), m.rim)
  rim.rotation.x = Math.PI / 2
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.02, 28), m.rim)
  disc.rotation.x = Math.PI / 2
  tyre.add(rubber, rim, disc)
  for (const side of [-1, 1]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.012, 6, 48), fresh ? m.accent : m.oldBand)
    band.position.z = side * half
    tyre.add(band)
  }
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, half * 2 + 0.05, 6), m.nut)
  nut.rotation.x = Math.PI / 2
  nut.name = "nut"
  tyre.add(nut)
  return tyre
}

/** A crew member, facing +z: legs, body, arms and helmet. */
function buildFigure(m: Materials) {
  const figure = new THREE.Group()
  const part = (name: string, geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = name
    figure.add(mesh)
    return mesh
  }
  const leg = new THREE.CapsuleGeometry(0.07, 0.62, 4, 10)
  part("legL", leg, m.suit)
  part("legR", leg, m.suit)
  part("torso", new THREE.CapsuleGeometry(0.17, 0.34, 6, 14), m.suit).scale.z = 0.72
  const arm = new THREE.CapsuleGeometry(0.05, 0.5, 4, 10)
  part("armL", arm, m.suit)
  part("armR", arm, m.suit)
  part("head", new THREE.SphereGeometry(0.118, 18, 12), m.helmet)
  return figure
}

/** Poses a figure standing or kneeling, with the right arm up when the job is done. */
function pose(figure: THREE.Group, kneeling: boolean, handUp: boolean, m: Materials) {
  const get = (name: string) => figure.getObjectByName(name) as THREE.Mesh
  const legs = kneeling ? 0.5 : 1
  const hip = kneeling ? 0.36 : 0.8
  for (const [name, x] of [
    ["legL", -0.09],
    ["legR", 0.09],
  ] as const) {
    const leg = get(name)
    leg.scale.y = legs
    leg.position.set(x, hip / 2 + 0.02, 0)
  }
  const chest = hip + 0.34
  get("torso").position.set(0, chest, 0)
  get("head").position.set(0, chest + 0.5, 0)
  get("head").material = handUp ? m.helmetUp : m.helmet
  // Arms reach forward to the work; the right one goes straight up when the wheel is done.
  const reach = kneeling ? -1.0 : -0.35
  const left = get("armL")
  left.position.set(-0.23, chest - 0.06, 0.1)
  left.rotation.set(reach, 0, 0)
  const right = get("armR")
  if (handUp) {
    right.position.set(0.22, chest + 0.5, 0)
    right.rotation.set(0, 0, 0.12)
  } else {
    right.position.set(0.23, chest - 0.06, 0.1)
    right.rotation.set(reach, 0, 0)
  }
}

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

/** A seeded speckle texture for the asphalt, so every visit looks the same. */
function asphaltTexture() {
  const size = 256
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = size
  const ctx = canvas.getContext("2d")
  if (ctx) {
    ctx.fillStyle = "#101213"
    ctx.fillRect(0, 0, size, size)
    let seed = 7
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
    for (let index = 0; index < 5000; index++) {
      const shade = 14 + Math.floor(random() * 18)
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 3})`
      ctx.fillRect(random() * size, random() * size, 1 + random() * 1.5, 1 + random() * 1.5)
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(24, 10)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/** The pit box in 3D. Call `render` with a moment of the stop whenever it should be drawn. */
export class PitWorld {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120)
  private m = materials()
  private car: THREE.Group
  private tyres = new Map<string, THREE.Group>()
  private figures = new Map<string, THREE.Group>()
  private guns = new Map<string, THREE.Mesh>()
  private bars = new Map<string, THREE.Mesh>()
  private releaseLight: THREE.PointLight
  private releasePole: THREE.Group
  private environment: THREE.WebGLRenderTarget
  private width = 1
  private height = 1

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 0.95
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    const background = new THREE.Color(palette.asphalt)
    this.scene.background = background
    this.scene.fog = new THREE.Fog(background, 20, 52)

    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.environment = pmrem.fromScene(new RoomEnvironment(), 0.04)
    pmrem.dispose()
    this.scene.environment = this.environment.texture
    this.scene.environmentIntensity = 0.22

    this.buildLane()
    this.buildLights()
    this.car = buildCar(this.m)
    this.car.traverse((node) => {
      node.castShadow = true
      node.receiveShadow = true
    })
    this.scene.add(this.car)

    // The release light on its pole, at the front left of the box.
    this.releasePole = new THREE.Group()
    this.releasePole.position.set(4.4, 0, -3.3)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 10), this.m.tool)
    pole.position.y = 1.15
    const head = box(this.m.tool, [0.16, 0.34, 0.34], [-0.02, 2.35, 0])
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), this.m.lens)
    lens.rotation.y = -Math.PI / 2
    lens.position.set(-0.11, 2.35, 0)
    this.releaseLight = new THREE.PointLight(palette.go, 0, 7, 2)
    this.releaseLight.position.set(-0.35, 2.35, 0)
    this.releasePole.add(pole, head, lens, this.releaseLight)
    this.scene.add(this.releasePole)
  }

  private buildLane() {
    const m = this.m
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 34),
      new THREE.MeshStandardMaterial({ map: asphaltTexture(), roughness: 0.92, color: "#ffffff" }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.position.z = 1
    ground.receiveShadow = true
    this.scene.add(ground)

    const paintLine = (x0: number, x1: number, z0: number, z1: number) => {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(x1 - x0) || 0.08, Math.abs(z1 - z0) || 0.08), m.line)
      line.rotation.x = -Math.PI / 2
      line.position.set((x0 + x1) / 2, 0.004, (z0 + z1) / 2)
      line.receiveShadow = true
      this.scene.add(line)
    }
    // The fast lane's edge, dashed; the box; and where each wheel should stop.
    for (let x = -40; x < 40; x += 1.6) paintLine(x, x + 0.9, -2.6, -2.6)
    paintLine(-40, 40, -3.95, -3.95)
    paintLine(-4.2, -4.2, -2.6, 3.2)
    paintLine(4.2, 4.2, -2.6, 3.2)
    for (const x of [1.6, -1.6])
      for (const z of [-0.85, 0.85]) {
        paintLine(x - 0.5, x + 0.5, z, z)
        paintLine(x, x, z - 0.3, z + 0.3)
      }

    // The pit wall, and the garages behind the box.
    const wall = box(m.wall, [80, 1.05, 0.4], [0, 0.525, -4.35])
    wall.castShadow = wall.receiveShadow = true
    this.scene.add(wall)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 4.4), m.garageFloor)
    floor.rotation.x = -Math.PI / 2
    floor.position.set(0, 0.002, 5.4)
    floor.receiveShadow = true
    this.scene.add(floor)
    paintLine(-40, 40, 3.2, 3.2)
    const back = box(m.garageWall, [80, 4.2, 0.2], [0, 2.1, 7.6])
    back.receiveShadow = true
    this.scene.add(back)
    for (const x of [-32.5, -19.5, -6.5, 6.5, 19.5, 32.5]) {
      const divider = box(m.garageWall, [0.2, 4.2, 4.4], [x, 2.1, 5.4])
      divider.castShadow = divider.receiveShadow = true
      this.scene.add(divider)
    }
    for (const x of [-26, -13, 0, 13, 26]) for (const z of [4.4, 6.4]) this.scene.add(box(m.strip, [8.5, 0.05, 0.16], [x, 4.0, z]))
  }

  private buildLights() {
    this.scene.add(new THREE.HemisphereLight("#c4ccd0", "#0b0d0f", 0.22))
    // One pool of light over the box; everything else falls away into the dark.
    const key = new THREE.SpotLight("#ffffff", 380, 30, 0.48, 0.85, 2)
    key.position.set(0.6, 10.5, 1.6)
    key.target.position.set(0.3, 0, 0.4)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 0.02
    key.shadow.camera.near = 4
    key.shadow.camera.far = 20
    this.scene.add(key, key.target)
    const garage = new THREE.SpotLight("#eef2f0", 40, 16, 1.0, 1, 2)
    garage.position.set(0, 3.9, 5.6)
    garage.target.position.set(0, 0, 0.6)
    this.scene.add(garage, garage.target)
    const rim = new THREE.DirectionalLight("#9fb4c0", 0.7)
    rim.position.set(-2, 5, -10)
    this.scene.add(rim)
  }

  resize(width: number, height: number, ratio: number) {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(this.width, this.height, false)
  }

  private tyre(id: string, fresh: boolean) {
    let tyre = this.tyres.get(id)
    if (!tyre) {
      tyre = buildTyre(this.m, fresh)
      tyre.traverse((node) => {
        node.castShadow = true
        node.receiveShadow = true
      })
      this.tyres.set(id, tyre)
      this.scene.add(tyre)
    }
    return tyre
  }

  private figure(id: string) {
    let figure = this.figures.get(id)
    if (!figure) {
      figure = buildFigure(this.m)
      figure.traverse((node) => (node.castShadow = true))
      this.figures.set(id, figure)
      this.scene.add(figure)
    }
    return figure
  }

  private rod(store: Map<string, THREE.Mesh>, id: string, radius: number) {
    let mesh = store.get(id)
    if (!mesh) {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 10), this.m.tool)
      mesh.castShadow = true
      store.set(id, mesh)
      this.scene.add(mesh)
    }
    return mesh
  }

  private place(frame: StopFrame, t: number) {
    this.car.position.set(frame.carX, 0.06 * frame.lift, 0)

    const used = new Set<THREE.Object3D>()
    for (const at of frame.tyres) {
      const tyre = this.tyre(at.id, at.fresh)
      tyre.visible = true
      tyre.position.set(at.x, at.y, at.z)
      tyre.rotation.set(0, 0, at.onCar ? -frame.carX / TYRE_RADIUS : 0)
      used.add(tyre)
    }

    for (const person of frame.crew) {
      const figure = this.figure(person.id)
      figure.visible = true
      figure.position.set(person.at.x, 0, person.at.z)
      figure.rotation.y = Math.atan2(person.facing.x - person.at.x, person.facing.z - person.at.z)
      pose(figure, person.kneeling, person.handUp, this.m)
      used.add(figure)
    }

    // Nuts sit still unless a gun is spinning them, so every moment of the stop always looks the same.
    for (const tyre of this.tyres.values()) {
      const nut = tyre.getObjectByName("nut")
      if (nut) nut.rotation.y = 0
    }
    for (const gun of frame.guns) {
      const mesh = this.rod(this.guns, gun.id, 0.05)
      const from = new THREE.Vector3(gun.from.x, 0.5, gun.from.z)
      const hub = new THREE.Vector3(gun.to.x, gun.hubY, gun.to.z)
      const toward = new THREE.Vector3().subVectors(hub, from)
      const reach = toward.length() - 0.21
      const end = from.clone().addScaledVector(toward.normalize(), gun.engaged ? reach : 0.42)
      setRod(mesh, from.clone().addScaledVector(toward, 0.12), end)
      mesh.visible = true
      used.add(mesh)
      if (gun.spinning) {
        for (const tyre of this.tyres.values()) {
          if (tyre.visible && tyre.position.distanceTo(hub) < 0.05) {
            const nut = tyre.getObjectByName("nut")
            if (nut) nut.rotation.y = t * 55
          }
        }
      }
    }

    for (const bar of frame.jacks) {
      const mesh = this.rod(this.bars, bar.id, 0.035)
      setRod(mesh, new THREE.Vector3(bar.from.x, bar.from.y, bar.from.z), new THREE.Vector3(bar.to.x, bar.to.y, bar.to.z))
      mesh.visible = true
      used.add(mesh)
    }

    for (const store of [this.tyres, this.figures, this.guns, this.bars])
      for (const object of store.values()) object.visible = used.has(object)

    this.releasePole.visible = frame.light !== null
    this.m.lens.emissiveIntensity = frame.light ? 3 : 0.15
    this.m.lens.emissive.set(frame.light ? palette.go : "#5a5f62")
    this.releaseLight.intensity = frame.light ? 6 : 0
  }

  /** Draws the pit box at `t` seconds after the car stops. */
  render(t: number, plan: PitPlan, shot: Shot) {
    this.place(stopAt(t, plan), t)
    const narrow = this.width < 640
    const tall = this.height > this.width
    const camera = this.camera
    camera.aspect = this.width / this.height
    if (shot === "corner") {
      camera.fov = narrow ? 46 : 36
      camera.position.set(4.6, 4.0, -7.2)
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
    this.renderer.render(this.scene, camera)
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
      world.resize(canvas.clientWidth, canvas.clientHeight, Math.min(window.devicePixelRatio || 1, 2))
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
