# 坦克大战 (Tank Battle)

经典坦克大战网页版，纯 HTML5 Canvas + 原生 JavaScript 实现，8-bit 像素复古风格。

## 快速开始

直接用浏览器打开 `tank-battle/index.html` 即可游玩。

## 操控

| 操作 | 按键 |
|------|------|
| 移动 | WASD / 方向键 |
| 瞄准 | 鼠标移动 |
| 射击 | 鼠标左键 / 空格 |
| 暂停 | P / Escape |

## 游戏特色

- **5 个预设关卡**，难度逐步递增
- **4 种敌方坦克**：普通、快速、重型、装甲
- **5 种道具系统**：
  - ❤️ 生命 — 额外生命
  - ★ 火力 — 子弹加速 / 可穿透钢墙
  - 🛡 护盾 — 10 秒无敌
  - ❄ 冻结 — 敌方暂停 3 秒
  - ▣ 基地加固 — 基地周围生成钢墙
- **5 种地形**：砖墙、钢墙、水域、森林、基地

## 技术栈

- HTML5 Canvas
- 原生 JavaScript (ES6)
- 零依赖，无需构建工具

## 项目结构

```
tank-battle/
  index.html      — 入口页面
  style.css       — 像素风暗色主题
  game.js         — 游戏主循环 & 状态机
  entities.js     — 坦克、子弹、道具类
  map.js          — 地图加载 & 碰撞检测
  renderer.js     — Canvas 像素渲染
  input.js        — 键盘 & 鼠标输入
  powerup.js      — 道具效果系统
  levels.js       — 5 个关卡数据
```
