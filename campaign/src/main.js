import { CONFIG, LevelData } from 'fracture:original'
import { Run, stageName, restore, beams, beamState, terminals } from '../../demo/src/run.js'
import { world } from '../../demo/src/world.js'
import { Sector, safeState, offerTime } from './sector.js'
import { theatre } from './theatre.js'
import { letter, names, pitch, tones, levels } from './levels.js'
import { script, endings } from './script.js'
import { showPuzzle } from './puzzle.js'
import { readTrial, storeTrial } from './power.js'
import { sectorHUD } from './hud.js'
import { soundSystem } from './audio.js'

const $ = (id) => document.getElementById(id)
const sound = soundSystem(updateSoundUI)
let view, ice, inner
let soundReturn = ''
function updateSoundUI() {
  const { music, effects, muted } = sound.prefs
  const silent = muted || (!music && !effects) || sound.unavailable
  $('sound').classList.toggle('silent', silent)
  const label = sound.unavailable
    ? '当前浏览器无法播放声音'
    : silent
      ? '声音设置 · 已静音'
      : '声音设置 · M 静音'
  $('sound').title = label
  $('sound').setAttribute('aria-label', label)
  $('mute').textContent = muted ? '取消静音' : '全部静音'
  $('mute').setAttribute('aria-pressed', String(muted))
  for (const kind of ['music', 'effects']) {
    const slider = $(kind)
    slider.value = sound.prefs[kind]
    slider.nextElementSibling.textContent = slider.value + '%'
    slider.setAttribute('aria-valuetext', slider.value + '%')
  }
}
function toggleMute() {
  sound.change('muted', !sound.prefs.muted)
  if (!sound.prefs.muted) sound.play('click')
}
function backFromSound() {
  if (soundReturn === 'pause') panel('pause')
  else closePanel()
}
function openSound() {
  soundReturn = popup
  panel('sound')
}
for (const kind of ['music', 'effects']) {
  $(kind).oninput = () => {
    sound.change(kind, Number($(kind).value))
    if (sound.prefs.muted) sound.change('muted', false)
  }
}
$('effects').onchange = () => sound.play('crystal', 0.42)
$('sound').onclick = openSound
$('mute').onclick = toggleMute
updateSoundUI()
for (const event of ['keydown', 'pointerdown', 'pointerup', 'click']) {
  window.addEventListener(event, sound.unlock, { capture: true, passive: true })
}
window.addEventListener('pagehide', () => sound.pause(true))
const original = LevelData.get(1, 1).interactables
const line = (i, j) => original[i].dialogue[j].text
const dialog = {
  beacon: [
    ['ARIA', line(0, 0).replace('（内心独白）', '')],
    ['ARIA', line(0, 1)],
    ['信标 09', '通往主入口的栈桥已经断裂。沿灯带前进，冰面出现裂纹后要立即起跳。'],
  ],
  note: [
    ['陈维的便签', line(1, 0).replace('（读便签）Dr.陈维的字迹。', '')],
    ['ARIA', line(1, 1).replace('（内心独白）', '')],
  ],
  journal: [
    ['陈维 · 工作日志', line(2, 1)],
    ['陈维 · 工作日志', line(2, 2)],
  ],
  scan: [
    ['SILO', '检测到异常生命特征。正在确认身份。'],
    ['安保终端', '已授予临时扫描权限。轻点扫描，查看探照灯熄灭的时机。光束扫过时，也可以滑铲穿越。'],
    ['安保终端', '长按扫描 1.5 秒可启动上层栈道，但会暴露你的位置。锁定后马上移动！'],
  ],
  extra: [
    ['封存记录 · 07', '第七号实验体又回到了入口。她似乎记得这条路。'],
    ['陈维', '如果她问起，别告诉她这是第几次。'],
  ],
  run: [
    ['SILO', '身份冲突。隔离程序已启动。'],
    ['紧急撤离', '倒计时即将开始。向右跑，跳过三道裂口，在最后一道闸门前滑铲。'],
  ],
}
let practice = false,
  walkToHand = false,
  puzzleKey
const slot = 'fracture.campaign.v2'
let saved = null,
  canSave = true
