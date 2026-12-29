import { clamp, ease } from '../../demo/src/run.js'
import { floorAt, levels, signal, endOptions, tapeSeconds, tapeFrames } from './levels.js'
import { isPowerBranch } from './power.js'

const dt60 = 1 / 60
const delayBuffer = 0.15
export const offerTime = 2.65
export const handCenter = levels[5].nodes.find((n) => n.id === 'empathy').x
export const handStart = levels[5].floors.find((s) => s.a <= handCenter && s.b >= handCenter).a
export const handStop = handCenter - 0.84
// One hex digit per tick. Only the four movement controls affect the upper rail.
function packMove({ left, right, jump, roll }) {
  return ((left ? 1 : 0) | (right ? 2 : 0) | (jump ? 4 : 0) | (roll ? 8 : 0)).toString(16)
}
function unpackMove(code) {
  const bits = parseInt(code, 16)
  return { left: bits & 1, right: bits & 2, jump: bits & 4, roll: bits & 8 }
}
export function safeState(data) {
  if (!data || data.v !== 2 || !Number.isInteger(data.ch) || data.ch < 2 || data.ch > 5) return null
  const { ch, cp, kept } = data,
    level = levels[ch]
  if (!Number.isInteger(cp) || !level.checks[cp] || typeof kept !== 'boolean') return null
  const flags = {}
  for (const n of level.nodes) {
    if (['imprint', 'record', 'exit', 'ending'].includes(n.type)) continue
    if (data.flags?.[n.id] === true) flags[n.id] = true
    if (!n.optional && n.x + 1.3 < level.checks[cp][0] && !flags[n.id]) return null
  }
  let missing = false
  for (const n of level.nodes.filter((a) => !a.optional)) {
    if (missing && flags[n.id]) return null
    if (!flags[n.id]) missing = true
  }
  if (ch === 4 && !flags.decision && !kept) return null
  const state = { v: 2, ch, cp, flags, kept }
  // Older saves with a completed circuit have no feed. Keep their original lamp cycle.
  if (ch === 2 && cp >= level.powerCheckpoint && flags.pass && isPowerBranch(data.powerBranch)) {
    state.powerBranch = data.powerBranch
    if (!flags.circuit && data.powerSeen === true) state.powerSeen = true
  }
  const route = data.route
  if (
    cp === level.bridge?.checkpoint &&
    typeof route === 'string' &&
    route.length === tapeFrames &&
    /^[0-9a-f]+$/.test(route)
  )
    state.route = route
  return state
}

