<div align="center">

# 🎄 Hakimi Xmas Tree · 电影级 4 合 1 互动圣诞树

**零构建 · 纯 WebGL · GitHub Pages 开箱即玩 · 一键二开送人**

*Zero-build, cinematic 4-in-1 interactive Christmas tree — Bloom Nebula, Hand-Gesture Polaroid Galaxy, Cyber ASCII Matrix, and Crystal Snow Globe with a pure Web Audio music box.*

[![License: MIT](https://img.shields.io/badge/License-MIT-22C55E?style=flat-square)](LICENSE)
[![Stack](https://img.shields.io/badge/Stack-Three.js%20%2B%20GLSL%20%2B%20Web%20Audio-7C3AED?style=flat-square)](#)
[![MediaPipe](https://img.shields.io/badge/Gestures-MediaPipe%20Hands-F59E0B?style=flat-square)](#)
[![Portable](https://img.shields.io/badge/Single%20File-hakimi--xmas--tree--standalone.html-38BDF8?style=flat-square)](#)

### 🌐 在线体验（Live Demo）
**[https://hakimilab.github.io/hakimi-xmas-tree/](https://hakimilab.github.io/hakimi-xmas-tree/)**

> **不想折腾？** 直接下载仓库根目录的 [`hakimi-xmas-tree-standalone.html`](hakimi-xmas-tree-standalone.html) 双击打开，或发给朋友即可离线启动（需联网加载 Three.js CDN）。

</div>

---

## ✨ 4 大爆款模式一览 / Four Signature Modes

| 模式 | 效果亮点 | 互动方式 |
| :--- | :--- | :--- |
| **1. ✨ 电影级辉光星云树**<br/>*Cinematic Bloom Nebula* | `20,000` 颗自定义 GLSL 径向辉光粒子（零方形像素！），10 层黄金螺旋自然垂坠松枝 + 双螺旋流光丝带 + 金属彩球与礼盒 + 冰晶光晕倒影 + **3 套高级配色主题**（祖母绿鎏金 / 香槟金暖冬 / 粉紫哈基米梦境）+ **🐱 哈基米猫耳星冠彩蛋**。 | 拖拽旋转、滚轮缩放、切换主题与猫耳星冠、一键隐藏 UI（快捷键 `H`）进入纯净录屏/观赏模式。 |
| **2. 🖐️ 隔空手势 + 拍立得星云**<br/>*Gesture Polaroid Galaxy* | 懒加载 **MediaPipe Hands** 摄像头手势控制（开启才请求权限）；默认内置 **12 张纯 Canvas 原创圣诞插画拍立得**（0 外部图片版权风险），支持 **一键上传本地合照挂上树**（纯前端内存预览，绝不上传任何服务器！）。 | **✊ 握拳**聚树 · **🖐️ 张手**炸裂 360° 拍立得星云 · **👌 捏合/点击**拉近放大看祝福 · **👋 挥手**旋转视角；没开摄像头也能用下方演示按钮零门槛玩！ |
| **3. 💻 赛博发光 ASCII 字符树**<br/>*Cyber ASCII Matrix* | 将同一棵 3D 旋转圣诞树实时投影渲染为高密度发光字符矩阵（`· + : * # @ ✦ ★`），带呼吸彩灯、飘雪字符、CRT 细微扫描线，配色与猫耳星冠同步切换！ | 点击 **「📋 复制纯文本圣诞树」**，直接粘贴发微信 / 朋友圈 / 评论区不折行！ |
| **4. 🔮 玻璃水晶球 + 圣诞八音盒**<br/>*Crystal Snow Globe & Music Box* | Fresnel 折射透明玻璃球 + 车削胡桃木与鎏金底座 + `HAKIMI · 2026` 铭牌 + 温暖透光微缩木屋与雪松森林；内置 **100% Web Audio API 代码合成圣诞八音盒**（《Jingle Bells》/《We Wish You a Merry Christmas》，默认静音、点击即播、零外部版权音频！）。 | 点击/拖拽摇晃水晶球加速漫天旋雪；点击顶部「八音盒」播放/暂停或切换曲目。 |

---

## 📸 实拍预览 / Screenshots

| ✨ 祖母绿鎏金星云树 (`16:9`) | 🐱 粉紫哈基米猫耳星冠 (`3:4`) |
| :---: | :---: |
| ![Emerald Nebula 16:9](docs/screenshots/01-nebula-emerald-16x9.png) | ![Hakimi Nebula 3:4](docs/screenshots/01-nebula-hakimi-cat-3x4.png) |

| 🖐️ 拍立得星云炸裂 (`16:9`) | 👌 拍立得拉近特写 (`16:9`) |
| :---: | :---: |
| ![Gesture Nebula 16:9](docs/screenshots/02-gesture-nebula-16x9.png) | ![Polaroid Focus 16:9](docs/screenshots/02-gesture-focus-16x9.png) |

| 💻 赛博发光 ASCII 树 (`3:4`) | 🔮 玻璃水晶球微缩雪景 (`16:9`) |
| :---: | :---: |
| ![ASCII Tree 3:4](docs/screenshots/03-ascii-hakimi-cat-3x4.png) | ![Snow Globe 16:9](docs/screenshots/04-globe-champagne-16x9.png) |

---

## 🚀 本地运行 / Local Run

本项目**零构建依赖**（不需要 `npm install`），任意静态服务器即可启动：

```bash
git clone https://github.com/hakimilab/hakimi-xmas-tree.git
cd hakimi-xmas-tree

# 任选其一启动本地服务（摄像头手势需在 localhost 或 HTTPS 下运行）：
npx serve .
# 或
python -m http.server 8000
```

> **直接双击本地 HTML 文件（`file://`）也可以正常看树、切主题、播八音盒、复制字符树！** 只是浏览器出于安全策略会拦截摄像头手势权限，页面内已内置温柔大白话弹窗提示，也可直接使用底部「✊ 聚树 / 🖐️ 爆星云 / 👌 抽拍立得」按钮替代体验。

---

## 🎁 一键二开送人指南 / Customize & Gift

想把这棵圣诞树改成专属名字和合照送给 TA？只需要改 3 个地方：

1. **改标题 & 铭牌文字**：
   - 在 `index.html` 修改 `<title>` 与 `.brand-title` 中的文字；
   - 在 `js/globeScene.js` 搜索 `'HAKIMI · 2026'`，改成你们的名字或纪念日。
2. **改默认拍立得祝福语**：
   - 打开 `js/polaroids.js`，编辑 `CARD_SPECS` 里的 `caption`、`title` 与 `sub`（也可打开网页后直接点「📸 上传合照」，纯浏览器本地即时预览）。
3. **重新生成单文件便携版（可选）**：
   ```bash
   node build-standalone.mjs
   ```
   会把最新 `css/` + `js/` 打包进根目录的 `hakimi-xmas-tree-standalone.html`，直接发给对方即可！

### 快捷键 / Shortcuts
- `1` / `2` / `3` / `4`：秒切 4 大模式
- `H`：隐藏 / 显示全部 UI（纯净录屏 / 观赏模式）
- `Esc`：收起放大的拍立得照片

---

## 🗂️ 目录结构 / Structure

```text
hakimi-xmas-tree/
├── index.html                        # 主入口（ES Module + ImportMap）
├── hakimi-xmas-tree-standalone.html  # 单文件便携版（一键下载分享）
├── build-standalone.mjs              # 零依赖 Node 打包脚本
├── css/
│   └── styles.css                    # 极简毛玻璃自适应样式（16:9 & 3:4）
├── js/
│   ├── themes.js                     # 3 套高级配色主题令牌
│   ├── shaders.js                    # 自定义 GLSL 粒子/丝带/镜面/极光/玻璃球 Shader
│   ├── geometry.js                   # 10 层黄金螺旋松枝树冠、彩球礼盒、星芒与猫耳星冠
│   ├── globeScene.js                 # Mode 4 玻璃水晶球、胡桃木底座与微缩木屋森林
│   ├── polaroids.js                  # 12 张纯 Canvas 圣诞拍立得插画生成器
│   ├── asciiRenderer.js              # Mode 3 实时 3D 投影 ASCII 渲染器 & 文本树复制
│   ├── gestures.js                   # Mode 2 懒加载 MediaPipe Hands 手势识别
│   ├── audio.js                      # 纯 Web Audio API 程序化圣诞八音盒
│   └── app.js                        # 总控循环、交互与平滑形态插值
└── docs/screenshots/                 # 16:9 & 3:4 真机实拍图
```

---

## 📄 开源协议 / License

本项目基于 [MIT License](LICENSE) 开源 · `Copyright (c) 2026 HakimiLab`

欢迎 Fork、Star、二开送给重要的人，**祝你圣诞快乐 · Merry Christmas! 🎄✨**
