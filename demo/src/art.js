import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

let seed = 17202
export function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
export const group = (parent, x = 0, y = 0, z = 0) => {
  const obj = new T.Group()
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}
const palette = new Map(),
  shapes = new Map()
const cube = new T.BoxGeometry()
const sphere = new T.SphereGeometry(1, 16, 12)
const rock = new T.DodecahedronGeometry(1)
const round = new RoundedBoxGeometry(1, 1, 1, 2, 0.23)
export function mat(c) {
  if (c.isMaterial) return c
  const unlit = c[0] === '!'
  if (!palette.has(c))
    palette.set(
      c,
      unlit
        ? new T.MeshBasicMaterial({ color: c.slice(1) })
        : new T.MeshLambertMaterial({ color: c, flatShading: true }),
    )
  return palette.get(c)
}
export function mesh(parent, geo, c, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1) {
  const p = new T.Mesh(geo, mat(c))
  p.position.set(x, y, z)
  p.scale.set(w, h, d)
  parent.add(p)
  return p
}
export const box = (p, c, ...args) => mesh(p, cube, c, ...args)
export const soft = (p, c, ...args) => mesh(p, round, c, ...args)
export const orb = (p, c, ...args) => mesh(p, sphere, c, ...args)
export const stone = (p, c, ...args) => mesh(p, rock, c, ...args)
export function cyl(p, c, x, y, z, r, h, top = r, n = 10) {
  const key = [r, top, h, n].join('-')
  if (!shapes.has(key)) shapes.set(key, new T.CylinderGeometry(top, r, h, n))
  return mesh(p, shapes.get(key), c, x, y, z)
}
const rodGeo = new T.CylinderGeometry(1, 1, 1, 6)
const up = new T.Vector3(0, 1, 0)
export function rod(p, c, a, b, w = 0.04) {
  const v = new T.Vector3(...a),
    u = new T.Vector3(...b),
    mid = v.clone().lerp(u, 0.5)
  const m = mesh(p, rodGeo, c, ...mid.toArray(), w, v.distanceTo(u), w)
  m.quaternion.setFromUnitVectors(up, u.sub(v).normalize())
  return m
}
export function wire(p, c, a, b, sag, r = 0.024) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b)
  const mid = start.clone().lerp(end, 0.5)
  mid.y -= sag * 2
  const line = new T.QuadraticBezierCurve3(start, mid, end)
  return mesh(p, new T.TubeGeometry(line, 24, r, 4, false), c)
}
// Static pieces are batched per room and material type, so distant modules
// can be culled without submitting every individual bolt, truss and ice chip.
const batchMats = [
  new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  new T.MeshBasicMaterial({ vertexColors: true }),
]
export function bake(p) {
  const batches = [[], []]
  for (const child of p.children.slice()) {
    if (!child.isMesh || child.material.map || child.material.transparent || child.material.vertexColors)
      continue
    const g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone()
    g.deleteAttribute('uv')
    child.updateMatrix()
    g.applyMatrix4(child.matrix)
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) child.material.color.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    batches[child.material.isMeshBasicMaterial ? 1 : 0].push(g)
    p.remove(child)
  }
  batches.forEach((pieces, i) => {
    if (pieces.length) mesh(p, mergeGeometries(pieces), batchMats[i])
  })
  return p
}

