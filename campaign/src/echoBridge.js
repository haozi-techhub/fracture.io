import { bake, box, glow, group, sign } from '../../demo/src/art.js'
import { floorAt } from './levels.js'

const cyan = '!#70fff6'
const steel = '#19425e'
const ink = '#102338'

// The upper rail is only solid for the recording. Its two switches project
// onto the lower, playable spans. floorAt drives both light and collision.
export function echoBridge(scene, level) {
  const { lane, pads, radius } = level.bridge
  const left = level.nodes.find((n) => n.id === 'imprint').x
  const right = level.nodes.find((n) => n.id === 'sync').x
  const link = group(scene, left, 0.055, 0)
  for (let x = 2; x < right - left - 1; x += 1.4) {
    for (const side of [-1, 1])
      box(link, cyan, x, 0, side * 0.21, 0.07, 0.025, 0.54).rotation.y = -side * 0.64
  }
  bake(link)
  const signal = box(link, cyan, 0, -0.22, 1.57, 1, 0.055, 0.04)
  const spark = glow(link, '#60ffee', 0, -0.22, 1.6, 1.4, 0.68)
  const root = group(scene)
  const rail = group(root, 0, lane.y, lane.z)
  const middle = (lane.a + lane.b) / 2
  const width = lane.b - lane.a
  box(rail, steel, middle, -0.18, 0, width, 0.34, 1.85)
  box(rail, ink, middle, -0.2, 0.96, width, 0.22, 0.1)
  box(rail, '!#5395cc', middle, -0.04, 1, width, 0.055, 0.06)
  for (let x = lane.a + 0.3; x < lane.b; x += 0.54) {
    box(rail, '!#277c9e', x, -0.18, 1.03, 0.2, 0.037, 0.04)
    box(rail, ink, x, 0, 0, 0.025, 0.022, 1.82)
  }
  for (const x of [lane.a, lane.b]) {
    box(rail, ink, x, 0.73, -0.8, 0.13, 1.7, 0.14)
    box(rail, cyan, x, 1.47, -0.71, 0.09, 0.23, 0.06)
    glow(rail, '#48fff8', x, 1.49, -0.6, 0.86)
  }
  for (const x of [76.3, 83.3, 90.4]) {
    for (const d of [-1, 1])
      box(rail, '!#64cabb', x, 0.42 + d * 0.11, -0.84, 0.28, 0.07, 0.05).rotation.z = -d * 0.82
  }
  bake(rail)

  const switches = pads.map((x, i) => {
    const s = level.floors.find((span) => span.pad === i)
    const center = (s.a + s.b) / 2
    const pad = group(rail, x)
    const plate = group(pad)
    box(pad, ink, 0, -0.31, 1.08, 1.5, 0.63, 0.12)
    sign(pad, '0' + (i + 1), '#ffffff', 0, -0.31, 1.16, 0.67, 0.38)
    box(pad, '!#fa995a', 0, 0.036, 0, radius * 2, 0.08, 2.17)
    box(plate, cyan, 0, 0.055, 0, radius * 2 + 0.03, 0.098, 2.2)
    glow(plate, '#55fff8', 0, 0.08, 0.8, 4, 1.6)
    bake(pad)
    const trace = group(root, center, s.y, 0)
    const lit = group(root, center, s.y, 0)
    const beam = group(lit)
    const bar = box(lit, '!#ffe198', 0, -0.19, 1.61, 1, 0.083, 0.04)
    for (let dx = s.a + 0.14; dx < s.b; dx += 0.41) {
      box(trace, '!#577d9f', dx - center, 0, 1.52, 0.24, 0.048, 0.05)
      box(trace, '!#385587', dx - center, 0, -1.52, 0.24, 0.033, 0.04)
    }
    for (const side of [-1, 1]) {
      const offset = side * (s.b - s.a) * 0.5
      box(trace, '!#577d9f', offset, 0, 0, 0.043, 0.03, 3.1)
      for (let j = 0; j < 10; j++) {
        const u = (j + 0.5) / 10
        box(
          beam,
          '!#68dedd',
          (x - center + side * 0.85) * u + offset * (1 - u),
          (lane.y - 0.4 - s.y) * u,
          lane.z * u - 0.75,
          0.035,
          0.12,
          0.04,
        )
      }
    }
    glow(lit, '#18f6ed', 0, -0.16, 1.65, 6, 1.3, 0.56)
    bake(trace)
    bake(beam)
    return (r, t, reduced) => {
      const f = floorAt(s, r)
      plate.visible = f.present
      trace.visible = !f.present
      lit.visible = !!r.bridge && f.present
      if (lit.visible) bar.scale.x = ((s.b - s.a) * r.power[i]) / r.powerDuration[i]
      beam.position.y = reduced ? 0 : -((t * 2) % 1) * 0.25
    }
  })
  return (r, t, reduced) => {
    link.visible = r.x < 81 && !!(r.flags.sync || r.echo)
    if (link.visible) {
      const length = r.flags.sync || r.dialog === 'sync' ? right - left : Math.max(0, Math.min(right, r.x) - left)
      signal.scale.x = length
      signal.position.x = length / 2
      spark.position.x = length
    }
    root.visible = r.x > 56 && r.x < 109
    if (root.visible) for (const update of switches) update(r, t, reduced)
  }
}
