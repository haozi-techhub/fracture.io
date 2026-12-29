import * as T from 'three'
import { group, mesh, soft, box, glow } from '../../demo/src/art.js'
import { ease } from '../../demo/src/run.js'
import { handStart, handStop, handCenter as center } from './sector.js'
import { ring } from './scenery.js'

const mix = T.MathUtils.lerp

// Keep the full walk in frame, then follow the hand to the centre of the screen.
export function handShot(r, aspect, reduced) {
  const elapsed = r.hand ? r.time : 0
  const response = r.hand?.response ?? -1
  const approach = ease((r.x - 42) / (handStop - 42))
  // During the pullback the hand state is already cleared. Keep the last
  // close-up as the starting point so the camera does not jump on pickup.
  const focus = r.flags.empathy ? 1 : ease((elapsed - 0.25) / 2.4)
  const contact = ease(response / 1.45) * (1 - ease((response - 3) / 2.1))
  const wide = Math.max(9.7, 16.5 / aspect)
  const near = Math.max(5.72, 7.2 / aspect)
  const zoom = reduced ? 0.28 : 0.35 * approach + 0.65 * focus
  const z = mix(wide, near, zoom) - (reduced ? 0 : contact * 0.52)
  return {
    x: center - 0.55 * (1 - approach),
    y: mix(1.18, 0.86, focus),
    z,
    tilt: mix(1.1, 0.12, focus),
  }
}

function sleeve(actor, side) {
  const { arms, body, head } = actor.joints
  const { arm, elbow } = arms.find((a) => a.s === side)
  const shoulder = arm.position.clone()
  const glove = group(elbow, 0.045, -0.26, 0)
  soft(glove, '#1c2933', 0, -0.073, 0, 0.155, 0.17, 0.164)
  soft(glove, '#263f52', 0.094, -0.006, 0, 0.082, 0.129, 0.14).rotation.z = 0.29
  box(glove, side > 0 ? '!#ffd887' : '!#89fcff', 0, -0.095, side * 0.083, 0.109, 0.021, 0.006)
  const tip = new T.Vector3()
  return (amount, gaze) => {
    glove.visible = amount > 0
    arm.position.copy(shoulder)
    head.rotation.y = 0
    if (!glove.visible && !gaze) return
    head.rotation.z -= 0.12 * gaze
    if (!glove.visible) return
    glove.scale.setScalar(ease(amount * 3))
    actor.root.rotation.y += side * amount * 0.25
    head.rotation.y = -side * amount * 0.32
    body.rotation.z = mix(body.rotation.z, -0.025, amount)
    arm.position.x = 0.24 * amount
    arm.position.z -= side * amount * 0.054
    arm.rotation.z = mix(arm.rotation.z, 1.5, amount)
    elbow.rotation.z = mix(elbow.rotation.z, 0.25, amount) + 0.55 * Math.sin(Math.PI * amount)
    // Both rigs face along local +X. Anchor the glove tips, not the character origins.
    glove.localToWorld(tip.set(0, -0.156, 0))
    const axis = Math.cos(actor.root.rotation.y) * Math.cos(body.rotation.z)
    arm.position.x += ((center - tip.x) * ease((amount - 0.7) / 0.3)) / axis
    return glove.localToWorld(tip.set(0, -0.156, 0))
  }
}

