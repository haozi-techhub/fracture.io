import { CONFIG, LevelData } from 'fracture:original'
import { Run, stageName, restore, beams, beamState, terminals } from './run.js'
import { world } from './world.js'

const $ = (id) => document.getElementById(id)
let view
try {
  view = world($('view'))
} catch (err) {
  $('boot').textContent = '3D 场景无法加载，请用开启硬件加速的浏览器重新打开。'
  throw err
}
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
const slot = 'fracture.arrival.v1'
let saved = null,
  canSave = true
try {
  saved = restore(JSON.parse(localStorage.getItem(slot)))
} catch {
  canSave = false
}
function save(data) {
  saved = restore(data)
  try {
    if (data) localStorage.setItem(slot, JSON.stringify(data))
    else localStorage.removeItem(slot)
  } catch {
    canSave = false
  }
}
let run = new Run(CONFIG, save),
  home = true,
  popup = '',
  worldTime = 0,
  last = performance.now(),
  acc = 0
let reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const touch = navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches
const held = new Map(),
  pressed = new Set()
function releaseAll() {
  held.clear()
  pressed.clear()
  document.querySelectorAll('.held').forEach((e) => e.classList.remove('held'))
}
function showHome() {
  releaseAll()
  popup = ''
  home = true
  run = new Run(CONFIG, save)
  $('overlay').hidden = true
  $('start').querySelector('span').textContent = saved ? '继续游戏' : '开始游戏'
  $('fresh').hidden = !saved
}
function start(data) {
  if (!data) save(null)
  run = new Run(CONFIG, save, data)
  closePanel()
  home = false
  document.activeElement?.blur()
}
function closePanel() {
  popup = ''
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
    help = id === 'help'
  $('heading').textContent = help
    ? '操作说明'
    : pause
      ? '已暂停'
      : id === 'confirm'
        ? '重新开始？'
        : '第一章 · 抵达'
  $('eyebrow').textContent = help
    ? 'FIELD GUIDE / 01'
    : pause
      ? 'PAUSED / ' + stageName(run.cp)
      : id === 'confirm'
        ? 'RESET / 01'
        : '信号中断   /   试玩结束'
  const rows = [
    ['移动', 'A', 'D', '←', '→'],
    ['跳跃 · 最多三段', 'Space', 'W'],
    ['滑铲 · 可穿过光束', 'Shift'],
    ['调查 / 继续对话', 'E', 'Enter'],
    ['临时扫描 · 在安保区获得', 'Q'],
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
    : pause
      ? '上个安全点 · ' + stageName(run.cp) + (canSave ? '' : '（仅本次有效）')
      : id === 'confirm'
        ? '这会覆盖本次试玩进度。'
        : '37 天前，监控里的人已经来过这里。<br>本次找到 ' +
          ['note', 'journal', 'extra'].filter((id) => run.flags[id]).length +
          ' / 3 份记录。' +
          (run.flags.extra ? ' 封存记录已读取。' : ' 上层栈道还藏着一份记录。')
  const buttons = $('options')
  buttons.replaceChildren()
  const add = (text, fn) => {
    const btn = document.createElement('button')
    btn.textContent = text
    btn.onclick = fn
    if (!buttons.childElementCount) btn.className = 'primary'
    buttons.appendChild(btn)
  }
  if (help) {
    add('返回', () => (home ? closePanel() : panel('pause')))
    add('镜头动效 · ' + (reduced ? '低' : '标准'), () => {
      reduced = !reduced
      panel('help')
    })
  } else if (pause) {
    add('继续', closePanel)
    add('操作说明', () => panel('help'))
    add('返回标题', showHome)
  } else if (id === 'confirm') {
    add('取消', closePanel)
    add('重新开始', () => start(null))
  } else {
    add('再玩一次', () => start(null))
    add('返回标题', showHome)
  }
  buttons.firstChild.focus({ preventScroll: true })
}
$('start').onclick = () => start(saved)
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
  if ((k === 'use' || k === 'jump') && run.mode === 'dialog') {
    if (++run.line >= dialog[run.dialog].length) run.finishDialog()
    return
  }
  held.set(id, k)
  pressed.add(k)
}
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.altKey || e.ctrlKey) return
  if (e.code === 'Escape' && !e.repeat) {
    if (popup === 'help' && !home) panel('pause')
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
    const buttons = Array.from($('options').children)
    buttons[
      (buttons.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length
    ].focus()
    e.preventDefault()
    return
  }
  if (popup || home) {
    if (home && !popup && e.code === 'Enter' && !e.repeat && document.activeElement.tagName !== 'BUTTON')
      start(saved)
    return
  }
  if (!bindings[e.code]) return
  e.preventDefault()
  if (!e.repeat) press(e.code, bindings[e.code])
})
window.addEventListener('keyup', (e) => held.delete(e.code))
window.addEventListener('blur', releaseAll)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !popup && !home) panel('pause')
})
$('subtitle').onclick = () => {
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
function advance() {
  const keys = new Set(held.values())
  run.step(1 / 60, {
    left: keys.has('left'),
    right: keys.has('right'),
    jump: pressed.has('jump'),
    use: pressed.has('use'),
    roll: pressed.has('roll'),
    scan: keys.has('scan') || pressed.has('scan'),
  })
  pressed.clear()
  if (run.mode === 'done') {
    save(null)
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
const indicators = beams.map(() => {
  const el = document.createElement('b')
  $('cycles').append(el)
  return el
})
function ui() {
  const { x, mode, time, flags: f } = run
  const playing = !home && mode === 'play'
  $('front').hidden = !home
  $('tools').hidden = !!popup || mode === 'end' || mode === 'mirror'
  $('pause').hidden = home
  $('hud').hidden = !playing
  $('controls').hidden = !touch || !playing
  $('q').hidden = !f.scan || f.run === true
  $('bars').hidden = mode !== 'mirror' && mode !== 'end'
  $('rec').hidden = mode !== 'end' || time < 1.7
  $('failure').hidden = mode !== 'dead'
  $('scanlines').hidden = !((playing && run.scan > 0) || (mode === 'end' && time > 1.5))
  $('edge').style.opacity =
    playing && (run.exposed > 0 || run.sprint) ? 0.42 + 0.2 * Math.sin(worldTime * 5) : '0'
  $('subtitle').hidden = true
  if (home) return
  if (mode === 'dialog') caption(...dialog[run.dialog][run.line], touch ? '轻触继续 ›' : 'E / 点击继续 ›')
  if (mode === 'mirror') {
    if (time < 2) caption('门禁系统', '正在核对通行者身份……', '')
    else if (time > 4.6) caption('门禁系统', '通行许可已由另一侧授予。', '')
  }
  if (mode === 'end') {
    if (time < 2) caption('监控室', '正在加载历史影像……', '')
    else if (time > 5.2 && time < 8.8) caption('ARIA', line(4, 2), '')
    else if (time >= 8.8) caption('SILO', '欢迎回来。', '')
  }
  if (mode === 'dead') html('failure', '<b>信号丢失</b><div>' + run.deadReason + '</div>')
  if (!playing) return
  html('zone', '01 &nbsp; / &nbsp; ' + stageName(run.cp))
  html('goal', objective())
  $('progress').style.width = Math.min(100, (100 * (x - 2)) / 187) + '%'
  html('toast', run.flash > 0 ? (canSave ? '✓ 已保存' : '✓ 已到达安全点') : '')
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
    if (!home) {
      acc += dt
      while (acc >= 1 / 60 && !popup) {
        advance()
        acc -= 1 / 60
      }
    }
  }
  if (!popup || overlayDirty) {
    view.draw(run, worldTime, popup ? 0 : dt, home, reduced)
    ui()
    overlayDirty = false
  }
  requestAnimationFrame(frame)
}
showHome()
frame(performance.now())
$('boot').hidden = true