const valid = (data) => restore(data) || safeState(data)
function syncSave() {
  if (!canSave) return
  try {
    saved = valid(JSON.parse(localStorage.getItem(slot)))
  } catch {
    canSave = false
  }
}
syncSave()
function save(data) {
  if (practice) return
  saved = valid(data)
  try {
    if (saved) localStorage.setItem(slot, JSON.stringify(saved))
    else localStorage.removeItem(slot)
  } catch {
    canSave = false
  }
}
let run,
  home = true,
  popup = '',
  worldTime = 0,
  last = performance.now(),
  acc = 0
const chapter = () => run.ch || 1
const zone = () => run.zone || stageName(run.cp)
function lines() {
  if (!run.ch) return dialog[run.dialog]
  if (run.dialog === 'circuit') return (run.powerTrial ? script.power : script.circuit)[run.powerBranch]
  if (run.dialog === 'decision') return script[run.kept ? 'keep' : 'erase']
  if (run.dialog === 'emotion' && !run.kept) return script.archived
  return script[run.dialog]
}
function load(ch, data, kept = true) {
  $('theatre').hidden = false
  try {
    if (ch > 1) inner ??= theatre($('theatre'))
    else ice ??= world($('view'))
  } catch (err) {
    $('boot').hidden = false
    $('boot').textContent = '3D 场景无法加载，请用开启硬件加速的浏览器重新打开。'
    throw err
  }
  view = ch === 1 ? ice : inner
  $('view').style.visibility = ch === 1 ? 'visible' : 'hidden'
  $('theatre').style.visibility = ch > 1 ? 'visible' : 'hidden'
  run = ch === 1 ? new Run(CONFIG, save, data) : new Sector(ch, CONFIG, save, data, kept)
  acc = 0
  closePanel()
  document.activeElement?.blur()
}
let reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const touch = navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches
const held = new Map(),
  pressed = new Set()
