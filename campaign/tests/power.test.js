import test from 'node:test'
import assert from 'node:assert/strict'
import { Wiring, readTrial, storeTrial } from '../src/power.js'
import { Sector, safeState } from '../src/sector.js'
import { Cues } from '../src/soundtrack.js'

const station = { v: 2, ch: 2, cp: 4, kept: true, flags: { pass: true, breaker: true } }

function openConsole(save) {
  const r = new Sector(2, {}, save, station)
  r.x = r.goal.x
  r.step(1 / 60, { use: true })
  assert.equal(r.mode, 'panel')
  assert.equal(r.panel, 'circuit')
  return r
}

function corridor(branch) {
  const state = { v: 2, ch: 2, cp: 5, kept: true, flags: { pass: true, circuit: true } }
  if (branch) state.powerBranch = branch
  return new Sector(2, {}, undefined, state)
}

test('the two routes require connected contacts and an explicit final tap', () => {
  for (const [name, path] of [
    ['service', [6, 7, 11]],
    ['camera', [9, 13, 14]],
  ]) {
    const circuit = new Wiring()
    assert.equal(circuit.tap(path[1]), false)
    for (const pad of path) {
      assert.equal(circuit.tap(15), false)
      assert.equal(circuit.tap(pad), true)
    }
    circuit.undo()
    assert.equal(circuit.tap(15), false)
    assert.equal(circuit.tap(path[2]), true)
    assert.equal(circuit.tap(15), name)
  }
})

test('switching branches discards only the unfinished wiring', () => {
  const circuit = new Wiring()
  for (const i of [6, 7, 11, 9]) circuit.tap(i)
  assert.equal(circuit.ready, false)
  assert.equal(circuit.tap(11), false)
  assert.equal(circuit.tap(15), false)
  circuit.undo()
  assert.equal(circuit.branch, '')
  assert.equal(circuit.tap(13), false)
})

test('the main console stays open until a valid branch is confirmed', () => {
  const r = openConsole(() => assert.fail('an invalid branch must not save'))
  for (const answer of [undefined, null, '', true, 'other', 'constructor', '__proto__']) {
    r.solve('circuit', answer)
    assert.equal(r.mode, 'panel')
    assert.equal(r.powerBranch, '')
    assert.equal(r.flags.circuit, undefined)
  }
})

test('a stray branch before the console cannot skip the route choice', () => {
  const early = { ...station, cp: 3 }
  const data = { ...early, powerBranch: 'service' }
  assert.deepEqual(safeState(data), early)
  const r = new Sector(2, {}, undefined, data)
  assert.equal(r.mode, 'play')
  assert.equal(r.goal.id, 'circuit')
  assert.equal(r.lights[3].service, undefined)
})

for (const branch of ['service', 'camera']) {
  test('chapter 2 saves and resumes the ' + branch + ' clip until the dialogue finishes', () => {
    const saves = []
    const save = (data) => {
      assert.deepEqual(safeState(data), data)
      saves.push(JSON.parse(JSON.stringify(data)))
    }
    const r = openConsole(save)
    r.solve('circuit', branch)
    r.solve('circuit', branch === 'camera' ? 'service' : 'camera')
    assert.equal(r.powerView, branch)
    const pending = { ...station, powerBranch: branch }
    assert.deepEqual(saves, [pending])

    const resumed = new Sector(2, {}, save, saves[0])
    assert.equal(resumed.mode, 'dialog')
    assert.equal(resumed.dialog, 'circuit')
    assert.equal(resumed.powerView, branch)
    assert.equal(resumed.x, resumed.goal.x)
    assert.equal(resumed.flags.circuit, undefined)
    resumed.line++
    resumed.saveGame()
    const seen = { ...pending, powerSeen: true }
    assert.deepEqual(saves.at(-1), seen)
    const followUp = new Sector(2, {}, save, saves.at(-1))
    assert.equal(followUp.line, 1)
    assert.equal(followUp.powerView, false)
    followUp.finishDialog()
    const finished = { ...pending, flags: { ...station.flags, circuit: true } }
    assert.deepEqual(saves, [pending, seen, finished])

    const walking = new Sector(2, {}, save, saves.at(-1))
    assert.equal(walking.mode, 'play')
    assert.equal(walking.goal.id, 'file')
    assert.equal(walking.powerBranch, branch)
    for (let i = 0; i < 180 && walking.cp === 4; i++) walking.step(1 / 60, { right: true })
    assert.deepEqual(saves.at(-1), { ...finished, cp: 5 })
    const checkpoint = new Sector(2, {}, save, saves.at(-1))
    assert.equal(checkpoint.mode, 'play')
    assert.equal(checkpoint.lights[3].service, branch === 'service' ? true : undefined)
    assert.ok(checkpoint.inPowerCorridor)
    checkpoint.checkpoint(6)
    const observation = new Sector(2, {}, save, saves.at(-1))
    assert.equal(observation.powerBranch, branch)
    assert.equal(observation.inPowerCorridor, false)
    assert.equal(observation.goal.id, 'file')
  })
}

