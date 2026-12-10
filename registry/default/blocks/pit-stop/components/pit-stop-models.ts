import * as THREE from "three"
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"

import { palette, TYRE_RADIUS, type Pose } from "@/registry/default/blocks/pit-stop/components/pit-stop-scene"

/* ------------------------------------------------------------------ materials */

export function materials() {
  return {
    /** The car's body: white over carbon, with a green pinstripe, painted per vertex. */
    livery: new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.26,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    }),
    paint: new THREE.MeshPhysicalMaterial({ color: "#eceeeb", roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.06 }),
    carbon: new THREE.MeshPhysicalMaterial({ color: "#0e1011", roughness: 0.32, metalness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    matte: new THREE.MeshStandardMaterial({ color: "#0a0b0c", roughness: 0.85 }),
    accent: new THREE.MeshPhysicalMaterial({ color: palette.go, roughness: 0.3, clearcoat: 0.8 }),
    rainLight: new THREE.MeshStandardMaterial({ color: "#2a0d0d", emissive: "#ff3b30", emissiveIntensity: 1.2 }),
    rubber: new THREE.MeshStandardMaterial({ color: "#161718", roughness: 0.78 }),
    rim: new THREE.MeshStandardMaterial({ color: "#1c1f22", roughness: 0.28, metalness: 0.9 }),
    brake: new THREE.MeshStandardMaterial({ color: "#2b2724", roughness: 0.6, metalness: 0.4 }),
    nut: new THREE.MeshStandardMaterial({ color: "#d3d6d8", roughness: 0.2, metalness: 1 }),
    newMark: new THREE.MeshStandardMaterial({ color: palette.go, roughness: 0.5 }),
    oldMark: new THREE.MeshStandardMaterial({ color: "#c9ccc9", roughness: 0.6 }),
    suit: new THREE.MeshStandardMaterial({ color: "#272c31", roughness: 0.9 }),
    stripe: new THREE.MeshStandardMaterial({ color: palette.go, roughness: 0.6 }),
    glove: new THREE.MeshStandardMaterial({ color: "#0f1112", roughness: 0.7 }),
    boot: new THREE.MeshStandardMaterial({ color: "#0b0c0d", roughness: 0.5 }),
    helmet: new THREE.MeshPhysicalMaterial({ color: "#2a2f33", roughness: 0.3, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }),
    helmetUp: new THREE.MeshPhysicalMaterial({
      color: palette.go,
      emissive: palette.go,
      emissiveIntensity: 0.25,
      roughness: 0.2,
      clearcoat: 1,
    }),
    visor: new THREE.MeshPhysicalMaterial({ color: "#07090a", roughness: 0.04, metalness: 0.6, clearcoat: 1 }),
    gun: new THREE.MeshStandardMaterial({ color: "#3c4146", roughness: 0.35, metalness: 0.75 }),
    hose: new THREE.MeshStandardMaterial({ color: "#121416", roughness: 0.55 }),
    steel: new THREE.MeshStandardMaterial({ color: "#2c3034", roughness: 0.4, metalness: 0.8 }),
    line: new THREE.MeshStandardMaterial({ color: "#a9aeab", roughness: 0.85 }),
    wall: new THREE.MeshStandardMaterial({ color: "#26292c", roughness: 0.92 }),
    fence: new THREE.MeshStandardMaterial({
      color: "#8a9094",
      roughness: 0.5,
      metalness: 0.4,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    }),
    garageFloor: new THREE.MeshStandardMaterial({ color: "#16191b", roughness: 0.45, metalness: 0.05 }),
    garageWall: new THREE.MeshStandardMaterial({ color: "#191c1e", roughness: 0.9 }),
    blanket: new THREE.MeshStandardMaterial({ color: "#1d2124", roughness: 0.95 }),
    chest: new THREE.MeshStandardMaterial({ color: "#1e2225", roughness: 0.45, metalness: 0.4 }),
    strip: new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#f4f6f4", emissiveIntensity: 1.6 }),
    screen: new THREE.MeshStandardMaterial({ color: "#050707", emissive: "#2b4a44", emissiveIntensity: 0.8, roughness: 0.2 }),
    lens: new THREE.MeshStandardMaterial({ color: "#16191b", emissive: "#5a5f62", emissiveIntensity: 0.15 }),
  }
}
export type Materials = ReturnType<typeof materials>

