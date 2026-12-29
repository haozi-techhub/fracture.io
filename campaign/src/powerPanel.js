import { Wiring, feeds } from './power.js'

const icons = {
  source: '<path d="M14 2 4 14h7l-1 8 10-13h-7Z" fill="currentColor"/>',
  fork: '<path d="M5 5h6v14m-4-4 4 4 4-4m-4-5h9m-4-4 4 4-4 4"/>',
  service: '<path d="M3 3h18M6 3v4h12V3M9 7 4 21m11-14 5 14M12 10v3m0 4v3M2 21h4m12 0h4"/>',
  camera:
    '<rect x="2" y="5" width="14" height="14" rx="2"/><path d="M16 10 22 6v12l-6-4Z"/><circle cx="6.5" cy="9.5" r="1"/>',
  scan: '<path d="M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5m0-3h18"/>',
  undo: '<path d="m8 4-6 6 6 6m-6-6h13a5 5 0 0 1 0 10h-4"/>',
}
const icon = (name) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[name] + '</svg>'
const point = (i) => [(i % 4) * 100 + 50, Math.floor(i / 4) * 100 + 50].join(',')
const wire = (path, css) => '<polyline class="' + css + '" points="' + path.map(point).join(' ') + '"/>'
const routes = Object.entries(feeds)

