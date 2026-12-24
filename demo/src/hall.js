import * as T from 'three'
import { group, mesh, bake, mat, box, cyl, sign, wire, glow, haze, rand, rod } from './art.js'

const dark = '#101f2b',
  iron = '#233e52',
  metal = '#3d5e71',
  silver = '#81a3b3'
const warm = '!#ffc471',
  cold = '!#a1fafa',
  alert = '!#ff4d31'
export function deck(p, a, b, y, upper = false) {
  const w = b - a,
    x = (a + b) / 2,
    h = upper ? 0.25 : 0.62,
    d = upper ? 2.2 : 3.8
  box(p, iron, x, y - h * 0.5, 0, w, h, d)
  box(p, silver, x, y - 0.054, 0, w, 0.105, d + 0.12)
  box(p, dark, x, y - h * 0.57, d / 2, w, h * 0.32, 0.1)
  for (let i = a + 0.36; i < b - 0.22; i += 1.15) {
    box(p, metal, i, y - 0.025, 0, 0.034, 0.065, d)
    box(p, metal, i, y - 0.235, d / 2, 0.12, 0.37, 0.12)
  }
  for (let i = a + 0.48; i < b - 0.2; i += 2.8)
    box(p, upper ? cold : warm, i, y - 0.154, d / 2 + 0.08, 0.39, 0.05, 0.04)
  if (upper) return
  const n = Math.max(1, Math.round(w / 3.3))
  for (let i = 0; i < n; i++) {
    const u = a + (w * i) / n,
      end = a + (w * (i + 1)) / n
    for (let z of [-1.64, 1.64]) {
      rod(p, iron, [u, y - 1.8, z], [(u + end) / 2, y - 0.54, z], 0.12)
      rod(p, iron, [(u + end) / 2, y - 0.54, z], [end, y - 1.8, z], 0.12)
    }
    if (i % 3 === 0) box(p, dark, u + 0.36, y - 3.96, 0, 0.62, 7, 3.24)
  }
  box(p, metal, x, y - 1.82, 0, w, 0.18, 3.35)
  for (const u of [a + 0.27, b - 0.27])
    for (let i = 0; i < 3; i++)
      box(p, warm, u - 0.16 + i * 0.16, y - 0.34, 1.99, 0.08, 0.34, 0.04).rotation.z = -0.38
}
function room(scene, x, n) {
  const g = group(scene, x, 0, 0)
  const glass = n >= 1 && n <= 4,
    vault = n > 13
  const accent = glass ? cold : vault ? warm : alert
  const wall = glass ? -9 : -6
  if (glass) box(g, iron, 0, 3.2, -9.9, 15, 15, 0.28)
  box(g, dark, 0, 3, wall - 0.34, 8.1, 21, 0.55)
  box(g, iron, 0, 4.7, wall, 7.92, 8.6, 0.33)
  box(g, dark, 0, 9.7, 0, 8, 1.78, 16)
  box(g, metal, 0, 8.8, -1, 8, 0.36, 5)
  for (let i = 0; i < 4; i++) {
    box(g, dark, -3 + i * 2, 4.2, wall + 0.19, 0.04, 8, 0.12)
    box(g, metal, -3 + i * 2, 3.8, wall + 0.24, 1.93, 4.23, 0.13)
    for (let j = 0; j < 5; j++) box(g, iron, -3 + i * 2, 5.39 - j * 0.21, wall + 0.34, 1.54, 0.098, 0.11)
  }
  for (const j of [-1, 1]) {
    box(g, dark, 3.73 * j, 3.6, -3.29, 0.52, 11, 1.12)
    box(g, metal, 3.72 * j, 3.6, -2.68, 0.32, 10.4, 0.22)
    box(g, iron, 3.72 * j, 1.08, -2.61, 0.59, 2.39, 0.42)
    box(g, accent, 3.71 * j, 2.27, -2.39, 0.44, 0.092, 0.042)
    rod(g, iron, [3.77 * j, 5.8, -3.1], [1.4 * j, 8.52, -3.1], 0.25)
    box(g, dark, 3.7 * j, 8, 0, 0.46, 0.67, 6)
    cyl(g, metal, 3.35 * j, 3.17, wall + 0.6, 0.158, 10)
  }
  for (let i = 0; i < 4; i++) box(g, i < 2 ? dark : iron, 0, 7.95 + i * 0.2, -4.4, 8, 0.15, 0.48)
  for (let i = 0; i < 3; i++)
    wire(g, dark, [-3.65, 8.23 - i * 0.15, -1], [3.65, 8.23 - i * 0.15, -1], rand() * 1.3 + 0.46, 0.024)
  box(g, dark, 0, 7.99, -1.84, 3.82, 0.31, 1.13)
  box(g, glass || vault ? accent : '!#9cb6cc', 0, 7.8, -1.83, 3.33, 0.061, 0.85)
  glow(g, glass ? '#54eefa' : '#c4e1ec', 0, 7.73, -1.21, 6, 2.21, 0.61)
  haze(g, glass ? '#65dbe7' : '#6695af', 0, 6.65, -2.16, 10, 10, 0.4)
  box(g, dark, 0, -0.79, wall + 1.3, 8, 1.49, 2.69)
  for (let i = 0; i < 3; i++) box(g, iron, 0, 0.1 + i * 0.41, wall + 1.6, 8, 0.08, 0.16)
  if (glass) {
    box(g, iron, 0, -0.12, -4.36, 8, 0.23, 3.9)
    const pane = new T.MeshBasicMaterial({
      color: '#68dceb',
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
    })
    box(g, pane, 0, 3.5, -2.06, 7.96, 7.12, 0.065)
    for (const u of [-1.82, -0.92, 2.1]) {
      const streak = new T.MeshBasicMaterial({
        color: '#bde5ec',
        transparent: true,
        opacity: 0.075,
        depthWrite: false,
      })
      box(g, streak, u, 3.43, -1.985, u === -0.92 ? 0.14 : 0.57, 7.57, 0.03).rotation.z = -0.33
    }
    box(g, '!#62acc7', 0, 0.12, -1.95, 8, 0.096, 0.11)
    box(g, '!#548797', 0, 1.2, -1.95, 8, 0.021, 0.08)
    for (let i = 0; i < 17; i++) box(g, '!#95d7dd', -3.7 + i * 0.46, 1.08, -1.94, 0.013, 0.092, 0.06)
  } else if (vault) {
    box(g, dark, 0, 3.05, -4.8, 7.5, 4.8, 0.78)
    for (let i = -1; i <= 1; i++)
      for (let j = 0; j < 2; j++) {
        box(g, '!#255363', i * 2.36, 2 + j * 2, -4.33, 2.26, 1.75, 0.076)
        for (let k = 0; k < 7; k++)
          box(g, '!#89c5cc', i * 2.36 - 0.8 + k * 0.14, 1.75 + j * 2, -4.23, 0.06, rand() * 0.64, 0.03)
      }
    haze(g, '#39bada', 0, 3.2, -3.9, 8, 6, 0.4)
  } else {
    sign(g, n === 0 ? '09' : String(n).padStart(2, '0'), '#90acb6', 0, 3.13, wall + 0.42, 3, 3.44)
    box(g, alert, 0, 1.17, wall + 0.5, 5.3, 0.041, 0.15)
    for (let s of [-1, 1]) {
      box(g, alert, s * 3.18, 5.97, -3.74, 0.095, 1.95, 0.099)
      glow(g, '#ff321c', s * 3.18, 5.94, -3.46, 2, 4.9)
    }
    haze(g, '#d32b23', -2, 1, -2.12, 11, 5, 0.26)
  }
  bake(g)
}
export function halls(scene) {
  for (let n = 0; n < 10; n++) room(scene, 68 + n * 8, n)
  for (let n = 14; n <= 17; n++) room(scene, 68 + n * 8, n)
  // End wall and observation hatch.
  for (const x of [64, 144, 176, 195]) {
    const g = group(scene, x, 0, 0)
    box(g, dark, 0, 6.91, 0, 1.7, 7.42, 5.9)
    box(g, iron, 0, 1.6, -2.26, 1.69, 3.33, 1.28)
    box(g, metal, 0, 3.1, 0.24, 2, 0.35, 5.08)
    for (let i = 0; i < 4; i++)
      box(g, warm, -0.74 + i * 0.47, 3.111, 2.795, 0.19, 0.25, 0.04).rotation.z = -0.52
    box(g, '!#ff8643', 0, 3.6, 2.96, 1.66, 0.055, 0.04)
    glow(g, '#ff6437', 0, 3.7, 3.02, 3, 1)
    if (x === 195) box(g, dark, 0, 1, 0, 3, 4, 5)
    bake(g)
  }
}
export function consoleAt(scene, x, y = 0, z = -0.88, large = false) {
  const g = group(scene, x, y, z)
  box(g, dark, 0, 0.5, 0, 0.42, 1, 0.39)
  box(g, metal, 0, 0.084, 0, 0.77, 0.168, 0.62)
  box(g, iron, 0, 1.25, 0, 0.87, 0.69, 0.52)
  box(g, '!#438e9c', 0, 1.25, 0.271, 0.74, 0.51, 0.026)
  box(g, cold, 0, 1.36, 0.293, 0.61, 0.028, 0.021)
  for (let i = 0; i < 5; i++) box(g, cold, -0.22 + i * 0.106, 1.19, 0.293, 0.034, 0.17 * rand(), 0.02)
  glow(g, '#42dcca', 0, 1.3, 0.33, 1.9)
  if (large) {
    cyl(g, iron, -0.65, 1.5, 0, 0.068, 3)
    for (let i = 0; i < 3; i++) box(g, metal, -0.65, 2.1 + i * 0.22, 0, 0.88 - i * 0.12, 0.08, 0.08)
    cyl(g, alert, -0.65, 3, 0, 0.093, 0.2)
    glow(g, '#ff481d', -0.65, 3, 0.14, 2)
  }
  bake(g)
  return g
}
export function lamp(scene, x) {
  const root = group(scene, x, 0, 0)
  const bracket = box(root, dark, 0, 6.55, 0, 0.23, 3, 0.5)
  const rail = box(root, metal, 0, 5.55, 0, 2.7, 0.18, 1)
  const pod = group(root)
  const head = box(pod, dark, 0, 5.12, 0, 0.93, 0.75, 0.88)
  const lens = box(pod, alert, 0, 4.79, 0, 0.79, 0.15, 0.98)
  const flare = glow(pod, '#ff4828', 0, 4.71, 0.47, 3.4, 2.6)
  const geom = new T.CylinderGeometry(0.22, 0.91, 4.76, 24, 1, true)
  const beam = mesh(
    pod,
    geom,
    new T.MeshBasicMaterial({
      color: '#ff3517',
      transparent: true,
      opacity: 0.31,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    0,
    2.41,
    0,
  )
  const pool = box(pod, alert, 0, 0.048, 0, 1.48, 0.048, 3.22)
  const edge = glow(pod, '#ff3723', 0, 0.33, 0.1, 4.5, 1.7)
  const meter = box(root, cold, 0, 5.78, 0.12, 1, 0.085, 0.08)
  return ({ active, remain, pos }, scan, covered) => {
    // The raised catwalk shields its top side from the patrol lights.
    bracket.visible = rail.visible = !covered
    beam.scale.y = covered ? 0.52 : 1
    head.position.y = covered ? 2.5 : 5.12
    lens.position.y = covered ? 2.48 : 4.79
    beam.position.y = covered ? 1.24 : 2.41
    flare.position.y = covered ? 2.42 : 4.71
    pod.position.x = pos - x
    beam.visible = flare.visible = pool.visible = edge.visible = active
    lens.material = mat(active ? alert : cold)
    meter.visible = !!scan
    meter.material = lens.material
    meter.scale.x = remain
    if (!active && remain < 0.5) {
      pool.visible = true
      pool.material = mat(warm)
    } else pool.material = mat(alert)
  }
}