/* -------------------------------------------------------------------- shapes */

export interface Station {
  x: number
  /** Half width, and the bottom and top of the section. */
  w: number
  bottom: number
  top: number
}

/**
 * A smooth body through cross-sections along x. Each section is a superellipse: `power` 2 is an
 * ellipse, higher is boxier. `paint` colours each vertex from how far up its section it is (0 to 1).
 */
export function loft(stations: Station[], power = 3, paint?: (up: number, x: number) => THREE.Color, around = 56, between = 5) {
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
  const colors: number[] = []
  const indices: number[] = []
  const e = 2 / power
  const curve = (v: number) => Math.sign(v) * Math.abs(v) ** e
  const add = (x: number, y: number, z: number, up: number) => {
    positions.push(x, y, z)
    if (paint) {
      const color = paint(up, x)
      colors.push(color.r, color.g, color.b)
    }
  }
  for (const ring of rings) {
    const middle = (ring.top + ring.bottom) / 2
    const half = (ring.top - ring.bottom) / 2
    for (let index = 0; index <= around; index++) {
      const angle = -Math.PI / 2 + (index / around) * Math.PI * 2
      const s = curve(Math.sin(angle))
      add(ring.x, middle + half * s, ring.w * curve(Math.cos(angle)), (s + 1) / 2)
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
    add(ring.x, (ring.top + ring.bottom) / 2, 0, 0.5)
    for (let index = 0; index < around; index++) {
      const a = r * row + index
      if (flip) indices.push(centre, a + 1, a)
      else indices.push(centre, a, a + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  if (paint) geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const UP = new THREE.Vector3(0, 1, 0)
/** Places a unit-long, y-axis mesh as a rod from `a` to `b`. */
export function setRod(mesh: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
  const direction = new THREE.Vector3().subVectors(b, a)
  const length = direction.length()
  mesh.position.copy(a).addScaledVector(direction, 0.5)
  mesh.quaternion.setFromUnitVectors(UP, direction.normalize())
  mesh.scale.set(1, length, 1)
}

type V3 = [number, number, number]

export function box(material: THREE.Material, size: V3, at: V3, rotation?: V3, radius = 0) {
  const geometry = radius ? new RoundedBoxGeometry(size[0], size[1], size[2], 2, radius) : new THREE.BoxGeometry(...size)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(...at)
  if (rotation) mesh.rotation.set(...rotation)
  return mesh
}

export function rod(material: THREE.Material, radius: number, a: V3, b: V3) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 10), material)
  setRod(mesh, new THREE.Vector3(...a), new THREE.Vector3(...b))
  return mesh
}

/* ----------------------------------------------------------------------- car */

const WHITE = new THREE.Color("#eceeeb")
const CARBON = new THREE.Color("#0e1011")
const GREEN = new THREE.Color(palette.go)

/** White over carbon with a green pinstripe at `split`; a green nose tip ahead of `tip`. */
const twoTone =
  (split: number, tip = Infinity) =>
  (up: number, x: number) =>
    x > tip ? GREEN : up < split ? CARBON : up < split + 0.06 ? GREEN : WHITE

/** An open-wheel race car without its tyres, pointing along +x, its middle between the axles. */
export function buildCar(m: Materials) {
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
    twoTone(0.36, 2.78),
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
    twoTone(0.42),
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
    () => WHITE,
  )
  car.add(new THREE.Mesh(tub, m.livery), new THREE.Mesh(sidepods, m.livery), new THREE.Mesh(cover, m.livery))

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

  // Air intakes: over the driver's head and at the front of each sidepod.
  const airbox = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), m.matte)
  airbox.scale.set(0.05, 0.075, 0.1)
  airbox.position.set(0.16, 0.86, 0)
  car.add(airbox)

  // Cockpit, driver and halo.
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14), m.matte)
  cockpit.scale.set(0.42, 0.08, 0.21)
  cockpit.position.set(0.55, 0.62, 0)
  const driver = new THREE.Group()
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), m.accent)
  // Its visor faces forward, along +x.
  const shield = new THREE.Mesh(new THREE.SphereGeometry(0.133, 24, 12, Math.PI - 0.9, 1.8, 1.05, 0.6), m.visor)
  driver.add(lid, shield)
  driver.position.set(0.42, 0.7, 0)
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
      48,
      0.026,
      10,
    ),
    m.carbon,
  )
  car.add(cockpit, driver, halo, rod(m.carbon, 0.026, [0.86, 0.8, 0], [1.02, 0.56, 0]))

  // Floor, with its edges turned up.
  car.add(box(m.carbon, [3.5, 0.03, 1.45], [-0.55, 0.045, 0], undefined, 0.012))
  // Front wing: a main plane and two flaps, between green endplates.
  car.add(box(m.carbon, [0.4, 0.022, 1.9], [2.86, 0.085, 0], [0, 0, 0.04], 0.01))
  car.add(box(m.carbon, [0.26, 0.018, 1.82], [2.7, 0.15, 0], [0, 0, 0.3], 0.008))
  car.add(box(m.carbon, [0.2, 0.016, 1.78], [2.58, 0.22, 0], [0, 0, 0.5], 0.007))
  // Rear wing: main plane, flap and pylon.
  car.add(box(m.carbon, [0.36, 0.03, 1.0], [-2.76, 0.93, 0], undefined, 0.012))
  car.add(box(m.carbon, [0.24, 0.025, 1.0], [-2.6, 1.02, 0], [0, 0, -0.3], 0.01))
  car.add(box(m.carbon, [0.1, 0.5, 0.03], [-2.62, 0.62, 0]))
  car.add(box(m.rainLight, [0.03, 0.05, 0.12], [-2.57, 0.36, 0]))

  for (const side of [-1, 1]) {
    car.add(box(m.accent, [0.52, 0.22, 0.016], [2.78, 0.15, side * 0.95], undefined, 0.006))
    car.add(box(m.carbon, [0.62, 0.5, 0.016], [-2.72, 0.8, side * 0.5], undefined, 0.006))
    car.add(box(m.matte, [0.04, 0.17, 0.3], [0.43, 0.3, side * 0.53], [0, side * 0.45, 0], 0.02))
    // Bargeboard and floor edge.
    car.add(box(m.carbon, [0.5, 0.16, 0.012], [0.9, 0.14, side * 0.6], [0, side * 0.12, 0]))
    // Mirrors.
    car.add(rod(m.carbon, 0.012, [0.9, 0.58, side * 0.3], [0.95, 0.68, side * 0.48]))
    car.add(box(m.paint, [0.07, 0.06, 0.14], [0.95, 0.7, side * 0.52], undefined, 0.015))
    for (const axle of [1.6, -1.6]) {
      // Suspension arms out to each upright, the brake drum, and the axle the tyre goes on.
      const inner = axle > 0 ? 0.2 : 0.24
      car.add(rod(m.carbon, 0.016, [axle - 0.22, 0.42, side * inner], [axle, 0.42, side * 0.6]))
      car.add(rod(m.carbon, 0.016, [axle + 0.22, 0.22, side * inner], [axle, 0.26, side * 0.6]))
      car.add(rod(m.carbon, 0.016, [axle - 0.22, 0.22, side * inner], [axle, 0.26, side * 0.6]))
      car.add(rod(m.carbon, 0.014, [axle + 0.15, 0.3, side * inner], [axle + 0.06, 0.34, side * 0.6]))
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 28), m.brake)
      drum.rotation.x = Math.PI / 2
      drum.position.set(axle, TYRE_RADIUS, side * 0.7)
      const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 10), m.nut)
      stub.rotation.x = Math.PI / 2
      stub.position.set(axle, TYRE_RADIUS, side * 0.86)
      car.add(drum, stub)
    }
  }
  return car
}

