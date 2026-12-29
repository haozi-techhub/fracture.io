import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { Cues, mixFor } from '../src/soundtrack.js'
import { Sector } from '../src/sector.js'

function harness(ch = 4) {
  const run = new Sector(ch, { PLAYER_MAX_JUMPS: 3, PLAYER_JUMP_BUFFER_TIME: 8 })
  const effects = []
  const cues = new Cues((id, gain, rate) => {
    effects.push({ id, gain, rate, t: run.t })
  })
  function tick(input = {}) {
    run.step(1 / 60, input)
    const mix = mixFor(run, false, '')
    cues.update(run, mix.pressure)
    return mix
  }
  tick()
  return { run, effects, tick }
}
test('each chapter has its own music, with a separate chase recording', () => {
  const ids = [1, 2, 3, 4, 5].map((ch) => mixFor({ ch, mode: 'play' }, false, '').track)
  assert.equal(new Set([...ids, 'chase']).size, 6)
  for (const name of [...ids, 'chase', 'wind']) {
    assert.ok(existsSync(new URL('../src/audio/' + name + '.mp3', import.meta.url)))
  }
})
test('the radio starts the pursuit only after the last line, and escape restores the roof', () => {
  const { run, tick, effects } = harness()
  run.say('radio')
  const radio = tick()
  assert.equal(radio.track, 'roof')
  assert.ok(radio.level < 1)
  run.finishDialog()
  const chase = tick()
  assert.equal(chase.track, 'chase')
  assert.ok(chase.pressure > 0)
  for (let i = 0; i < 30; i++) tick()
  assert.equal(effects.filter((e) => e.id === 'impact').length, 1)
  assert.ok(effects.some((e) => e.id === 'heart'))
  run.x = 86
  const clear = tick()
  assert.equal(clear.track, 'roof')
  assert.equal(clear.pressure, 0)
})
test('heartbeats become louder and more frequent with closing distance', () => {
  const { run, tick, effects } = harness()
  run.complete('radio')
  for (const distance of [7, 2]) {
    for (let i = 0; i < 180; i++) {
      run.hunter = run.x - distance
      tick()
    }
  }
  const beats = effects.filter((e) => e.id === 'heart')
  const far = beats.filter((b) => b.t < 3),
    near = beats.filter((b) => b.t >= 3)
  assert.ok(near.length > far.length && far.length >= 2)
  assert.ok(near[0].gain > far[0].gain)
  assert.ok(near[1].t - near[0].t < far[1].t - far[0].t)
})
test('jamming keeps the same music running, suppresses the heartbeat and fires one gate effect', () => {
  const { run, effects, tick } = harness()
  run.complete('radio')
  const before = tick()
  run.interact(run.level.nodes.find((n) => n.id === 'brake'))
  const jam = tick()
  assert.equal(jam.track, before.track)
  assert.ok(jam.cutoff < before.cutoff && jam.level < before.level)
  assert.equal(jam.pressure, 0)
  for (let i = 0; i < 120; i++) tick()
  assert.equal(effects.filter((e) => e.id === 'gate').length, 1)
  assert.equal(effects.filter((e) => e.id === 'heart').length, 0)
  for (let i = 0; i < 12; i++) tick()
  assert.ok(effects.some((e) => e.id === 'heart'))
})
test('held scan, jump, landing, death and respawn are edge triggered', () => {
  const { run, tick, effects } = harness(3)
  tick({ jump: true, scan: true })
  for (let i = 0; i < 70; i++) tick({ scan: true })
  run.die('retry')
  for (let i = 0; i < 85; i++) tick()
  for (const name of ['scan', 'jump', 'land', 'fail']) {
    assert.equal(effects.filter((e) => e.id === name).length, 1, name)
  }
})
test('the cable and tracker each have a distinct sound and give the player a quiet interval', () => {
  for (const [device, sound] of [
    ['cable', 'crack'],
    ['jam', 'scan'],
  ]) {
    const { run, effects, tick } = harness()
    run.complete('radio')
    tick()
    run.interact(run.level.nodes.find((n) => n.id === device))
    for (let i = 0; i < 90; i++) assert.equal(tick().pressure, 0)
    assert.equal(effects.filter((e) => e.id === sound).length, 1)
    assert.ok(!effects.some((e) => e.id === 'gate' || e.id === 'heart'))
  }
})
test('leaving the first echo plays a single cue without starting the bridge countdown', () => {
  const run = new Sector(3, { PLAYER_MAX_JUMPS: 3, PLAYER_JUMP_BUFFER_TIME: 8 }, undefined, {
    v: 2,
    ch: 3,
    cp: 3,
    flags: { data: true, memory: true },
    kept: true,
  })
  const sounds = []
  const cues = new Cues((id) => sounds.push(id))
  for (let i = 0; i < 140; i++) {
    run.step(1 / 60, { use: i === 42, right: i < 42 })
    cues.update(run, 0)
  }
  assert.equal(run.recording, 0)
  assert.equal(sounds.filter((id) => id === 'crystal').length, 1)
  assert.ok(!sounds.includes('confirm'))
})
test('the two switches have distinct cues, played once at each contact on the replay', () => {
  const run = new Sector(3, { PLAYER_MAX_JUMPS: 3, PLAYER_JUMP_BUFFER_TIME: 8 }, undefined, {
    v: 2,
    ch: 3,
    cp: 4,
    flags: { data: true, memory: true, sync: true },
    kept: true,
  })
  const sounds = []
  const cues = new Cues((id, gain, rate) => {
    if (id === 'confirm') sounds.push(rate)
  })
  cues.update(run, 0)
  for (let i = 0; i < 300; i++) {
    run.step(1 / 60, { use: i === 0, right: i < 180 })
    cues.update(run, 0)
  }
  assert.ok(run.recorded)
  sounds.length = 0
  for (let i = 0; i < 300; i++) {
    run.step(1 / 60)
    cues.update(run, 0)
  }
  assert.deepEqual(sounds, [0.96, 1.25])
})
test('changing chapters clears pursuit cues and wind stays outside', () => {
  const effects = []
  const cues = new Cues((id) => effects.push(id))
  const { run } = harness()
  run.complete('radio')
  cues.update(run, 1)
  run.t++
  cues.update(run, 1)
  assert.deepEqual(effects, ['heart'])
  const next = harness(5).run
  cues.update(next, 0)
  cues.update(next, 0)
  assert.deepEqual(effects, ['heart'])
  assert.equal(mixFor(next, false, '').wind, 0)
  assert.ok(mixFor({ x: 10, wind: true }, false, '').wind > 0)
  assert.equal(mixFor({ x: 86 }, false, '').wind, 0)
})

