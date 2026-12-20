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

## 个人主页（十幕全幅沉浸画幕）

- **全幅画幕与《控制：共振》3D 几何转场**：包含原 7 幕经典致敬（《影之刃零》《对马岛之魂》《艾尔登法环》《控制》《心灵杀手》《星际穿越》《星球大战》）与 3 幕纯程序 4K 级新增致敬（《血源诅咒》《死亡搁浅》《赛博朋克 2077》），全幅无框铺满视口。
- **动态 Retina 超清渲染（DRS）与 CAS 锐化**：拖拽/转场时优先保证流畅帧率，静止后自动切换至高精度 Retina 分辨率；原画幕实时应用 CAS 对比度自适应锐化与微景深视差。
- **专属交互与快捷键**：支持各幕独立点击/拖拽/长按互动（3D 海伦德实体净化、暗界手电筒寻 3 句手稿并唤醒湖心光柱、360° 环绕黑洞与引力时间膨胀、Odradek 地形扫描波、Relic 脉冲等）；支持 `1`–`9` / `0` 切换十幕、`H` 切换纯净观影模式、`W` 直达作品页与观察者异象档案。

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
