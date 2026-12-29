import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { Sector, handStop, offerTime, safeState } from '../src/sector.js'

const config = runInNewContext(
  readFileSync(new URL('../../js/config.js', import.meta.url), 'utf8') + ';CONFIG',
)
const checkpoint = (kept) => ({ v: 2, ch: 5, cp: 3, kept, flags: { curiosity: true, fear: true } })
const use = { use: true }

function corridor(data) {
  const saves = []
  function save(state) {
    assert.deepEqual(safeState(state), state)
    saves.push(structuredClone(state))
  }
  const r = new Sector(5, config, save, data)
  function tick(frames, input = {}) {
    for (let i = 0; i < frames; i++) r.step(1 / 60, input)
  }
  function approach(stop = 46) {
    for (let i = 0; i < 60 && r.mode === 'play' && r.x < stop; i++) tick(1, { right: true })
  }
  return { r, saves, tick, approach }
}

for (const kept of [true, false]) {
  test('05 Continue during the hand restarts at the last checkpoint, kept=' + kept, () => {
    const first = corridor({ ...checkpoint(kept), cp: 2 })
    const walk = { right: true, scan: true }
    for (const edge of [31.54, 38.57]) {
      for (let i = 0; i < 180 && first.r.x < edge; i++) first.tick(1, walk)
      first.tick(1, { ...walk, jump: true })
    }
    for (let i = 0; i < 240 && first.r.mode === 'play'; i++) first.tick(1, walk)
    assert.equal(first.r.mode, 'hand')
    assert.deepEqual(first.saves, [checkpoint(kept)])
    first.tick(180)
    first.tick(1, use)
    first.tick(30)
    assert.ok(first.r.hand.response > 0)
    assert.equal(first.saves.length, 1)

    // A reload mid-response must not remember the button press or award the fragment.
    const resumed = corridor(JSON.parse(JSON.stringify(first.saves.at(-1))))
    assert.equal(resumed.r.kept, kept)
    assert.equal(resumed.r.goal.id, 'empathy')
    resumed.approach()
    resumed.tick(600)
    assert.equal(resumed.r.mode, 'hand')
    assert.ok(resumed.r.hand.response < 0)
    assert.equal(resumed.saves.length, 0)
    resumed.tick(1, use)
    resumed.tick(360)
    assert.equal(resumed.r.goal.id, 'anger')
    assert.equal(resumed.saves.length, 1)
    assert.equal(resumed.saves[0].kept, kept)
  })

  test('05 a v2 save with empathy already collected passes the hand without a replay, kept=' + kept, () => {
    const data = checkpoint(kept)
    data.flags.empathy = true
    const { r, saves, tick } = corridor(data)
    tick(54, { right: true, use: true })
    assert.equal(r.mode, 'play')
    assert.ok(r.x > 46)
    assert.equal(r.kept, kept)
    assert.equal(r.goal.id, 'anger')
    assert.equal(saves.length, 0)
  })

  test('05 hand waits for a response, awards empathy once and respects the choice, kept=' + kept, () => {
    const { r, saves, tick, approach } = corridor(checkpoint(kept))
    approach()
    assert.equal(r.mode, 'hand')
    tick(180)
    assert.equal(r.mode, 'hand')
    assert.equal(r.goal.id, 'empathy')
    assert.equal(saves.length, 0)
    tick(1, use)
    tick(360)
    assert.equal(r.mode, 'play')
    assert.equal(r.goal.id, 'anger')
    assert.ok(r.flags.empathy)
    tick(90, use)
    assert.equal(saves.length, 1)
    assert.deepEqual(saves[0], { ...checkpoint(kept), flags: { curiosity: true, fear: true, empathy: true } })

    const restored = corridor(saves[0])
    restored.approach()
    restored.tick(180)
    assert.equal(restored.r.mode, 'play')
    assert.equal(restored.r.goal.id, 'anger')
    assert.equal(restored.saves.length, 0)

    const ending = corridor({
      ...saves[0],
      cp: 7,
      flags: { ...saves[0].flags, anger: true, emotion: true, chen: true },
    }).r
    ending.interact(ending.goal)
    ending.solve('ending', 'C')
    if (!kept) {
      assert.equal(ending.mode, 'panel')
      ending.solve('ending', 'B')
    }
    assert.equal(ending.ending, kept ? 'C' : 'B')
  })
}