test('a failed retake plays only the error cue when the previous route returns', () => {
  const run = new Sector(3, {}, undefined, {
    v: 2,
    ch: 3,
    cp: 4,
    flags: { data: true, memory: true, sync: true },
    kept: true,
  })
  const events = []
  const cues = new Cues((id) => events.push(id))
  cues.update(run, 0)
  for (const steps of [185, 75]) {
    for (let i = 0; i < 300; i++) {
      run.step(1 / 60, { use: i === 0, right: i < steps })
      cues.update(run, 0)
    }
  }
  assert.ok(run.recorded && run.recovered)
  assert.deepEqual(
    events.filter((id) => ['crystal', 'error'].includes(id)),
    ['crystal', 'error'],
  )
})

test('a hand response has one contact or scan, then one shard cue', () => {
  for (const kept of [true, false]) {
    const run = new Sector(5, {}, undefined, {
      v: 2,
      ch: 5,
      cp: 3,
      flags: { curiosity: true, fear: true },
      kept,
    })
    const events = []
    const cues = new Cues((id) => events.push(id))
    for (let i = 0; i < 600; i++) {
      run.step(1 / 60, { right: i < 60, use: i === 240 })
      cues.update(run, 0)
    }
    assert.deepEqual(
      events.filter((id) => ['crystal', 'heart', 'scan', 'confirm'].includes(id)),
      kept ? ['heart', 'crystal'] : ['scan', 'confirm', 'crystal'],
    )
  }
})