export function memoryScene(scene, aria, ghost) {
  const answer = sleeve(aria, 1)
  const offer = sleeve(ghost, -1)
  // The explorer materials also dress the player and the ending. Only fade a
  // private copy, and put back the originals when leaving the memory.
  const surfaces = []
  const copies = new Map()
  ghost.root.traverse((part) => {
    const source = part.material
    if (!source) return
    if (!copies.has(source)) {
      const fade = source.clone()
      fade.transparent = true
      copies.set(source, fade)
    }
    surfaces.push({ part, source, fade: copies.get(source) })
  })
  let fading = false
  function fadeGhost(amount) {
    const active = amount > 0
    if (fading !== active) {
      fading = active
      for (const { part, source, fade } of surfaces) part.material = fading ? fade : source
    }
    if (fading) for (const [source, fade] of copies) fade.opacity = source.opacity * (1 - amount)
  }
  const fx = group(scene, center)
  const shadow = mesh(
    fx,
    new T.CircleGeometry(1, 24),
    new T.MeshBasicMaterial({
      color: '#306075',
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    }),
    0,
    0.015,
    0,
    0.54,
    0.28,
  )
  shadow.rotation.x = -Math.PI / 2
  const shard = group(fx, 0, 0.64, -0.04)
  const crystal = mesh(shard, new T.OctahedronGeometry(0.24), '#46cb99', 0, 0, 0, 0.68, 1.32, 0.68)
  const rim = ring(shard, '!#a8ffdf', 0.4, 0.012)
  glow(shard, '#6fffd0', 0, 0, 0.17, 1.9)
  const spark = group(fx)
  glow(spark, '#ffbb59', 0, 0, 0, 1.65)
  glow(spark, '#fff4be', 0, 0, 0, 0.5)
  const light = new T.PointLight(0xffb451, 0, 2.6)
  fx.add(light)
  const scan = group(fx, 0, 1.1, 0.76)
  const beam = group(scan)
  box(beam, '!#cbffff', 0, 0, 0, 1.11, 0.013, 0.012)
  glow(beam, '#22eeff', 0, 0, 0.03, 2.1, 0.29)
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      box(scan, '!#99ffff', s * 0.46, d * 0.35, 0, 0.14, 0.016, 0.014)
      box(scan, '!#99ffff', s * 0.53, d * 0.29, 0, 0.016, 0.12, 0.014)
    }
  }
  const flecks = Array.from({ length: 32 }, (_, i) =>
    box(fx, i % 2 ? '!#fff7d1' : '!#9affeb', 0, 0, 0, 0.02, 0.02, 0.02),
  )
  return (r, t, dt, reduced) => {
    fx.visible = !!r.flags.fear && !r.flags.empathy
    const response = r.hand?.response ?? -1
    const fade = ease((response - 4.1) / 1.21)
    fadeGhost(fade)
    answer(0, 0)
    offer(0, 0)
    if (!fx.visible) return
    const elapsed = r.hand ? r.time : 0
    const step = ease((elapsed - 0.64) / 0.76)
    const stride = Math.sin(Math.PI * step)
    const reach = ease((elapsed - 1.39) / 1.13)
    const look = ease((elapsed - 1.2) / 0.74)
    const release = ease((response - 3.56) / 1.55)
    const returned = r.kept ? ease((response - 0.2) / 1.33) * (1 - release) : 0
    const frozen = !r.kept && response >= 0
    const clock = frozen ? t - response : t
    const distance = (handStop - Math.max(handStart, r.x)) * 0.27
    const x = center + (center - handStop) + distance + 0.79 * (1 - step)
    ghost.root.visible = true
    ghost.pose(
      x,
      0,
      clock,
      {
        face: -1,
        vx: r.hand ? stride * 2.3 : r.approachingHand && r.ground ? r.vx : 0,
        walk: r.hand ? step * Math.PI : r.walk,
      },
      0,
      dt,
    )
    const tip = offer(reach * (1 - release), look * (1 - release))
    answer(returned, look * (1 - release))
    shadow.position.x = ghost.root.position.x - center
    shadow.material.opacity = 0.3 * (1 - fade)
    const contact = ease((response - 1.23) / 0.34) * (1 - ease((response - 2.8) / 1.27))
    const hit = r.kept ? contact : 0
    spark.visible = hit > 0
    if (spark.visible) {
      spark.position.set(tip.x - center, tip.y, tip.z + 0.13)
      spark.scale.setScalar(hit * (0.92 + Math.sin(t * 5) * 0.08))
    }
    scan.visible = frozen && response < 3.84
    const sweep = ease((response - 0.1) / 1.65)
    beam.position.y = 0.33 - sweep * 0.66
    beam.visible = sweep < 1
    light.color.setHex(r.kept ? 0xffb84d : 0x29eaff)
    light.position.set(0, 1.12 + (r.kept ? 0 : beam.position.y), 0.83)
    light.intensity = r.kept ? hit * 1.25 : scan.visible ? 0.8 + contact * 0.4 : 0
    const lift = ease((response - 3.34) / 1.22)
    const absorb = ease((response - 4.52) / 0.82)
    shard.position.set(
      -0.72 * absorb,
      0.68 - reach * 0.28 + 0.52 * lift + 0.032 * Math.sin(t * 2.6),
      0.09 + lift * 0.65,
    )
    shard.scale.setScalar((1 - reach * 0.52 + 0.44 * contact + 0.48 * lift) * (1 - absorb))
    crystal.rotation.y = t * 1.55
    rim.rotation.y = Math.sin(t * 1.5) * 0.58
    for (let i = 0; i < flecks.length; i++) {
      const mote = flecks[i]
      const u = ((reduced ? 0 : t * 0.148) + i * 0.618) % 1
      const a = i * 2.4 + u
      const radius = (0.34 + u * 1.6) * (0.53 + contact * 0.55)
      mote.position.set(radius * Math.cos(a), 0.25 + u * 2.4, 0.06 + radius * Math.sin(a))
      mote.scale.setScalar((0.012 + 0.016 * contact) * Math.sin(u * Math.PI))
      mote.rotation.z = a
    }
  }
}