/** A slick on a spoked rim, axle along z, with its compound marked on both sidewalls: green for new, white for old. */
export function buildTyre(m: Materials, fresh: boolean) {
  const tyre = new THREE.Group()
  const half = 0.19
  const shoulder = 0.05
  const profile: THREE.Vector2[] = [new THREE.Vector2(0.23, -half)]
  // Sidewall out to a rounded shoulder, across the tread, and back down the other side.
  for (let index = 0; index <= 6; index++) {
    const a = (index / 6) * (Math.PI / 2)
    profile.push(new THREE.Vector2(TYRE_RADIUS - shoulder + Math.sin(a) * shoulder, -half + shoulder - Math.cos(a) * shoulder))
  }
  for (let index = 0; index <= 6; index++) {
    const a = (index / 6) * (Math.PI / 2)
    profile.push(new THREE.Vector2(TYRE_RADIUS - shoulder + Math.cos(a) * shoulder, half - shoulder + Math.sin(a) * shoulder))
  }
  profile.push(new THREE.Vector2(0.23, half))
  const rubber = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), m.rubber)
  rubber.rotation.x = Math.PI / 2
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, half * 1.9, 40, 1, true), m.rim)
  barrel.rotation.x = Math.PI / 2
  tyre.add(rubber, barrel)
  for (const side of [-1, 1]) {
    const mark = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.011, 6, 64), fresh ? m.newMark : m.oldMark)
    mark.position.z = side * (half + 0.002)
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.012, 6, 48), m.rim)
    lip.position.z = side * half * 0.92
    tyre.add(mark, lip)
    // Ten spokes out from the hub on each face.
    for (let index = 0; index < 10; index++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.026, 0.022), m.rim)
      const a = (index / 10) * Math.PI * 2
      spoke.position.set(Math.cos(a) * 0.14, Math.sin(a) * 0.14, side * half * 0.8)
      spoke.rotation.z = a
      tyre.add(spoke)
    }
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, half * 1.7, 20), m.rim)
  hub.rotation.x = Math.PI / 2
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, half * 2 + 0.05, 6), m.nut)
  nut.rotation.x = Math.PI / 2
  nut.name = "nut"
  tyre.add(hub, nut)
  return tyre
}