function paint(w, h, draw) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  draw(cv.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
const glowTex = paint(128, 128, (ctx) => {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [d, a] of [
    [0, 1],
    [0.12, 0.56],
    [0.32, 0.2],
    [0.64, 0.055],
    [1, 0],
  ])
    g.addColorStop(d, 'rgba(255,255,255,' + a + ')')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
})
const glowMats = new Map()
export function glow(p, c, x, y, z, w, h = w, opacity = 0.68) {
  const k = c + opacity
  if (!glowMats.has(k))
    glowMats.set(
      k,
      new T.SpriteMaterial({
        map: glowTex,
        color: c,
        transparent: true,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    )
  const sp = new T.Sprite(glowMats.get(k))
  sp.position.set(x, y, z)
  sp.scale.set(w, h, 1)
  p.add(sp)
  return sp
}
const signMats = new Map()
export function sign(p, text, c, x, y, z, w, h) {
  const key = text + c
  if (!signMats.has(key)) {
    const tex = paint(512, 192, (ctx, w, h) => {
      ctx.font = '900 168px "Arial Black", Arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = c
      ctx.scale(470 / ctx.measureText(text).width, 1.14)
      ctx.fillText(text, w / 2 / (470 / ctx.measureText(text).width), h * 0.47)
    })
    signMats.set(
      key,
      new T.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    )
  }
  return mesh(p, new T.PlaneGeometry(w, h), signMats.get(key), x, y, z)
}
export function haze(p, c, x, y, z, w, h, opacity = 0.25) {
  const m = new T.MeshBasicMaterial({
    color: c,
    map: glowTex,
    transparent: true,
    depthWrite: false,
    opacity,
    blending: T.AdditiveBlending,
  })
  return mesh(p, new T.PlaneGeometry(w, h), m, x, y, z)
}

export function sky(scene) {
  const uniforms = { time: { value: 0 }, aspect: { value: 1.78 } }
  const bg = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `
      varying vec2 vUv; uniform float time,aspect;
      float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
      float noise(vec2 p){
        vec2 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),f.x),f.y);
      }
      void main(){
        vec2 p=vUv;
        vec2 q=(p-vec2(.628,.72))*vec2(aspect,1.);
        float r=length(q);
        vec3 col=mix(vec3(.71,.82,.86),vec3(.135,.29,.4),smoothstep(.25,1.1,p.y));
        col+=vec3(.25,.19,.125)*exp(-r*3.25);
        vec2 f=vec2(p.x*aspect*3.+time*.011,p.y*10.+p.x*1.4);
        float n=noise(f)*.55+noise(f*2.4)*.27+noise(f*5.)*.12+noise(f*13.)*.06;
        col+=vec3(.89,.88,.84)*(n-.5)*.42;
        col+=vec3(.25,.20,.14)*exp(-r*8.);
        col=mix(col,vec3(1.,.98,.875),(.95-.42*smoothstep(.55,.72,n))*(1.-smoothstep(.075,.076,r)));
        col+=.018*(hash(gl_FragCoord.xy)-.5);
        gl_FragColor=vec4(col,1.);
      }`,
    }),
  )
  bg.frustumCulled = false
  bg.renderOrder = -200
  scene.add(bg)
  return uniforms
}

// Jagged ridgelines with a lit, wind-scoured snow face and steep blue rock faces.
export function mountains(scene) {
  const g = group(scene)
  for (let layer = 0; layer < 3; layer++) {
    const points = [],
      colors = []
    const z = -86 + layer * 21
    const tops = []
    for (let i = 0; i <= 128; i++) {
      const x = i * 2.15 - 134
      const h =
        4 +
        3.7 * Math.sin(i * 0.39 + layer * 1.7) +
        3.2 * Math.sin(i * 0.17) +
        2 * Math.cos(i * 1.11) +
        rand() * 3
      tops.push(new T.Vector3(x, h * (1.42 - layer * 0.32) - layer * 2, z + rand() * 4))
    }
    let row = tops
    for (let j = 1; j < 6; j++) {
      const next = row.map(
        (v) => new T.Vector3(v.x + rand() * 3 - 1.7, v.y - 2 - rand() * 4.6, v.z + 1 + rand() * 3),
      )
      function tri(a, b, c) {
        const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
        const value = clamp01(0.28 - n.x * 0.45 + n.y * 0.25 + rand() * 0.1)
        const dark = new T.Color(['#86a6bb', '#5e8299', '#315266'][layer])
        const light = new T.Color(['#e1ebee', '#bbd8e7', '#90b3c5'][layer])
        const col = dark.lerp(light, value)
        for (const v of [a, b, c]) {
          points.push(v.x, v.y, v.z)
          const fin = col.clone().lerp(new T.Color('#b3cedb'), clamp01((3 - v.y) * 0.062) * 0.94)
          colors.push(...fin.toArray())
        }
      }
      for (let i = 0; i < row.length - 1; i++) {
        tri(row[i], next[i], row[i + 1])
        tri(next[i], next[i + 1], row[i + 1])
      }
      row = next
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    mesh(g, geo, new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide }))
  }
  return g
}
const clamp01 = (x) => Math.min(1, Math.max(0, x))

export function blizzard(scene) {
  const n = 2400
  const geo = new T.BufferGeometry()
  const coords = new Float32Array(6 * n)
  const flakes = Array.from({ length: n }, () => [rand() * 50, rand() * 29, rand() * 34 - 21, rand() ** 4])
  const pos = new T.BufferAttribute(coords, 3)
  geo.setAttribute('position', pos)
  const lines = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({ color: 0xe0f4ff, transparent: true, opacity: 0.62, depthWrite: false }),
  )
  scene.add(lines)
  lines.frustumCulled = false
  return function snow(t, x, intensity) {
    lines.visible = intensity > 0
    if (!lines.visible) return
    lines.material.opacity = 0.55 * intensity
    for (let i = 0; i < n; i++) {
      const [a, b, z, v] = flakes[i]
      const xx = ((a - 3.9 * t * (1 + v) - x + 100000) % 50) - 25 + x
      const yy = ((b - 1.9 * t * (1 + v) + Math.sin(t + a) * 0.45 + 100000) % 29) - 10
      pos.setXYZ(2 * i, xx, yy, z)
      pos.setXYZ(2 * i + 1, xx + 0.034 + v * 0.12, yy + 0.022 + v * 0.05, z)
    }
    pos.needsUpdate = true
  }
}
