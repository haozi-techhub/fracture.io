import * as T from 'three'
import { group, mesh, box, rod, cyl, glow, bake, rand, sign } from '../../demo/src/art.js'
import { consoleAt, deck, lamp } from '../../demo/src/hall.js'
import { streetLight } from '../../demo/src/station.js'
import { explorer } from '../../demo/src/aria.js'
import { clamp, ease } from '../../demo/src/run.js'
import { playback, chen } from './visions.js'
import { scenery, ring } from './scenery.js'
import { levels, floorAt } from './levels.js'
import { echoBridge } from './echoBridge.js'
import { memoryScene, handShot } from './handScene.js'

const dark = '#142638',
  steel = '#456478',
  amber = '!#ff8039',
  cyan = '!#67fff0'
function platform(scene, ch, s) {
  const { a, b, kind } = s,
    w = b - a,
    m = (a + b) * 0.5
  const g = group(scene),
    body = group(g)
  const warn = group(g)
  if (ch === 2 || ch === 4) {
    deck(body, a, b, 0, kind === 'break')
    if (ch === 4) {
      const z = kind === 'break' ? 1.12 : 1.9
      box(body, '#e2edff', m, -0.037, 0, w, 0.11, z * 2)
      for (let x = a + 0.2; x < b - 0.16; x += 0.24 + rand() * 0.42) {
        const h = 0.08 + rand() ** 3 * 0.44
        cyl(body, '#bdddf0', x, -h / 2 - 0.062, z - 0.07, 0.013, h, 0.095, 5)
      }
      if (kind === 'break') {
        for (let x = a + 0.24; x < b - 0.2; x += 0.47) {
          box(body, '!#fcb579', x, -0.16, z, 0.26, 0.13, 0.03).rotation.z = 0.35
          rod(warn, amber, [x, 0.05, z], [x + 0.22, 0.05, -z], 0.028)
        }
      } else {
        streetLight(body, a + 0.18, 0, -1.63, 3.62)
        for (let x = a + 0.18; x < b - 0.1; x += 1.5) cyl(body, dark, x, 0.41, -1.7, 0.046, 0.82)
        box(body, steel, m, 0.82, -1.7, w, 0.06, 0.07)
      }
    } else {
      for (let x = a + 0.35; x < b - 0.3; x += 1.16) cyl(body, dark, x, 0.51, -1.7, 0.035, 1.02)
      box(body, steel, m, 1, -1.7, w, 0.055, 0.07)
      box(body, '!#e0844e', m, 0.87, -1.7, w, 0.022, 0.055)
    }
  } else if (ch === 3) {
    box(body, '#183858', m, -0.21, 0, w, 0.42, 3.1)
    for (let x = a + 0.32; x < b; x += 0.64) {
      box(body, '!#4199ba', x, -0.027, 0, 0.018, 0.066, 3.08)
      if (kind === 'blink') box(body, '#345c9a', x, -0.35, 0, 0.59, 0.2 + rand() * 0.69, 2.86)
    }
    for (const z of [-1.56, 1.56]) {
      box(body, cyan, m, -0.046, z, w, 0.058, 0.062)
      box(body, '!#808cff', m, -0.35, z, w, 0.038, 0.037)
      box(warn, '!#ff6464', m, -0.12, z, w, 0.24, 0.06)
    }
    if (kind === 'echo') {
      box(body, '!#236087', m, 0, 0, w, 0.014, 3)
      for (let x = a + 0.34; x < b - 0.3; x += 0.48) box(body, '!#3c90ac', x, 0.011, 0, 0.017, 0.012, 2.95)
      for (const side of [-1, 1]) {
        box(body, cyan, m, 0.016, side * 1.34, w, 0.018, 0.046)
        box(body, '!#e3faff', b - 0.57, 0.026, side * 0.29, 0.085, 0.025, 0.69).rotation.y = -side * 0.63
      }
      box(body, '#0b1d32', m, -0.19, 1.56, w, 0.19, 0.04)
    } else if (kind === 'blink') {
      glow(body, '#20efff', m, -0.18, 1.7, w * 1.6, 0.8)
      box(scene, '!#4d56ab', m, s.y - 0.1, 0, w, 0.03, 0.03)
    } else
      for (let x = a + 0.6; x < b - 0.5; x += 2.7) {
        box(body, dark, x, -4.2, 0, 1.46, 7.8, 2.45)
        box(body, '!#4ca4cb', x + 0.38, -4.2, 1.25, 0.06, 7.8, 0.16)
      }
  } else {
    box(body, '#c5b39b', m, -0.34, 0, w, 0.59, 3.3)
    box(body, '#fff0d3', m, -0.058, 0, w, 0.115, 3.58)
    for (let z of [-1.7, 1.7]) {
      box(body, '#a16936', m, -0.24, z, w, 0.15, 0.087)
      box(body, '!#ffe198', m, -0.21, z, w, 0.058, 0.115)
      box(body, '#885e46', m, -0.59, z, w, 0.08, 0.12)
    }
    for (let x = a + 0.5; x < b - 0.3; x += 1.1) {
      box(body, '#d5ae70', x, -0.074, 0, 0.027, 0.16, 3.5)
      if (kind === 'float') cyl(body, '#987458', x, -1.06, 0, 0.01, 1.08, 0.59, 4)
      else if (x < b - 1 && Math.round(x) % 3 === 0) {
        cyl(body, '#b69168', x, -4.45, 0, 0.74, 7.86, 0.59, 8)
        cyl(body, '#e4c196', x, -0.91, 0, 0.86, 0.54, 0.85, 8)
      }
    }
    if (kind === 'float') glow(body, '#fff3a6', m, -0.51, 1.89, w * 1.7, 1.5)
  }
  bake(body)
  bake(warn)
  return (r, t, reduced) => {
    const f = floorAt(s, r)
    warn.visible = f.warn
    g.position.y = f.y
    if (kind === 'break' && f.warn) {
      g.position.y -= Math.max(0, f.age - 1.05) ** 2 * 11
      g.rotation.z = reduced ? 0 : Math.sin(43 * t) * 0.014
    } else g.rotation.z = 0
    g.visible = (f.present || kind === 'break') && Math.abs(m - r.x) < w / 2 + 21
  }
}
function station(scene, ch, n) {
  const root = group(scene, n.x, n.y, -0.97)
  const gem = group(root, 0, 1.34)
  const plate = n.type === 'imprint' || n.type === 'sync' || n.type === 'record'
  if (plate) {
    cyl(root, dark, 0, 0.016, 0.97, 1.28, 0.09, 1.28, 32)
    cyl(root, n.id === 'sync' ? amber : cyan, 0, 0.07, 0.97, 1.18, 0.03, 1.18, 32)
    glow(root, n.id === 'sync' ? '#ff9145' : '#15e9ff', 0, 0.21, 1, 4, 1)
  } else if (ch === 5) {
    const tint = { curiosity: '#28f4ef', fear: '#6955ef', anger: '#ff684b' }[n.id] || '#ffd383'
    cyl(root, '#b58242', 0, 0.24, 0, 0.62, 0.46, 0.37, 8)
    cyl(root, '!#fff6b2', 0, 0.48, 0, 0.38, 0.041)
    mesh(gem, new T.OctahedronGeometry(0.48), tint, 0, 0, 0, 0.7, 1.33, 0.7)
    ring(gem, '!' + tint, 0.76, 0.035).rotation.y = 0.45
    glow(gem, tint, 0, 0, 0.3, 3.12)
  } else {
    consoleAt(root, 0, 0, 0, n.type === 'exit' || n.id === 'radio')
    if (n.type === 'delay') box(root, amber, 0, 1.26, 0.29, 0.8, 0.58, 0.06)
  }
  return (r, t) => {
    gem.visible = !r.flags[n.id]
    gem.rotation.y = t * 1.37
    gem.position.y = 1.45 + 0.12 * Math.sin(t * 2.4 + n.x)
  }
}
function shutter(scene, x, y) {
  const g = group(scene, x, y, 0)
  for (const z of [-1.4, 1.4]) {
    box(g, dark, 0, 2.63, z, 0.88, 3.42, 0.21)
    for (let i = 0; i < 9; i++) box(g, steel, 0, 1.4 + i * 0.33, z, 0.92, 0.06, 0.31)
    box(g, amber, 0, 1.15, z, 0.9, 0.41, 0.25)
    for (let i = -1; i < 2; i++) box(g, dark, i * 0.27, 1.15, z + 0.14, 0.14, 0.44, 0.042).rotation.z = -0.4
    rod(g, dark, [-0.4, 4.36, z], [0.42, 4.36, z], 0.17)
  }
  box(g, steel, 0, 4.24, 0, 1.2, 0.47, 3.4)
  box(g, '!#ff5539', 0, 0.99, 0, 0.87, 0.09, 3)
  glow(g, '#fc451c', 0, 0.94, 1.51, 3, 1.43)
  sign(g, '↓', '#ffb048', 0, 2.68, 1.6, 0.59, 0.66)
  bake(g)
}
function stage(ch) {
  const scene = new T.Scene(),
    level = levels[ch]
  const [fog, density, light, ground] = {
    2: ['#7f3830', 0.0136, 0xffdfbc, 0x8c4a44],
    3: ['#245481', 0.022, 0xd6fcff, 0x6d79cb],
    4: ['#877797', 0.019, 0xf4efff, 0x8b82ae],
    5: ['#ffddbc', 0.025, 0xfff6e3, 0xb6a4a0],
  }[ch]
  scene.fog = new T.FogExp2(fog, density)
  scene.add(new T.HemisphereLight(light, ground, 1.57))
  const sun = new T.DirectionalLight(ch === 4 ? 0xffcee3 : 0xffebd0, 2.38)
  sun.position.set(5, 9, -5)
  scene.add(sun)
  const front = new T.DirectionalLight(0xc2e9ff, 0.77)
  front.position.set(5, 7, 5)
  scene.add(front)
  const background = scenery(scene, ch)
  const bridge = level.bridge ? echoBridge(scene, level) : null
  const floors = level.floors.map((s) => platform(scene, ch, s))
  // The empathy shard is part of the encounter, including the approach from the floating platforms.
  const signals = level.nodes.filter((n) => n.id !== 'empathy').map((n) => station(scene, ch, n))
  const lights = (level.lamps || []).map(([x]) =>
    lamp(group(scene, 0, level.floors.find((s) => s.a <= x && s.b >= x).y), x),
  )
  for (const x of level.shutters || []) shutter(scene, x, level.floors.find((s) => s.a <= x && s.b >= x).y)
  for (const [a, b] of level.shortcuts || []) {
    const rail = group(scene, 0, 1.5, -4.5)
    deck(rail, a, b, 0, true)
    for (let x = a + 0.24; x < b; x += 0.77) box(rail, '!#ef5244', x, -0.085, 1.18, 0.39, 0.11, 0.11)
    for (const x of [a, b]) rod(rail, dark, [x, 0, 0], [x, 6, -2], 0.042)
    bake(rail)
  }
  const doctor = ch === 5 ? chen(scene) : null
  const aria = explorer(scene),
    echo = explorer(scene, true)
  const halo = glow(echo.root, ch === 4 ? '#fc3815' : '#6cfbff', 0, 0.88, 0.44, 3.4, 3.5, 0.71)
  const memory = ch === 5 ? memoryScene(scene, aria, echo) : null
  const glowLight = new T.PointLight(0xffcc8f, 2.7, 4)
  scene.add(glowLight)
  const shadow = mesh(
    scene,
    new T.CircleGeometry(1, 24),
    new T.MeshBasicMaterial({ color: '#040d1e', transparent: true, opacity: 0.39, depthWrite: false }),
    0,
    0,
    0,
    0.56,
    0.33,
    1,
  )
  shadow.rotation.x = -Math.PI / 2
  return {
    scene,
    density,
    update(r, t, dt, aspect, reduced) {
      const finish = r.mode === 'credits' || (r.mode === 'done' && r.ending)
      const p = finish ? ease(r.time / 5) : 0
      background(r, t, aspect, reduced)
      bridge?.(r, t, reduced)
      floors.forEach((f) => f(r, t, reduced))
      signals.forEach((f) => f(r, t))
      const beams = r.lights
      lights.forEach((f, i) => f(beams[i], r.scan, false))
      const escape = finish && r.ending === 'B'
      const share = finish && r.ending === 'C'
      aria.pose(
        r.x + (escape ? p * 5 : 0),
        r.y,
        t,
        escape ? { vx: 3.7, walk: r.time * 11 } : r,
        share ? ease(p * 2) : r.mode === 'dialog' ? 0.48 : 0,
        dt,
      )
      aria.root.visible = !(finish && r.ending === 'A' && p > 0.42)
      if (escape) aria.root.position.z = -p * 5
      const depth = r.onRail ? level.bridge.lane.z : 0
      if (r.onRail) aria.root.position.z = depth
      glowLight.position.set(r.x + 0.44, r.y + 1.83, depth + 0.76)
      shadow.visible = r.ground && !finish
      shadow.position.set(r.x, r.y + 0.091, depth + 0.04)
      echo.root.visible = false
      function ghost(x, y, state, reach) {
        echo.root.visible = true
        echo.pose(x, y, t, state, reach, dt)
        echo.root.position.z = -0.37
      }
      if (r.echo) {
        ghost(r.echo.x, r.echo.y, r.echo)
        if (r.bridge) echo.root.position.z = level.bridge.lane.z
        else if (Math.abs(r.x - r.echo.x) < 1.25) {
          // Offset only the visible double while the two silhouettes overlap.
          echo.root.position.x -= 0.83 * ease(1 - Math.abs(r.x - r.echo.x) / 1.25)
        }
      }
      if (ch === 4) {
        if (r.chasing || (r.dialog === 'radio' && r.mode === 'dialog')) {
          const x = r.chasing ? r.hunter : r.x - 5
          const sample = r.trail.find((s) => s.x >= x)
          ghost(x, sample?.y || 0, { vx: r.delay > 0 || r.waitForRun ? 0 : 5, walk: t * 17 })
          if (r.chasing && r.shortcut) {
            const [a, b] = r.shortcut
            const ramp = ease(Math.min(x - a, b - x) / 1.6) * ease((r.x - x - 0.62) / 1.5)
            echo.root.position.z -= ramp * 4.15
            echo.root.position.y += (1.51 - echo.root.position.y) * ramp
          }
          halo.scale.x = r.delay > 0 ? 2 : 4.5
        } else if (r.x >= 85.5 && !r.flags.decision) ghost(87.5, 0, { face: r.x < 87.5 ? -1 : 1 })
      }
      if (ch === 5) {
        memory(r, t, dt, reduced)
        const meet = r.x > 96 && r.x < 112
        if (share || meet) aria.root.rotation.y = -0.52
        if (share) doctor(r.x + 3 - 1.85 * ease(p * 2), 0, t, ease(p * 2))
        else doctor(meet ? 106.2 : null, 1.55, t, 0.52)
        if (finish && r.ending === 'A' && p > 0.47) ghost(r.x, 0, { face: 1 })
      }
    },
  }
}
export function theatre(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const cam = new T.PerspectiveCamera(37, 1, 0.15, 160),
    scenes = new Map(),
    v = new T.Vector3()
  let focus = 0,
    lastRun = null,
    memoryMix = 0,
    lift = 0,
    dolly = 0
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    cam.aspect = w / h
    cam.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, Math.sqrt(2500000 / w / h)))
    renderer.setSize(w, h, false)
  }
  resize()
  window.addEventListener('resize', resize)
  return {
    point(x, y, z) {
      v.set(x, y, z).project(cam)
      return [50 + 50 * v.x, 50 - 50 * v.y]
    },
    draw(r, t, dt, _, reduced) {
      if (r.powerView === 'camera' || (r.mode === 'dialog' && r.dialog === 'replay')) {
        if (!scenes.has('replay')) scenes.set('replay', playback())
        const reel = scenes.get('replay')
        reel.update(r, t, cam, reduced)
        renderer.render(reel.scene, cam)
        return
      }
      if (!scenes.has(r.ch)) scenes.set(r.ch, stage(r.ch))
      const current = scenes.get(r.ch)
      const close = r.mode === 'credits' || (r.mode === 'dialog' && r.dialog !== 'sync')
      // Keep the two plates and both characters in the same shot through authentication.
      const pair = r.ch === 3 ? ease((r.x - 46) / 6) * ease((72 - r.x) / 8) : 0
      const wide = r.ch === 3 && r.flags.sync ? ease((r.x - 67) / 7) * ease((97 - r.x) / 5) : 0
      const lead = r.x + (r.chasing ? 0 : Math.min(2.55, cam.aspect * 1.48)) * (close ? 0.32 : 1)
      const room = Math.max(1, cam.aspect * 6.2 - 2.3)
      // On portrait screens keep the next landing visible even past the midpoint.
      const bridgeFocus = cam.aspect < 1 ? r.x + 2.2 : clamp(83, r.x - room, r.x + room)
      const lessonFocus = lead + pair * (57.5 - lead)
      const target = lessonFocus + wide * (bridgeFocus - lessonFocus)
      const f = lastRun !== r || Math.abs(focus - target) > 6 || reduced ? 1 : 1 - Math.exp(-dt * 7.6)
      focus += (target - focus) * f
      const height = wide * 0.58 + Math.max(0, r.y - wide * 4.1) * 0.46
      lift += (height - lift) * f
      dolly += (Number(close) - dolly) * f
      const hand = (r.approachingHand && r.ground) || r.handResult
      const blend = lastRun !== r || reduced ? 1 : 1 - Math.exp(-dt * 4.6)
      memoryMix += (Number(!!hand) - memoryMix) * blend
      lastRun = r
      const extra = wide * clamp(20 / cam.aspect - 25, 0, 19) + pair * clamp(25 / cam.aspect - 25, 0, 35)
      const dist = clamp(24 / cam.aspect, 18.4, 25) + extra - dolly * (reduced ? 1.6 : 4.15)
      // Compensate for the longer sight line when a narrow screen needs both walkways.
      current.scene.fog.density = current.density * (25 / (25 + extra))
      let cx = focus,
        cy = 2.42 + lift - 0.89 * dolly,
        cz = dist,
        tilt = 2.18 - 0.37 * dolly
      if (memoryMix > 0.001) {
        const shot = handShot(r, cam.aspect, reduced)
        cx += (shot.x - cx) * memoryMix
        cy += (shot.y - cy) * memoryMix
        cz += (shot.z - cz) * memoryMix
        tilt += (shot.tilt - tilt) * memoryMix
      }
      if (r.powerView === 'service') {
        // Frame ARIA and the disabled emitter in the same shot.
        cx = (r.x + r.level.lamps[r.level.serviceLamp][0]) / 2
        cy = 2.3
        cz = Math.max(18, 30 / cam.aspect)
      }
      cam.position.set(cx, cy + tilt, cz)
      cam.lookAt(cx, cy, 0)
      current.update(r, t, dt, cam.aspect, reduced)
      renderer.render(current.scene, cam)
    },
  }
}
