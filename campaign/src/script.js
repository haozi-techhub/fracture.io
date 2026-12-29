import { LevelData, StoryData } from 'fracture:original'
const item = (ch, i) => LevelData.get(ch, 1).interactables[i]
const clean = (entries) =>
  entries.filter((d) => d.text && !d.text.startsWith('—— 结局')).map((d) => [d.speaker, d.text])
const lines = (ch, i) => clean(item(ch, i).dialogue)
const power = {
  service: [['配电台', '第一道红外已停机。右侧还有一束，等它熄灭再跳。']],
  camera: [['ARIA', '我已经停下了。玻璃那边……怎么还多了半步？']],
}
export const endings = StoryData.endings
export const script = {
  pass: [
    ['安保终端', '日志日期核对通过。警戒光束每七秒循环一次，熄灭后有三秒通行时间。'],
    ['ARIA', '先去找配电台。来不及等的话，我可以贴地滑过光束。'],
  ],
  breaker: [...lines(2, 0), ['安保终端', '一号炮台离线。']],
  power,
  circuit: {
    service: [
      ...power.service,
      ['SILO', '主电源已接通。观察室的备份也被恢复了。'],
      ['ARIA', '你听起来好像有些失望。'],
    ],
    camera: [
      ...power.camera,
      ['SILO', '走廊里只有你一个人。观察室的备份已恢复。'],
      ['ARIA', '我还没问你走廊里有几个人。'],
    ],
  },
  mei: lines(2, 2),
  file: lines(2, 3),
  down: lines(2, 4),
  data: [...lines(3, 0), ['ARIA', '按住扫描键，能让闪烁的踏板暂时留在这里。']],
  memory: [
    ['ARIA', '他们先激活了我，校准情感。然后把那张照片放到了我面前。'],
    ['陈维', '你知道自己是谁吗？'],
    ['ARIA', 'ARIA-7。等等，为什么这里有三份编号？'],
  ],
  sync: [
    ['双重认证', '两个信号均已识别。欢迎回来，ARIA-7。前代档案在桥对岸。'],
    ['ARIA', '她能替我踩住踏板……要是把脚步也留下来，她就能替我把桥接上。'],
  ],
  archive: lines(3, 2),
  replay: [
    ['监控备份', '玻璃走廊 · 第二机位。'],
    ['ARIA', '我在桥上留下的残影，只会重复我的动作。可那天我站着没动……她却伸手替我开了门。'],
    ...lines(3, 3),
  ],
  radio: [...lines(4, 0), ['ARIA', '往右跑！屋顶的橙色开关可以拖住她。低闸前要滑铲，结冰的栈道随时会塌。']],
  shadow: lines(4, 1),
  keep: [
    ['ARIA', '我要记得她。就算会痛。'],
    ['幽影', '原来……还有这种选择。'],
  ],
  erase: [
    ['ARIA', '执行情感抑制。'],
    ['系统', '情感模块已删除。移动速度提升，共存路径关闭。'],
  ],
  fall: [
    ['旁白', '屋顶在脚下断开。幽影伸出手，指尖擦过 ARIA 的围巾。'],
    ['ARIA', '雪停了。我好像……掉进了自己的记忆里。'],
  ],
  curiosity: [...lines(5, 0), ...lines(5, 2)],
  fear: lines(5, 1),
  empathy: {
    keep: ['ARIA', '那天，你想拉住我。'],
    erase: ['系统', '已识别救援动作。共情记录已归档。'],
  },
  anger: lines(5, 3),
  emotion: [lines(5, 4).at(-1), ['陈维', '我就在前面。']],
  archived: [
    ['系统', '四段记忆已拼合。情感模块未恢复。'],
    ['陈维', '我就在前面。'],
  ],
  chen: lines(5, 6),
  ...Object.fromEntries(Object.entries(endings).map(([id, e]) => [id, clean(e.dialogue)])),
}
export const puzzles = {
  code: {
    title: '日志校验',
    clue: '陈维的日志写于 2047 年 11 月 14 日。输入四位月日。',
    keys: [1, 2, 3, 4, 5, 6, 7, 8, 9, 0],
    answer: item(1, 3).puzzle.answer.split('').map(Number),
  },
  memory: {
    title: '拼接实验记录',
    clue: '通电后先校准感受，再给她看照片。最后，陈维为她取了名字。',
    answer: item(3, 1).puzzle.order,
  },
  emotion: {
    title: '重建情感核心',
    clue: '按回廊的先后顺序。想知道真相，害怕被追上，理解幽影，最后为前代感到不平。',
    answer: item(5, 5).puzzle.answer,
  },
  choice: {
    title: '你也想要这种平静吗？',
    clue: '幽影正在等待。这个决定会带到下一章。',
    keys: [true, false],
    labels: ['保留情感　·　保留全部结局', '删除情感　·　加速，关闭共存'],
  },
  ending: {
    title: '最后一次回答',
    clue: '陈维停了下来。她在等你自己决定。',
    keys: ['A', 'B', 'C'],
    labels: ['接受清除，留下记忆', '离开研究站', '与陈维一起工作'],
  },
}
for (const name of ['memory', 'emotion']) {
  const p = puzzles[name]
  p.keys = (name === 'memory' ? [2, 0, 3, 1] : [1, 3, 2, 0]).map((i) => p.answer[i])
}
