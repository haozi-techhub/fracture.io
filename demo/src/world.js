import * as T from 'three'
import {
  group,
  box,
  mesh,
  glow,
  wire,
  bake,
  sky,
  mountains,
  blizzard,
  stone,
  sign,
  haze,
  rand,
} from './art.js'
import { explorer } from './aria.js'
import { deck, halls, consoleAt, lamp } from './hall.js'
import { snowCliff, streetLight, tower, base } from './station.js'
import { surfaces, terminals, beamState, beams, clamp, ease } from './run.js'

export function world(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(37, 1, 0.15, 140)
  const atmosphere = sky(scene)
  scene.fog = new T.FogExp2('#91afbe', 0.014)
  scene.add(new T.HemisphereLight(0xf5fcff, 0x7487a7, 1.68))
  const sun = new T.DirectionalLight(0xffefd6, 2.25)
  sun.position.set(7, 11, -6)
  scene.add(sun)
  const fill = new T.DirectionalLight(0xbbe1ff, 0.62)
  fill.position.set(5, 7, 5)
  scene.add(fill)
  const ridges = mountains(scene),
    snow = blizzard(scene)
  const outpost = base(scene, 14, -19)
  outpost.scale.setScalar(0.75)
  base(scene, 160, -27)
  const outer = group(scene)
  tower(outer, 36, -6, -6, 13, 1.4)
  tower(outer, 58, -12, -7, 17, 1.8)
  tower(outer, 149, -8, -6, 14, 1.4)
  tower(outer, 171, -11, -9, 16, 1.3)
  for (let j = 0; j < 3; j++) {
    wire(outer, '#193347', [15, 11 + j * 0.4, -15], [36, 6 + j * 0.42, -6], 5.5 + j * 0.8, 0.033)
    wire(outer, '#193347', [36, 5 + j * 0.71, -6], [58, 4 + j * 0.62, -7], 2.77 + j * 0.39, 0.034)
    wire(outer, '#1a3341', [149, 5 + j * 0.48, -6], [171, 4 + j * 0.7, -9], 3 + j * 0.4, 0.043)
    wire(outer, '#122734', [-23, 10 + j * 1.13, -3], [-15, 2.6, -1.9], 1 + j * 0.54, 0.037)
  }
  for (const x of [10, 18.4, 30, 57.6, 150, 159, 167, 173]) streetLight(outer, x, x === 30 ? 1 : 0, -1.46)
  for (let i = 0; i < 38; i++) {
    const x = i * 2 - 8
    stone(outer, '#305065', x, -10 - rand() * 5, -7, 3 + rand() * 4, 7 + rand() * 2, rand() * 2 + 3)
  }
  for (let i = 0; i < 19; i++) {
    const a = rand() * 13 - 11.4
    const y = rand() * 0.72 - 1.68
    stone(outer, '#152b3a', a, y - 1, 6, 1.58, 1.6, 1.58)
    stone(outer, '#426179', a, y + 0.41, 6, 1.28, 0.25, 1.19)
  }
  box(outer, '#2c4251', -15, 1.29, -2, 0.18, 2.78, 0.18)
  box(outer, '#152839', -15, 1.8, -2, 0.77, 0.4, 0.28)
  haze(outer, '#afdaee', 8, -2, -4, 15, 7, 0.62)
  bake(outer)
  const net = group(scene, 7.04, -1.45, 0)
  for (let z = -1.7; z < 1.91; z += 0.29) wire(net, '#e77835', [-1.23, 0, z], [1.23, 0, z], 0.21, 0.021)
  for (let x = -0.96; x <= 1; x += 0.25) box(net, '#5c6260', x, -0.21 + 0.14 * x * x, 0, 0.026, 0.024, 3.63)
  bake(net)
  const tiles = surfaces.map((s) => {
    const g = group(scene)
    if (s.kind === 'steel' || s.kind === 'upper') deck(g, s.a, s.b, s.y, s.kind === 'upper')
    else snowCliff(g, s.a, s.b, s.y, s.kind === 'ice')
    bake(g)
    if (s.kind === 'ice') {
      const cracks = group(g)
      for (let i = 0; i < 3; i++) {
        let x = s.a + ((i + 0.5) * (s.b - s.a)) / 3
        for (let j = 0; j < 6; j++) {
          const dx = (rand() - 0.5) * 0.62
          const m = box(
            cracks,
            '!#ff6123',
            x + dx / 2,
            s.y + 0.025,
            -1.68 + j * 0.65,
            0.047,
            0.028,
            Math.hypot(dx, 0.65) + 0.025,
          )
          m.rotation.y = Math.atan2(dx, 0.65)
          x += dx
        }
      }
      bake(cracks)
      g.userData.cracks = cracks
    }
    return g
  })
  halls(scene)
  const panels = terminals.map(([x, , id, y]) => consoleAt(scene, x, y, -0.88, id === 'beacon'))
  consoleAt(scene, 82.9, 0, -3.4)
  const lamps = beams.map((b) => lamp(scene, b.x))
  const doors = [16.1, 85, 102, 144, 176].map((x) => {
    const g = group(scene, x, 0, 0)
    box(g, '#253846', 0, 1.78, 0, 0.72, 3.62, 4.33)
    box(g, '#465e6e', 0, 1.66, 2.25, 0.68, 3.33, 0.13)
    box(g, '!#fd562a', 0, 0.18, 2.34, 0.68, 0.16, 0.085)
    for (let i = 0; i < 4; i++)
      box(g, '#141d2d', 0, 0.48 + i * 0.37, 2.34, 0.64, 0.16, 0.056).rotation.z = 0.35
    bake(g)
    return g
  })
  // The beacon is a low slung safety barrier, not a free-standing door.
  doors[0].scale.set(1, 0.44, 0.59)
  box(scene, '#203547', 16.1, 0.86, -1.4, 0.21, 1.72, 0.31)
  sign(scene, '09', '#cdeaf1', 65.3, 4.87, 3.05, 1.8, 2)
  const actor = explorer(scene),
    echo = explorer(scene, true)
  const warning = group(scene)
  box(warning, '!#ff4231', 0, 0.075, 0, 2.5, 0.035, 3.48)
  const hit = box(
    warning,
    new T.MeshBasicMaterial({ color: '#ff3a13', opacity: 0.5, transparent: true }),
    0,
    3,
    0,
    2.5,
    6,
    0.22,
  )
  const aft = group(scene)
  const curtain = new T.MeshBasicMaterial({
    color: '#ff4629',
    transparent: true,
    opacity: 0.24,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  box(aft, curtain, 0, 3, 0, 0.17, 6, 3.32)
  for (let k = 0; k < 9; k++) {
    box(aft, '!#ff7d46', 0, 3, k * 0.4 - 1.6, 0.024, 6, 0.024)
    box(aft, curtain, -0.3 - k * 0.23, 3, 0, 0.038, 6, 3.32)
  }
  box(aft, '#293b45', 0, 6, 0, 0.52, 0.28, 3.9)
  box(aft, '!#ff6535', 0, 5.85, 0, 0.44, 0.06, 3.65)
  box(aft, '!#ff6821', 0, 0.065, 0, 0.19, 0.053, 3.8)
  glow(aft, '#ff2d00', 0, 2, 0.7, 6, 14)
  // Small fragments trail the boots and the edge of failed ice platforms.
  const particles = new T.InstancedMesh(
    new T.OctahedronGeometry(0.037),
    new T.MeshBasicMaterial({ color: 0xd5eefb }),
    96,
  )
  const chip = new T.Object3D()
  const pool = Array.from({ length: 96 }, () => ({ life: 0 }))
  particles.frustumCulled = false
  scene.add(particles)
  let previousFloor = 0
  function spindrift(r, dt) {
    const hit = r.ground && previousFloor == null
    previousFloor = r.ground ? r.floor : null
    const icy = r.x < 64 || r.sprint
    let emit =
      !icy || !r.ground || r.mode !== 'play' ? 0 : hit ? 15 : r.slide ? 5 : Math.abs(r.vx) > 2 ? 2 : 0
    let total = 0
    for (const f of pool) {
      if (f.life <= 0 && emit > 0) {
        emit--
        Object.assign(f, {
          life: 0.22 + rand() * 0.32,
          x: r.x - 0.13 * r.face,
          y: r.y + 0.09,
          z: (rand() - 0.5) * 0.58,
          vx: (rand() - 0.5) * 2 - r.vx * 0.48,
          vy: rand() * (hit ? 2.9 : 1.7),
          vz: rand() - 0.5,
        })
      }
      if (f.life <= 0) continue
      f.life -= dt
      f.vy -= 8 * dt
      f.x += f.vx * dt
      f.y += f.vy * dt
      f.z += f.vz * dt
      chip.position.set(f.x, f.y, f.z)
      chip.scale.setScalar(Math.max(0.05, f.life * 3))
      chip.updateMatrix()
      particles.setMatrixAt(total++, chip.matrix)
    }
    particles.count = total
    particles.instanceMatrix.needsUpdate = true
  }
  const shade = mesh(
    scene,
    new T.CircleGeometry(1, 36),
    new T.MeshBasicMaterial({ color: '#122433', transparent: true, opacity: 0.55, depthWrite: false }),
    0,
    0,
    0,
    0.8,
    0.4,
    1,
  )
  shade.rotation.x = -Math.PI * 0.5
  const light = new T.PointLight(0xffc277, 2.6, 4)
  scene.add(light)
  let cx = -0.9,
    cy = 3.2,
    dist = 19.5,
    angle = 0,
    cinema = 0,
    aspect = 1
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    aspect = cam.aspect = width / height
    atmosphere.aspect.value = aspect
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65, Math.sqrt(2500000 / (width * height))))
    renderer.setSize(width, height, false)
    cam.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)
  const projected = new T.Vector3()
  function point(x, y, z = 0) {
    projected.set(x, y, z).project(cam)
    return [(projected.x * 0.5 + 0.5) * 100, (0.5 - projected.y * 0.5) * 100]
  }
  function draw(r, t, dt, menu, reduced) {
    const { x, y, mode, time, flags } = r
    if (menu || x < 64) cinema = 0
    net.visible = !r.rescued || r.rescue > 0.12
    net.position.y = -1.45 - Math.sin((r.rescue / 0.74) * Math.PI) * 0.35
    const inside = ease((x - 62) / 5) - ease((x - 141) / 5) + ease((x - 173) / 4)
    const finale = mode === 'end' || mode === 'done'
    const monitor = finale ? ease((time - 0.35) / 1.45) : 0
    const mirror = mode === 'mirror'
    const dolly = mirror ? Math.sin(Math.PI * ease(time / 8.6)) : 0
    const follow = 1 - Math.exp(-dt * 5.2)
    let focus = x + Math.min(2.8, aspect * 1.55)
    if (mirror) focus = 79.8
    if (finale) focus = 190.2
    const wide = aspect < 1.15
    const home = wide ? 2.5 : 2.1 - 1.84 * aspect
    const z = menu ? (wide ? 24 : Math.max(21, 31 / aspect)) : clamp(24 / aspect, 18.4, 25) - dolly * 1.8
    if (Math.abs(focus - cx) > 9 && !menu) cx = focus
    cx += ((menu ? home : focus) - cx) * follow
    cy +=
      ((menu ? (wide ? 4.6 : 3.21) : (x >= 21 && x < 53 ? 3.06 : 2.47) + Math.max(0, y - 1.3) * 0.33) - cy) *
      follow
    dist += (z - dist) * follow
    angle += ((menu ? 0.015 : 0.065) - angle) * follow
    cinema += (monitor - cinema) * Math.min(1, dt * 7)
    if (menu) {
      cx = home
      cy = wide ? 4.6 : 3.21
      dist = z
      angle = 0.01
      cinema = 0
    }
    const sway = menu && !reduced ? 0.074 * Math.sin(t * 0.43) : 0
    const shake = reduced ? 0 : r.fx * 0.09 * Math.sin(t * 88)
    const tx = T.MathUtils.lerp(cx, 190, cinema)
    const ty = T.MathUtils.lerp(cy + sway + shake, 1.31, cinema)
    cam.position.set(
      tx + (reduced ? 0 : dolly * 4.3) + cinema * 2.3,
      ty + angle * dist + cinema * 1.39,
      dist * (1 - cinema) + cinema * 3.44,
    )
    cam.lookAt(tx, ty, -3.4 * cinema)
    cam.updateMatrixWorld()
    ridges.position.x = cx * 0.88 - 4
    atmosphere.time.value = t
    scene.fog.density = 0.014 + inside * 0.006
    snow(t, cx, 1 - inside)
    actor.pose(x, y, t, r, mode === 'dialog' ? 0.84 : 0, dt)
    actor.root.visible = cinema < 0.68
    light.position.set(x + 0.64 * r.face, y + 1.62, 1.1)
    shade.visible = !!r.ground && actor.root.visible
    shade.position.set(x, y + 0.032, 0)
    echo.root.visible = finale || (x >= 70 && x <= 88)
    if (echo.root.visible) {
      const progress = mirror ? ease((time - 1) / 3) : flags.mirror ? 1 : 0
      const ex = finale
        ? 190 + 2.3 * (1 - ease((time - 1) / 3))
        : flags.mirror
          ? 82.35
          : Math.min(x, 78) + 4.35 * progress
      const walking = finale ? time < 4 : mirror ? progress > 0 && progress < 1 : !flags.mirror && r.vx
      echo.pose(
        ex,
        finale ? 0 : flags.mirror || mirror ? 0 : y,
        t,
        {
          walk: mirror ? progress * 16 : finale ? time * 7 : r.walk,
          vx: walking ? 3 : 0,
          face: finale ? -1 : mirror || flags.mirror ? 1 : r.face,
        },
        mirror && time > 4 && time < 5.75 ? 1 : 0,
      )
      echo.root.position.z = finale ? -2.44 : -3.34
      if (finale) echo.root.rotation.y = -Math.PI + 0.45 + ease((time - 4) / 1.8) * 1.14
      echo.root.visible = finale || !flags.mirror
    }
    doors.forEach((d, i) => {
      const open = [flags.beacon, flags.mirror || (mirror && time > 5.1), flags.scan, flags.run, flags.clear][
        i
      ]
      const h = i === 4 && r.sprint ? 0.87 : open ? (i === 0 ? -3.6 : 3.38) : 0
      d.position.y += (h - d.position.y) * Math.min(1, dt * 6.9)
    })
    panels[5].visible = !!flags.link
    for (const s of surfaces) {
      const tile = tiles[s.id]
      if (s.kind === 'upper') {
        tile.visible = !!flags.link
        continue
      }
      if (s.kind !== 'ice') continue
      const age = r.t - (r.falling[s.id] ?? r.t)
      tile.userData.cracks.visible = age > 0.02
      tile.position.y = -10 * Math.max(0, age - 0.98) ** 2
      tile.position.x = age && !reduced ? 0.046 * Math.sin(t * 60) : 0
      tile.visible = age < 2.6
    }
    lamps.forEach((draw, i) => draw(beamState(beams[i], r.beamClock), r.scan, flags.link && i < 2))
    warning.visible = r.exposed > 0
    warning.position.x = r.target
    hit.visible = r.exposed < 0.8
    aft.visible = r.sprint
    aft.position.x = r.sweep
    if (!menu && !reduced) spindrift(r, dt)
    particles.visible = !menu && !reduced
    renderer.render(scene, cam)
  }
  return { draw, point }
}