export class Sector {
  constructor(ch, config, save = () => {}, data = null, kept = true) {
    const state = ch === data?.ch ? safeState(data) : null
    this.config = config
    this.save = () => {}
    this.ch = ch
    this.level = levels[ch]
    this.kept = state?.kept ?? kept
    this.cp = state?.cp ?? 0
    this.flags = state?.flags ?? {}
    this.powerBranch = state?.powerBranch ?? ''
    this.t = this.deaths = this.tries = 0
    this.reset()
    if (this.powerBranch && !this.flags.circuit) {
      // Power was committed, but the player left before the scene finished.
      this.x = this.goal.x
      this.say('circuit')
      if (state.powerSeen) this.line = 1
    }
    if (state?.route) {
      // Replay the inputs with the real switch and physics checks before enabling disk writes.
      this.interact(this.near)
      for (const code of state.route) this.step(dt60, unpackMove(code))
      this.reset()
    }
    this.save = save
  }
  reset(startRecording = false) {
    // While the new take is in progress, keep the last good take untouched in memory.
    const retry = this.bridge && !startRecording && this.confirmedRoute
    this.mode = 'play'
    const [x, , y = 0] = this.level.checks[this.cp]
    this.x = x
    this.y = y
    this.ground = true
    this.face = 1
    this.vx =
      this.vy =
      this.fx =
      this.jumps =
      this.slide =
      this.cool =
      this.walk =
      this.scan =
      this.buffer =
      this.coyote =
        0
    this.time = this.grip = this.flash = this.noteTime = this.delay = this.recording = this.playback = 0
    this.beamClock = 0
    this.cue = ''
    this.deadReason = ''
    this.falling = {}
    this.floor = null
    this.departure = null
    this.recovered = false
    this.tape = retry ? retry.tape : []
    this.hits = retry ? retry.hits : []
    this.route = retry ? retry.route : ''
    this.recorded = !!retry
    this.echo = retry ? this.tape[0] : null
    this.power = [0, 0]
    this.powerDuration = [0, 0]
    this.releaseDirection = false
    if (this.ch === 4) {
      // Restarting or loading a rooftop checkpoint begins a fresh attempt from here.
      this.pendingDelay = null
      for (const n of this.level.nodes) if (n.type === 'delay' && n.x >= x) delete this.flags[n.id]
    }
    this.hunter = x - 7
    this.waitForRun = !!this.chasing
    this.trail = []
    this.dialog = ''
    this.line = 0
    this.ending = ''
    this.hand = null
  }
  saveGame() {
    const data = { v: 2, ch: this.ch, cp: this.cp, flags: { ...this.flags }, kept: this.kept }
    if (this.bridge && this.recorded) data.route = this.route
    if (this.powerBranch) data.powerBranch = this.powerBranch
    if (this.dialog === 'circuit' && this.line > 0 && !this.flags.circuit) data.powerSeen = true
    this.save(data)
  }
  get goal() {
    return this.level.nodes.find((n) => {
      if (n.id === 'imprint') return !this.flags.sync && !this.echo
      if (n.id === 'route') return this.needsBridge && !this.recorded
      return !n.optional && !this.flags[n.id]
    })
  }
  get bridge() {
    const b = this.level.bridge
    return b && this.cp === b.checkpoint ? b : null
  }
  get onRail() {
    return !!this.bridge && this.recording > 0
  }
  get needsBridge() {
    return this.ch === 3 && this.flags.sync && this.cp <= this.level.bridge.checkpoint
  }
  get available() {
    const goal = this.goal
    if (this.needsBridge) return this.level.nodes.filter((n) => n.id === 'route')
    return this.level.nodes.filter((n) => {
      if (n.id === 'imprint') return n === goal
      if (n.id === 'route') return false
      return !this.flags[n.id] && n.x <= goal.x
    })
  }
  get near() {
    return this.available.find((n) => Math.abs(n.x - this.x) <= 1.65 && Math.abs(n.y - this.y) < 1.16)
  }
  get approachingHand() {
    return this.ch === 5 && this.x >= handStart && this.goal.id === 'empathy'
  }
  offerHand(requested) {
    this.hand = { from: this.x, requested, response: -1 }
    this.mode = 'hand'
    this.time = this.vx = this.scan = this.slide = this.fx = this.flash = 0
    this.face = 1
  }
  updateHand(dt, input) {
    const h = this.hand
    // An early press can request the response, but never cut off the ghost's own step.
    this.x = h.from + (handStop - h.from) * ease(this.time / 0.5)
    if (h.response < 0) {
      if (input.use) h.requested = true
      if (h.requested && this.time >= offerTime) h.response = 0
      return
    }
    h.response += dt
    if (h.response >= 5.5 || (input.use && h.response >= 1)) {
      this.hand = null
      this.releaseDirection = !!(input.right || input.left)
      this.complete('empathy')
      this.hint('已拾取共情　·　3 / 4')
    }
  }
  get chasing() {
    return this.ch === 4 && this.flags.radio && this.x < 85.5 && !this.flags.shadow
  }
  canPromptDelay(n) {
    if (this.waitForRun || this.pendingDelay || !this.chasing) return false
    // Only advertise an airborne press when the current descent reaches the roof in time.
    return this.ground || (!this.grip && this.vy < 0 && this.y - n.y <= -this.vy * delayBuffer)
  }
  resolveDelay(dt) {
    const pending = this.pendingDelay
    pending.remaining -= dt
    if (pending.remaining < 0 || !this.chasing || this.near !== pending.node) {
      this.pendingDelay = null
    } else if (this.ground) {
      this.pendingDelay = null
      this.interact(pending.node)
    }
  }
  get shortcut() {
    return this.level.shortcuts?.find(([a, b]) => this.hunter > a && this.hunter < b)
  }
  get zone() {
    return this.level.checks[this.cp][1]
  }
  get powerView() {
    return this.mode === 'dialog' && this.dialog === 'circuit' && this.line === 0 && this.powerBranch
  }
  get inPowerCorridor() {
    return this.powerBranch && this.flags.circuit && this.cp < this.level.observationCheckpoint
  }
  get lights() {
    return (this.level.lamps || []).map((b, i) => {
      if (this.powerBranch === 'service' && i === this.level.serviceLamp)
        return { pos: b[0], active: false, remain: 0, service: true }
      return signal(b, this.beamClock, i === 0 && this.flags.breaker, this.tries >= 2 ? 0.8 : 1)
    })
  }
  get pulse() {
    return (
      this.ch === 5 &&
      this.scan <= 0 &&
      this.t % 5 < 2.5 &&
      this.level.floors.some((s) => s.kind === 'float' && this.x >= s.a - 1.8 && this.x <= s.b + 0.6)
    )
  }
  hint(text, t = 3) {
    this.cue = text
    this.noteTime = t
  }
  die(reason) {
    if (this.mode !== 'play') return
    if (this.ch === 4) this.pendingDelay = null
    this.mode = 'dead'
    this.deadReason = reason
    this.deaths++
    this.tries++
    this.time = 0
  }
  checkpoint(i) {
    if (this.bridge && i > this.cp) {
      this.confirmedRoute = null
      this.recovered = false
      this.echo = null
      this.tape = []
      this.hits = []
      this.route = ''
      this.power.fill(0)
      this.recorded = false
      this.hint('ARIA　那天在玻璃另一边，替我开门的也是残影吗？', 3.6)
    }
    this.cp = i
    this.tries = 0
    this.flash = 1.9
    this.saveGame()
  }
  complete(id) {
    if (this.level.nodes.find((n) => n.id === id)?.type === 'exit') {
      this.mode = 'done'
      return
    }
    this.flags[id] = true
    this.mode = 'play'
    this.time = 0
    if (id === 'radio') {
      this.hunter = this.x - 7
      this.trail = []
    }
    if (id === 'shadow') this.hint('幽影已停止追击。前方的选择会改变结局。', 4)
    if (id === 'sync') this.echo = null
    this.saveGame()
  }
  say(id) {
    if (id === 'archive') {
      this.cue = ''
      this.noteTime = this.flash = 0
    }
    this.dialog = id
    this.mode = 'dialog'
    this.line = 0
    this.time = 0
  }
  finishDialog() {
    if (this.ending) {
      this.mode = 'credits'
      this.time = 0
      return
    }
    this.complete(this.dialog)
  }
  interact(n) {
    if (n.id === 'empathy') {
      if (this.mode === 'play' && this.approachingHand && this.ground && this.near === n) this.offerHand(true)
      return
    }
    if (n.type === 'delay') {
      if (this.flags[n.id]) return
      this.delay += 2.1
      this.complete(n.id)
      this.hint('干扰生效，幽影停滞 2 秒', 1.6)
      return
    }
    this.vx = this.slide = 0
    if (n.type === 'imprint') {
      this.scan = 0
      this.echo = { x: n.x, y: n.y, ground: true, face: 1 }
      return
    }
    if (n.type === 'record') {
      if (this.recording > 0) return
      const { checkpoint, lane } = this.level.bridge
      if (this.cp < checkpoint) this.checkpoint(checkpoint)
      // Normalize the start so the same controls produce the same route on Continue.
      this.reset(true)
      this.y = lane.y
      this.recording = tapeSeconds
      return
    }
    if (n.type === 'sync' && !this.echo) {
      this.hint('先在左侧蓝色踏板上留下残影。', 3)
      return
    }
    if (['talk', 'archive', 'exit', 'sync', 'feeling'].includes(n.type)) this.say(n.id)
    else {
      this.mode = 'panel'
      this.panel = n.type
    }
  }
  solve(type, answer) {
    if (this.mode !== 'panel' || type !== this.panel) return
    if (type === 'circuit') {
      if (this.goal.id !== 'circuit' || !isPowerBranch(answer)) return
      this.powerBranch = answer
      this.saveGame()
    }
    if (type === 'choice') {
      if (typeof answer !== 'boolean') return
      this.kept = answer
    }
    if (type === 'ending') {
      if (!endOptions(this.kept).includes(answer)) return
      this.ending = answer
      this.say(answer)
      return
    }
    this.say(this.goal.id)
  }
  powerBridge(frame, index) {
    const { pads, radius, hold } = this.bridge
    const drain = this.tries >= 2 && this.recorded ? dt60 * 0.8 : dt60
    for (let i = 0; i < pads.length; i++) {
      // A skipped 01 must not light 02, even on replay of a corrected take.
      const eligible = this.recorded ? index >= this.hits[i] : i <= this.hits.length
      if (eligible && frame.ground && Math.abs(frame.x - pads[i]) <= radius) {
        if (this.onRail && i === this.hits.length) this.hits.push(index)
        // Slow takes still allow a full 0.6 s to react after 02 comes on.
        const overlap = this.recorded && i === 0 ? (this.hits[1] - index + 1) * dt60 + 0.6 : 0
        this.powerDuration[i] = this.power[i] = Math.max(hold, overlap)
      } else this.power[i] = Math.max(0, this.power[i] - drain)
    }
  }
  updateTape(input) {
    if (this.recording > 0) {
      const { x, y, face, vx, vy, ground, walk, slide } = this
      const frame = { x, y, face, vx, vy, ground, walk, slide }
      this.route += packMove(input)
      this.tape.push(frame)
      this.powerBridge(frame, this.tape.length - 1)
      this.recording = (tapeFrames - this.tape.length) * dt60
      if (!this.recording) {
        const missed = this.hits.length + 1
        const success = this.hits.length === this.bridge.pads.length
        if (success) this.confirmedRoute = { tape: this.tape, hits: this.hits, route: this.route }
        this.reset()
        this.releaseDirection = !!(input.left || input.right)
        if (success) {
          this.saveGame()
          this.flash = 1.9
        } else if (this.recorded) {
          this.recovered = true
          this.hint('漏踩了 0' + missed + '，已恢复上次路线', 3)
        } else this.hint('漏踩了 0' + missed + '。重新录制，沿上层向右跑。', 4)
      }
      return
    }
    if (this.recorded) {
      const index = this.playback++ % this.tape.length
      this.echo = this.tape[index]
      this.powerBridge(this.echo, index)
    }
  }
  bridgeFall() {
    const d = this.departure
    const prefix = '路线已保留。'
    if (!d) return prefix + '跟着残影再试一次。'
    if (d.expired && !d.jumped) return prefix + '桥面已熄灭，金色光条耗尽前起跳。'
    if (!d.forward) return prefix + '跟着残影向右跳。'
    if (d.pad === 1) return prefix + '最后一跳，从 02 右侧白箭头跳向对岸。'
    if (d.pad === 0) return prefix + (d.dark ? '走到 01 右侧，等 02 亮起再跳。' : '从 01 右侧白箭头跳向 02。')
    return prefix + (d.dark ? '等 01 亮起，再从岸边起跳。' : '跑到岸边，起跳到 01。')
  }
  chase(dt) {
    if (!this.chasing) return
    this.trail.push({ x: this.x, y: this.y })
    if (this.trail.length > 220) this.trail.shift()
    if (this.delay > 0) {
      this.delay -= dt
      return
    }
    // A short cut on the rear catwalk stops players from simply outrunning the pursuit.
    const surge = this.shortcut
    const lead = this.x - this.hunter
    const pace = (surge ? 6.75 : 4.96) + clamp((lead - 6) * 1.44, 0, 6)
    this.hunter += dt * (this.tries >= 2 ? pace * 0.74 : pace)
    if (this.x - this.hunter < 0.62) this.die('幽影追上了你。经过橙色装置时调查，能暂时拖住她。')
  }
  step(dt, input = {}) {
    this.time += dt
    if (this.mode === 'hand') {
      this.updateHand(dt, input)
      return
    }
    if (this.mode === 'dead') {
      if (this.time >= 1.32) {
        this.reset()
        this.releaseDirection = !!this.bridge && !!(input.left || input.right)
      }
      return
    }
    if (this.mode === 'credits') {
      if (this.time >= 5.4 || (input.use && this.time > 1)) this.mode = 'done'
      return
    }
    if (this.mode !== 'play') return
    if (this.waitForRun) {
      if (!input.left && !input.right) return
      this.waitForRun = false
    }
    this.t += dt
    this.beamClock += dt * (this.tries >= 2 ? 0.8 : 1)
    this.flash -= dt
    this.noteTime -= dt
    if (this.noteTime <= 0) this.cue = ''
    if (input.use) {
      const n = this.near
      if (n && this.ground) {
        this.interact(n)
        if (this.mode !== 'play') return
      } else if (this.chasing && n?.type === 'delay') {
        this.pendingDelay = { node: n, remaining: delayBuffer }
      }
    }
    this.scan = this.bridge ? 0 : input.scan && this.ch !== 4 ? 3.25 : Math.max(0, this.scan - dt)
    this.fx = Math.max(0, this.fx - 2 * dt)
    this.updateTape(input)
    this.chase(dt)
    if (this.mode !== 'play') return
    if (!input.left && !input.right) this.releaseDirection = false
    const support = this.bridge && this.recorded && this.ground && this.level.floors[this.floor]
    this.move(dt, this.releaseDirection ? {} : input)
    if (this.pendingDelay) this.resolveDelay(dt)
    // The character can drift past the next platform before the fall is registered.
    // Remember the launch surface, including power on the exact frame of departure.
    if (support && !this.ground) {
      const pad = support.pad
      this.departure = {
        pad,
        expired: pad != null && !this.power[pad],
        dark: pad !== 1 && !this.power[pad === 0 ? 1 : 0],
        forward: this.vx >= 0 && support.a < this.bridge.lane.b,
        jumped: this.jumps > 0,
      }
    } else if (this.ground) this.departure = null
    else if (this.departure && this.jumps) this.departure.jumped = true
    for (const b of this.lights) {
      if (b.active && !this.slide && Math.abs(this.x - b.pos) < 0.63) {
        this.die('触碰警戒光束。按 Q 看倒计时，或在光束前滑铲。')
        return
      }
    }
    if (this.ground && !this.onRail) {
      const { checks, bridge } = this.level
      for (let i = this.cp + 1; i < checks.length && this.x >= checks[i][0]; i++)
        if (this.goal.x > checks[i][0] || (i === bridge?.checkpoint && this.needsBridge)) this.checkpoint(i)
      if (this.approachingHand && (this.x >= handStop || (this.near && Math.abs(this.vx) < 0.15)))
        this.offerHand(!!input.use)
    }
  }
  move(dt, input) {
    const dir = Number(!!input.right) - Number(!!input.left)
    if (this.grip > 0) {
      this.grip -= dt
      this.y = floorAt(this.edge, this).y - 0.85 * ease(this.grip / 0.3)
      this.x = this.edge.a + 0.24 - 0.52 * ease(this.grip / 0.3)
      if (this.grip <= 0) {
        this.ground = true
        this.jumps = 0
      }
      return
    }
    const previous = this.y
    this.cool -= dt
    this.slide = Math.max(0, this.slide - dt)
    if (dir && !this.slide) this.face = dir
    if (input.roll && this.cool <= 0 && this.ground) {
      this.slide = 0.52
      this.cool = 0.88
    }
    // Permit a jump out of a slide at a ledge, but never inside a shutter.
    if (
      input.jump &&
      this.slide > 0 &&
      this.slide < 0.28 &&
      !this.level.shutters?.some((x) => Math.abs(this.x - x) < 0.88)
    )
      this.slide = 0
    const speed = this.chasing ? 5.12 : this.kept ? 4.36 : 4.96
    const approach = this.approachingHand && this.ground && !input.jump && dir > 0
    const target = this.slide ? 7.5 * this.face : dir * speed * (approach ? 0.44 : 1)
    this.vx += (target - this.vx) * Math.min(1, dt * (this.slide ? 36 : this.ground ? 18 : 10))
    if (this.pulse && !this.ground) this.vx += dt * 10
    this.buffer = input.jump ? this.config.PLAYER_JUMP_BUFFER_TIME / 60 : this.buffer - dt
    this.coyote = this.ground ? 0.105 : this.coyote - dt
    if (this.buffer > 0 && !this.slide && (this.coyote > 0 || this.jumps < this.config.PLAYER_MAX_JUMPS)) {
      this.vy = this.coyote > 0 ? 7.95 : 6.65
      this.jumps++
      this.coyote = this.buffer = 0
      this.ground = false
    }
    const lane = this.onRail ? this.bridge.lane : null
    this.x = clamp(
      this.x + this.vx * dt,
      lane ? lane.a + 0.4 : this.cp ? this.level.checks[this.cp][0] - 2.2 : -1,
      lane ? lane.b - 0.5 : this.approachingHand ? handStop : this.goal.x + 1.18,
    )
    for (const x of this.level.shutters || []) {
      if (this.x > x - 0.59 && this.x < x + 0.8) {
        if (!this.slide) {
          this.x = dir < 0 ? x + 0.8 : x - 0.59
          this.vx = 0
        } else this.slide = Math.max(this.slide, 0.12)
      }
    }
    this.vy = Math.max(-15, this.vy - 19.6 * dt)
    this.y += this.vy * dt
    const grounded = this.ground
    this.ground = false
    this.floor = null
    for (const s of lane ? [lane] : this.level.floors) {
      if (this.x < s.a - 0.16 || this.x > s.b + 0.16) continue
      const { present, y } = floorAt(s, this)
      if (!present) continue
      if (this.vy <= 0 && previous >= y - 0.022 && this.y <= y + 0.021) {
        if (!grounded && this.vy < -4) this.fx = 0.3
        this.ground = true
        this.vy = this.jumps = 0
        this.floor = s.id
        this.y = y
        if (s.kind === 'break') this.falling[s.id] ??= this.t
      } else if (
        this.vy < 0 &&
        this.vx > 0 &&
        this.x < s.a + 0.12 &&
        this.y < y &&
        this.y > y - 0.9 &&
        s.kind !== 'blink' &&
        s.kind !== 'echo'
      ) {
        this.grip = 0.3
        this.edge = s
        this.vy = 0
      }
    }
    if (this.ground) this.walk += Math.abs(this.vx) * dt * 3.65
    if (this.y < -3.7) {
      if (this.bridge) this.die(this.bridgeFall())
      else
        this.die(this.ch === 3 ? '数据层失去连接，按住 Q 固定浮台再起跳。' : '坠入裂缝，可以在空中再次跳跃。')
    }
  }
}
