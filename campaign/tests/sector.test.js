import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { Sector, safeState } from '../src/sector.js'
import { floorAt, levels, signal } from '../src/levels.js'

const config = runInNewContext(
  readFileSync(new URL('../../js/config.js', import.meta.url), 'utf8') + ';CONFIG',
)
function play(ch, kept = true) {
  const saves = []
  const r = new Sector(
    ch,
    config,
    (d) => {
      assert.deepEqual(safeState(d), d)
      saves.push(d)
    },
    null,
    kept,
  )
  function tick(keys = {}, n = 1) {
    for (let i = 0; i < n; i++) r.step(1 / 60, keys)
  }
  function go(x) {
    for (let i = 0; i < 750 && r.x < x && r.mode === 'play'; i++)
      tick({ right: true, scan: ch === 3 || ch === 5 })
    assert.ok(
      r.x >= x && r.mode === 'play',
      'at ' + r.x + ' to ' + x + ' / ' + r.mode + ' y ' + r.y + ' ' + r.deadReason,
    )
  }
  function jump(x) {
    go(x)
    tick({ right: true, jump: true })
  }
  function roll(x) {
    go(x)
    tick({ right: true, roll: true })
  }
  function use(id, value) {
    go(r.level.nodes.find((n) => n.id === id).x)
    tick({}, 16)
    assert.equal(r.near?.id, id, 'at ' + r.x + ' / ' + r.y)
    tick({ use: true })
    if (r.mode === 'panel') r.solve(r.panel, value)
    if (r.mode === 'dialog') r.finishDialog()
    else assert.equal(r.mode, 'play')
  }
  function wait(i, x) {
    go(x)
    tick({}, 14)
    for (let j = 0; j < 450; j++) {
      const s = r.lights[i]
      if (!s.active && s.remain > 2.53) return
      tick()
    }
    assert.fail('no safe light')
  }
  return { r, saves, tick, go, jump, roll, use, wait }
}
test('02 dates, switching off the first turret, timed lights and exit', () => {
  const { r, jump, use, wait, roll } = play(2)
  use('pass')
  jump(13.52)
  use('breaker')
  jump(23.47)
  roll(36.4)
  jump(43.58)
  wait(2, 50)
  jump(51.56)
  use('circuit', 'camera')
  wait(3, 69)
  jump(72.55)
  wait(4, 76.8)
  jump(81.47)
  use('mei')
  roll(92.33)
  use('file')
  roll(105.37)
  wait(7, 108.9)
  jump(109.6)
  use('down')
  assert.equal(r.mode, 'done')
  assert.equal(r.deaths, 0)
})
test('03 story runs from memory through the two plates and bridge to the archive and exit', () => {
  const { r, tick, jump, use, saves } = play(3)
  use('data')
  jump(11.55)
  jump(17.57)
  jump(23.57)
  use('memory')
  jump(37.55)
  jump(43.53)
  use('imprint')
  assert.equal(r.echo.x, 52)
  assert.equal(r.goal.id, 'sync')
  assert.equal(r.recording, 0)
  use('sync')
  assert.ok(r.flags.sync)
  assert.equal(r.echo, null)
  assert.equal(r.goal.id, 'route')
  use('route')
  assert.ok(r.onRail)
  tick({ right: true }, 187)
  tick({}, 111)
  assert.equal(r.recorded, false)
  assert.equal(saves.at(-1).cp, 4)
  assert.equal(saves.at(-1).route, undefined)
  tick()
  assert.equal(r.recorded, true)
  assert.equal(r.tape.length, 300)
  assert.equal(saves.at(-1).route.length, 300)
  assert.equal(r.hits.length, 2)
  assert.equal(r.cp, 4)
  tick({}, r.hits[0] + 6)
  jump(76.1)
  jump(82.9)
  jump(90.1)
  use('archive')
  assert.equal(r.echo, null)
  assert.equal(r.tape.length, 0)
  assert.equal(r.cp, 5)
  assert.equal(saves.at(-1).route, undefined)
  assert.equal(saves.at(-1).flags.archive, true)
  use('replay')
  assert.equal(r.mode, 'done')
  assert.equal(r.deaths, 0)
})
function bridgeRun(cp = 4) {
  const flags = { data: true, memory: true, sync: true }
  const r = new Sector(3, config, undefined, { ch: 3, v: 2, kept: true, cp, flags })
  const tick = (n, input = {}) => {
    for (let i = 0; i < n; i++) r.step(1 / 60, input)
  }
  const record = (wait = 0) => {
    tick(1, { use: true })
    tick(wait)
    tick(299 - wait, { right: true })
  }
  return { r, tick, record }
}
test('03 bridge cannot be bypassed by scanning, standing still or missing a pad', () => {
  const { r, tick } = bridgeRun()
  tick(150, { right: true, scan: true, jump: true })
  tick(90)
  assert.equal(r.near.id, 'route')
  assert.equal(r.scan, 0)
  assert.equal(r.cp, 4)
  tick(1, { use: true })
  tick(299)
  assert.equal(r.recorded, false)
  assert.match(r.cue, /01/)
  tick(1, { use: true })
  tick(70, { right: true })
  tick(229)
  assert.equal(r.recorded, false)
  assert.match(r.cue, /02/)
  assert.equal(r.near.id, 'route')
  assert.equal(r.deaths, 0)
})
test('03 echo powers each span on the recorded frame and Q cannot prevent expiry', () => {
  const { r, tick, record } = bridgeRun()
  const spans = r.level.floors.filter((s) => s.kind === 'echo')
  record(14)
  const [first, second] = r.hits
  assert.equal(r.tape.length, 300)
  assert.ok(first > 14 && second > first)
  for (let i = 0; i < 600; i++) {
    tick(1, { scan: true })
    assert.deepEqual(r.echo, r.tape[i % 300])
    for (const [k, span] of spans.entries()) {
      const phase = i % 300
      if (i < 300 && phase < r.hits[k]) assert.equal(floorAt(span, r).present, false)
      if (phase === r.hits[k]) assert.equal(floorAt(span, r).present, true)
      if (phase === 290 && !k) assert.equal(floorAt(span, r).present, false)
    }
  }
  record(50)
  assert.equal(r.hits[0], first + 36)
  assert.equal(r.hits[1], second + 36)
  assert.deepEqual(r.power, [0, 0])
})
test('03 a fall replays the same route and a held direction cannot cause repeat falls', () => {
  const { r, tick, record } = bridgeRun()
  record()
  const tape = r.tape
  tick(160, { right: true })
  assert.equal(r.x, 74.4)
  tick(1)
  tick(95, { right: true })
  assert.equal(r.mode, 'dead')
  assert.match(r.deadReason, /保留/)
  tick(310, { right: true })
  assert.equal(r.mode, 'play')
  assert.ok(r.recorded)
  assert.equal(r.tape, tape)
  assert.equal(r.deaths, 1)
  assert.equal(r.x, 74.4)
  tick(1)
  tick(15, { right: true })
  assert.ok(r.x > 74.4)
})
test('03 old saves load on the correct side of the bridge without requiring new flags', () => {
  const before = bridgeRun()
  const after = bridgeRun(5)
  assert.equal(before.r.near.id, 'route')
  assert.ok(after.r.x >= 93)
  assert.equal(after.r.goal.id, 'archive')
  assert.ok(after.r.available.every((n) => n.id !== 'route'))
  let save
  before.r.save = (data) => {
    save = data
  }
  before.r.saveGame()
  assert.deepEqual(save, {
    v: 2,
    ch: 3,
    cp: 4,
    kept: true,
    flags: { data: true, memory: true, sync: true },
  })
})
test('03 Continue rebuilds the successful route from movement inputs without rewriting the save', () => {
  const { r, tick } = bridgeRun()
  const saves = []
  r.save = (data) => saves.push(structuredClone(data))
  tick(1, { use: true, right: true })
  tick(20, { left: true })
  tick(1, { right: true, roll: true })
  tick(176, { right: true })
  tick(1, { right: true, jump: true })
  tick(101, { right: true })
  assert.equal(saves.length, 1)
  const saved = safeState(saves[0])
  assert.equal(saved.route.length, 300)
  assert.equal(saved.tape, undefined)
  const resumed = new Sector(3, config, () => assert.fail('Continue wrote to disk'), saved)
  assert.equal(resumed.recorded, true)
  assert.equal(resumed.releaseDirection, false)
  assert.deepEqual(resumed.tape, r.tape)
  assert.deepEqual(resumed.hits, r.hits)
  assert.equal(resumed.playback, 0)
  for (let i = 0; i <= resumed.hits[0]; i++) resumed.step(1 / 60)
  assert.ok(resumed.power[0] > 0)
  tick(1, { use: true })
  tick(299)
  assert.equal(saves.length, 1, 'a failed attempt should not overwrite the last successful route')
})
test('03 corrupt or incomplete route data falls back to the same playable checkpoint', () => {
  const data = { v: 2, ch: 3, cp: 4, kept: true, flags: { data: true, memory: true, sync: true } }
  for (const route of ['bad', 15, 'z'.repeat(300), '0'.repeat(300), '2'.repeat(301)]) {
    const r = new Sector(3, config, undefined, { ...data, route })
    assert.equal(r.cp, 4)
    assert.equal(r.near.id, 'route')
    assert.equal(r.recorded, false)
    assert.deepEqual(r.power, [0, 0])
    r.step(1 / 60, { use: true })
    assert.ok(r.onRail)
  }
  assert.equal(safeState({ ...data, cp: 5, route: '2'.repeat(300) }).route, undefined)
})
for (const keep of [true, false]) {
  test('04 pursuit, low gates, emotional module retained = ' + keep, () => {
    const { r, saves, jump, roll, use } = play(4)
    use('radio')
    jump(16.43)
    jump(24.43)
    use('brake')
    jump(33.41)
    roll(38.64)
    jump(43.39)
    use('cable')
    jump(51.47)
    jump(59.38)
    use('jam')
    roll(68.6)
    jump(73.03)
    jump(80.44)
    use('shadow')
    use('decision', keep)
    jump(100.5)
    jump(110.53)
    use('fall')
    assert.equal(r.mode, 'done')
    assert.equal(r.deaths, 0)
    assert.equal(new Sector(4, config, undefined, saves.at(-1)).kept, keep)
  })
  test('05 all four fragments, restored memory and ending restrictions = ' + keep, () => {
    const { r, saves, tick, jump, use, go } = play(5, keep)
    use('curiosity')
    jump(12.58)
    jump(20.48)
    use('fear')
    jump(31.54)
    jump(38.57)
    // Reaching the hand stops ARIA before the old pickup's centre.
    for (let i = 0; i < 240 && r.mode === 'play'; i++) tick({ right: true, scan: true })
    assert.equal(r.mode, 'hand')
    assert.equal(r.goal.id, 'empathy')
    const before = saves.at(-1)
    assert.deepEqual(before, { v: 2, ch: 5, cp: 3, kept: keep, flags: { curiosity: true, fear: true } })
    const count = saves.length
    tick({}, 180)
    tick({ use: true })
    tick({}, 360)
    assert.equal(r.mode, 'play')
    assert.equal(r.goal.id, 'anger')
    assert.equal(saves.length, count + 1)
    assert.deepEqual(saves.at(-1), { ...before, flags: { ...before.flags, empathy: true } })
    jump(48.56)
    jump(56.46)
    use('anger')
    jump(67.52)
    jump(74.62)
    use('emotion')
    jump(89.58)
    jump(97.58)
    use('chen')
    jump(107.55)
    go(120)
    tick({}, 15)
    tick({ use: true })
    assert.equal(r.panel, 'ending')
    r.solve('ending', 'C')
    if (!keep) {
      assert.equal(r.mode, 'panel')
      r.solve('ending', 'B')
    }
    assert.equal(r.ending, keep ? 'C' : 'B')
    r.finishDialog()
    tick({}, 330)
    assert.equal(r.mode, 'done')
    assert.equal(r.deaths, 0)
    const replay = new Sector(5, config, undefined, saves.at(-1))
    replay.interact(replay.goal)
    replay.solve('ending', 'A')
    replay.finishDialog()
    assert.equal(replay.mode, 'credits')
    assert.equal(replay.ending, 'A')
  })
}
test('death returns to a safe, reachable checkpoint', () => {
  const { r, use, go, tick } = play(4)
  use('radio')
  go(13)
  tick({}, 121)
  assert.equal(r.mode, 'dead')
  tick({}, 80)
  assert.equal(r.mode, 'play')
  assert.equal(r.cp, 1)
  assert.ok(r.chasing)
  const hunter = r.hunter
  tick({}, 600)
  assert.equal(r.deaths, 1)
  assert.equal(r.hunter, hunter)
  assert.ok(r.waitForRun)
  tick({ right: true }, 12)
  assert.equal(r.waitForRun, false)
  assert.ok(r.hunter > hunter)
  tick({}, 120)
  assert.equal(r.deaths, 2)
  tick({ right: true }, 90)
  assert.ok(r.x > 12)
  assert.equal(r.waitForRun, false)
})
test('collisions follow the visual phase and alarm clock', () => {
  const p = levels[3].floors[1]
  const frame = { t: 3, falling: {}, scan: 0 }
  assert.equal(floorAt(p, frame).present, false)
  assert.equal(floorAt(p, { ...frame, scan: 1 }).present, true)
  assert.equal(signal([1, 0], 3.99, false).active, true)
  assert.equal(signal([1, 0], 4, false).active, false)
  assert.equal(signal([1, 0], 7, false).active, true)
})
test('reject damaged or contradictory saves', () => {
  for (const d of [
    null,
    { v: 2, ch: 8, cp: 0, kept: true },
    { v: 2, ch: 4, cp: 0, kept: false },
    { v: 2, ch: 5, cp: 7, kept: true, flags: {} },
    { v: 2, ch: 5, cp: 4, kept: true, flags: { curiosity: true, fear: true } },
    { v: 2, ch: 5, cp: 3, kept: false, flags: { curiosity: true, fear: true, anger: true } },
    { v: 2, ch: 2, cp: 0, kept: true, flags: { file: true } },
  ])
    assert.equal(safeState(d), null)
})
test('03 one tap holds the blue plate while the player moves to the orange plate', () => {
  const save = { ch: 3, v: 2, cp: 3, kept: true, flags: { data: true, memory: true } }
  const r = new Sector(3, config, undefined, save)
  for (let i = 0; i < 180; i++) r.step(1 / 60, { right: true })
  assert.equal(r.near.id, 'imprint')
  assert.equal(r.echo, null)
  r.step(1 / 60, { use: true, right: true })
  assert.equal(r.echo.x, 52)
  assert.equal(r.tape.length, 0)
  for (let i = 0; i < 140; i++) r.step(1 / 60, { right: true })
  assert.equal(r.near.id, 'sync')
  assert.equal(r.echo.x, 52)
  r.step(1 / 60, { use: true })
  assert.equal(r.dialog, 'sync')
  r.finishDialog()
  assert.equal(r.echo, null)
  for (let i = 0; i < 260; i++) r.step(1 / 60, { right: true })
  assert.equal(r.cp, 4)
  assert.equal(r.near.id, 'route')
  assert.ok(r.x < 76.8)
})
test('02 alarm collision and reset preserve the completed puzzle', () => {
  const { r, use, go, jump, tick } = play(2)
  use('pass')
  jump(13.5)
  jump(23.48)
  go(30.2)
  for (let i = 0; i < 520 && r.mode === 'play'; i++) tick({ right: r.x < 31.8 })
  assert.equal(r.mode, 'dead')
  tick({}, 80)
  assert.equal(r.mode, 'play')
  assert.ok(r.flags.pass)
  assert.equal(r.x, 29)
})
test('05 invalid or stale choices cannot bypass the last prompt', () => {
  const r = new Sector(5, config, undefined, {
    ch: 5,
    v: 2,
    cp: 7,
    kept: false,
    flags: { curiosity: true, fear: true, empathy: true, anger: true, emotion: true, chen: true },
  })
  r.solve('ending', 'A')
  assert.equal(r.mode, 'play')
  r.interact(r.goal)
  for (const key of ['X', 'C', undefined]) {
    r.solve('ending', key)
    assert.equal(r.mode, 'panel')
  }
  r.solve('ending', 'B')
  assert.equal(r.mode, 'dialog')
})
