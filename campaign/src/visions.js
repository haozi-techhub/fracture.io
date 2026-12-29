import * as T from 'three'
import { group, box, soft, cyl, orb, rod, bake, glow, sign } from '../../demo/src/art.js'
import { deck, halls, consoleAt } from '../../demo/src/hall.js'
import { explorer } from '../../demo/src/aria.js'
import { ease } from '../../demo/src/run.js'

// The same hallway as chapter one, viewed from above both walkways.
export function playback() {
  const scene = new T.Scene()
  scene.background = new T.Color('#0b1c28')
  scene.fog = new T.FogExp2('#408597', 0.026)
  scene.add(new T.HemisphereLight(0xecfdff, 0x7789ae, 1.9))
  const sun = new T.DirectionalLight(0xffe7cf, 2.17)
  sun.position.set(8, 12, -5)
  scene.add(sun)
  halls(scene)
  deck(scene, 72, 88, 0)
  consoleAt(scene, 78, 0)
  const bridge = group(scene, 0, 0, -3.42)
  deck(bridge, 73, 86, 0, true)
  for (let i = 0; i < 10; i++) box(bridge, '!#64fffc', 74 + i * 1.2, 0.03, 0.82, 0.76, 0.024, 0.11)
  sign(bridge, '02', '#a7ffff', 82, 2.6, -0.8, 1, 0.72)
  bake(bridge)
  const aria = explorer(scene),
    echo = explorer(scene, true)
  const prints = group(scene, 78, 0.045, -3.35)
  for (const [x, z] of [
    [-0.67, 0.19],
    [0, -0.19],
    [0.67, 0.19],
  ]) {
    const sole = group(prints, x, 0, z)
    const tint = x > 0 ? '!#ffb56e' : '!#abebee'
    box(sole, tint, -0.2, 0, 0, 0.15, 0.02, 0.26)
    for (const offset of [-0.02, 0.1, 0.22])
      box(sole, tint, offset, 0, 0, 0.085, 0.02, offset === 0.22 ? 0.23 : 0.3)
    if (x > 0) {
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          box(sole, tint, i * 0.38, 0, j * 0.32, 0.15, 0.02, 0.022)
          box(sole, tint, i * 0.45, 0, j * 0.25, 0.022, 0.02, 0.16)
        }
      glow(sole, '#ff9e42', 0, 0.05, 0, 1.35, 0.85)
    }
  }
  return {
    scene,
    update(r, t, cam, reduced) {
      const fragment = r.powerView === 'camera'
      prints.visible = fragment
      echo.root.visible = !fragment
      if (fragment) {
        // A truncated image: keep the identity and the gesture for chapter three.
        const time = reduced ? 1.1 : Math.min(1.1, r.time)
        aria.pose(78, 0, time)
        prints.children[2].visible = time >= 0.68
        cam.position.set(81.6, 6.4, Math.max(5.2, 6.4 / cam.aspect))
        cam.lookAt(78.35, 0.78, -1.16)
        return
      }
      const p = ease((r.time - 0.35) / 3.7)
      aria.pose(78, 0, t)
      echo.pose(78 + p * 4.26, 0, t, { vx: p > 0 && p < 1 ? 3 : 0, walk: p * 17 }, ease((p - 0.78) * 5))
      echo.root.position.z = -3.35
      const v = reduced ? 0.55 : ease(r.time / 5)
      cam.position.set(75 - v * 2, 5.3 + v * 1.7, Math.max(9, 9 / cam.aspect))
      cam.lookAt(79.7, 1, -1.6)
    },
  }
}

// Chen is a projection with a lab coat, swept-back hair and gold glasses.
export function chen(scene) {
  const root = group(scene),
    form = group(root)
  const ink = '#30304b',
    hair = '#44374b',
    ivory = '#ffefd4',
    aqua = '#4b91a1',
    skin = '#e7a177'
  for (let s of [-1, 1]) {
    cyl(form, ink, s * 0.136, 0.32, 0, 0.081, 0.5, 0.125, 8)
    soft(form, ink, s * 0.136, 0.074, 0.05, 0.2, 0.148, 0.31)
  }
  cyl(form, ivory, 0, 0.85, 0, 0.364, 0.82, 0.254, 10)
  box(form, aqua, 0, 1.039, 0.283, 0.156, 0.45, 0.055)
  for (let s of [-1, 1])
    box(form, '#fffcf0', s * 0.11, 1.045, 0.294, 0.092, 0.48, 0.083).rotation.z = -s * 0.31
  box(form, '#bc6c38', -0.188, 0.99, 0.278, 0.122, 0.073, 0.044)
  cyl(form, skin, 0, 1.32, 0, 0.14, 0.22)
  orb(form, hair, 0, 1.66, -0.054, 0.44, 0.45, 0.4)
  orb(form, hair, 0, 1.84, -0.372, 0.237, 0.254, 0.259)
  orb(form, skin, 0, 1.58, 0.12, 0.37, 0.38, 0.316)
  orb(form, hair, -0.168, 1.865, 0.139, 0.322, 0.164, 0.28).rotation.z = 0.42
  orb(form, hair, 0.214, 1.842, 0.109, 0.237, 0.145, 0.243).rotation.z = -0.53
  for (let s of [-1, 1]) {
    cyl(form, '!#ffe98c', s * 0.14, 1.58, 0.421, 0.114, 0.035, 0.114, 16).rotation.x = Math.PI / 2
    cyl(form, ink, s * 0.14, 1.58, 0.442, 0.093, 0.023, 0.093, 16).rotation.x = Math.PI / 2
    orb(form, '!#abecff', s * 0.14 - 0.028, 1.617, 0.46, 0.03, 0.018, 0.012)
  }
  box(form, '!#fff1bf', 0, 1.602, 0.433, 0.082, 0.024, 0.016)
  rod(form, ivory, [0.28, 1.16, 0], [0.405, 0.71, 0.1], 0.114)
  orb(form, skin, 0.405, 0.686, 0.117, 0.075, 0.112, 0.087)
  const hand = group(form, -0.28, 1.15, 0)
  rod(hand, ivory, [0, 0, 0], [-0.07, -0.48, 0.14], 0.107)
  orb(hand, skin, -0.07, -0.52, 0.164, 0.074, 0.112, 0.091)
  glow(form, '#ffe6ab', 0, 1.2, -0.3, 3, 4, 0.68)
  bake(form)
  bake(hand)
  return (x, y, t, reach = 0) => {
    root.visible = x != null
    if (!root.visible) return
    root.position.set(x, y + 0.1 + Math.sin(t * 2) * 0.033, -0.06)
    form.rotation.y = -1.06
    hand.rotation.x = -reach * 1.12
  }
}