/** A stack of tyres in their heating blankets, for the back of the garage. */
export function buildTyreStack(m: Materials, count: number) {
  const stack = new THREE.Group()
  for (let index = 0; index < count; index++) {
    const blanket = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.4, 40), m.blanket)
    blanket.position.y = 0.2 + index * 0.41
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.392, 0.392, 0.05, 40, 1, true), m.stripe)
    band.position.y = blanket.position.y
    stack.add(blanket, band)
  }
  return stack
}

/* ---------------------------------------------------------------------- crew */

/** A joint: a group the next part hangs from. */
function joint(name: string, parent: THREE.Object3D, at: V3) {
  const group = new THREE.Group()
  group.name = name
  group.position.set(...at)
  parent.add(group)
  return group
}

/** A limb that tapers from `top` to `bottom` over `length`, rounded at both ends, hanging down from its joint. */
function limb(parent: THREE.Object3D, top: number, bottom: number, length: number, material: THREE.Material) {
  const points: THREE.Vector2[] = []
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2)
    points.push(new THREE.Vector2(bottom * Math.sin(a), -length - bottom * Math.cos(a)))
  }
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI / 2 + (i / 6) * (Math.PI / 2)
    points.push(new THREE.Vector2(top * Math.sin(a), -top * Math.cos(a)))
  }
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(points, 18), material)
  parent.add(mesh)
  return mesh
}

