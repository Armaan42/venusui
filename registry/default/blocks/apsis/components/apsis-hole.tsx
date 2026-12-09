"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import { softwareRendering, useReducedMotion } from "./apsis-motion"

/**
 * A black hole, ray traced in one fragment shader. Light from the stars and
 * the glowing disk bends around the hole on its way to the camera, so the far
 * side of the disk shows above and below it, and the side of the disk coming
 * towards you is brighter. No textures, no 3D library: plain WebGL 2.
 *
 * Where the camera sits comes from `view`, a ref the page updates as you
 * scroll; the shader reads it every frame, so scrolling never re-renders
 * React. It only draws while it's on screen, and lowers its own resolution
 * if frames start to take too long.
 *
 * Without a graphics card it draws one small still frame; without WebGL 2 it
 * shows a drawing made in CSS.
 */

export type HoleView = {
  /** Distance from the hole, in units of its radius. The disk runs from 2.6 to 12. */
  distance: number
  /** How far above the disk the camera sits, in radians. */
  tilt: number
  /** Camera roll, in radians. */
  roll: number
  /** The camera's angle around the hole, in radians. */
  yaw: number
}

const VERTEX = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uDist;
uniform float uTilt;
uniform float uRoll;
uniform float uYaw;
uniform int uSteps;
out vec4 outColor;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}

// Stars and a faint haze, looked up by the direction a ray finally leaves in.
vec3 sky(vec3 d) {
  vec3 c = d * 110.0;
  vec3 id = floor(c);
  float h = hash3(id);
  float star = smoothstep(0.1, 0.0, length(fract(c) - 0.5)) * step(0.972, h);
  vec3 tint = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.9, 0.78), hash3(id + 3.1));
  float haze = fbm(d.xy * 2.6 + d.z * 1.3);
  return tint * star * (0.35 + 1.2 * hash3(id + 7.0)) + vec3(0.02, 0.026, 0.045) * haze * haze;
}

// Thin streaks that follow the orbits, broken into clumps, at angle a (0 to 2pi).
float streaks(float r, float a) {
  float bend = fbm(vec2(r * 1.3, a * 2.0));
  float fine = fbm(vec2(r * 9.0 + bend * 3.0, a * 1.2));
  float clumps = fbm(vec2(r * 0.9, a * 3.0 + 7.0));
  return pow(fine, 2.2) * 3.2 * (0.35 + clumps);
}

