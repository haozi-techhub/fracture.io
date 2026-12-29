import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { tapeFrames } from '../src/levels.js'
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
  return { r, tick, record, cross }
}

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