/** A crew member in team overalls, gloves and a full-face helmet, facing +z, built on joints so it can be posed. */
export function buildFigure(m: Materials) {
  const figure = new THREE.Group()
  const hips = joint("hips", figure, [0, 0.93, 0])
  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.12, 6, 16), m.suit)
  pelvis.rotation.z = Math.PI / 2
  pelvis.scale.set(1, 1, 0.82)
  hips.add(pelvis)

  // Torso, turned on a lathe: waist, chest and shoulders, flattened front to back. Overalls hang loose, so it is broad.
  const spine = joint("spine", hips, [0, 0.04, 0])
  const torso = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0.0, 0.0],
        [0.155, 0.02],
        [0.165, 0.14],
        [0.2, 0.32],
        [0.215, 0.44],
        [0.2, 0.5],
        [0.13, 0.56],
        [0.06, 0.6],
        [0.0, 0.6],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
      32,
    ),
    m.suit,
  )
  torso.scale.z = 0.66
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.166, 0.05, 32, 1, true), m.stripe)
  belt.scale.z = 0.68
  belt.position.y = 0.08
  // A collar of fireproof balaclava under the helmet.
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.12, 16), m.glove)
  neck.position.y = 0.62
  spine.add(torso, belt, neck)

  const head = joint("head", spine, [0, 0.75, 0.01])
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.14, 32, 22), m.helmet)
  helmet.name = "helmet"
  helmet.scale.set(1, 1.04, 1.1)
  // A wide visor across the front, a chin bar under it, and a stripe from brow to nape.
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.143, 32, 12, Math.PI / 2 - 1.0, 2.0, 1.05, 0.62), m.visor)
  visor.scale.copy(helmet.scale)
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.142, 24, 8, Math.PI / 2 - 0.8, 1.6, 1.72, 0.5), m.helmet)
  chin.scale.copy(helmet.scale)
  chin.name = "chin"
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.141, 0.014, 8, 32, Math.PI * 0.85), m.paint)
  stripe.rotation.set(0, -Math.PI / 2, Math.PI * 0.2)
  stripe.scale.copy(helmet.scale)
  head.add(helmet, visor, chin, stripe)

  for (const [side, x] of [
    ["L", 0.25],
    ["R", -0.25],
  ] as const) {
    const shoulder = joint(`shoulder${side}`, spine, [x, 0.46, 0])
    limb(shoulder, 0.075, 0.056, 0.31, m.suit)
    const elbow = joint(`elbow${side}`, shoulder, [0, -0.31, 0])
    limb(elbow, 0.056, 0.046, 0.27, m.suit)
    // A padded glove with a cuff.
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.05, 0.06, 14), m.glove)
    cuff.position.y = -0.27
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), m.glove)
    hand.scale.set(0.9, 1.35, 0.75)
    hand.position.y = -0.34
    elbow.add(cuff, hand)

    const hip = joint(`hip${side}`, hips, [x * 0.42, -0.03, 0])
    limb(hip, 0.1, 0.072, 0.44, m.suit)
    const knee = joint(`knee${side}`, hip, [0, -0.44, 0])
    limb(knee, 0.072, 0.056, 0.38, m.suit)
    const foot = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.1, 0.28, 2, 0.04), m.boot)
    foot.position.set(0, -0.42, 0.05)
    knee.add(foot)
  }
  return figure
}

type Angles = { [joint: string]: V3 }

