import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { Run, restore, beamState, beams, surfaces } from '../src/run.js'
const cfg = runInNewContext(readFileSync(new URL('../../js/config.js', import.meta.url), 'utf8') + '; CONFIG')
function play(data) {
  const saves = []
  const r = new Run(cfg, (s) => saves.push(s), data)
  function tick(keys = {}, n = 1) {
    for (let i = 0; i < n; i++) r.step(1 / 60, keys)
  }
  function go(x, keys = {}) {
    for (let i = 0; i < 600 && r.x < x && r.mode === 'play'; i++) tick({ right: true, ...keys })
    assert.ok(r.x >= x, 'stopped at ' + r.x + ' going to ' + x + ' / ' + r.mode + ' ' + r.deadReason)
  }
  function cross(x) {
    go(x)
    tick({ right: true, jump: true })
  }
  function use(id) {
    tick({}, 16)
    assert.equal(r.near?.[2], id, 'at ' + r.x + ' / ' + r.y)
    tick({ use: true })
    if (r.mode === 'dialog') r.finishDialog()
    else assert.equal(r.mode, id)
  }
  return { r, saves, tick, go, cross, use }
}
function approach(tools) {
  const { go, cross, use, tick, r } = tools
  cross(5.28)
  go(14)
  use('beacon')
  for (const x of [19.56, 25.45, 34.38, 41.3, 47.54, 53.45]) cross(x)
  go(61)
  use('note')
  go(78)
  use('mirror')
  tick({}, 530)
  assert.ok(r.flags.mirror)
  go(92)
  use('journal')
  go(100)
  use('scan')
  go(105.1)
}
function escape(tools) {
  const { go, cross, use, tick, r } = tools
  if (r.x < 135) {
    go(132.8)
    tick({}, 20)
    for (let f = 0; f < 380; f++) {
      const s = beamState(beams[2], r.beamClock)
      if (!s.active && s.remain > 1.5) break
      tick()
    }
  }
  go(140)
  use('run')
  assert.ok(r.sprint)
  for (const x of [150.43, 159.35, 167.6]) cross(x)
  go(174.6)
  tick({ roll: true, right: true })
  go(189)
  assert.ok(r.flags.clear)
  use('end')
  tick({}, 730)
  assert.equal(r.mode, 'done')
}
test('ice bridge to all records, high route and final shutter, only movement inputs', () => {
  const p = play()
  approach(p)
  p.tick({ scan: true }, 93)
  assert.ok(p.r.flags.link)
  p.cross(108)
  p.cross(111.6)
  p.go(120)
  p.use('extra')
  p.go(132.5)
  const last = p.saves.at(-1)
  assert.equal(last.cp, 6)
  assert.equal(last.flags.extra, true)
  assert.equal(p.r.deaths, 0)
  escape(p)
  const restored = play(last)
  escape(restored)
})
test('ground route, each scanner can be crossed during its off cycle', () => {
  const p = play()
  approach(p)
  p.tick({ scan: true }, 10)
  p.tick()
  assert.ok(!p.r.flags.link)
  assert.ok(p.r.scan)
  for (const b of beams) {
    p.go(b.x - 2.2)
    p.tick({}, 25)
    for (let f = 0; f < 380; f++) {
      const s = beamState(b, p.r.beamClock)
      if (!s.active && s.remain > 1.55) break
      p.tick()
    }
    p.go(b.x + 2)
  }
  escape(p)
})
test('fall resets at safe point with fresh ice', () => {
  const p = play({ cp: 2, version: 1, flags: { beacon: true } })
  p.cross(34.4)
  p.go(38.8)
  p.tick({}, 120)
  assert.equal(p.r.mode, 'dead')
  p.tick({}, 83)
  assert.equal(p.r.x, 32)
  assert.deepEqual(p.r.falling, {})
  assert.equal(p.r.mode, 'play')
})
test('scanning in place paints a target, then clears on retry', () => {
  const p = play({ cp: 5, version: 1, flags: { beacon: true, scan: true, mirror: true } })
  p.tick({ scan: true }, 230)
  assert.equal(p.r.mode, 'dead')
  p.tick({}, 84)
  assert.equal(p.r.x, 105)
  assert.equal(p.r.exposed, 0)
  assert.ok(p.r.ground)
})
test('stable checkpoints require the correct flags, sprint retry extends time', () => {
  for (const value of [null, {}, { version: 1, cp: 25 }, { version: 1, cp: 6, flags: { beacon: true } }])
    assert.equal(restore(value), null)
  const p = play({ cp: 7, version: 1, flags: { beacon: true, scan: true, mirror: true, run: true } })
  const initial = p.r.limit
  for (let n = 0; n < 2; n++) {
    for (let i = 0; i < 900 && p.r.mode !== 'dead'; i++) p.tick()
    assert.equal(p.r.mode, 'dead')
    p.tick({}, 80)
    assert.equal(p.r.mode, 'play')
  }
  assert.ok(p.r.timer > initial)
})
test('mandatory interactive objects cannot be bypassed by jumping', () => {
  const p = play()
  p.cross(5.28)
  p.tick({ right: true }, 250)
  assert.equal(p.r.x, 15.3)
  assert.equal(p.r.near[2], 'beacon')
  assert.ok(surfaces.every((s) => s.a < s.b))
})
test('first gap has a single safety net and a recoverable landing', () => {
  const p = play()
  p.go(6.65)
  p.tick({}, 110)
  assert.equal(p.r.rescued, true)
  assert.equal(p.r.ground, true)
  assert.equal(p.r.deaths, 0)
  assert.ok(p.r.x > 8)
})