test('05 hand does not time out or carry a queued reply through a restart', () => {
  const initial = checkpoint(false)
  const { r, saves, tick, approach } = corridor(initial)
  approach(44.6)
  tick(15)
  assert.equal(r.mode, 'hand')
  tick(1, use)
  r.reset()
  assert.equal(r.mode, 'play')
  assert.equal(saves.length, 0)
  approach()
  tick(600)
  assert.equal(r.mode, 'hand')
  assert.equal(r.goal.id, 'empathy')
  assert.equal(saves.length, 0)
  tick(1, use)
  tick(360)
  assert.equal(r.goal.id, 'anger')
  assert.equal(saves.length, 1)
  assert.equal(saves[0].kept, false)
})

for (const early of ['near', 'entry']) {
  test('05 hand remembers one early E press at ' + early, () => {
    const { r, saves, tick, approach } = corridor(checkpoint(true))
    if (early === 'near') {
      approach(44.36)
      assert.equal(r.near?.id, 'empathy')
    } else {
      approach()
      assert.equal(r.mode, 'hand')
    }
    tick(1, use)
    assert.equal(r.mode, 'hand')
    assert.equal(saves.length, 0)
    tick(Math.floor(offerTime * 60) - 3)
    assert.ok(r.hand.response < 0, 'the echo should finish reaching out before the response')
    tick(5)
    assert.ok(r.hand.response >= 0)
    tick(360)
    assert.equal(r.mode, 'play')
    assert.ok(r.flags.empathy)
    assert.equal(saves.length, 1)
  })
}

test('05 holding right through the scene cannot walk the player off the next ledge', () => {
  const { r, saves, tick, approach } = corridor(checkpoint(true))
  approach()
  tick(180, { right: true })
  tick(1, { right: true, use: true })
  tick(480, { right: true })
  assert.equal(r.mode, 'play')
  assert.equal(r.deaths, 0)
  assert.equal(saves.length, 1)
  const x = r.x
  tick(1)
  tick(10, { right: true })
  assert.ok(r.x > x)
})

test('05 repeated E skips the hand aftermath without duplicating the fragment', () => {
  const { r, saves, tick, approach } = corridor(checkpoint(false))
  approach()
  tick(180)
  tick(1, use)
  tick(12, use)
  assert.equal(r.mode, 'hand')
  tick(75)
  tick(1, use)
  assert.equal(r.mode, 'play')
  assert.equal(r.goal.id, 'anger')
  tick(60, use)
  assert.equal(saves.length, 1)
  assert.ok(saves[0].flags.empathy)
})

test('05 a distant or stale empathy prompt cannot open the old dialogue or restart the hand', () => {
  const { r, saves, tick, approach } = corridor(checkpoint(true))
  const pickup = r.goal
  assert.equal(r.near, undefined)
  r.interact(pickup)
  assert.equal(r.mode, 'play')
  approach()
  tick(180)
  r.interact(pickup)
  tick(360)
  assert.equal(r.mode, 'hand')
  assert.equal(saves.length, 0)
  tick(1, use)
  tick(360)
  r.interact(pickup)
  assert.equal(r.mode, 'play')
  assert.equal(r.goal.id, 'anger')
  assert.equal(saves.length, 1)
})

for (const action of ['jump', 'roll']) {
  test('05 cannot bypass the hand with ' + action + ' or movement alone', () => {
    const { r, saves, tick } = corridor(checkpoint(false))
    tick(1, { right: true, [action]: true })
    tick(120, { right: true, scan: true })
    assert.equal(r.mode, 'hand')
    assert.ok(r.ground)
    tick(480, { right: true, jump: true, roll: true, scan: true })
    assert.equal(r.mode, 'hand')
    assert.equal(r.x, handStop)
    assert.equal(r.goal.id, 'empathy')
    assert.equal(saves.length, 0)
    assert.equal(r.deaths, 0)
  })
}
