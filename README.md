# 裂缝 · FRACTURE

**[开始游戏 · Three.js 五章有声版](https://haozi-techhub.github.io/fracture.io/play/)**　[新旧版对比](https://haozi-techhub.github.io/fracture.io/campaign/compare/)　[原版](https://haozi-techhub.github.io/fracture.io/)

在极地研究站寻找记忆碎片，穿过断裂的栈桥，面对追赶你的另一个自己。推荐使用支持 WebGL 2 的浏览器，手机请横屏。点击或按键后开启声音，右上角可以调节音乐和音效。

| 移动 | 跳跃 | 滑铲 | 调查 / 继续 | 扫描 | 静音 | 暂停 |
| --- | --- | --- | --- | --- | --- | --- |
| A / D | 空格 | Shift | E | Q | M | Esc |

主菜单的「开始游戏」会在安全点自动存档。下面的自由试玩入口不会覆盖主线进度。

[01 抵达](https://haozi-techhub.github.io/fracture.io/play/#chapter=1) · [02 深入](https://haozi-techhub.github.io/fracture.io/play/#chapter=2) · [03 裂缝](https://haozi-techhub.github.io/fracture.io/play/#chapter=3) · [04 追逐](https://haozi-techhub.github.io/fracture.io/play/#chapter=4) · [05 选择](https://haozi-techhub.github.io/fracture.io/play/#chapter=5)

第三章拼好记忆后，在蓝色踏板按 E 留下残影，到橙色踏板同步。走到回声桥，再按 E 录下五秒脚步。残影会在上层点亮桥面，跟着它从下层跳到对岸。主线会自动记住成功录下的路线。

第四章向右走到屋顶通讯站，按 E 呼叫总部并读完对白。幽影接近时心跳会加速，在橙色装置旁按 E 可以争取两秒。

第五章拿到好奇和恐惧后，在共情回廊走近幽影。等她伸手时按 E 或点击动作按钮。第四章屋顶的选择会改变 ARIA 的回应。拿到共情后，继续向右寻找最后一块碎片。

## 开发与发布

根目录的 `index.html`、`js/` 和 `css/` 保留原版。[五章源码](campaign/README.md)在 `campaign/`，第一章复用[独立样章](demo/README.md)的场景和动作。

使用 Node.js 22.12+ 和 npm，在仓库根目录执行以下命令。

```sh
cd campaign
npm ci
npm run dev
```

GitHub Pages 直接发布 `main` 根目录。更新游戏后在 `campaign/` 运行下列命令，连同源码一起提交生成的 `play/`。线上版按需读取 `campaign/src/audio/` 的音频。需要断网试玩时，运行 `npm run compare` 后直接打开 `dist/FRACTURE.html`。

```sh
npm test
npm --prefix ../demo test
npm run pages
```