test('old completed saves continue without a repair bonus or a new choice', () => {
  const legacy = { ...station, cp: 5, flags: { ...station.flags, circuit: true } }
  for (const value of [undefined, '', 'invalid', 1]) {
    const data = value === undefined ? legacy : { ...legacy, powerBranch: value }
    assert.deepEqual(safeState(data), legacy)
    const r = new Sector(2, {}, (saved) => assert.deepEqual(saved, legacy), data)
    assert.equal(r.mode, 'play')
    assert.equal(r.goal.id, 'file')
    assert.equal(r.powerBranch, '')
    assert.equal(r.lights[3].service, undefined)
    r.saveGame()
  }
})

test('the power choice never carries into later chapters', () => {
  const previous = { ...station, powerBranch: 'service', flags: { ...station.flags, circuit: true } }
  for (const ch of [3, 4, 5]) {
    const clean = { v: 2, ch, cp: 0, kept: true, flags: {} }
    const stale = { ...clean, powerBranch: 'camera' }
    assert.deepEqual(safeState(stale), clean)
    for (const state of [previous, stale]) {
      const r = new Sector(ch, {}, (saved) => assert.deepEqual(saved, clean), state)
      assert.equal(r.mode, 'play')
      assert.equal(r.powerBranch, '')
      r.saveGame()
    }
  }
})

test('only the first light after the console stays off during repair, including retries', () => {
  const normal = corridor()
  const repaired = corridor('service')
  const camera = corridor('camera')
  for (let t = 0; t < 7; t += 0.2) {
    normal.beamClock = repaired.beamClock = camera.beamClock = t
    assert.deepEqual(normal.lights, camera.lights)
    const expected = normal.lights
    expected[3] = { pos: 72, active: false, remain: 0, service: true }
    assert.deepEqual(repaired.lights, expected)
  }
  for (const r of [normal, repaired, camera]) {
    r.x = 72
    r.beamClock = 3.2
    r.step(1 / 60)
    assert.equal(r.mode, r === repaired ? 'play' : 'dead')
    r.reset()
    assert.equal(r.lights[3].service, r === repaired ? true : undefined)
  }
})

test('the second beam still kills on both routes and respawn keeps the chosen feed', () => {
  for (const branch of ['service', 'camera']) {
    const r = corridor(branch)
    r.x = 80
    r.y = 0.6
    r.beamClock = 6
    r.step(1 / 60)
    assert.equal(r.mode, 'dead')
    for (let i = 0; i < 90; i++) r.step(1 / 60)
    assert.equal(r.mode, 'play')
    assert.equal(r.cp, 5)
    assert.equal(r.powerBranch, branch)
    assert.equal(r.lights[3].service, branch === 'service' ? true : undefined)
  }
})

test('the warning does not play for a disabled emitter', () => {
  for (const branch of ['service', 'camera']) {
    const r = corridor(branch)
    const effects = []
    const cues = new Cues((id) => effects.push(id))
    r.x = 72
    r.beamClock = 2.9
    cues.update(r, 0)
    cues.update(r, 0)
    assert.equal(effects.includes('alert'), branch === 'camera')
  }
})

test('a pending clip and then its checkpoint survive reload without changing a main save', () => {
  const values = new Map()
  const slot = 'fracture.trial.power.v1'
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: (k) => values.get(k),
      setItem: (k, v) => values.set(k, v),
      removeItem: (k) => values.delete(k),
    },
  })
  try {
    for (const bad of ['invalid', '{"branch":"other","cp":4}', '{"branch":"camera","cp":8}']) {
      values.set(slot, bad)
      assert.equal(readTrial(), null)
    }
    storeTrial('camera', 4, true)
    assert.deepEqual(readTrial(), { branch: 'camera', cp: 4, pending: true })
    storeTrial('camera', 5)
    assert.deepEqual(readTrial(), { branch: 'camera', cp: 5, pending: false })
    const r = corridor('service')
    r.save = (d) => assert.deepEqual(safeState(d), d)
    r.saveGame()
    assert.deepEqual(readTrial(), { branch: 'camera', cp: 5, pending: false })
    assert.deepEqual([...values.keys()], [slot])
    storeTrial(null)
    assert.equal(readTrial(), null)
    values.get = () => {
      throw new Error('storage denied')
    }
    assert.equal(readTrial(), null)
  } finally {
    if (previous) Object.defineProperty(globalThis, 'sessionStorage', previous)
    else delete globalThis.sessionStorage
  }
})
