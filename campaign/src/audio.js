import { Cues, mixFor, themes } from './soundtrack.js'

// Vite embeds the actual MP3s in the standalone build. Only the active chapter
// and its imminent pursuit cue are decoded, rather than all six scores at once.
const files = import.meta.glob('./audio/*.mp3', { eager: true, query: '?inline', import: 'default' })
const scores = [...themes, 'chase']
const storage = 'fracture.audio.v1'
const defaults = { muted: false, music: 65, effects: 72 }
function settings() {
  const result = { ...defaults }
  try {
    const saved = JSON.parse(localStorage.getItem(storage))
    if (saved?.muted === true) result.muted = true
    for (const k of ['music', 'effects'])
      if (Number.isInteger(saved?.[k]) && saved[k] >= 0 && saved[k] <= 100) result[k] = saved[k]
  } catch {
    /* File URLs and private browsing may disable storage. */
  }
  return result
}

export function soundSystem(onChange) {
  const prefs = settings()
  const buffers = new Map()
  const targetValues = new WeakMap()
  let ctx,
    master,
    music,
    fx,
    filter,
    score,
    air,
    frozen = false,
    paused = false,
    unavailable = false
  const cues = new Cues(play)
  function smooth(param, value, time = 0.04) {
    if (targetValues.get(param) === value) return
    targetValues.set(param, value)
    param.setTargetAtTime(value, ctx.currentTime, time)
  }
  function volumes() {
    if (!ctx) return
    smooth(master.gain, prefs.muted ? 0 : 0.93, 0.012)
    smooth(music.gain, (prefs.music / 100) ** 1.55)
    smooth(fx.gain, (prefs.effects / 100) ** 1.55)
  }
  function change(key, value) {
    prefs[key] = value
    try {
      localStorage.setItem(storage, JSON.stringify(prefs))
    } catch {
      /* keep session settings */
    }
    volumes()
    onChange()
  }
  function prepare(name) {
    if (!buffers.has(name)) {
      const track = fetch(files['./audio/' + name + '.mp3'])
        .then((res) => {
          if (!res.ok) throw new Error('Audio unavailable')
          return res.arrayBuffer()
        })
        .then((data) => ctx.decodeAudioData(data))
        .catch(() => {
          console.warn('无法加载游戏音频', name)
          return null
        })
      buffers.set(name, track)
    }
    return buffers.get(name)
  }
  function unlock() {
    if (unavailable || document.hidden) return
    if (!ctx) {
      try {
        const Context = window.AudioContext || window.webkitAudioContext
        ctx = new Context()
        master = ctx.createGain()
        music = ctx.createGain()
        fx = ctx.createGain()
        filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.value = 20000
        filter.Q.value = -3
        const limiter = ctx.createDynamicsCompressor()
        limiter.threshold.value = -6
        limiter.knee.value = 6
        limiter.ratio.value = 8
        limiter.attack.value = 0.003
        limiter.release.value = 0.16
        music.connect(filter).connect(master)
        fx.connect(master)
        master.connect(limiter).connect(ctx.destination)
        master.gain.value = 0
        volumes()
        for (const key of Object.keys(files)) {
          const name = key.split('/').pop().split('.')[0]
          if (!scores.includes(name)) prepare(name)
        }
      } catch {
        unavailable = true
        ctx = null
        onChange()
        return
      }
    }
    if (!frozen && ctx.state !== 'running') ctx.resume().catch(() => {})
  }
  function pause(value) {
    frozen = value || document.hidden
    if (!ctx || paused === frozen) return
    paused = frozen
    if (frozen) ctx.suspend().catch(() => {})
    else ctx.resume().catch(() => {})
  }
  function source(buffer, output, level, rate = 1, pan = 0) {
    const node = ctx.createBufferSource()
    node.buffer = buffer
    node.playbackRate.value = rate
    const gain = ctx.createGain()
    gain.gain.value = level
    node.connect(gain)
    if (pan && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner()
      panner.pan.value = pan
      gain.connect(panner).connect(output)
    } else gain.connect(output)
    return { node, gain: gain.gain }
  }
  function play(name, level = 0.32, rate = 1, pan = 0) {
    if (!ctx || frozen || prefs.muted || !prefs.effects) return
    const started = ctx.currentTime
    prepare(name).then((buffer) => {
      if (!buffer || frozen || prefs.muted || ctx.currentTime - started > 0.23) return
      source(buffer, fx, level, rate, pan).node.start()
    })
  }
  function loop(name, bus, level) {
    const channel = { name, level }
    prepare(name).then((buffer) => {
      if (!buffer || (channel !== score && channel !== air)) return
      Object.assign(channel, source(buffer, bus, 0))
      channel.node.loop = true
      channel.node.start()
      smooth(channel.gain, channel.level, name === 'chase' ? 0.045 : 0.24)
    })
    return channel
  }
  function fadeOut(channel, seconds) {
    if (!channel?.node) return
    smooth(channel.gain, 0, seconds / 6)
    channel.node.stop(ctx.currentTime + seconds)
  }
  function setLevel(channel, value) {
    channel.level = value
    if (channel.gain) smooth(channel.gain, value, 0.09)
  }
  function update(run, home, popup) {
    pause(popup === 'pause' || (popup === 'help' && !home))
    if (frozen) return
    const desired = mixFor(run, home, popup)
    cues.update(run, desired.pressure)
    if (!ctx) return
    if (desired.track !== score?.name) {
      fadeOut(score, desired.track === 'chase' ? 0.33 : 0.98)
      score = loop(desired.track, music, desired.level)
      if (run.ch === 4) prepare('chase')
      for (const name of scores) {
        if (name !== desired.track && !(run.ch === 4 && ['roof', 'chase'].includes(name)))
          buffers.delete(name)
      }
    }
    setLevel(score, desired.level)
    smooth(filter.frequency, desired.cutoff, 0.095)
    if (desired.wind && !air) air = loop('wind', fx, desired.wind)
    if (air) setLevel(air, desired.wind)
    if (air && !desired.wind) {
      fadeOut(air, 1)
      air = null
    }
  }
  return {
    prefs,
    change,
    unlock,
    pause,
    update,
    play,
    get unavailable() {
      return unavailable
    },
  }
}
