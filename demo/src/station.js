import { box, rod, cyl, group, wire, glow, stone, sign, bake, rand, haze } from './art.js'
const iron = '#263c4b',
  black = '#142534',
  metal = '#466072',
  frost = '#dbedf4',
  yellow = '!#ffb459',
  red = '!#ff481c'
function rails(p, x1, x2, y, z) {
  for (let i = x1; i < x2; i += 1.14) box(p, iron, i, y + 0.42, z, 0.038, 0.84, 0.038)
  for (let h of [0.4, 0.84]) box(p, metal, (x1 + x2) * 0.5, y + h, z, x2 - x1, 0.046, 0.046)
}
export function tower(p, x, y, z, h = 8, w = 0.88) {
  const g = group(p, x, y, z)
  for (const s of [-1, 1]) rod(g, iron, [s * w, 0, 0], [s * w * 0.27, h, 0], 0.074)
  for (let i = 0; i < 7; i++) {
    const a = w * (1 - (i * 0.73) / 7),
      b = w * (1 - ((i + 1) * 0.73) / 7)
    for (const s of [-1, 1]) rod(g, metal, [s * a, (i * h) / 7, 0], [-s * b, ((i + 1) * h) / 7, 0], 0.034)
    box(g, iron, 0, (i * h) / 7, 0, a * 2, 0.072, 0.17)
  }
  box(g, black, 0, h * 0.81, 0, 3.1, 0.136, 0.3)
  box(g, black, 0, h, 0, 2.2, 0.1, 0.22)
  cyl(g, metal, 0, h + 0.8, 0, 0.046, 1.7)
  cyl(g, red, 0, h + 1.72, 0, 0.09, 0.19)
  glow(g, '#ff3010', 0, h + 1.75, 0.18, 1.92)
  bake(g)
}
export function base(scene, x = 18, z = -19) {
  const g = group(scene, x, 0, z)
  for (let i = 0; i < 86; i++) {
    const a = rand() * 24 - 12
    const r = 2 + rand() * 3
    const yy = 1.4 - Math.max(0, Math.abs(a) - 6) * 0.87 - r + rand() * 0.6
    const zz = -3 + rand() * 6
    const b = stone(g, rand() > 0.5 ? iron : metal, a, yy - 13, zz, r, 14 + r, r)
    b.rotation.z = (rand() - 0.5) * 0.44
    stone(g, frost, a, yy + 2, zz, r * 1.01, r * 0.65, r * 1.02)
  }
  // Oversailing polar observatory on braced concrete stilts
  box(g, iron, 0, 3, 0, 9, 5, 6)
  for (let a = -6; a <= 6; a += 1.1) {
    box(g, black, a, 3.1, 0.4, 0.39, 5.6, 6.9)
    rod(g, iron, [a, 1.9, 3.5], [a + 1.2, 5.8, 4.4], 0.2)
  }
  box(g, black, 0, 5.7, 0, 15, 0.5, 9)
  box(g, metal, 0, 6.21, 0, 14, 0.53, 8.4)
  box(g, iron, 0, 7.25, 0, 13, 2, 8)
  box(g, '#526879', 0, 8.34, 0, 14, 0.4, 8.7)
  box(g, frost, 0, 8.61, 0, 14.2, 0.16, 8.78)
  for (let i = -6; i <= 6; i += 0.46) {
    box(g, rand() > 0.32 ? yellow : '!#5b8290', i, 7.42, 4.035, 0.37, 0.42, 0.085)
    box(g, black, i, 6.74, 4.02, 0.38, 0.36, 0.19)
  }
  rails(g, -7.4, 7.4, 5.84, 4.5)
  // angled upper control room
  box(g, black, 0.45, 9.8, -0.5, 5.25, 3, 5)
  box(g, '#627987', 0.45, 11.2, -0.5, 7.4, 1.2, 6.5)
  box(g, black, 0.45, 12.2, -0.5, 7, 1.26, 6)
  for (let i = -2.7; i < 4; i += 0.55)
    box(g, rand() > 0.6 ? '!#cde7eb' : yellow, i, 12.21, 2.53, 0.48, 0.86, 0.09)
  box(g, iron, 0.45, 12.97, -0.5, 7.82, 0.52, 6.7)
  box(g, frost, 0.45, 13.32, -0.5, 7.87, 0.19, 6.7)
  rails(g, -3.28, 4, 13.4, 2.5)
  box(g, '#293f52', -3.51, 5.125, 4.4, 3.32, 8.96, 2.22)
  box(g, black, -3.51, 9.68, 4.4, 3.6, 0.29, 2.55)
  box(g, frost, -3.51, 9.91, 4.4, 3.63, 0.18, 2.5)
  box(g, '#d55428', -3.54, 8.98, 5.53, 3.29, 0.67, 0.12)
  sign(g, '09', '#d9e2df', -3.55, 7.03, 5.566, 2.94, 3.42)
  for (const a of [-5.15, -1.91]) box(g, iron, a, 6, 5.6, 0.11, 6.44, 0.12)
  for (let i = 0; i < 5; i++) {
    cyl(g, metal, 3 + i * 0.65, 4, 4.1, 0.22, 3.8)
    box(g, '#566674', -3.5, 3 + i * 0.23, 5.52, 1.8, 0.086, 0.15)
  }
  for (const a of [-7.1, 6.86, -3.4, 4.2]) {
    const y = a === -3.4 ? 9.97 : 8.74
    cyl(g, iron, a, y + 0.85, 2, 0.08, 2)
    cyl(g, red, a, y + 1.92, 2, 0.095, 0.22)
    glow(g, '#ff5625', a, y + 1.96, 2.15, 2)
  }
  tower(g, 0.2, 13.4, -0.2, 5, 0.55)
  for (let i = 0; i < 12; i++) {
    const ax = rand() * 11 - 5,
      ay = Math.abs(ax) < 3 ? 13.3 : 8.7,
      h = 1 + rand() * 4.4
    cyl(g, iron, ax, ay + h / 2, -1, 0.044, h)
    if (i % 3 === 0) box(g, metal, ax, ay + h - 0.54, -1, 0.145, 1.17, 0.18)
  }
  for (let i = 0; i < 3; i++) {
    wire(g, black, [-6.55, 9.1 + i * 0.32, 3], [-18, -9 + i * 0.5, 5], 2.35 + i * 0.44, 0.039)
    wire(g, black, [0.3, 16 + i * 0.56, -0.5], [14, 10.8 + i * 0.45, 0], 3 + i * 0.5, 0.028)
  }
  tower(g, 14, -6, 0, 17.6, 1.64)
  for (let a of [-6, -1, 2.3, 5]) {
    glow(g, '#ff9843', a, 7.38, 4.8, 4.5, 1.5, 0.46)
    box(g, yellow, a, 5.6, 4.65, 0.5, 0.15, 0.12)
    glow(g, '#ff8c32', a, 5.6, 4.82, 2.4)
  }
  haze(g, '#a7cee1', -4, 1, 7, 45, 12, 0.48)
  bake(g)
  g.scale.setScalar(0.82)
  return g
}
export function snowCliff(g, a, b, y, ice) {
  const w = b - a,
    x = (a + b) / 2
  box(g, ice ? '#76afcb' : '#2c4556', x, y - (ice ? 0.59 : 4), 0, w - 0.036, ice ? 1.12 : 7.94, 3.7)
  for (let i = 0; i < w * 3; i++) {
    const pos = a + 0.28 + rand() * (w - 0.56),
      r = 0.28 + rand() * 0.67
    const tall = ice ? 0.38 + rand() * 0.82 : 1 + rand() * 4
    const color = ice ? ['#5290aa', '#5eabc1', '#387494'] : ['#315068', '#223b4c', '#152f43']
    const shard = stone(g, color[i % 3], pos, y - tall - 0.05, 1.76, r, tall, r * 0.77)
    shard.rotation.z = (rand() - 0.5) * 0.29
    shard.rotation.y = rand()
    if (i % 2 === 0) cyl(g, '#83bacc', pos, y - 0.44, 2.02, 0.01, 0.32 + rand() * 0.9, rand() * 0.115, 5)
  }
  box(g, frost, x, y - 0.093, 0, w, 0.207, 3.95)
  for (let i = 0; i < w * 5; i++) {
    const r = 0.13 + rand() * 0.56,
      px = a + 0.21 + rand() * (w - 0.42)
    const snow = stone(
      g,
      rand() > 0.5 ? '#d5e6ef' : '#bcd6e5',
      px,
      y - 0.105,
      1.86,
      r,
      0.092 + rand() * 0.21,
      r * 0.58,
    )
    snow.rotation.y = rand()
    if (!ice && i % 3 === 0) {
      const rz = rand() * -1.2 - 1.45
      stone(g, metal, px, y + 0.03, rz, r, 0.12 + r * 0.32, r * 0.7)
      stone(g, frost, px, y + 0.1 + r * 0.23, rz, r * 0.945, 0.085, r * 0.65)
    }
  }
  if (!ice && w > 6) {
    for (let n = a + 1.8; n < b - 1; n += 2.4) {
      box(g, '#141f29', n, y + 0.18, -1.65, 0.088, 0.51, 0.09)
      box(g, yellow, n, y + 0.45, -1.65, 0.14, 0.1, 0.14)
      glow(g, '#ffab48', n, y + 0.46, -1.58, 0.93)
    }
  }
  for (const end of [a + 0.18, b - 0.18]) {
    box(g, ice ? '!#bafaff' : yellow, end, y - 0.12, 1.99, 0.09, 0.26, 0.04)
  }
}
export function streetLight(g, x, y, z, h = 3.65) {
  cyl(g, iron, x, y + h * 0.5, z, 0.08, h, 0.057)
  cyl(g, black, x, y + 0.41, z, 0.145, 0.85)
  box(g, '#e66b30', x, y + 0.74, z, 0.28, 0.135, 0.28)
  rod(g, iron, [x, y + h - 0.58, z], [x + 0.52, y + h, z], 0.062)
  box(g, iron, x + 0.65, y + h, z, 0.91, 0.136, 0.37)
  box(g, '!#ffe49f', x + 0.68, y + h - 0.087, z, 0.78, 0.055, 0.33)
  glow(g, '#ffc979', x + 0.69, y + h - 0.13, z + 0.18, 2.8, 1.6)
}
