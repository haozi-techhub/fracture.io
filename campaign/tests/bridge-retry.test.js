import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { floorAt, tapeFrames } from '../src/levels.js'
import { Sector } from '../src/sector.js'

const config = runInNewContext(
  readFileSync(new URL('../../js/config.js', import.meta.url), 'utf8') + ';CONFIG',
)
const checkpoint = { v: 2, ch: 3, cp: 4, kept: true, flags: { data: true, memory: true, sync: true } }

function bridge(save, data = checkpoint) {
  const r = new Sector(3, config, save, data)
  function tick(frames, input = {}) {
    for (let i = 0; i < frames && r.mode === 'play'; i++) r.step(1 / 60, input)
  }
  function record(run = 187, wait = 0) {
    tick(1, { use: true })
    tick(wait)
    tick(run, { right: true })
    tick(tapeFrames - 1 - run - wait)
  }
  function walkTo(x) {
    for (let i = 0; i < 180 && r.mode === 'play' && r.x < x; i++) tick(1, { right: true })
    assert.ok(r.x >= x && r.ground && r.mode === 'play', 'expected solid footing at ' + x)
  }
  function cross(jumps) {
    tick(r.hits[0] + 6)
    for (const edge of [76.1, 82.9, 90.1].slice(0, jumps)) {
      walkTo(edge)
      tick(1, { right: true, jump: true })
    }
    walkTo([76, 82, 89, 95][jumps])
  }
  return { r, tick, record, cross, walkTo }
}

// Wait between the switches, leaving only the last ten frames for 02.
function slowTake(tick) {
  tick(1, { use: true })
  tick(8)
  tick(94, { right: true })
  tick(128)
  tick(65, { right: true })
  tick(4)
}

test('03 a slow take allows waiting on 01 for 02 and another 0.6 s after Continue', () => {
  let saved
  const first = bridge((data) => (saved = data))
  slowTake(first.tick)
  assert.ok(first.r.recorded)
  const { r, tick, cross, walkTo } = bridge(undefined, saved)
  cross(1)
  walkTo(83.2)
  const span = r.level.floors[r.floor]
  assert.equal(span.pad, 0)
  tick(r.hits[1] - r.playback)
  assert.equal(r.power[1], 0)
  assert.ok(r.ground && floorAt(span, r).present)
  tick(1)
  assert.ok(r.power[1] > 0 && r.power[0] >= 0.6)
  tick(36)
  assert.ok(r.ground && floorAt(span, r).present)
  for (const target of [90.1, 95]) {
    tick(1, { right: true, jump: true })
    walkTo(target)
  }
  assert.equal(r.goal.id, 'archive')
  assert.equal(r.deaths, 0)
})

test('03 an out-of-order 02 stays dark when recording and replaying a corrected route', () => {
  const { r, tick } = bridge()
  tick(1, { use: true })
  tick(8)
  tick(48, { right: true })
  tick(1, { right: true, jump: true })
  tick(120, { right: true })
  assert.ok(r.ground && Math.abs(r.x - r.bridge.pads[1]) < r.bridge.radius)
  const skipped = r.tape.length
  assert.deepEqual(r.hits, [])
  assert.deepEqual(r.power, [0, 0])
  // Slide back over 01, then turn around and catch 02 before the take ends.
  tick(1, { left: true, roll: true })
  tick(58, { left: true })
  tick(1, { right: true, roll: true })
  tick(tapeFrames - r.tape.length, { right: true })
  assert.ok(r.recorded)
  tick(skipped)
  assert.deepEqual(r.power, [0, 0])
  tick(r.hits[1] - skipped)
  assert.ok(r.power[0] > 0 && r.power[1] === 0)
  tick(1)
  assert.ok(r.power[1] > 0)
})

test('03 ordinary takes retain the original hold and two falls still extend slow takes', () => {
  const { r, tick, record } = bridge()
  record()
  tick(r.hits[0] + 1)
  assert.equal(r.power[0], r.bridge.hold)
  slowTake(tick)
  const duration = []
  for (let attempt = 0; attempt < 3; attempt++) {
    tick(r.hits[1] + 1)
    duration.push(r.power[0])
    if (attempt === 2) break
    tick(120, { right: true })
    assert.equal(r.mode, 'dead')
    for (let i = 0; i < 90 && r.mode === 'dead'; i++) r.step(1 / 60)
    assert.ok(r.recorded && r.mode === 'play')
  }
  assert.ok(duration[0] >= 0.6)
  assert.equal(duration[0], duration[1])
  assert.ok(duration[2] > duration[1])
})

test('03 failed rerecords restore the last good replay in place without persistent storage', () => {
  const { r, record, cross } = bridge()
  record(72)
  assert.match(r.cue, /02/)
  assert.doesNotMatch(r.cue, /已恢复/)
  assert.equal(r.echo, null)
  record()
  const original = structuredClone(r.tape)
  const hits = [...r.hits]
  for (const [run, missing] of [[72, /02/], [0, /01/]]) {
    record(run)
    assert.match(r.cue, missing)
    assert.match(r.cue, /已恢复/)
    assert.deepEqual(r.echo, original[0])
    assert.deepEqual(r.tape, original)
    assert.deepEqual(r.hits, hits)
    assert.deepEqual(r.power, [0, 0])
  }
  cross(3)
  assert.equal(r.goal.id, 'archive')
  assert.equal(r.deaths, 0)
})

test('03 Continue keeps the saved route until a valid replacement survives reload', () => {
  const saves = []
  const save = (data) => saves.push(structuredClone(data))
  const first = bridge(save)
  first.record()
  const next = bridge(save, saves[0])
  next.record(72)
  assert.deepEqual(next.r.tape, first.r.tape)
  assert.equal(saves.length, 1)
  next.record(187, 25)
  assert.equal(saves.length, 2)
  assert.notEqual(saves[1].route, saves[0].route)
  const resumed = bridge(save, saves[1])
  assert.deepEqual(resumed.r.hits, first.r.hits.map((frame) => frame + 25))
  resumed.cross(3)
  assert.equal(resumed.r.goal.id, 'archive')
  assert.equal(saves.at(-1).route, undefined)
})

for (const [jumps, hint] of [[0, /01/], [1, /02/], [2, /最后一跳/]]) {
  test('03 running off after ' + jumps + ' jumps hints at the missed takeoff, not the fall position', () => {
    const { r, record, cross, tick } = bridge()
    record(187, 50)
    if (jumps) cross(jumps)
    tick(120, { right: true })
    assert.equal(r.mode, 'dead')
    assert.match(r.deadReason, hint)
    assert.doesNotMatch(r.deadReason, /熄灭/)
  })
}

test('03 waiting for either bridge span to expire is distinct from running off its edge', () => {
  for (const jumps of [1, 2]) {
    const { r, record, cross, tick } = bridge()
    record()
    cross(jumps)
    assert.ok(r.power[jumps - 1] > 0)
    tick(tapeFrames)
    assert.equal(r.mode, 'dead')
    assert.equal(r.power[jumps - 1], 0)
    assert.match(r.deadReason, /熄灭/)
  }
})
