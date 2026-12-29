import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { Sector } from '../src/sector.js'

const config = runInNewContext(
  readFileSync(new URL('../../js/config.js', import.meta.url), 'utf8') + ';CONFIG',
)
const devices = ['brake', 'cable', 'jam']
const dt = 1 / 60

function rooftop(cp, used = []) {
  const flags = { radio: true, ...Object.fromEntries(used.map((id) => [id, true])) }
  return new Sector(4, config, undefined, { v: 2, ch: 4, cp, kept: true, flags })
}

function restart(r) {
  r.die('test')
  for (let i = 0; i < 80; i++) r.step(dt)
  assert.equal(r.mode, 'play')
  assert.equal(r.waitForRun, true)
  assert.equal(r.delay, 0)
}

for (const [index, id] of devices.entries()) {
  test(id + ' can fire once per attempt and comes back on retry or Continue', () => {
    const cp = index + 2
    const r = rooftop(cp, devices)
    const earlier = devices.slice(0, index)
    const expected = { radio: true, ...Object.fromEntries(earlier.map((key) => [key, true])) }
    assert.deepEqual(r.flags, expected)
    let saved
    r.save = (state) => (saved = state)
    for (let attempt = 0; attempt < 2; attempt++) {
      for (let i = 0; i < 15; i++) r.step(dt, { right: true })
      assert.equal(r.near.id, id)
      r.step(dt, { use: true })
      assert.ok(r.delay > 2)
      assert.equal(saved.flags[id], true)
      const first = r.delay
      r.step(dt, { use: true })
      assert.ok(r.delay < first)
      assert.deepEqual(new Sector(4, config, undefined, saved).flags, expected)
      assert.equal(saved.flags[id], true)
      restart(r)
      assert.deepEqual(r.flags, expected)
    }
  })
}

test('a brake used just before its checkpoint returns even when the retry starts one roof back', () => {
  const r = rooftop(1)
  r.x = 29.6
  r.step(dt, { right: true, use: true })
  assert.equal(r.flags.brake, true)
  assert.equal(r.cp, 1)
  restart(r)
  assert.equal(r.x, 12)
  assert.equal(r.flags.brake, undefined)
})

test('loading past the chase leaves earlier devices and the choice intact', () => {
  const flags = { radio: true, brake: true, cable: true, jam: true, shadow: true, decision: true }
  const r = new Sector(4, config, undefined, { v: 2, ch: 4, cp: 6, kept: false, flags })
  assert.deepEqual(r.flags, flags)
  assert.equal(r.kept, false)
  assert.equal(r.waitForRun, false)
})

function descending(x, y, vy) {
  const r = rooftop(3)
  Object.assign(r, { x, y, vy, vx: 5.12, ground: false, waitForRun: false })
  return r
}

test('one airborne press triggers the cable on landing, never while aloft', () => {
  const r = descending(47.55, 0.35, -6)
  assert.equal(r.canPromptDelay(r.near), true)
  r.step(dt, { right: true, use: true })
  assert.equal(r.ground, false)
  assert.equal(r.delay, 0)
  for (let i = 0; i < 4; i++) r.step(dt, { right: true })
  assert.equal(r.ground, true)
  assert.equal(r.flags.cable, true)
  assert.ok(r.delay > 2)
  assert.equal(r.pendingDelay, null)
})

test('the ninth frame counts, a tenth-frame landing is too late', () => {
  for (const [height, expected] of [
    [0.43, true],
    [0.46, false],
  ]) {
    const r = descending(48, height, -1.2)
    for (let i = 0; i < 10; i++) r.step(dt, { use: i === 0 })
    assert.equal(r.ground, true)
    assert.equal(!!r.flags.cable, expected)
    assert.equal(r.pendingDelay, null)
  }
})

test('moving out of range or dying cancels a queued press', () => {
  const r = descending(50.55, 0.42, -4)
  r.step(dt, { right: true, use: true })
  assert.ok(r.pendingDelay)
  r.step(dt, { right: true })
  assert.equal(r.pendingDelay, null)
  assert.equal(r.delay, 0)
  const other = descending(47.55, 0.35, -6)
  other.step(dt, { right: true, use: true })
  assert.ok(other.pendingDelay)
  other.die('test')
  assert.equal(other.pendingDelay, null)
  assert.equal(other.flags.cable, undefined)
})
