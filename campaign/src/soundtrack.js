// Read the same state as the HUD. Audio never advances a level or writes a game save.
export const themes = ['ice', 'plant', 'echo', 'roof', 'light']
const shards = new Set(['curiosity', 'fear', 'anger'])
const clamp = (x) => Math.max(0, Math.min(1, x))

export function mixFor(run, home, popup) {
  const ch = run.ch || 1
  const chasing = !!run.chasing
  const blocked = chasing && run.delay > 0
  const pressure =
    chasing && !blocked && !run.waitForRun && run.mode !== 'dead' ? clamp((8 - (run.x - run.hunter)) / 7) : 0
  const quiet = run.mode === 'dialog' || run.mode === 'panel' || run.mode === 'hand' || popup === 'puzzle'
  let level = home ? 0.58 : 1
  if (chasing) level = blocked ? 0.42 : 0.84 + 0.32 * pressure
  if (run.mode === 'dead') level = 0.17
  else if (quiet) level *= 0.49
  else if (run.mode === 'done') level *= 0.65
  else if (run.sprint) level = 1.13
  const outside = ch === 1 && (run.x < 64 || (run.x >= 145 && run.x < 176))
  const wind = ch === 4 ? (chasing ? 0.2 : 0.3) : outside ? (run.wind ? 0.45 : 0.27) : 0
  return {
    track: chasing ? 'chase' : themes[ch - 1],
    level,
    wind: quiet ? wind * 0.55 : wind,
    pressure,
    cutoff: blocked ? 640 : run.mode === 'dead' ? 440 : chasing ? 6500 + pressure * 12500 : 20000,
  }
}

// Edge detection keeps a held key or a repeated render from replaying the sound.
export class Cues {
  constructor(play) {
    this.play = play
  }
  update(r, pressure) {
    const prev = this.last
    const ch = r.ch || 1
    const s = {
      run: r,
      mode: r.mode,
      x: r.x,
      slide: r.slide > 0,
      jumps: r.jumps,
      scan: r.scan > 0,
      fx: r.fx,
      exposed: r.exposed > 0,
      cp: r.cp,
      sprint: !!r.sprint,
      recording: r.recording > 0,
      recorded: !!r.recorded,
      echo: !!r.echo,
      powered: r.bridge ? r.power.map((p) => p > 0) : null,
      chasing: !!r.chasing,
      jammed: r.delay > 0,
      shortcut: !!r.shortcut,
      floor: r.floor,
      cue: r.cue,
      cable: r.flags?.cable,
      jam: r.flags?.jam,
      reaching: r.mode === 'hand' && r.time >= 1.25,
      response: r.hand?.response ?? -1,
    }
    this.last = s
    const play = this.play
    if (prev?.run !== r || (prev.mode === 'dead' && s.mode === 'play')) {
      this.nextBeat = r.t
      this.travel = 0
      this.warning = -1
      return
    }
    if (prev.mode !== s.mode) {
      if (prev.mode === 'hand' && r.flags.empathy) play('crystal', 0.39)
      if (s.mode === 'dead') play('fail', 0.55)
      if ((s.mode === 'done' && prev.mode !== 'credits') || s.mode === 'credits') play('crystal', 0.32, 0.86)
      if (s.mode === 'mirror' || s.mode === 'end') play('scan', 0.24, 0.74)
      if (s.mode === 'panel') play('click', 0.43)
      if (s.mode === 'dialog' && prev.mode !== 'panel') {
        if (shards.has(r.dialog)) play('crystal', 0.54)
        else if (r.dialog === 'sync') play('confirm', 0.32)
        else if (r.dialog === 'replay') play('scan', 0.21, 0.78)
        else play('click', 0.46)
      }
    }
    if (s.reaching && !prev.reaching) play('metal', 0.16, 0.78, 0.28)
    if (s.response >= 0 && prev.response < 0 && !r.kept) play('scan', 0.3, 0.82)
    if (s.response >= 1.4 && prev.response < 1.4) {
      if (r.kept) play('heart', 0.74, 0.9)
      else play('confirm', 0.24, 1.16)
    }
    if (s.mode !== 'play') return
    if (s.chasing && !prev.chasing) {
      play('impact', 0.64)
      this.nextBeat = r.t + 0.35
    }
    if (!s.chasing && prev.chasing) play('jump', 0.41, 0.8)
    if (s.jammed && !prev.jammed) {
      if (s.cable && !prev.cable) play('crack', 0.65, 0.78)
      else if (s.jam && !prev.jam) play('scan', 0.31, 0.9)
      else play('gate', 0.57)
    }
    if (s.chasing && !s.jammed) {
      if (s.shortcut && !prev.shortcut) play('alert', 0.21, 1.12, -0.55)
      if (pressure > 0 && r.t >= this.nextBeat) {
        play('heart', 0.26 + 0.82 * pressure, 1 + 0.18 * pressure)
        this.nextBeat = r.t + 0.94 - 0.49 * pressure
      }
    }
    if (s.sprint && !prev.sprint) play('alert', 0.29)
    if (s.exposed && !prev.exposed) play('alert', 0.32, 1.12)
    if (s.scan && !prev.scan) play('scan', 0.17, 1.35)
    if (s.recording && !prev.recording) play('confirm', 0.27, 0.87)
    if (s.echo && !prev.echo && !r.recovered) play('crystal', 0.45)
    if (s.powered) {
      if (prev.recording && !s.recording && (!s.recorded || r.recovered)) play('error', 0.26)
      s.powered.forEach((on, i) => {
        if (on && !prev.powered?.[i]) play('confirm', 0.27, i === 0 ? 0.96 : 1.25, i === 0 ? -0.3 : 0.3)
      })
    }
    if (ch === 3 && s.cue !== prev.cue && s.cue && s.recorded === prev.recorded && r.near?.id === 'sync')
      play('error', 0.24, 0.67)
    if (s.cp > prev.cp && !s.chasing) play('confirm', 0.14, 1.14)
    if (ch === 2) {
      // Warn just before a nearby patrol light reactivates, once per cycle.
      const i = r.lights.findIndex(
        (b, j) =>
          !b.service &&
          !(j === 0 && r.flags.breaker) &&
          !b.active &&
          b.remain < 0.55 &&
          Math.abs(b.pos - r.x) < 3.5,
      )
      if (i >= 0 && i !== this.warning) play('alert', 0.18, 1.25)
      this.warning = i
    }
    if (s.jumps > prev.jumps) play('jump', 0.16, 1.62 + 0.15 * s.jumps)
    if (s.slide && !prev.slide) play('slide', 0.55)
    if (s.floor != null && s.floor !== prev.floor && r.falling[s.floor] != null) play('crack', 0.62)
    else if (r.fx > prev.fx) play('land', 0.54)
    const dx = Math.abs(s.x - prev.x)
    if (r.ground && !s.slide && dx > 0 && dx < 1) {
      this.travel += dx
      if (this.travel > 1.24) {
        this.travel -= 1.24
        this.left = !this.left
        const snow = ch === 4 || (ch === 1 && r.x < 64)
        play(
          snow ? 'snow' : 'metal',
          s.chasing ? 0.23 : 0.16,
          this.left ? 0.93 : 1.07,
          this.left ? -0.13 : 0.13,
        )
      }
    } else this.travel = 0
  }
}