function releaseAll() {
  walkToHand = false
  held.clear()
  pressed.clear()
  document.querySelectorAll('.held').forEach((e) => e.classList.remove('held'))
}
function showHome() {
  syncSave()
  if (run?.powerTrial) storeTrial(null)
  if (/^#(chapter=[1-5]|bridge|power|hand(=erase|=choice)?)$/.test(location.hash))
    history.replaceState(null, '', location.href.split('#')[0])
  home = true
  practice = false
  load(1)
  $('start').querySelector('span').textContent = saved ? '继续 · 0' + (saved.ch || 1) : '开始游戏'
  $('fresh').hidden = !saved
}
function start(data, ch = data?.ch || 1, free = false, kept = true) {
  practice = free
  home = false
  load(ch, data, kept)
  if (!data) {
    if (ch === 1) save(null)
    else run.saveGame()
  }
}
function practiceBridge() {
  const cp = levels[3].bridge.checkpoint
  start({ v: 2, ch: 3, cp, kept: true, flags: { data: true, memory: true, sync: true } }, 3, true)
}
function practicePower(resume = false, suggested = '') {
  const trial = resume ? readTrial() : null
  if (!trial) storeTrial(null)
  const { powerCheckpoint, observationCheckpoint } = levels[2]
  const flags = { pass: true, breaker: true }
  const pending = trial?.cp === powerCheckpoint && trial.pending === true
  if (trial && !pending) flags.circuit = true
  start(
    { v: 2, ch: 2, cp: trial?.cp ?? powerCheckpoint, kept: true, flags, powerBranch: trial?.branch },
    2,
    true,
  )
  run.powerTrial = { suggested }
  run.save = (data) => storeTrial(data.powerBranch, data.cp, !data.flags.circuit)
  if (location.hash !== '#power') history.replaceState(null, '', '#power')
  if (run.cp === powerCheckpoint) run.x = run.level.nodes.find((n) => n.id === 'circuit').x
  if (!trial) {
    run.interact(run.near)
    puzzle()
  } else if (run.cp === observationCheckpoint) panel('powerDone')
}
function leavePowerTrial() {
  storeTrial(null)
  run.powerTrial = null
  run.save = save
  history.replaceState(null, '', location.href.split('#')[0])
  closePanel()
}
// Only the standalone shortcuts show the comparison menu. Starting on the
// rooftop follows the normal story flow without touching the campaign save.
function practiceHand(branch) {
  const choice = branch === 'choice'
  const state = choice
    ? { ch: 4, cp: 6, flags: { radio: true, shadow: true } }
    : { ch: 5, cp: 3, flags: { curiosity: true, fear: true } }
  start({ v: 2, kept: branch !== 'erase', ...state }, state.ch, true)
  if (!choice) {
    run.handPractice = true
    run.x = 42.25
  }
  const hash = branch ? '#hand=' + branch : '#hand'
  if (location.hash !== hash) history.replaceState(null, '', hash)
}
$('walkToHand').onclick = () => {
  walkToHand = true
}
$('swapHand').onclick = () => practiceHand(run.kept ? 'erase' : '')
$('repeatHand').onclick = () => practiceHand(run.kept ? '' : 'erase')
$('nextHand').onclick = () => {
  run.handResult = false
  run.releaseDirection = false
  releaseAll()
  document.activeElement?.blur()
}
function closePanel() {
  popup = ''
  puzzleKey = null
  $('panel').hidden = true
  overlayDirty = true
  releaseAll()
  $('overlay').hidden = true
  last = performance.now()
}
const key = (word) => '<kbd>' + word + '</kbd>'
function panel(id) {
  popup = id
  overlayDirty = true
  releaseAll()
  $('overlay').hidden = false
  const pause = id === 'pause',
    help = id === 'help',
    picker = id === 'chapters',
    restart = id === 'confirm'
  const n = chapter()
  $('sheet').classList.toggle('picker', picker)
  $('mixer').hidden = id !== 'sound' || sound.unavailable
  $('heading').textContent = picker
    ? '章节选择'
    : help
      ? '操作说明'
      : pause
        ? '已暂停'
        : restart
          ? '重新开始？'
          : id === 'done' && n === 5
            ? '结局 ' + run.ending + ' · ' + endings[run.ending].name
            : letter(n)
  $('eyebrow').textContent = picker
    ? 'FRACTURE   /   01 — 05'
    : help
      ? 'FIELD GUIDE'
      : pause
        ? names[n] + '   /   0' + n
        : restart
          ? 'RESET   /   01'
          : 'CHAPTER 0' + n + '   /   ' + names[n]
  const rows = [
    ['移动', 'A', 'D', '←', '→'],
    ['跳跃 · 最多三段', 'Space', 'W'],
    ['滑铲 · 可穿过光束', 'Shift'],
    ['调查 / 留影 / 录制 / 对话', 'E', 'Enter'],
    ['扫描 · 第一章在安保区获得', 'Q'],
    ['静音 / 恢复声音', 'M'],
    ['暂停 / 返回', 'Esc'],
  ]
  $('copy').innerHTML = help
    ? '<div>' +
      rows
        .map(([label, ...keys]) => '<li>' + label + '<div>' + keys.map(key).join('') + '</div></li>')
        .join('') +
      '</div><p>靠近橙色标记调查。' +
      (touch ? '横屏时用左手移动，右手操作，点对白继续。' : '在安全点自动保存。') +
      '</p>'
    : picker
      ? '自由选章不会覆盖主线进度。直接进入第五章时默认保留情感。'
      : pause
        ? (practice ? '自由选章 · 本次有效' : '主线进度') +
          '　 /　' +
          zone() +
          (canSave ? '' : '（仅本次有效）')
        : restart
          ? '这会覆盖五章版的主线进度。'
          : id === 'done' && n === 5
            ? {
                A: '下一代会记得这里。',
                B: '追踪信号丢失。三个月后，第一份匿名报告抵达。',
                C: '这一次，没有人被清除。',
              }[run.ending] + (run.kept ? '' : '<br>想尝试共存结局，可以回到第四章保留情感。')
            : n === 1
              ? '37 天前，监控里的人已经来过这里。<br>本次找到 ' +
                ['note', 'journal', 'extra'].filter((id) => run.flags[id]).length +
                ' / 3 份记录。'
              : n === 2
                ? '下行梯已接通。档案室的门需要两个相同的身份信号。'
                : n === 3
                  ? '前两代的记录已经恢复。通讯塔上还有另一个信号。'
                  : (run.kept ? '情感已保留。' : '情感已删除，移动速度提升。') + '你落进了一片白光。'
  const buttons = $('options')
  buttons.replaceChildren()
  const add = (text, fn) => {
    const btn = document.createElement('button')
    btn.textContent = text
    btn.onclick = fn
    if (!buttons.childElementCount) btn.className = 'primary'
    buttons.appendChild(btn)
    return btn
  }
  if (id === 'powerDone') {
    const repaired = run.powerBranch === 'service'
    $('eyebrow').textContent = '02　/　最后一格电'
    $('heading').textContent = '已抵达观察室'
    $('copy').textContent = repaired
      ? '检修装置关掉了第一道光束。断电的第二机位里，似乎还留着什么。'
      : '你带着那半步的线索穿过了两道红外线。观察室的备份已经可以读取。'
    add(repaired ? '再试第二机位' : '再试红外检修', () =>
      practicePower(false, repaired ? 'camera' : 'service'),
    )
    add('继续第二章', leavePowerTrial)
    add('返回标题', showHome)
  } else if (id === 'sound') {
    $('eyebrow').textContent = 'FRACTURE　/　AUDIO'
    $('heading').textContent = '声音设置'
    $('copy').textContent = sound.unavailable
      ? '当前浏览器无法播放声音，仍可静音游玩。'
      : touch
        ? '拖动调节音量，设置会在这台设备上保留。'
        : '按 M 快速静音或恢复。拖动滑块可试听。'
    add(soundReturn === 'pause' ? '返回暂停菜单' : home ? '返回标题' : '返回游戏', backFromSound)
  } else if (picker) {
    for (let i = 1; i <= 5; i++) {
      const b = add('', () => start(null, i, true))
      b.className = 'episode'
      b.style.setProperty('--tone', tones[i])
      b.innerHTML =
        '<b>0' + i + '</b><div>' + letter(i) + '<small>' + pitch[i] + '</small></div><span>›</span>'
    }
    add('试玩「最后一格电」', () => practicePower()).className = 'power-link'
    add('试玩回声桥', practiceBridge).className = 'bridge-link'
    add('试玩「那只手」', () => practiceHand('')).className = 'hand-link'
    add('返回标题', closePanel)
  } else if (help) {
    add('返回', () => (home ? closePanel() : panel('pause')))
    add('镜头动效 · ' + (reduced ? '低' : '标准'), () => {
      reduced = !reduced
      panel('help')
    })
  } else if (pause) {
    add('继续', closePanel)
    if (run.powerTrial) add('重新配电', () => practicePower())
    if (run.handPractice) add('从屋顶重选', () => practiceHand('choice'))
    add('操作说明', () => panel('help'))
    add('声音设置', openSound)
    add('返回标题', showHome)
  } else if (id === 'confirm') {
    add('取消', closePanel)
    add('重新开始', () => start(null))
  } else {
    if (n < 5) add('进入' + letter(n + 1), () => start(null, n + 1, practice, run.kept))
    else {
      add('重新选择结局', () => {
        closePanel()
        run.ending = ''
        run.interact(run.goal)
        puzzle()
      })
      add('重选情感模块', () =>
        start({ v: 2, ch: 4, cp: 5, kept: true, flags: { radio: true, shadow: true } }, 4, true),
      )
    }
    add('返回标题', showHome)
  }
  buttons.firstChild.focus({ preventScroll: true })
}
$('start').onclick = () => start(saved)
$('chapters').onclick = () => panel('chapters')
$('fresh').onclick = () => panel('confirm')
$('help').onclick = () => panel('help')
$('pause').onclick = () => panel('pause')
$('full').hidden = !document.fullscreenEnabled
async function full() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await $('stage').requestFullscreen()
  } catch {
    $('full').hidden = true
  }
}
$('full').onclick = full
const bindings = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  ShiftLeft: 'roll',
  ShiftRight: 'roll',
  KeyQ: 'scan',
  KeyE: 'use',
  Enter: 'use',
}
function press(id, k) {
  if (!k || home || popup) return
  if (run.handResult) {
    if (k === 'use') $('nextHand').click()
    return
  }
  if (k === 'left') walkToHand = false
  if (run.mode === 'hand' && k === 'jump' && run.hand.response >= 1) k = 'use'
  if ((k === 'use' || k === 'jump') && run.mode === 'dialog') {
    if (run.powerView === 'camera' && run.time < 0.9) {
      run.time = 0.9
      return
    }
    if (++run.line >= lines().length) run.finishDialog()
    else if (run.dialog === 'circuit' && run.line === 1) run.saveGame()
    return
  }
  held.set(id, k)
  pressed.add(k)
}
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.altKey || e.ctrlKey) return
  if (e.code === 'KeyM' && !e.repeat) {
    e.preventDefault()
    toggleMute()
    return
  }
  if (e.code === 'Escape' && !e.repeat) {
    if (popup === 'sound') {
      backFromSound()
      return
    }
    if (popup === 'puzzle') {
      run.mode = 'play'
      closePanel()
    } else if (popup === 'powerDone') leavePowerTrial()
    else if (popup === 'help' && !home) panel('pause')
    else if (popup === 'done') showHome()
    else if (popup) closePanel()
    else if (!home) panel('pause')
    return
  }
  if (e.code === 'KeyF' && !e.repeat) {
    full()
    return
  }
  if (popup && e.code === 'Tab') {
    const buttons = Array.from(
      $(
        popup === 'puzzle' ? 'console' : popup === 'sound' && !sound.unavailable ? 'sheet' : 'options',
      ).querySelectorAll('button:enabled:not([tabindex="-1"]), input:enabled'),
    )
    buttons[
      (buttons.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length
    ].focus()
    e.preventDefault()
    return
  }
  if (popup === 'puzzle') {
    puzzleKey?.(e)
    return
  }
  if (popup || home) {
    if (home && !popup && e.code === 'Enter' && !e.repeat && document.activeElement.tagName !== 'BUTTON')
      start(saved)
    return
  }
  if (!bindings[e.code]) return
  if (e.target.closest?.('#memory button') && (e.code === 'Space' || e.code === 'Enter')) return
  e.preventDefault()
  if (!e.repeat) press(e.code, bindings[e.code])
})
window.addEventListener('keyup', (e) => held.delete(e.code))
window.addEventListener('blur', releaseAll)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sound.pause(true)
  if (document.hidden && !popup && !home) panel('pause')
})
$('respond').onclick = $('subtitle').onclick = () => {
  press('tap', 'use')
  held.delete('tap')
}
for (const button of document.querySelectorAll('[data-key]')) {
  button.onpointerdown = (e) => {
    button.setPointerCapture(e.pointerId)
    button.classList.add('held')
    press(e.pointerId, button.dataset.key)
  }
  button.onlostpointercapture = (e) => {
    held.delete(e.pointerId)
    button.classList.remove('held')
  }
}
function puzzle() {
  popup = 'puzzle'
  overlayDirty = true
  releaseAll()
  $('panel').hidden = false
  puzzleKey = showPuzzle($('console'), run, closePanel, sound.play)
}
function advance() {
  const keys = new Set(held.values())
  const inHand = run.mode === 'hand'
  run.step(1 / 60, {
    left: keys.has('left'),
    right: keys.has('right') || walkToHand,
    jump: pressed.has('jump'),
    use: pressed.has('use'),
    roll: pressed.has('roll'),
    scan: keys.has('scan') || pressed.has('scan'),
  })
  if (inHand !== (run.mode === 'hand')) {
    releaseAll()
    if (inHand && run.handPractice && run.flags.empathy) run.handResult = true
  }
  pressed.clear()
  if (run.powerTrial && run.cp === run.level.observationCheckpoint) panel('powerDone')
  if (run.mode === 'panel') puzzle()
  if (run.mode === 'done') {
    panel('done')
  }
}
function html(id, content) {
  const el = $(id)
  if (el._last !== content) {
    el.innerHTML = content
    el._last = content
  }
}
function pin(el, x, y, z = 0) {
  const [left, top] = view.point(x, y, z)
  el.style.left = left + '%'
  el.style.top = top + '%'
}
function objective() {
  const { x, flags: f } = run
  if (!f.beacon) return '连接求救信标'
  if (x < 57) return '穿过断裂的冰桥'
  if (!f.mirror) return '调查玻璃走廊'
  if (!f.scan) return '接入安保终端'
  if (!f.run) return x < 136 ? '避开三道探照灯' : '启动隔离门'
  if (!f.clear) return '冲过隔离栈桥'
  return '查看值班室监控'
}
function tip() {
  const { x, flags: f, cue } = run
  const action = (k, w) => (touch ? w : key(k))
  if (run.sprint)
    return x > 171 ? '靠近闸门，按 ' + action('Shift', '滑铲') + ' 滑入门下' : '向右跑 · 连跳跨过缺口'
  if (cue) return touch ? cue.replace('Q', '扫描') : cue
  if (!f.beacon && x < 4.3)
    return touch
      ? innerHeight > innerWidth
        ? '建议横屏体验，按右箭头前进'
        : '按右箭头移动，点击跳跃跨过裂缝'
      : key('A') + key('D') + ' 移动　 ' + key('Space') + ' 跳跃'
  if (x < 10) return action('Space', '跳跃') + ' 跨过裂缝，空中可再跳两次'
  if (run.near) return '靠近标记后' + (touch ? '点击调查' : '按 ' + key('E') + ' 调查')
  if (x > 18 && x < 29) return run.wind ? '顺风！向前跳跃，越过冰壁' : '观察飘雪，借风连续起跳'
  if (x >= 29 && x < 56.7) return '冰桥正在断裂，向右连续跳跃'
  if (x >= 69 && x < 79 && !f.mirror) return '玻璃另一侧，好像有人……'
  if (f.scan && !f.run && x < 136)
    return x < 111
      ? action('Q', '扫描') + ' 短扫预警 · 长按接通上层捷径'
      : run.y > 2.5
        ? '沿上层栈道前进'
        : '等灯熄灭，或按 ' + action('Shift', '滑铲') + ' 滑铲穿过'
  return ''
}
function caption(name, line, foot) {
  $('subtitle').hidden = false
  html('subtitle', '<strong><small>' + foot + '</small>' + name + '</strong>' + line)
}
function memoryUI() {
  const { hand, handResult, kept } = run
  $('memory').classList.toggle('erased', !kept)
  html('handBranch', kept ? '保留情感' : '删除情感')
  const walking = walkToHand || run.vx > 0.2
  $('handMemory').hidden = handResult || (hand ? run.time >= offerTime : !walking)
  $('walkToHand').hidden = !!hand || handResult || walking
  html('walkToHand', (touch ? '' : '按住 ' + key('D')) + '走近幽影　→')
  $('respond').hidden = !hand || hand.requested || run.time < offerTime
  html('respond', (touch ? '' : key('E')) + (kept ? '伸手回应' : '扫描这只手'))
  $('handResult').hidden = !handResult
  html('swapHand', kept ? '试试删除情感' : '试试保留情感')
  if (hand?.response >= 1.55) {
    const foot = touch ? '轻触继续 ›' : 'E / 点击继续 ›'
    caption(...script.empathy[kept ? 'keep' : 'erase'], foot)
  }
}
const indicators = Array.from({ length: levels[2].lamps.length }, () => {
  const el = document.createElement('b')
  $('cycles').append(el)
  return el
})
function ui() {
  const { x, mode, time, flags: f } = run
  const memory = !!(
    (run.approachingHand && (mode === 'hand' || (mode === 'play' && run.ground))) ||
    run.handResult
  )
  const playing = !home && mode === 'play' && !memory
  $('memory').hidden = !memory
  $('front').hidden = !home
  $('tools').hidden = !!popup || mode === 'end' || mode === 'mirror'
  $('pause').hidden = home
  $('hud').hidden = !playing
  $('controls').hidden = !touch || !playing
  $('q').hidden = run.ch ? run.ch === 4 || !!run.bridge : !f.scan || f.run === true
  $('act').hidden = !!run.recording
  $('echoMeter').hidden = !(run.ch === 3 && (run.recording || run.recorded))
  if (touch && playing) {
    const type = run.near?.type
    const label = { imprint: '留影', record: run.recorded ? '重录' : '录制', sync: '同步' }
    html('act', label[type] || '调查')
  }
  const feed = run.powerView
  $('bars').hidden = !feed && mode !== 'credits' && mode !== 'mirror' && mode !== 'end'
  const replay = mode === 'dialog' && run.dialog === 'replay'
  $('rec').hidden = !feed && !replay && (mode !== 'end' || time < 1.7)
  if (!$('rec').hidden)
    html(
      'rec',
      feed === 'camera'
        ? '<span>● 残片</span>　CAM 02　/　玻璃走廊'
        : feed === 'service'
          ? '<span>● 检修中</span>　IR 04　/　红外通道'
          : replay
            ? '<span>● 回放</span>　CAM 02　/　玻璃走廊'
            : '<span>● REC</span>　CAM 09　/　37 天前',
    )
  $('failure').hidden = mode !== 'dead'
  const recordingHand = run.hand?.response >= 0 && !run.kept && run.hand.response < 3.84
  $('scanlines').hidden = !(
    recordingHand ||
    feed === 'camera' ||
    replay ||
    (playing && run.scan > 0) ||
    (mode === 'end' && time > 1.5)
  )
  $('edge').style.opacity =
    playing && (run.exposed > 0 || run.sprint || (run.chasing && x - run.hunter < 3))
      ? 0.42 + 0.2 * Math.sin(worldTime * 5)
      : '0'
  $('subtitle').hidden = true
  if (home) return
  if (memory) return memoryUI()
  if (mode === 'dialog' && (feed !== 'camera' || time >= 0.9))
    caption(...lines()[run.line], touch ? '轻触继续 ›' : 'E / 点击继续 ›')
  if (mode === 'credits')
    caption('结局 ' + run.ending + ' · ' + endings[run.ending].name, 'F R A C T U R E', '')
  if (mode === 'mirror') {
    if (time < 2) caption('门禁系统', '正在核对通行者身份……', '')
    else if (time > 4.6) caption('门禁系统', '通行许可已由另一侧授予。', '')
  }
  if (mode === 'end') {
    if (time < 2) caption('监控室', '正在加载历史影像……', '')
    else if (time > 5.2 && time < 8.8) caption('ARIA', line(4, 2), '')
    else if (time >= 8.8) caption('SILO', '欢迎回来。', '')
  }
  if (mode === 'dead')
    html(
      'failure',
      '<b>信号丢失</b><div>' + (touch ? run.deadReason.replace('Q', '扫描') : run.deadReason) + '</div>',
    )
  if (!playing) return
  if (run.ch) {
    sectorHUD(run, { html, $, indicators, pin, touch, practice, canSave })
    return
  }
  html('zone', '01 &nbsp; / &nbsp; ' + stageName(run.cp))
  html('goal', objective())
  $('progress').style.width = Math.min(100, (100 * (x - 2)) / 187) + '%'
  html('toast', run.flash > 0 ? (canSave && !practice ? '✓ 已保存' : '✓ 已到达安全点') : '')
  html('tip', tip())
  const next =
    run.near ||
    terminals.find(([u, , id]) => !f[id] && u >= x - 2 && u <= x + 10 && (id !== 'extra' || f.link))
  if (next) {
    const [u, name, , y = 0] = next
    pin($('tag'), u, y + 2.65)
    html('tag', (run.near === next && !touch ? key('E') : '') + name)
  } else html('tag', '')
  html('timer', run.sprint ? run.timer.toFixed(1) + ' s' : '')
  html(
    'expose',
    run.scan
      ? run.exposed
        ? '已锁定 · 立即移动'
        : run.hold
          ? '深扫 ' + Math.floor((100 * run.hold) / 1.5) + '%'
          : '扫描中 · 探照灯周期'
      : '',
  )
  indicators.forEach((el, i) => {
    if (!beams[i]) {
      el.hidden = true
      return
    }
    const b = beams[i],
      s = beamState(b, run.beamClock)
    el.hidden = !run.scan || Math.abs(b.x - x) > 12
    if (!el.hidden) {
      pin(el, b.x, 6.3)
      el.style.color = s.active ? '#ff9f81' : '#a4ffed'
      el.textContent = (s.active ? '警戒 ' : '安全 ') + s.remain.toFixed(1) + 's'
    }
  })
}
let overlayDirty = false
window.addEventListener('resize', () => {
  overlayDirty = true
})
function frame(now) {
  const dt = Math.max(0, Math.min(0.12, (now - last) * 0.001))
  last = now
  if (!popup) {
    worldTime += dt
    if (!home && !run.handResult) {
      acc += dt
      while (acc >= 1 / 60 && !popup && !run.handResult) {
        advance()
        acc -= 1 / 60
      }
    }
  }
  sound.update(run, home, popup)
  if (!popup || overlayDirty) {
    view.draw(run, worldTime, popup ? 0 : dt, home, reduced)
    ui()
    overlayDirty = false
  }
  requestAnimationFrame(frame)
}
const direct = Number(location.hash.match(/^#chapter=([1-5])$/)?.[1])
if (location.hash === '#bridge') practiceBridge()
else if (location.hash === '#power') practicePower(true)
else if (/^#hand(=erase|=choice)?$/.test(location.hash)) practiceHand(location.hash.split('=')[1] || '')
else if (direct) start(null, direct, true)
else showHome()
frame(performance.now())
$('boot').hidden = true
