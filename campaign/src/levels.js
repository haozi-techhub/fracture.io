// Both the collision solver and the renderer read these same floor spans.
// Terminals are ordered. Optional archives never block the critical path.
export const titles = ['', '抵达', '深入', '裂缝', '追逐', '选择']
export const pitch = [
  '',
  '穿过碎冰，查明失联信号的来源。',
  '穿过巡逻光束，决定把最后一格电留给谁。',
  '在回声桥录下五秒脚步，和自己的残影一起过桥。',
  '抢在幽影之前抵达屋顶，决定情感模块的去留。',
  '穿过四座记忆回廊，决定 ARIA 的未来。',
]
export const names = ['', 'ARRIVAL', 'DESCENT', 'FRACTURE', 'PURSUIT', 'CHOICE']
export const tones = ['', '#ff713f', '#ff6b43', '#4de8e0', '#c1b7ff', '#f8c772']
export const tapeSeconds = 5
export const tapeFrames = tapeSeconds * 60
export const levels = {
  2: {
    floors: [
      [-9, 14],
      [16, 24, 0.5],
      [26.3, 44],
      [46.3, 52, 0.65],
      [54.6, 73],
      [75, 82, 0.6],
      [84, 110],
      [112.4, 134],
    ],
    checks: [
      [2, '地底竖井'],
      [10, '冷却室'],
      [29, '巡逻区'],
      [41, '反应堆'],
      [59, '配电台'],
      [69, '红外通道'],
      [86, '观察室'],
      [105, '录音室'],
      [117, '下行梯'],
    ],
    nodes: [
      [7, '核对日志日期', 'pass', 'code'],
      [19, '关闭一号炮台', 'breaker', 'archive', 0.5],
      [62, '分配最后一格电', 'circuit', 'circuit'],
      [89, '陈维的录音', 'mei', 'archive'],
      [101, '读取监控备份', 'file', 'talk'],
      [125, '进入数据核心', 'down', 'exit'],
    ],
    powerCheckpoint: 4,
    observationCheckpoint: 6,
    serviceLamp: 3,
    lamps: [
      [31.9, 0],
      [38, 2.5],
      [57, 4.6],
      [72, 3.8],
      [80, 1],
      [94, 4],
      [107, 5.5],
      [115, 2],
    ],
    info: '用陈维的日志日期打开门禁，前往配电台。检修红外和恢复第二机位只能选一项。',
  },
  3: {
    bridge: {
      checkpoint: 4,
      lane: { a: 73, b: 92.4, y: 4.1, z: -3, kind: 'rail', id: 'rail' },
      pads: [79.4, 86.5],
      radius: 1.2,
      hold: 2.8,
    },
    floors: [
      [-7, 12],
      [14.4, 18, 0.8, 'blink'],
      [20.4, 24, 1.25, 'blink'],
      [26.5, 38],
      [40.3, 44, 0.55, 'blink'],
      [46.2, 76.8],
      [78.8, 83.8, 0.45, 'echo', 0],
      [85.8, 91, 0.8, 'echo', 1],
      [93, 112],
    ],
    checks: [
      [2, '数据入口'],
      [10, '失真区'],
      [29, '记忆索引'],
      [49, '双重认证'],
      [74.4, '回声桥'],
      [93.8, '前代档案'],
    ],
    nodes: [
      [7, '接入数据终端', 'data', 'talk'],
      [33, '拼接四段记忆', 'memory', 'memory'],
      [52, '留下残影', 'imprint', 'imprint'],
      [63, '同步两块踏板', 'sync', 'sync'],
      [74.4, '录制五秒脚步', 'route', 'record'],
      [97, '查看前代档案', 'archive', 'talk'],
      [106, '回放冰层下的便签', 'replay', 'exit'],
    ],
    info: '数据平台正在消失。按 Q 短时固定投影，找到双重认证装置。',
  },
  4: {
    floors: [
      [-8, 17],
      [19.5, 25, 0.36, 'break'],
      [27.5, 34, 0],
      [36.5, 44, 0.65],
      [46.1, 52],
      [54.4, 60, 0.55, 'break'],
      [62.5, 73.6],
      [75.5, 81, 0.5, 'break'],
      [83.6, 101],
      [103, 111, 0.45],
      [113.5, 129],
    ],
    checks: [
      [2, '屋顶通讯站'],
      [12, '西侧天线'],
      [30, '防风闸'],
      [47, '中继站'],
      [65, '气象塔'],
      [86, '观测台'],
      [97, '断裂屋顶'],
      [116, '最后的天线'],
    ],
    nodes: [
      [8, '呼叫总部', 'radio', 'talk'],
      [31, '落下防风闸', 'brake', 'delay'],
      [49, '切断吊索', 'cable', 'delay'],
      [67, '关闭追踪器', 'jam', 'delay'],
      [91, '面对幽影', 'shadow', 'talk'],
      [97, '决定情感模块的去留', 'decision', 'choice'],
      [122, '跃入意识空间', 'fall', 'exit'],
    ],
    shutters: [39.6, 69.6],
    shortcuts: [
      [33, 40],
      [67.5, 74.5],
    ],
    info: '屋顶有人在等你。用滑铲穿过低闸，沿途启动装置拖住幽影。',
  },
  5: {
    floors: [
      [-7, 13],
      [15.1, 21, 1],
      [23.4, 32],
      [34.3, 39, 0.85, 'float'],
      [41.3, 49],
      [51.2, 57, 0.7, 'float'],
      [59.2, 68],
      [70, 75, 1, 'float'],
      [77.6, 90],
      [92.5, 98, 0.75],
      [100.3, 108, 1.55],
      [110.5, 131],
    ],
    checks: [
      [2, '意识空间'],
      [10, '好奇'],
      [25, '恐惧'],
      [44, '共情'],
      [62, '愤怒'],
      [80, '核心'],
      [103, '陈维', 1.55],
      [114, '终点'],
    ],
    nodes: [
      [8, '拾取好奇', 'curiosity', 'feeling'],
      [27, '拾取恐惧', 'fear', 'feeling'],
      [46, '拾取共情', 'empathy', 'feeling'],
      [64, '拾取愤怒', 'anger', 'feeling'],
      [85, '拼合情感核心', 'emotion', 'emotion'],
      [104, '与陈维对话', 'chen', 'talk', 1.55],
      [120, '作出最终选择', 'final', 'ending'],
    ],
    info: '你的记忆在脚下铺成了路。找回四块碎片，再去见陈维。',
  },
}
for (const [n, level] of Object.entries(levels)) {
  level.floors = level.floors.map(([a, b, y = 0, kind = 'stable', pad], id) => ({ a, b, y, kind, id, pad }))
  level.nodes = level.nodes.map(([x, name, id, type, y = 0]) => ({
    x,
    name,
    id,
    type,
    y,
    // The two echo prompts use the current echo and checkpoint, not permanent story flags.
    optional: ['archive', 'delay', 'imprint', 'record'].includes(type),
  }))
  level.size = level.nodes.at(-1).x
}
export const letter = (n) => '第' + '一二三四五'[n - 1] + '章 · ' + titles[n]
export function signal([x, shift], t, off, rate = 1) {
  const phase = (t + shift) % 7
  const active = !off && phase < 4
  return { pos: x + 0.72 * Math.sin(phase * 1.9), active, remain: ((active ? 4 : 7) - phase) / rate }
}
export const endOptions = (kept) => (kept ? ['A', 'B', 'C'] : ['A', 'B'])
export const floorAt = (s, r) => {
  if (s.kind === 'echo') {
    const remaining = r.power[s.pad]
    const complete = r.cp > r.level.bridge.checkpoint
    return {
      y: s.y,
      present: complete || remaining > 0,
      warn: !complete && remaining > 0 && remaining < 0.7,
    }
  }
  const age = r.t - r.falling[s.id]
  const angle = (r.t + s.id * 0.71) % 4.6
  const phased = s.kind === 'blink' && r.scan <= 0
  return {
    y: s.y + (s.kind === 'float' ? 0.48 * Math.sin(r.t * 1.6 + s.id) : 0),
    present: !(phased && angle > 3.45) && !(age > 1.05),
    warn: (phased && angle > 2.54) || age >= 0,
    age,
  }
}