// The disk at radius r: white-hot at the inner edge, cooling to ice blue and
// indigo, streaked and turning faster near the middle.
vec3 disk(float r, vec3 hit, vec3 dir) {
  float inner = 2.6, outer = 12.0;
  float x = (r - inner) / (outer - inner);
  float a = mod(atan(hit.z, hit.x) + uTime * 2.2 * pow(r, -1.5), 6.2831853);
  // Blend across the seam where the angle wraps, so the noise joins up.
  float density = streaks(r, a);
  float seam = smoothstep(5.28, 6.2831853, a);
  if (seam > 0.0) density = mix(density, streaks(r, a - 6.2831853), seam);
  // A fine film grain, fixed to the screen rather than the disk.
  float grain = hash(gl_FragCoord.xy + fract(uTime * 0.37) * 97.0) - 0.5;
  density = (density + grain * 0.22 * density) * smoothstep(0.0, 0.04, x) * (1.0 - smoothstep(0.4, 1.0, x));
  vec3 color = mix(vec3(1.0, 0.98, 0.95), vec3(0.6, 0.82, 1.0), smoothstep(0.02, 0.2, x));
  color = mix(color, vec3(0.2, 0.3, 0.85), smoothstep(0.2, 0.8, x));
  // The disk turns anticlockwise seen from above; the side coming at you is brighter.
  vec3 along = normalize(vec3(-hit.z, 0.0, hit.x));
  float beam = 1.0 + 0.65 * dot(along, -dir);
  return color * density * pow(inner / r, 1.35) * beam * beam * 3.0;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float cr = cos(uRoll), sr = sin(uRoll);
  uv = mat2(cr, -sr, sr, cr) * uv;
  vec3 eye = vec3(sin(uYaw) * cos(uTilt), sin(uTilt), -cos(uYaw) * cos(uTilt)) * uDist;
  vec3 forward = normalize(-eye);
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), forward));
  vec3 up = cross(forward, right);
  vec3 dir = normalize(forward + (uv.x * right + uv.y * up) * 1.0);

  vec3 pos = eye;
  vec3 vel = dir;
  vec3 h = cross(pos, vel);
  float h2 = dot(h, h);
  vec3 color = vec3(0.0);
  float cover = 0.0;
  float haze = 0.0;
  bool swallowed = false;
  for (int i = 0; i < 400; i++) {
    if (i >= uSteps) break;
    float r = length(pos);
    float dt = clamp(0.065 * r, 0.02, 1.2);
    // A soft glow hanging over the disk, and a faint one round the hole's edge.
    haze += (exp(-abs(pos.y) * 2.2) * smoothstep(14.0, 3.0, r) * smoothstep(1.6, 3.2, r) * 0.03 + exp(-(r - 1.55) * (r - 1.55) * 30.0) * 0.02) * dt * (1.0 - cover);
    vec3 before = pos;
    // Light bending around a hole of radius 1.
    vel += -1.5 * h2 * pos / pow(r, 5.0) * dt;
    pos += vel * dt;
    if (before.y * pos.y < 0.0) {
      vec3 hit = mix(before, pos, before.y / (before.y - pos.y));
      float rr = length(hit.xz);
      if (rr > 2.6 && rr < 12.0) {
        vec3 glow = disk(rr, hit, normalize(vel));
        color += glow * (1.0 - cover);
        cover += clamp(length(glow) * 0.8, 0.0, 0.92) * (1.0 - cover);
      }
    }
    float now = length(pos);
    if (now < 1.0) { swallowed = true; break; }
    if (now > max(uDist, 13.0) + 1.0 && dot(pos, vel) > 0.0) break;
  }
  if (!swallowed) color += sky(normalize(vel)) * (1.0 - cover);
  color += vec3(0.42, 0.58, 1.0) * haze;
  // Less exposure close in, where the disk fills the view.
  color = 1.0 - exp(-color * mix(0.75, 1.5, smoothstep(4.0, 14.0, uDist)));
  outColor = vec4(color, 1.0);
}`

type State = "loading" | "live" | "still" | "flat"

export function BlackHole({
  view,
  steps = 220,
  software = "still",
  className,
}: {
  view: React.RefObject<HoleView>
  /** Ray-marching steps per pixel. Fewer is faster and blurrier near the hole. */
  steps?: number
  /** Without a graphics card: one still frame, or the drawn fallback (cheaper, for minor spots). */
  software?: "still" | "flat"
  className?: string
}) {
  const host = React.useRef<HTMLDivElement>(null)
  const [state, setState] = React.useState<State>("loading")
  const reduce = useReducedMotion()

  React.useEffect(() => {
    const element = host.current
    if (!element) return
    const slow = softwareRendering()
    if (slow && software === "flat") {
      const id = requestAnimationFrame(() => setState("flat"))
      return () => cancelAnimationFrame(id)
    }
    const canvas = document.createElement("canvas")
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" })
    if (!gl) {
      // Let the effect finish before the state changes, as React prefers.
      const id = requestAnimationFrame(() => setState("flat"))
      return () => cancelAnimationFrame(id)
    }
    canvas.setAttribute("aria-hidden", "true")
    canvas.className = "absolute inset-0 size-full"

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      return shader
    }
    const program = gl.createProgram()!
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX))
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const id = requestAnimationFrame(() => setState("flat"))
      return () => cancelAnimationFrame(id)
    }
    gl.useProgram(program)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const corner = gl.getAttribLocation(program, "corner")
    gl.enableVertexAttribArray(corner)
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
    const at = (name: string) => gl.getUniformLocation(program, name)
    const u = {
      res: at("uRes"),
      time: at("uTime"),
      dist: at("uDist"),
      tilt: at("uTilt"),
      roll: at("uRoll"),
      yaw: at("uYaw"),
      steps: at("uSteps"),
    }

    element.appendChild(canvas)

    // Resolution as a share of the screen's pixels. Starts modest, then follows the frame time.
    let scale = slow ? 0.28 : 0.6
    const most = Math.min(window.devicePixelRatio || 1, 1.5)
    let width = 0
    let height = 0
    const fit = () => {
      const rect = element.getBoundingClientRect()
      width = Math.max(1, Math.round(rect.width * most * scale))
      height = Math.max(1, Math.round(rect.height * most * scale))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
    }

    let raf = 0
    let visible = false
    let started = 0
    let drawn = ""
    let lost = false
    let frames: number[] = []
    let last = 0
    const draw = (now: number) => {
      const v = view.current
      gl.viewport(0, 0, width, height)
      gl.uniform2f(u.res, width, height)
      gl.uniform1f(u.time, reduce ? 0 : (now - started) / 1000)
      gl.uniform1f(u.dist, v.distance)
      gl.uniform1f(u.tilt, v.tilt)
      gl.uniform1f(u.roll, v.roll)
      gl.uniform1f(u.yaw, v.yaw)
      gl.uniform1i(u.steps, slow ? Math.round(steps * 0.55) : steps)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const tick = (now: number) => {
      raf = 0
      if (lost) return
      if (!started) started = now
      const v = view.current
      const key = `${v.distance.toFixed(3)}:${v.tilt.toFixed(4)}:${v.roll.toFixed(4)}:${v.yaw.toFixed(4)}:${width}x${height}`
      // With reduced motion the disk holds still, so a frame is only drawn when the camera moves.
      if (!reduce || key !== drawn) {
        draw(now)
        drawn = key
      }
      // Keep frames under about 20ms by trading resolution for speed.
      if (last && !reduce) {
        frames.push(now - last)
        if (frames.length >= 24) {
          const average = frames.reduce((sum, f) => sum + f, 0) / frames.length
          frames = []
          const next = average > 24 ? Math.max(0.3, scale * 0.8) : average < 14 ? Math.min(0.85, scale * 1.1) : scale
          if (Math.abs(next - scale) > 0.01) {
            scale = next
            fit()
          }
        }
      }
      last = now
      if (visible && !document.hidden) raf = requestAnimationFrame(tick)
    }
    const start = () => {
      if (!raf && visible && !document.hidden && !slow) {
        last = 0
        raf = requestAnimationFrame(tick)
      }
    }

    fit()
    if (slow) {
      // One small still frame; the page scales it as you scroll.
      draw(performance.now())
      const id = requestAnimationFrame(() => setState("still"))
      return () => {
        cancelAnimationFrame(id)
        canvas.remove()
        gl.getExtension("WEBGL_lose_context")?.loseContext()
      }
    }
    let shown = false
    const firstFrame = requestAnimationFrame((now) => {
      draw(now)
      if (!shown) {
        shown = true
        setState("live")
      }
    })

    const resize = new ResizeObserver(() => {
      fit()
      drawn = ""
      start()
    })
    resize.observe(element)
    const seen = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting
      start()
    })
    seen.observe(element)
    const wake = () => start()
    const onLost = (event: Event) => {
      event.preventDefault()
      lost = true
      setState("flat")
    }
    document.addEventListener("visibilitychange", wake)
    canvas.addEventListener("webglcontextlost", onLost)

    return () => {
      cancelAnimationFrame(raf)
      cancelAnimationFrame(firstFrame)
      resize.disconnect()
      seen.disconnect()
      document.removeEventListener("visibilitychange", wake)
      canvas.removeEventListener("webglcontextlost", onLost)
      canvas.remove()
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
      gl.getExtension("WEBGL_lose_context")?.loseContext()
    }
  }, [view, steps, software, reduce])

  return (
    <div ref={host} data-hole={state} aria-hidden className={cn("relative overflow-hidden bg-[#0b0a09]", className)}>
      {state === "flat" ? <FlatHole /> : null}
    </div>
  )
}

/** The same picture drawn in CSS, for browsers without WebGL 2. */
function FlatHole() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="relative aspect-square w-[min(56vw,560px)]">
        <div className="absolute inset-x-[-45%] top-1/2 h-[26%] -translate-y-1/2 rounded-[50%] bg-[radial-gradient(closest-side,transparent_34%,#f4f1ea_38%,#9cc8f2_48%,#3a4fa8_70%,transparent_100%)] opacity-90 blur-[2px]" />
        <div className="absolute inset-[18%] rounded-full bg-[radial-gradient(closest-side,#000_86%,#e8f0ff_92%,#7fa9e6_96%,transparent_100%)]" />
        <div className="absolute inset-x-[-45%] top-1/2 h-[13%] rounded-b-[50%] bg-[radial-gradient(closest-side_at_50%_0%,transparent_30%,#f4f1ea_36%,#8ab9ee_50%,#2f3f8f_72%,transparent_100%)] opacity-95 blur-[1.5px]" />
      </div>
    </div>
  )
}
