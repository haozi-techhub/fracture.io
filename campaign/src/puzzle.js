import { puzzles } from './script.js'
import { endOptions } from './levels.js'

export function showPuzzle(el, r, close, play) {
  const type = r.panel,
    p = puzzles[type],
    trace = [],
    grid = type === 'circuit',
    pin = type === 'code'
  const choices = !!p.labels
  const count = grid ? 4 : pin ? 3 : choices ? 1 : 2
  el.innerHTML =
    '<small>ABYSS–09 &nbsp; / &nbsp; 0' +
    r.ch +
    '</small><h2 id="label">' +
    p.title +
    '</h2><p>' +
    p.clue +
    '</p><output aria-live="polite"></output><div class="keys ' +
    type +
    '" style="--cols:' +
    count +
    '"></div><p class="msg" role="status"></p><div class="back"></div>'
  const keys = el.querySelector('.keys'),
    status = el.querySelector('.msg'),
    out = el.querySelector('output'),
    back = el.querySelector('.back')
  function add(area, text, fn) {
    const b = document.createElement('button')
    b.textContent = text
    b.onclick = fn
    area.append(b)
    return b
  }
  function refresh(message = '') {
    if (message) play('error', 0.26, 0.7)
    status.textContent = message
    if (choices) return
    out.textContent = grid
      ? '回路　' + trace.length + ' / ' + p.answer.length
      : Array.from(p.answer, (_, i) => trace[i] ?? '＿').join(pin ? '　' : '  ›  ')
    Array.from(keys.children).forEach((btn, i) => {
      const j = trace.indexOf(p.keys[i])
      btn.classList.toggle('on', j >= 0 && !pin)
      if (grid && p.answer.includes(i))
        btn.textContent = j >= 0 ? j + 1 : i === 0 ? '起' : i === 15 ? '终' : '◉'
    })
  }
  function choose(value) {
    if (r.mode !== 'panel') return
    if (!choices) {
      if (!pin && trace.includes(value)) {
        trace.splice(trace.indexOf(value))
        refresh()
        return
      }
      if (grid && p.answer[trace.length] !== value) {
        refresh('电路未连通，请从上个触点继续。')
        return
      }
      trace.push(value)
      if (trace.length < p.answer.length) {
        play('click', 0.42)
        refresh()
        return
      }
      if (!trace.every((v, i) => v === p.answer[i])) {
        trace.length = 0
        refresh(pin ? '日期不符，请按月、日的顺序重试。' : '顺序有误。回想线索，再试一次。')
        return
      }
    }
    play(choices ? 'crystal' : 'confirm', 0.34)
    r.solve(type, value)
    close()
  }
  p.keys.forEach((v, i) => {
    const b = add(keys, choices ? p.labels[i] : grid ? '×' : v, () => choose(v))
    if (grid) {
      b.disabled = !p.answer.includes(i)
      b.setAttribute('aria-label', '触点 ' + (i + 1))
    }
    if (type === 'ending' && !endOptions(r.kept).includes(v)) {
      b.disabled = true
      b.textContent += '　·　需保留情感'
    }
  })
  if (!choices)
    add(back, '撤销', () => {
      trace.pop()
      refresh()
    })
  add(back, '返回现场', () => {
    r.mode = 'play'
    close()
  })
  refresh()
  keys.querySelector('button:enabled').focus({ preventScroll: true })
  return (e) => {
    if (!pin || e.repeat) return
    if (/^\d$/.test(e.key)) {
      choose(+e.key)
      e.preventDefault()
    }
    if (e.key === 'Backspace') {
      trace.pop()
      refresh()
      e.preventDefault()
    }
  }
}
