# 风过无声 · 个人主页与记忆锚点

纯静态零构建个人主页与跨模态视频片段检索演示，直接托管于 GitHub Pages：

- 个人主页：<https://ltkzs11.github.io/>
- 记忆锚点（Memory Anchor）：<https://ltkzs11.github.io/memory-anchor/>

---

## 项目结构

```text
.
├── index.html                    # 个人主页（聊天框开场 + 七幕 WebGL 交互画廊 + 作品页）
├── style.css
├── main.js                       # WebGL 着色器与交互逻辑
├── assets/                       # 字体与图标许可
├── film/                         # 首页静帧素材与影像来源说明
└── memory-anchor/
    ├── index.html                # 记忆锚点演示页
    ├── style.css
    ├── app.js                    # 检索排序、相关性反馈与播放控制
    ├── worker.js                 # 纯 JS Web Worker（Chinese-CLIP 文本塔 int8 推理 + Cache API 分片缓存）
    ├── LICENSE-CHINESE-CLIP.txt  # Chinese-CLIP Apache License 2.0
    └── assets/
        ├── catalog.json          # 33 条样片元数据与时间锚点
        ├── vectors.bin           # 411 × 512 归一化 float32 向量（281 帧画面 + 130 锚点描述）
        ├── *.mp4 / *.jpg         # 8 条本地样片及抽帧缩略图
        └── model-bb3c8dbc23b1/   # 逐行 int8 量化 Chinese-CLIP ViT-B/16 文本编码器分片（≈87 MB）
```

## 记忆锚点（Memory Anchor）

用一句话描述记忆中的画面，在视频库中找回对应视频并定位到具体时刻：

- **纯浏览器本地推理**：基于 [OFA-Sys/chinese-clip-vit-base-patch16](https://huggingface.co/OFA-Sys/chinese-clip-vit-base-patch16)，文本编码器按行量化为 int8，在独立 `worker.js` 中运行，不依赖后端服务或外部 JS 框架。
- **并发加载与本地缓存**：13 个 gzip 权重分片支持并发拉取、自动重试与浏览器 `Cache API` 持久缓存。
- **多信号排序与反馈重排**：结合帧画面向量相似度、分时锚点文本相似度与词法线索（含同义词归并），支持「找相似画面」「排除这条」及单项移除/撤销。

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