/** Joint angles for each pose, in radians about x (forward is negative), y and z. */
const POSES: Record<Pose, { hips: number; angles: Angles }> = {
  stand: {
    hips: 0.93,
    angles: {
      spine: [0.02, 0, 0],
      shoulderL: [-0.12, 0, 0.06],
      shoulderR: [-0.12, 0, -0.06],
      elbowL: [-0.25, 0, 0],
      elbowR: [-0.25, 0, 0],
    },
  },
  kneel: {
    hips: 0.56,
    angles: {
      spine: [0.32, 0, 0],
      head: [-0.2, 0, 0],
      hipL: [-1.45, 0, 0.05],
      kneeL: [1.45, 0, 0],
      hipR: [-0.12, 0, -0.05],
      kneeR: [1.62, 0, 0],
      shoulderL: [-1.15, 0, 0.15],
      shoulderR: [-1.15, 0, -0.15],
      elbowL: [-0.35, 0, 0],
      elbowR: [-0.35, 0, 0],
    },
  },
  carry: {
    hips: 0.84,
    angles: {
      spine: [0.38, 0, 0],
      head: [-0.25, 0, 0],
      hipL: [-0.55, 0, 0.04],
      kneeL: [0.75, 0, 0],
      hipR: [-0.2, 0, -0.04],
      kneeR: [0.45, 0, 0],
      shoulderL: [-0.9, 0, 0.35],
      shoulderR: [-0.9, 0, -0.35],
      elbowL: [-0.4, 0, 0],
      elbowR: [-0.4, 0, 0],
    },
  },
  jack: {
    hips: 0.86,
    angles: {
      spine: [0.5, 0, 0],
      head: [-0.35, 0, 0],
      hipL: [-0.55, 0, 0.05],
      kneeL: [0.5, 0, 0],
      hipR: [0.35, 0, -0.05],
      kneeR: [0.2, 0, 0],
      shoulderL: [-0.85, 0, 0.12],
      shoulderR: [-0.85, 0, -0.12],
      elbowL: [-0.2, 0, 0],
      elbowR: [-0.2, 0, 0],
    },
  },
  brace: {
    hips: 0.82,
    angles: {
      spine: [0.55, 0, 0],
      head: [-0.4, 0, 0],
      hipL: [-0.45, 0, 0.12],
      kneeL: [0.6, 0, 0],
      hipR: [-0.45, 0, -0.12],
      kneeR: [0.6, 0, 0],
      shoulderL: [-1.25, 0, 0.25],
      shoulderR: [-1.25, 0, -0.25],
      elbowL: [-0.1, 0, 0],
      elbowR: [-0.1, 0, 0],
    },
  },
}

const JOINTS = ["spine", "head", "shoulderL", "shoulderR", "elbowL", "elbowR", "hipL", "hipR", "kneeL", "kneeR"]

/** Poses a figure; with `handUp` its right arm goes straight up and the helmet turns green. */
export function pose(figure: THREE.Group, kind: Pose, handUp: boolean, m: Materials) {
  const { hips, angles } = POSES[kind]
  const hipsJoint = figure.getObjectByName("hips")
  if (hipsJoint) hipsJoint.position.y = hips
  for (const name of JOINTS) {
    const node = figure.getObjectByName(name)
    if (node) node.rotation.set(...(angles[name] ?? [0, 0, 0]))
  }
  if (handUp) {
    figure.getObjectByName("shoulderR")?.rotation.set(-Math.PI + 0.12, 0, -0.1)
    figure.getObjectByName("elbowR")?.rotation.set(0, 0, 0)
  }
  const helmet = figure.getObjectByName("helmet") as THREE.Mesh | undefined
  if (helmet) helmet.material = handUp ? m.helmetUp : m.helmet
  const chin = figure.getObjectByName("chin") as THREE.Mesh | undefined
  if (chin) chin.material = handUp ? m.helmetUp : m.helmet
}

/** A wheel gun: a socket at the front (+z), the body, and a pistol grip underneath. */
export function buildGun(m: Materials) {
  const gun = new THREE.Group()
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.13, 0.28, 2, 0.03), m.gun)
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.14, 14), m.nut)
  socket.rotation.x = Math.PI / 2
  socket.position.z = 0.2
  const grip = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.14, 0.06, 2, 0.02), m.glove)
  grip.position.set(0, -0.11, -0.05)
  grip.rotation.x = 0.25
  gun.add(body, socket, grip)
  gun.traverse((node) => (node.castShadow = true))
  return gun
}
