import * as T from 'three'
import { box, soft, orb, rod, group, bake, glow } from './art.js'

export function explorer(scene, echo = false) {
  const root = group(scene)
  const body = group(root, 0, 0.68, 0)
  const red = echo ? '#5e899b' : '#fa4918',
    shade = echo ? '#34556e' : '#b3230e'
  const ink = '#101d2a',
    boot = '#1c2933',
    rim = '#f6deb5',
    light = echo ? '!#a4faff' : '!#fff2b2'
  const torso = group(body)
  soft(torso, red, 0, 0.19, 0, 0.61, 0.68, 0.62)
  soft(torso, shade, -0.016, -0.015, 0, 0.66, 0.25, 0.66)
  box(torso, ink, 0, 0.055, 0, 0.675, 0.095, 0.675)
  soft(torso, boot, -0.37, 0.23, 0, 0.28, 0.63, 0.58)
  box(torso, '#53616a', -0.534, 0.28, 0, 0.07, 0.42, 0.49)
  box(torso, rim, -0.412, 0.32, 0.306, 0.21, 0.09, 0.025)
  box(torso, light, -0.42, 0.42, 0.31, 0.13, 0.032, 0.025)
  rod(torso, ink, [-0.41, 0.44, -0.18], [-0.55, 1.01, -0.18], 0.017)
  soft(torso, '#fa9e33', 0, 0.49, 0, 0.73, 0.19, 0.74)
  bake(torso)
  const head = group(body, 0, 0.66, 0)
  // Insulated hood, two ear seams and a dark curved faceplate.
  orb(head, red, -0.03, 0.215, 0, 0.525, 0.49, 0.537)
  for (const s of [-1, 1]) {
    soft(head, shade, -0.19, 0.57, s * 0.304, 0.21, 0.25, 0.18).rotation.z = 0.31
    orb(head, ink, -0.106, 0.195, s * 0.505, 0.156, 0.16, 0.06)
    orb(head, '#ad5534', -0.106, 0.195, s * 0.544, 0.098, 0.103, 0.039)
    box(head, light, -0.105, 0.22, s * 0.587, 0.085, 0.024, 0.018)
  }
  orb(head, '#fba253', 0.188, 0.212, 0, 0.39, 0.378, 0.506)
  orb(head, ink, 0.222, 0.22, 0, 0.393, 0.357, 0.48)
  orb(head, '#243c4e', 0.314, 0.234, 0, 0.312, 0.297, 0.438)
  orb(head, '#101d29', 0.336, 0.178, 0, 0.31, 0.248, 0.428)
  for (const s of [-1, 1]) {
    orb(head, light, 0.624, 0.225, s * 0.139, 0.032, 0.089, 0.036)
    rod(head, '!#a9dce9', [0.43, 0.373, s * 0.34], [0.525, 0.414, s * 0.19], 0.012)
  }
  soft(head, ink, 0.42, 0.562, 0, 0.145, 0.115, 0.22)
  box(head, light, 0.503, 0.57, 0, 0.028, 0.071, 0.148)
  glow(head, '#ffaf60', 0.55, 0.57, 0.04, 0.5)
  bake(head)
  const legs = [],
    arms = []
  for (const s of [-1, 1]) {
    const hip = group(body, 0, -0.06, 0.18 * s)
    soft(hip, ink, 0, -0.136, 0, 0.24, 0.343, 0.235)
    const knee = group(hip, 0, -0.285, 0)
    soft(knee, boot, 0, -0.135, 0, 0.245, 0.295, 0.241)
    box(knee, '#d26e30', 0.002, -0.101, 0, 0.26, 0.053, 0.25)
    soft(knee, ink, 0.063, -0.245, 0, 0.368, 0.19, 0.265)
    box(knee, '#080f14', 0.06, -0.32, 0, 0.363, 0.053, 0.266)
    bake(knee)
    legs.push({ hip, knee, s })
    const arm = group(body, 0, 0.394, 0.369 * s)
    soft(arm, red, 0, -0.132, 0, 0.25, 0.325, 0.195)
    box(arm, rim, 0, -0.167, 0, 0.26, 0.063, 0.202)
    const elbow = group(arm, 0, -0.27, 0)
    soft(elbow, shade, 0.03, -0.079, 0, 0.228, 0.246, 0.19)
    soft(elbow, boot, 0.045, -0.22, 0, 0.235, 0.205, 0.187)
    arms.push({ arm, elbow, s })
  }
  let lean = 0
  const tails = []
  let link = group(body, -0.32, 0.5, 0.12)
  for (let i = 0; i < 8; i++) {
    link = group(link, i ? -0.152 : 0, 0, 0)
    box(link, i === 6 ? '#ffb23d' : red, -0.084, 0, 0, 0.18, 0.142 - i * 0.006, 0.069)
    tails.push(link)
  }
  return {
    root,
    // The chapter-five close-up poses the near sleeve on each side of the frame.
    joints: { arms, body, head },
    pose(x, y, t, state = {}, reach = 0, dt = 1 / 60) {
      const { vx = 0, face = 1, ground = true, walk = 0, vy = 0, slide = 0, grip = 0, fx = 0 } = state
      const v = Math.min(1, Math.abs(vx) / 4)
      lean += (Number(slide > 0) - lean) * (1 - Math.exp(-dt * 28))
      const mix = (standing, sliding) => standing * (1 - lean) + sliding * lean
      root.position.set(x, y, 0)
      root.rotation.y = face > 0 ? -0.52 : Math.PI + 0.52
      body.position.y = mix(
        0.68 + Math.sin(t * 3) * 0.018 + (ground ? Math.abs(Math.sin(walk)) * 0.06 * v : 0) - fx * 0.34,
        0.34,
      )
      body.rotation.z = mix(grip ? 0.19 : -0.12 * v - 0.038 * Math.sin(t * 2), 1.36)
      head.rotation.z = mix(0.05 * Math.sin(t * 1.6) + 0.05 * v + 0.04 * vy, -0.82)
      for (const { hip, knee, s } of legs) {
        const phase = Math.sin(walk) * s
        hip.rotation.z = mix(
          grip ? 0.6 + s * 0.5 : ground ? phase * 0.78 * v : 0.56 + s * 0.72,
          -0.036 + s * 0.135,
        )
        knee.rotation.z = slide ? -0.1 : ground ? -0.78 * Math.max(0, s * Math.cos(walk)) * v : -0.78
      }
      for (const { arm, elbow, s } of arms) {
        arm.rotation.z = mix(
          grip
            ? 2.5
            : reach && s > 0
              ? 1.46 * reach
              : ground
                ? -0.22 - s * Math.sin(walk) * v * 0.88
                : 1.1 * s - 0.18,
          -0.15,
        )
        elbow.rotation.z = 0.2 + 0.46 * v
      }
      tails.forEach((l, i) => {
        l.rotation.z =
          (i === 0 ? 0.13 - lean * 1.52 : 0) +
          0.14 * Math.sin(t * 6 - i * 0.9) +
          0.045 * Math.sin(i + t * 2.5)
      })
    },
  }
}
