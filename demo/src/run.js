// World units are metres. The collision plane is z=0. All timings in seconds.
export const surfaces = [
  [-24, 6, 0],
  [8.1, 20, 0],
  [22.3, 26, 0.7],
  [28, 35, 1],
  [37.6, 41.9, 0.9, 'ice'],
  [44.3, 48, 0.5, 'ice'],
  [50.6, 54, 1, 'ice'],
  [56.7, 64, 0],
  [64, 145, 0, 'steel'],
  [109, 112, 1.45, 'upper'],
  [113, 129, 2.8, 'upper'],
  [145, 151, 0, 'steel'],
  [153.3, 160, 0.25, 'steel'],
  [162, 168.2, 0, 'steel'],
  [170.3, 201, 0, 'steel'],
].map(([a, b, y, kind = 'snow'], id) => ({ a, b, y, kind, id }))

export const checkpoints = [2.1, 17.8, 32, 59, 89, 105, 132, 143, 181]
export const terminals = [
  [14, '连接求救信标', 'beacon'],
  [61, '读取陈维的便签', 'note'],
  [78, '核验门禁', 'mirror'],
  [92, '读取工作日志', 'journal'],
  [100, '接入便携扫描器', 'scan'],
  [120, '提取封存记录', 'extra', 2.8],
  [140, '启动隔离门', 'run'],
  [189, '回放监控', 'end'],
]
export const beams = [
  { x: 115, period: 5, shift: 0 },
  { x: 126, period: 4.5, shift: 1.7 },
  { x: 135, period: 5.3, shift: 2.5 },
]
export function beamState(b, t) {
  const phase = (t + b.shift) % b.period
  const active = phase < b.period * 0.49
  return {
    active,
    remain: (active ? b.period * 0.49 : b.period) - phase,
    pos: b.x + 0.85 * Math.sin(phase * 2.3),
  }
}
export const clamp = (a, b, c) => Math.max(b, Math.min(a, c))
export const ease = (v) => {
  v = clamp(v, 0, 1)
  return v * v * (3 - 2 * v)
}
const stages = [
  '外部冰原',
  '迎风坡',
  '断裂冰桥',
  '入口平台',
  '研究站内廊',
  '安保区',
  '隔离区',
  '撤离栈桥',
  '值班室',
]
export const stageName = (i) => stages[i]
const required = { 1: ['beacon'], 4: ['mirror'], 5: ['scan'], 7: ['run'], 8: ['clear'] }
export function restore(saved) {
  if (!saved || !Number.isInteger(saved.cp) || !checkpoints[saved.cp] || saved.version !== 1) return null
  const flags = {}
  for (const f of ['beacon', 'note', 'mirror', 'journal', 'scan', 'extra', 'run', 'clear']) {
    if (saved.flags?.[f] === true) flags[f] = true
  }
  for (const [i, list] of Object.entries(required))
    if (saved.cp >= +i && list.some((f) => !flags[f])) return null
  if (
    (flags.run && saved.cp < 7) ||
    (flags.clear && saved.cp !== 8) ||
    (flags.scan && !flags.mirror) ||
    (flags.mirror && !flags.beacon)
  )
    return null
  return { cp: saved.cp, flags, version: 1 }
}
export class Run {
  constructor(config, save = () => {}, saved = null) {
    this.config = config
    this.save = save
    const data = restore(saved)
    this.cp = data?.cp || 0
    this.flags = data?.flags || {}
    this.t = 0
    this.rescued = false
    this.elapsed = 0
    this.deaths = 0
    this.tries = 0
    this.cue = ''
    this.reset()
  }
  reset() {
    this.x = checkpoints[this.cp]
    this.y = this.cp === 2 ? 1 : 0
    this.vx = this.vy = this.slide = this.cool = this.walk = this.scan = this.exposed = this.hold = 0
    this.jumps = this.air = this.buffer = this.coyote = this.flash = this.lock = this.grip = 0
    this.face = 1
    this.ground = true
    this.falling = {}
    this.mode = 'play'
    this.time = 0
    this.target = null
    this.timer = this.cp === 7 ? this.limit : 0
    this.fx = 0
    this.rescue = 0
    this.beamClock = 0
    this.triggered = false
    this.deadReason = ''
    this.cue = ''
    this.noteTime = 0
  }
  get sweep() {
    return 139 + ((this.limit - this.timer) * 39) / this.limit
  }
  get limit() {
    return this.tries >= 2 ? 19 : 13
  }
  get wind() {
    return this.x > 19.3 && this.x < 31 && this.t % 5 < 2.5
  }
  get near() {
    return terminals.find(
      ([x, , id, y = 0]) => Math.abs(x - this.x) < 1.95 && Math.abs(this.y - y) < 1.2 && !this.flags[id],
    )
  }
  get sprint() {
    return !!this.flags.run && !this.flags.clear
  }
  checkpoint(i) {
    if (i <= this.cp) return
    this.cp = i
    this.tries = 0
    this.saveGame()
    this.flash = 2.1
  }
  saveGame() {
    this.save({ version: 1, cp: this.cp, flags: { ...this.flags } })
  }
  hint(message, duration = 3) {
    this.cue = message
    this.noteTime = duration
  }
  die(reason) {
    if (this.mode !== 'play') return
    this.mode = 'dead'
    this.deadReason = reason
    this.time = 0
    this.tries++
    this.deaths++
  }
  interact() {
    const near = this.near
    if (!near || !this.ground) return
    const [, , id] = near
    this.vx = this.slide = 0
    this.time = 0
    this.face = 1
    this.cue = ''
    if (id === 'mirror' || id === 'end') {
      this.mode = id
      this.x = near[0]
      return
    }
    this.mode = 'dialog'
    this.dialog = id
    this.line = 0
  }
  finishDialog() {
    const id = this.dialog
    this.flags[id] = true
    this.mode = 'play'
    if (id === 'scan') this.hint('轻点 Q 预判光束，长按 1.5 秒接通上层栈道。', 5)
    if (id === 'run') {
      this.checkpoint(7)
      this.reset()
      return
    }
    this.saveGame()
  }
  step(dt, input = {}) {
    this.time += dt
    if (this.mode === 'dead') {
      if (this.time >= 1.32) this.reset()
      return
    }
    if (this.mode === 'mirror') {
      if (this.time >= 8.6 || (input.use && this.time > 2.2)) {
        this.flags.mirror = true
        this.mode = 'play'
        this.saveGame()
        this.hint('ARIA    刚才……我明明站着没动。', 4)
      }
      return
    }
    if (this.mode === 'end') {
      if (this.time >= 12 || (input.use && this.time > 6)) this.mode = 'done'
      return
    }
    if (this.mode !== 'play') return
    this.t += dt
    this.beamClock += dt
    this.elapsed += dt
    this.noteTime -= dt
    if (this.noteTime <= 0) this.cue = ''
    this.flash -= dt
    this.fx = Math.max(0, this.fx - dt * 2)
    if (input.use && this.near && this.ground) {
      this.interact()
      return
    }
    this.scan = Math.max(0, this.scan - dt)
    this.exposed = Math.max(0, this.exposed - dt)
    if (input.scan && this.flags.scan && !this.flags.run) {
      this.scan = 2.8
      this.hold = Math.min(1.5, this.hold + dt)
      if (this.hold >= 1.5 && !this.triggered) {
        this.triggered = true
        this.exposed = 2.8
        this.target = this.x
        this.flags.link = true
        this.hint('深扫暴露位置！离开红色锁定区', 2.5)
      }
    } else {
      this.hold = 0
      this.triggered = false
    }
    if (this.exposed > 0 && this.exposed < 0.8 && Math.abs(this.x - this.target) < 1.25 && !this.slide) {
      this.die('扫描信号暴露了你的位置，锁定后立即离开')
      return
    }
    if (this.sprint) {
      this.timer -= dt
      if (this.sweep > this.x || this.timer <= 0) {
        this.die('被扫描幕追上，连续跳过缺口后滑铲')
        return
      }
    }
    // A single forgiving catch at the tutorial jump. Other gaps use checkpoints.
    if (this.rescue > 0) {
      this.rescue = Math.max(0, this.rescue - dt)
      const f = 1 - this.rescue / 0.74
      this.x = this.dropX + (8.8 - this.dropX) * ease(f)
      this.y = -1.4 + 1.4 * f + 1.19 * Math.sin(Math.PI * f)
      this.vy = 0
      if (!this.rescue) {
        this.ground = true
        this.jumps = 0
      }
      return
    }
    const prev = this.y
    const dir = Number(!!input.right) - Number(!!input.left)
    if (this.grip > 0) {
      this.grip -= dt
      this.y = this.edge.y - 0.85 * ease(this.grip / 0.3)
      this.x = this.edge.a + 0.24 - 0.52 * ease(this.grip / 0.3)
      if (this.grip <= 0) {
        this.ground = true
        this.jumps = 0
      }
      return
    }
    this.cool -= dt
    this.slide = Math.max(0, this.slide - dt)
    if (dir && !this.slide) this.face = dir
    if (input.roll && this.cool <= 0 && this.ground) {
      this.slide = 0.52
      this.cool = 0.88
    }
    const speed = this.sprint ? 5.05 : 4.25
    const target = this.slide ? 7.5 * this.face : dir * speed
    this.vx += (target - this.vx) * Math.min(1, dt * (this.slide ? 36 : this.ground ? 18 : 10))
    if (this.wind && this.vx > 0) this.vx += dt * 9
    this.buffer = input.jump ? this.config.PLAYER_JUMP_BUFFER_TIME / 60 : this.buffer - dt
    this.coyote = this.ground ? 0.105 : this.coyote - dt
    if (this.buffer > 0 && !this.slide && (this.coyote > 0 || this.jumps < this.config.PLAYER_MAX_JUMPS)) {
      this.vy = this.coyote > 0 ? 7.95 : 6.65
      this.jumps++
      this.coyote = this.buffer = 0
      this.ground = false
    }
    this.x += this.vx * dt
    this.x = clamp(this.x, this.cp === 0 ? -1 : checkpoints[this.cp] - (this.cp === 8 ? 3 : 2.4), 190)
    if (!this.flags.beacon) this.x = Math.min(this.x, 15.3)
    if (!this.flags.mirror) this.x = Math.min(this.x, 78.35)
    if (!this.flags.scan) this.x = Math.min(this.x, 101.2)
    if (!this.flags.run) this.x = Math.min(this.x, 141.3)
    if (this.sprint && this.x >= 175.45 && this.x < 177.3 && !this.slide) {
      this.x = 175.45
      this.vx = 0
    }
    if (this.slide && this.x > 175.45 && this.x < 177.3) this.slide = Math.max(0.12, this.slide)
    this.vy = Math.max(-15, this.vy - 19.6 * dt)
    this.y += this.vy * dt
    const wasGround = this.ground
    this.ground = false
    this.floor = null
    for (const s of surfaces) {
      if (s.kind === 'upper' && !this.flags.link) continue
      if (this.t - this.falling[s.id] > 0.98) continue
      if (this.x < s.a - 0.16 || this.x > s.b + 0.16) continue
      if (this.vy <= 0 && prev >= s.y - 0.001 && this.y <= s.y) {
        if (!wasGround && this.vy < -4) this.fx = 0.3
        this.ground = true
        this.vy = this.air = this.jumps = 0
        this.y = s.y
        this.floor = s.id
        if (s.kind === 'ice') this.falling[s.id] ??= this.t
      } else if (
        !this.ground &&
        this.vy < 0 &&
        this.vx > 0 &&
        this.x < s.a + 0.12 &&
        this.y < s.y &&
        this.y > s.y - 0.9 &&
        s.kind !== 'upper'
      ) {
        this.grip = 0.3
        this.edge = s
        this.vy = 0
      }
    }
    if (this.ground) this.walk += Math.abs(this.vx) * dt * 3.65
    else this.air += dt
    if (!this.rescued && this.cp === 0 && this.x > 5.9 && this.x < 9.3 && this.y <= -1.4) {
      this.rescued = true
      this.rescue = 0.74
      this.dropX = this.x
      this.hint('下方检修网接住了你。空中还能再跳两次。')
      return
    }
    if (this.y < -3.7) {
      this.die(this.x > 35 && this.x < 57 ? '冰面碎裂了，落地后立即起跳' : '坠入裂缝，可以在空中再次跳跃')
      return
    }
    for (const b of beams) {
      const { active, pos } = beamState(b, this.beamClock)
      if (
        active &&
        !this.slide &&
        !(this.flags.link && b.x < 130 && this.y >= 2.55) &&
        Math.abs(pos - this.x) < 0.68
      ) {
        this.die('被探照灯发现，等光束熄灭或滑铲穿过')
        return
      }
    }
    if (this.x > 178.1 && this.sprint) {
      this.flags.clear = true
      this.checkpoint(8)
      this.scan = this.exposed = 0
      this.hint('SILO    隔离完成。', 2.8)
    }
    if (this.ground && this.y <= 1.1) {
      for (let i = this.cp + 1; i < checkpoints.length; i++) {
        if (this.x >= checkpoints[i] && (!required[i] || required[i].every((f) => this.flags[f])))
          this.checkpoint(i)
      }
    }
  }
}
