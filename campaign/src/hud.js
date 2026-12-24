function guidance(r, touch) {
  const { x, ch, near, flags, scan, cue } = r
  const q = touch ? '扫描' : '<kbd>Q</kbd>',
    roll = touch ? '滑铲' : '<kbd>Shift</kbd>',
    use = touch ? '调查' : '<kbd>E</kbd>'
  if (cue) return cue
  if (near) return touch ? '点击调查' : use + ' 调查'
  if (r.chasing && r.shortcut) return '幽影正在抄近路　·　' + roll + ' 滑过低闸'
  if (x < 5)
    return touch
      ? '按右箭头移动，靠近橙色标记调查'
      : '<kbd>A</kbd><kbd>D</kbd> 移动　<kbd>Space</kbd> 跳跃　' + use + ' 调查'
  if (ch === 2 && x < 117) return q + ' 查看光束周期　·　' + roll + ' 滑过光束'
  if (ch === 3) {
    if (x > 45 && x < 69 && !flags.sync)
      return r.recorded ? '到右侧踏板调查，残影必须站在左侧' : '前往蓝色踏板，录制五秒静止的自己'
    if (x < 92) return scan ? '投影已固定　·　空中还能再跳两次' : '按住 ' + q + ' 固定浮台，跳过断层'
  }
  if (ch === 4 && r.chasing) {
    if (r.level.shutters.some((a) => x > a - 6 && x < a + 0.5)) return '靠近低闸按 ' + roll + ' 滑铲'
    return '持续向右跑　·　' + use + ' 启动干扰　·　' + roll + ' 穿过低闸'
  }
  if (ch === 5 && x > 30 && x < 77) return scan ? '气流已稳定' : '气流会推着你向前，按住 ' + q + ' 稳定气流'
  return ''
}
export function sectorHUD(r, { html, $, indicators, pin, touch, practice, canSave }) {
  const { x, ch, near, goal, scan, lights } = r
  const target =
    ch === 3 && goal.id === 'sync' && !r.recorded ? r.level.nodes.find((a) => a.id === 'record') : goal
  html('zone', '0' + ch + ' &nbsp; / &nbsp; ' + r.zone)
  html(
    'goal',
    r.chasing
      ? '甩开幽影'
      : target.name +
          (ch === 5 && target.type === 'feeling' ? '　' + r.level.nodes.indexOf(target) + '/4' : ''),
  )
  $('progress').style.width = Math.max(0, (100 * (x - 2)) / (r.level.size - 2)) + '%'
  html('toast', r.flash > 0 ? (!practice && canSave ? '✓ 已保存' : '✓ 已到达安全点') : '')
  html('tip', guidance(r, touch))
  const tag =
    near || r.available.find((a) => a.x >= x - 1.6 && a.x <= x + Math.min(10, (innerWidth / innerHeight) * 6))
  if (tag) {
    pin($('tag'), tag.x, tag.y + 2.7)
    html('tag', (near && !touch ? '<kbd>E</kbd>' : '') + tag.name)
  } else html('tag', '')
  html(
    'timer',
    r.chasing
      ? r.delay > 0
        ? '干扰 ' + r.delay.toFixed(1) + 's'
        : '幽影 ' + (x - r.hunter).toFixed(1) + ' m'
      : r.recording
        ? '录制 ' + r.recording.toFixed(1) + ' s'
        : '',
  )
  html(
    'expose',
    scan ? (ch === 2 ? '光束扫描' : ch === 3 ? '投影锁定' : '稳定气流') + '　' + scan.toFixed(1) + 's' : '',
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
