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
  use('circuit')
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
test('03 stable scan and actual five-second recording', () => {
  const { r, tick, jump, use } = play(3)
  use('data')
  jump(11.55)
  jump(17.57)
  jump(23.57)
  use('memory')
  jump(37.55)
  jump(43.53)
  use('record')
  tick({}, 298)
  assert.equal(r.recorded, false)
  tick()
  assert.equal(r.recorded, true)
  assert.equal(r.tape.length, 300)
  use('sync')
  assert.ok(r.flags.sync)
  jump(69.58)
  jump(76.08)
  jump(83.55)
  jump(90.5)
  use('archive')
  use('replay')
  assert.equal(r.mode, 'done')
  assert.equal(r.deaths, 0)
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
    use('empathy')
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
    { v: 2, ch: 2, cp: 0, kept: true, flags: { file: true } },
  ])
    assert.equal(safeState(d), null)
})
test('03 a moving echo cannot press the other plate from a distance; rerecording replaces it', () => {
  const save = { ch: 3, v: 2, cp: 3, kept: true, flags: { data: true, memory: true } }
  const r = new Sector(3, config, undefined, save)
  for (let i = 0; i < 40; i++) r.step(1 / 60, { right: true })
  r.step(1 / 60, { use: true })
  for (let i = 0; i < 300; i++) r.step(1 / 60, { right: i < 160 })
  assert.equal(r.near.id, 'sync')
  for (let i = 0; i < 110; i++) r.step(1 / 60)
  r.step(1 / 60, { use: true })
  assert.equal(r.mode, 'play')
  assert.match(r.cue, /未压住/)
  for (let i = 0; i < 160; i++) r.step(1 / 60, { left: true })
  r.step(1 / 60, { use: true })
  assert.equal(r.recorded, false)
  assert.equal(r.tape.length, 1)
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
