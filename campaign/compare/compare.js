const data = [
  [
    '抵达',
    '在冰面上避开尖刺，攀墙抵达玻璃走廊，寻找门禁密码。',
    '冰桥在脚下碎裂。扫描能开出上层捷径，停留太久会被锁定。',
    '倒计时中滑过隔离门',
  ],
  [
    '深入',
    '避开炮台和激光，修复电路后解锁扫描，调取监控。',
    '用日志日期开门。扫描显示光束倒计时，来不及等就滑过去。',
    '观察光束的熄灭时机',
  ],
  [
    '裂缝',
    '穿过数据异常区，给四段记忆排序，查阅前代档案。',
    '先和残影同步两块踏板，再录下五秒脚步，让它在上层为你点亮断桥。',
    '与五秒前的自己同步',
  ],
  [
    '追逐',
    '在屋顶遭遇幽影，穿过坍塌区域，决定是否保留情感。',
    '幽影会抄近路。跨过断桥、滑过低闸，沿途启动机关拖住她。',
    '从追兵面前越过断桥',
  ],
  [
    '选择',
    '穿过情感回廊，拼合核心，与陈维对话，选择结局。',
    '在浮台和气流间找回四块碎片。共情回廊里，第四章的选择会改变 ARIA 对幽影伸手的回应。',
    '在记忆回廊遇见陈维',
  ],
]
const id = (s) => document.getElementById(s)
const chapters = id('chapters'),
  pair = id('pair'),
  stage = document.querySelector('.stage'),
  slider = stage.querySelector('input')
let current = 0
data.forEach(([name], i) => {
  const b = document.createElement('button')
  b.style.backgroundImage =
    'linear-gradient(90deg,#0b1726ee,#0c2039a3 49%,#00101c15),url(shots/new' + (i + 1) + '.jpg)'
  b.innerHTML = '<small>0' + (i + 1) + '</small>' + name
  b.onclick = () => {
    location.hash = 'chapter=' + (i + 1)
    select(i)
  }
  chapters.append(b)
})
function select(i) {
  current = i
  const ch = i + 1,
    text = data[i]
  const chapter = '第' + '一二三四五'[i] + '章'
  Array.from(chapters.children).forEach((b, k) => b.setAttribute('aria-pressed', i === k))
  id('before').src = id('old').src = 'shots/old' + ch + '.jpg'
  id('after').src = id('new').src = 'shots/new' + ch + '.jpg'
  id('feature').src = 'shots/action' + ch + '.jpg'
  id('action').querySelector('b').textContent = text[3]
  document.querySelectorAll('.play p').forEach((p, j) => (p.textContent = text[1 + j]))
  for (const [el, version] of [
    [id('classic'), '原版'],
    [id('remake'), '新版'],
  ]) {
    el.hash = 'chapter=' + ch
    el.innerHTML = '试玩' + chapter + ' <span>↗</span>'
    el.setAttribute('aria-label', '试玩' + version + chapter)
  }
}
function fromHash() {
  select((Number(location.hash.match(/^#chapter=([1-5])$/)?.[1]) || 1) - 1)
}
window.addEventListener('hashchange', fromHash)
fromHash()
const modes = Array.from(id('modes').children)
modes.forEach(
  (b, i) =>
    (b.onclick = () => {
      pair.classList.toggle('sliding', i === 1)
      stage.hidden = i === 0
      modes.forEach((btn, j) => btn.setAttribute('aria-pressed', j === i))
    }),
)
slider.oninput = () => stage.style.setProperty('--split', slider.value + '%')
const modal = document.querySelector('dialog')
function enlarge(src, caption) {
  id('large').src = id(src).src
  id('caption').textContent = '0' + (current + 1) + '　' + data[current][0] + '　 /　' + caption
  modal.showModal()
}
id('old').parentNode.onclick = () => enlarge('old', '原版开场')
id('new').parentNode.onclick = () => enlarge('new', '新版开场')
id('action').onclick = () => enlarge('feature', data[current][3])
id('close').onclick = () => modal.close()
modal.onclick = (e) => {
  if (e.target === modal) modal.close()
}
window.addEventListener('keydown', (e) => {
  if (modal.open || e.target === slider || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const next = chapters.children[(current + (e.key === 'ArrowRight' ? 1 : -1) + data.length) % data.length]
    next.click()
    next.focus()
    e.preventDefault()
  }
})
