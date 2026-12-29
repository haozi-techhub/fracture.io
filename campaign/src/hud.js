import { tapeFrames, tapeSeconds } from './levels.js'

function guidance(r, touch) {
  const { x, ch, near, flags, scan, cue } = r
  const q = touch ? '扫描' : '<kbd>Q</kbd>',
    roll = touch ? '滑铲' : '<kbd>Shift</kbd>',
    use = touch ? '调查' : '<kbd>E</kbd>'
  if (r.releaseDirection) return '松开方向键，再重新起步'
  if (r.waitForRun) return touch ? '按住右箭头，继续逃离' : '按住 <kbd>D</kbd> 或 <kbd>→</kbd> 继续逃离'
  if (cue && !r.recovered) return cue
  if (r.bridge || near?.id === 'route') {
    if (r.onRail) {
      if (r.hits.length === 2) return '两个开关已点亮，松开方向键等待回放'
      return r.hits.length
        ? '继续向右，踩亮 02'
        : (touch ? '按住右箭头' : '按住 <kbd>D</kbd>') + '，依次踩亮 01 和 02'
    }
    if (!r.recorded) {
      if (!near) return '回到蓝色圆台，录下你在上层的脚步'
      return touch
        ? '点「录制」，再按住右箭头跑过两个开关'
        : '按 ' + use + ' 录制五秒，按住 <kbd>D</kbd> 跑过两个开关'
    }
    if (x < 76.5 && r.ground) {
      if (r.power[0] > 1.7) return touch ? '向右跑，到边缘点跳跃' : '向右跑，到边缘按 <kbd>Space</kbd> 起跳'
      return '等残影点亮第一段桥面再出发'
    }
    if (x < 84) return r.power[1] > 0 ? '第二段亮了，继续向右跳' : '留意 02，金色光条耗尽时桥面消失'
    return '在第二段右侧边缘起跳，到达对岸'
  }
  if (near?.type === 'imprint')
    return touch ? '点「留影」，让残影留在蓝色踏板上' : '按 ' + use + ' 让残影留在蓝色踏板上'
  if (near?.id === 'sync' && r.echo)
    return touch ? '点「同步」连接两个信号' : '按 ' + use + ' 同步两块踏板'
  if (near) return touch ? '点击调查' : use + ' 调查'
  if (r.chasing && r.shortcut) return '幽影正在抄近路　·　' + roll + ' 滑过低闸'
  if (x < 5)
    return touch
      ? '按右箭头移动，靠近橙色标记调查'
      : '<kbd>A</kbd><kbd>D</kbd> 移动　<kbd>Space</kbd> 跳跃　' + use + ' 调查'
  if (ch === 2 && x < 117) return q + ' 查看光束周期　·　' + roll + ' 滑过光束'
  if (ch === 3) {
    if (flags.sync && r.cp < r.level.bridge.checkpoint) return '前往右侧的回声桥，这次要录下脚步'
    if (x > 45 && x < 69 && !flags.sync)
      return r.echo ? '残影会留在这里。向右走，踩上橙色踏板' : '走到前方的蓝色踏板上'
    if (x < 92) return scan ? '投影已固定　·　空中还能再跳两次' : '按住 ' + q + ' 固定浮台，跳过断层'
  }
  if (ch === 4 && r.chasing) {
    if (r.level.shutters.some((a) => x > a - 6 && x < a + 0.5)) return '靠近低闸按 ' + roll + ' 滑铲'
    return '持续向右跑　·　' + use + ' 启动干扰　·　' + roll + ' 穿过低闸'
  }
  if (ch === 5 && x > 30 && x < 77) return scan ? '气流已稳定' : '气流会推着你向前，按住 ' + q + ' 稳定气流'
  return ''
}
function echoMeter(r, $, html) {
  const box = $('echoMeter')
  const recording = r.recording > 0
  const phase = recording ? 1 - r.recording / tapeSeconds : (r.playback % tapeFrames) / tapeFrames
  box.classList.toggle('recording', recording)
  html('echoPhase', recording ? '● 录制　' + r.hits.length + ' / 2' : '▶ 残影回放')
  html('echoTime', (recording ? r.recording : phase * tapeSeconds).toFixed(1) + ' s')
  const track = box.lastElementChild
  track.firstElementChild.style.transform = 'scaleX(' + phase + ')'
  r.power.forEach((p, i) => {
    const marker = track.children[i + 1]
    marker.hidden = r.hits[i] == null
    if (!marker.hidden) {
      marker.style.left = (r.hits[i] / tapeFrames) * 100 + '%'
      marker.classList.toggle('powered', p > 0)
    }
  })
}
export function sectorHUD(r, { html, $, indicators, pin, touch, practice, canSave }) {
  const { x, ch, near, goal, scan, lights } = r
  const routeGoal = r.onRail ? '踩亮两处开关' : r.recorded ? '跟随残影过桥' : '录制过桥路线'
  html('zone', '0' + ch + ' &nbsp; / &nbsp; ' + r.zone)
  html(
    'goal',
    r.chasing
      ? '甩开幽影'
      : r.needsBridge
        ? routeGoal
        : goal.name +
          (ch === 5 && goal.type === 'feeling' ? '　' + r.level.nodes.indexOf(goal) + '/4' : ''),
  )
  const progressX = r.onRail ? r.level.checks[r.cp][0] : x
  $('progress').style.width = Math.max(0, (100 * (progressX - 2)) / (r.level.size - 2)) + '%'
  const saved = !practice && canSave
  const message = r.recorded
    ? (saved ? '✓ 路线已保存' : '✓ 路线已录好')
    : (saved ? '✓ 已保存' : '✓ 已到达安全点')
  html('toast', r.recovered && r.cue ? r.cue : r.flash > 0 ? message : '')
  html('tip', guidance(r, touch))
  const tag =
    !r.recording &&
    (near ||
      r.available.find((a) => a.x >= x - 1.6 && a.x <= x + Math.min(10, (innerWidth / innerHeight) * 6)))
  if (tag) {
    pin($('tag'), tag.x, tag.y + 2.7)
    const name = tag.type === 'record' && r.recorded ? '重新录制' : tag.name
    html('tag', (near && !touch ? '<kbd>E</kbd>' : '') + name)
  } else html('tag', '')
  if (r.recording || r.recorded) echoMeter(r, $, html)
  html(
    'timer',
    r.waitForRun
      ? '准备起跑'
      : r.chasing
        ? r.delay > 0
          ? '干扰 ' + r.delay.toFixed(1) + 's'
          : '幽影 ' + (x - r.hunter).toFixed(1) + ' m'
        : '',
  )
  html(
    'expose',
    scan && !r.recording && !r.recorded
      ? (ch === 2 ? '光束扫描' : ch === 3 ? '投影锁定' : '稳定气流') + '　' + scan.toFixed(1) + 's'
      : '',
  )
  indicators.forEach((el, i) => {
    const b = lights[i]
    el.hidden = !b || !scan || Math.abs(x - b.pos) > 10
    if (!el.hidden) {
      pin(el, b.pos, 6)
      el.style.color = b.active ? '#ffa589' : '#a4ffed'
      el.textContent =
        i === 0 && r.flags.breaker ? '离线' : (b.active ? '警戒 ' : '安全 ') + b.remain.toFixed(1) + 's'
    }
  })
}
