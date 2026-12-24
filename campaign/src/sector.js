import { clamp, ease } from '../../demo/src/run.js'
import { floorAt, levels, signal, endOptions } from './levels.js'

const dt60 = 1 / 60
export function safeState(data) {
  if (!data || data.v !== 2 || !Number.isInteger(data.ch) || data.ch < 2 || data.ch > 5) return null
  const { ch, cp, kept } = data,
    level = levels[ch]
  if (!Number.isInteger(cp) || !level.checks[cp] || typeof kept !== 'boolean') return null
  const flags = {}
  for (const n of level.nodes) {
    if (n.type === 'record' || n.type === 'exit' || n.type === 'ending') continue
    if (data.flags?.[n.id] === true) flags[n.id] = true
    if (!n.optional && n.x + 1.3 < level.checks[cp][0] && !flags[n.id]) return null
  }
  let missing = false
  for (const n of level.nodes.filter((a) => !a.optional)) {
    if (missing && flags[n.id]) return null
    if (!flags[n.id]) missing = true
  }
  if (ch === 4 && !flags.decision && !kept) return null
  return { v: 2, ch, cp, flags, kept }
}

export class Sector {
  constructor(ch, config, save = () => {}, data = null, kept = true) {
    const state = ch === data?.ch ? safeState(data) : null
    this.config = config
    this.save = save
    this.ch = ch
    this.level = levels[ch]
    this.kept = state?.kept ?? kept
    this.cp = state?.cp ?? 0
    this.flags = state?.flags ?? {}
    this.t = this.deaths = this.tries = 0
    this.reset()
  }
  reset() {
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
    this.tape = []
    this.echo = null
    this.recorded = false
    this.hunter = x - 7
    this.trail = []
    this.dialog = ''
    this.line = 0
    this.ending = ''
  }
  saveGame() {
    this.save({ v: 2, ch: this.ch, cp: this.cp, flags: { ...this.flags }, kept: this.kept })
  }
  get goal() {
    return this.level.nodes.find((a) => !a.optional && !this.flags[a.id])
  }
  get available() {
    return this.level.nodes.filter(
      (n) => !this.flags[n.id] && n.x <= this.goal.x && !(n.id === 'record' && this.flags.sync),
    )
  }
  get near() {
    return this.available.find((n) => Math.abs(n.x - this.x) <= 1.65 && Math.abs(n.y - this.y) < 1.16)
  }
  get chasing() {
    return this.ch === 4 && this.flags.radio && this.x < 85.5 && !this.flags.shadow
  }
  get shortcut() {
    return this.level.shortcuts?.find(([a, b]) => this.hunter > a && this.hunter < b)
  }
  get zone() {
    return this.level.checks[this.cp][1]
  }
  get lights() {
    return (this.level.lamps || []).map((b, i) =>
      signal(b, this.beamClock, i === 0 && this.flags.breaker, this.tries >= 2 ? 0.8 : 1),
    )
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
    this.mode = 'dead'
    this.deadReason = reason
    this.deaths++
    this.tries++
    this.time = 0
  }
  checkpoint(i) {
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
    if (id === 'sync') {
      this.echo = null
      this.tape = []
      this.recorded = false
    }
    this.saveGame()
  }
  say(id) {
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
    if (n.type === 'delay') {
      this.delay += 2.1
      this.complete(n.id)
      this.hint('干扰生效，幽影停滞 2 秒', 1.6)
      return
    }
    this.vx = this.slide = 0
    if (n.type === 'record') {
      if (this.recording > 0) return
      this.echo = null
      this.recorded = false
      this.tape = []
      this.recording = 5
      this.hint('站在左侧蓝色踏板上，等待残影出现。', 5)
      return
    }
    if (n.type === 'sync' && (!this.recorded || Math.abs(this.echo.x - 52) > 1.65 || !this.echo.ground)) {
      this.hint('左侧踏板未压住。回到蓝色踏板录制静止的自己。', 4)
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
  updateTape() {
    if (this.recording > 0) {
      const { x, y, face, vx, vy, ground, walk, slide } = this
      this.tape.push({ x, y, face, vx, vy, ground, walk, slide })
      this.recording = Math.max(0, 5 - this.tape.length * dt60)
      if (!this.recording) {
        this.recorded = true
        this.playback = 0
        this.hint('蓝色残影正在循环。现在去右侧踏板同步。', 4)
      }
    }
    if (this.recorded) this.echo = this.tape[this.playback++ % this.tape.length]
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
    if (this.mode === 'dead') {
      if (this.time >= 1.32) this.reset()
      return
    }
    if (this.mode === 'credits') {
      if (this.time >= 5.4 || (input.use && this.time > 1)) this.mode = 'done'
      return
    }
    if (this.mode !== 'play') return
    this.t += dt
    this.beamClock += dt * (this.tries >= 2 ? 0.8 : 1)
    this.flash -= dt
    this.noteTime -= dt
    if (this.noteTime <= 0) this.cue = ''
    if (input.use && this.near && this.ground) {
      this.interact(this.near)
      if (this.mode !== 'play') return
    }
    this.scan = input.scan && this.ch !== 4 ? 3.25 : Math.max(0, this.scan - dt)
    this.fx = Math.max(0, this.fx - 2 * dt)
    this.updateTape()
    this.chase(dt)
    if (this.mode !== 'play') return
    this.move(dt, input)
    for (const b of this.lights) {
      if (b.active && !this.slide && Math.abs(this.x - b.pos) < 0.63) {
        this.die('触碰警戒光束。按 Q 看倒计时，或在光束前滑铲。')
        return
      }
    }
    if (this.ground) {
      const checks = this.level.checks
      for (let i = this.cp + 1; i < checks.length; i++)
        if (this.x >= checks[i][0] && this.goal.x > checks[i][0]) this.checkpoint(i)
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
    const target = this.slide ? 7.5 * this.face : dir * speed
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
    this.x = clamp(
      this.x + this.vx * dt,
      this.cp ? this.level.checks[this.cp][0] - 2.2 : -1,
      this.goal.x + 1.18,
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
    for (const s of this.level.floors) {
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
        s.kind !== 'blink'
      ) {
        this.grip = 0.3
        this.edge = s
        this.vy = 0
      }
    }
    if (this.ground) this.walk += Math.abs(this.vx) * dt * 3.65
    if (this.y < -3.7)
      this.die(this.ch === 3 ? '数据层失去连接，按住 Q 固定浮台再起跳。' : '坠入裂缝，可以在空中再次跳跃。')
  }
}
