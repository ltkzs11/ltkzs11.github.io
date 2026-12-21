# 风过无声 · 个人主页与记忆锚点

纯静态零构建个人主页与跨模态视频片段检索演示，直接托管于 GitHub Pages：

- 个人主页：<https://ltkzs11.github.io/>
- 记忆锚点（Memory Anchor）：<https://ltkzs11.github.io/memory-anchor/>

---

## 项目结构

```text
.
├── index.html                    # 个人主页（白屋子聊天框开场 + 十幕全幅 WebGL 画幕 + 作品与观察者档案）
├── style.css
├── main.js                       # 十幕 WebGL 着色器、控制共振 3D 转场与交互逻辑
├── assets/                       # 字体与图标许可
├── film/                         # 首页静帧素材与影像来源说明
└── memory-anchor/
    ├── index.html                # 记忆锚点演示页
    ├── style.css
    ├── app.js                    # 检索排序、512 维 PCA 向量星图、帧热力条与盲盒挑战
    ├── worker.js                 # 纯 JS Web Worker（Chinese-CLIP 文本塔 int8 推理 + Cache API 分片缓存）
    ├── LICENSE-CHINESE-CLIP.txt  # Chinese-CLIP Apache License 2.0
    └── assets/
        ├── catalog.json          # 33 条样片元数据与时间锚点
        ├── vectors.bin           # 411 × 512 归一化 float32 向量（281 帧画面 + 130 锚点描述）
        ├── *.mp4 / *.jpg         # 8 条本地样片及抽帧缩略图
        └── model-bb3c8dbc23b1/   # 逐行 int8 量化 Chinese-CLIP ViT-B/16 文本编码器分片（≈87 MB）
```

## 个人主页（十幕多媒介全幅沉浸画幕）

- **差异化鼠标物理与多媒介交互（十幕零雷同）**：
  1. **前三幕各自独立的鼠标物理**：《影之刃零》为 8 点水墨刀风轨迹 + 物理卷散雪花 + 出鞘寒芒；《对马岛之魂》为鼠标速度实时弯曲印象派油画笔触 + 光标局部写实聚焦 + 拂出指引之风；《艾尔登法环》为 2.5D 深度法线实时金光提灯重打光 + 点击锚定赐福点向黄金树拉出指引光弧。
  2. **双世界现实撕裂 / 穿透揭示**（《控制》《心灵杀手 2》《血源诅咒》）：《控制》长按以 3D 海伦德晶体将粗野主义太古屋大厅撕开为实时 3D 纯白灵界与委员会倒悬黑金字塔；《心灵杀手 2》关灯后手电筒光束直接烧穿巨釜湖表层透出暗界并寻 3 页手稿；《血源诅咒》拖拽或点击提升「灵视」，以水银波纹撕开雅南灰雾现出苍白血月。
  3. **真实深度驱动空间扫描与黑墙透视**（《死亡搁浅》《赛博朋克 2077》）：《死亡搁浅》按冰岛山脊深度图 Z 值展开 3D Odradek 等高线声纳；《赛博朋克 2077》4K 夜之城实景配鼠标 Kiroshi 义眼建筑线框扫描、远景浮空车与点击「黑墙」猩红侵入波。
  4. **纯物理实时光线追踪**（《星际穿越》《星球大战》）：史瓦西测地线 360° 可环绕黑洞（附米勒星球引力时间膨胀计数）与塔图因双日落大气散射沙海。
- **动态 Retina 超清渲染（DRS）、全站 FXAA 与移动端深度适配**：转场/拖拽优先稳帧，静止自动升档 Retina 分辨率并叠加后处理 FXAA；支持竖屏主体构图焦点、安全区、`1`–`9` / `0` 切换十幕、`H` 纯净观影模式与 `W` 观察者异象档案。

## 记忆锚点（Memory Anchor）

用一句话描述记忆中的画面，在视频库中找回对应视频并定位到具体时刻：

- **纯浏览器本地推理**：基于 [OFA-Sys/chinese-clip-vit-base-patch16](https://huggingface.co/OFA-Sys/chinese-clip-vit-base-patch16)，文本编码器按行量化为 int8，在独立 `worker.js` 中运行，不依赖后端服务或外部 JS 框架。
- **并发加载与本地缓存**：13 个 gzip 权重分片支持并发拉取、自动重试与浏览器 `Cache API` 持久缓存。
- **多信号排序、向量星图与帧热力条**：结合帧画面向量相似度、分时锚点文本相似度与词法线索（含同义词归并），提供 512 维纯前端 PCA 向量星图、视频内帧相似度时间轴热力条、「以这一幕找相似」（免下载文本模型）、「记忆盲盒」挑战与 `#search?q=...` 直链分享。

## 本地预览

由于页面需通过 `fetch` 加载 `catalog.json`、`vectors.bin`、模型分片及 Web Worker，请通过本地 HTTP 服务打开（勿直接 `file://` 打开）：

```bash
python3 -m http.server 8000
```

然后访问：

- 主页：`http://localhost:8000/`
- 记忆锚点：`http://localhost:8000/memory-anchor/`

## 素材与许可

- 首页致敬静帧归属见 [film/credits.txt](film/credits.txt)。
- 首页图标来自 Lucide，许可见 [assets/LUCIDE-LICENSE.txt](assets/LUCIDE-LICENSE.txt)；字体许可见 [assets/fonts/OFL.txt](assets/fonts/OFL.txt)。
- 记忆锚点本地样片取自 *Tears of Steel*（© Blender Foundation 2012，CC BY 3.0）与 MDN CC0 视频集；模型许可见 [memory-anchor/LICENSE-CHINESE-CLIP.txt](memory-anchor/LICENSE-CHINESE-CLIP.txt)。