export function showPowerPanel(el, play, suggested, send, back) {
  const circuit = new Wiring()
  const tracks = routes.map(([id, feed]) => wire([5, ...feed.path, 15], id)).join('')
  const cards = routes
    .map(
      ([id, feed]) =>
        '<button class="feed ' +
        id +
        '" data-port="' +
        feed.path[0] +
        '">' +
        icon(id) +
        '<span><strong>' +
        feed.letter +
        '　' +
        feed.name +
        '</strong>' +
        feed.effect +
        '</span></button>',
    )
    .join('')
  el.innerHTML = `
    <div class="power-box">
      <div class="power-head"><small>ABYSS–09　/　02　 配电台</small>
        <span><i></i>余电  01</span></div>
      <h2 id="label">最后一格电</h2>
      <div class="power-layout">
        <div class="power-board" role="group" aria-label="观察室配电回路">
          <svg viewBox="0 0 400 400" aria-hidden="true">${tracks}${wire([0, 1, 5], 'live')}
            <polyline class="flow"/></svg>
        </div>
        <div class="power-side">
          <b>观察室已接通。余电只够再开一台设备。</b>
          ${cards}
          <div class="power-info" role="status"></div>
          <div class="power-tools">
            <button class="scan-feed" aria-pressed="false">${icon('scan')}扫描线路 <kbd>Q</kbd></button>
            <button class="rewind">${icon('undo')}撤销</button>
          </div>
        </div>
      </div>
      <button class="power-back">‹　返回现场</button>
    </div>`
  const find = (selector) => el.querySelector(selector)
  const board = find('.power-board')
  const info = find('.power-info')
  const rewind = find('.rewind')
  const scan = find('.scan-feed')
  const cells = []
  const labels = { 0: icon('source'), 1: '●', 5: icon('fork'), 6: 'A', 9: 'B', 15: '送电' }
  const names = { 0: '电源', 1: '主线', 5: '分岔', 6: 'A 红外检修', 9: 'B 第二机位', 15: '确认送电' }

  for (let i = 0; i < 16; i++) {
    const route = routes.find(([, f]) => f.path.includes(i))
    const node = document.createElement(route || i === 15 ? 'button' : 'span')
    const css = route ? route[0] : i === 15 ? 'outlet' : labels[i] ? 'mainline' : 'empty'
    node.className = 'contact ' + css
    node.innerHTML = '<i>' + (labels[i] || (route ? '●' : '+')) + '</i>'
    if (route || i === 15) {
      // The board is one tab stop. Arrows navigate the adjacent contacts.
      node.tabIndex = i === 6 ? 0 : -1
      node.onfocus = () => {
        for (const other of cells) if (other.tagName === 'BUTTON') other.tabIndex = other === node ? 0 : -1
      }
      node.setAttribute('aria-label', names[i] || route[1].letter + ' 路触点 ' + route[1].path.indexOf(i))
      node.onclick = () => connect(i)
    } else node.setAttribute('aria-hidden', 'true')
    board.append(node)
    cells.push(node)
  }
  function refresh() {
    const { branch, path, connected, ready } = circuit
    const next = ready ? 15 : path[connected]
    board.dataset.feed = branch
    find('.flow').setAttribute('points', [5, ...path.slice(0, connected)].map(point).join(' '))
    for (const [id, f] of routes) {
      find('.feed.' + id).setAttribute('aria-pressed', String(id === branch))
      f.path.forEach((n, j) => {
        if (j) cells[n].firstChild.textContent = board.classList.contains('scanning') ? j : '●'
        cells[n].classList.toggle('wired', branch === id && j < connected)
        cells[n].classList.toggle('next', n === next || (!branch && !j))
        cells[n].setAttribute('aria-disabled', String(j !== 0 && n !== next))
      })
    }
    cells[15].disabled = !ready
    cells[15].classList.toggle('next', ready)
    rewind.disabled = !branch
    info.textContent = !branch
      ? '选 A 或 B，再沿线路点亮触点。'
      : ready
        ? '点「送电」开启' + feeds[branch].name + '，送电后无法改接。'
        : '沿 ' + feeds[branch].letter + ' 线点亮下一个触点。送电前可以改接。'
    if (cells[15].disabled && cells[15].tabIndex === 0) {
      cells[15].tabIndex = -1
      cells[branch ? path[0] : 6].tabIndex = 0
    }
  }
  function connect(i) {
    if (circuit.path[0] === i) return
    const result = circuit.tap(i)
    if (!result) {
      play('error', 0.21)
      info.textContent = circuit.branch
        ? '请先接亮闪动的触点，或改接另一条线。'
        : '先选 A 或 B，再从分岔处向外接线。'
      return
    }
    if (result !== true) {
      play(result === 'camera' ? 'scan' : 'confirm', 0.4)
      send(result)
      return
    }
    play('click', 0.5, 0.84 + 0.18 * circuit.connected)
    refresh()
  }
  for (const card of el.querySelectorAll('.feed')) card.onclick = () => connect(Number(card.dataset.port))
  scan.onclick = () => {
    const on = board.classList.toggle('scanning')
    scan.setAttribute('aria-pressed', String(on))
    play('scan', 0.24)
    refresh()
    if (on) info.textContent = 'A 向右再向下，B 向下再向右。两路都接到右下角。'
  }
  rewind.onclick = () => {
    circuit.undo()
    play('click', 0.4, 0.7)
    refresh()
  }
  find('.power-back').onclick = back
  if (suggested) circuit.tap(feeds[suggested].path[0])
  refresh()
  if (!navigator.maxTouchPoints) {
    cells[circuit.path[0] ?? 6].focus({ preventScroll: true })
    if (!suggested) info.textContent = '选 A 或 B，点击或用方向键和 Enter 接线。'
  }
  return (e) => {
    if (e.repeat) return
    const step = { ArrowLeft: -1, ArrowUp: -4, ArrowRight: 1, ArrowDown: 4 }[e.code]
    const index = cells.indexOf(document.activeElement)
    if (e.code === 'KeyQ') scan.click()
    else if (e.code === 'Backspace') rewind.click()
    else if (e.code === 'KeyA' || e.code === 'KeyB') {
      const n = e.code === 'KeyA' ? 6 : 9
      cells[n].focus()
      if (circuit.path[0] !== n) connect(n)
    } else if (step && index >= 0) {
      const dest = index === 6 && step === 4 ? 9 : index === 9 && step === 1 ? 6 : index + step
      if (Math.abs((index % 4) - (dest % 4)) <= 1 && cells[dest]?.tagName === 'BUTTON') cells[dest].focus()
    } else return
    e.preventDefault()
  }
}
