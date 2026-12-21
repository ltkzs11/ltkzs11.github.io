'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const MODEL_URL = 'assets/model-bb3c8dbc23b1/model.json';
  const CATALOG_URL = 'assets/catalog.json';
  const VECTORS_URL = 'assets/vectors.bin';
  const DIM = 512;

  const seen = new Set();
  const stamp = time => [Math.floor(time / 60), Math.floor(time % 60)].map(n => String(n).padStart(2, '0')).join(':');

  const synonyms = [
    ['虫子', '虫', '虫形生物', '虫状生物', '像虫一样'],
    ['外星虫子', '外星怪虫', '外星虫', '外星昆虫'],
    ['追人', '追着人', '追赶人', '追在人后面', '追在后面', '追着跑', '追逐', '追赶'],
    ['扑向人', '扑到人身上', '扑过来', '扑上来', '扑向', '跳扑'],
    ['人', '人类', '一个人'],
    ['猫咪', '猫', '小猫'],
    ['夕阳', '落日', '日落'],
    ['尖牙', '利齿', '锋利的牙'],
    ['霓虹灯', '霓虹', '霓虹招牌'],
    ['玻璃屏蔽门', '屏蔽门'],
    ['白雾', '大雾', '浓雾', '雾气'],
    ['椭圆', '椭圆形', '卵形']
  ];
  const general = new Set(['人', '人物', '画面', '东西', '动作', '一只', '两个人', '一群']);

  const clean = s => s.normalize('NFKC').toLowerCase().replace(/[\p{P}\s]+/gu, '');
  const stripDe = s => s.replace(/(?<![目标打])的(?![确])/g, '');

  let clips = [];
  let features = null;
  let vectorsPromise = null;
  let canonical = new Map();
  let documents = new Map();
  let vocabulary = new Map();
  let phrases = [];

  let mode = null;
  let asideView = 'list'; // 'list' | 'map'
  let items = [];
  let position = 0;
  let watchKey = '';
  let ticket = 0;

  let ready = false;
  let loading = false;
  let loadError = '';
  let loadProgressText = '';
  let activeQuery = '';
  let visualQueryMeta = null; // { clip, time, vector } when using frame-to-video search
  let currentVector = null;
  let feedback = [];
  let currentTime = 0;
  let currentMediaState = { key: null, isOnline: false, time: null };

  // Blind-box memory challenge state
  let blindTarget = null; // { clip, time }
  let blindTimer = 0;
  let blindTick = 0;

  // 512-D PCA Semantic Constellation state
  let starNodes = []; // [{ clip, x, y, vec }]
  let pcaBasis = null; // { mean, pc1, pc2, minX, maxX, minY, maxY }
  let hoveredNode = null;

  const category = $('category');
  const engine = new Worker('worker.js');

  function setLoadProgress(ratio) {
    const track = $('loadTrack');
    const fill = $('loadFill');
    if (ratio === null) {
      track.hidden = true;
      fill.style.width = '0%';
      return;
    }
    track.hidden = false;
    fill.style.width = Math.max(4, Math.min(100, Math.round(ratio * 100))) + '%';
  }

  function setNotice(text, warn = false) {
    const el = $('notice');
    el.textContent = text;
    el.classList.toggle('warn', warn);
  }

  function buildLexicon() {
    canonical = new Map();
    for (const group of synonyms) {
      const root = clean(group[0]);
      for (const form of group) canonical.set(clean(form), root);
    }
    const concept = word => canonical.get(word) || word;

    documents = new Map();
    vocabulary = new Map();
    for (const clip of clips) {
      const clipTerms = new Set();
      for (const anchor of clip.anchors) {
        anchor.terms = new Set(anchor.words.map(word => concept(clean(word))));
        anchor.normalizedCaption = clean(anchor.caption);
        anchor.strippedCaption = stripDe(anchor.normalizedCaption);
        for (const word of anchor.words) {
          const w = clean(word);
          if (w) vocabulary.set(w, concept(w));
        }
        for (const term of anchor.terms) clipTerms.add(term);
      }
      for (const term of clipTerms) documents.set(term, (documents.get(term) || 0) + 1);
    }
    for (const [form, term] of canonical) {
      if (documents.has(term)) vocabulary.set(form, term);
    }
    phrases = [...vocabulary].sort((a, b) => b[0].length - a[0].length);
  }

  function loadVectors() {
    if (features) return Promise.resolve(features);
    if (!vectorsPromise) {
      vectorsPromise = fetch(VECTORS_URL)
        .then(res => {
          if (!res.ok) throw new Error('无法加载帧向量数据');
          return res.arrayBuffer();
        })
        .then(buf => {
          features = new Float32Array(buf);
          buildConstellation();
          if (asideView === 'map') drawStarMap();
          return features;
        })
        .catch(err => {
          vectorsPromise = null;
          throw err;
        });
    }
    return vectorsPromise;
  }

  /* ── 512 维向量星图（纯 JS 幂迭代 PCA 投影，零外部依赖） ── */
  function buildConstellation() {
    if (!features || !clips.length || starNodes.length) return;
    const N = clips.length;
    const clipVecs = clips.map(clip => {
      const avg = new Float32Array(DIM);
      for (const fr of clip.frames) {
        const base = fr.vector * DIM;
        for (let d = 0; d < DIM; d++) avg[d] += features[base + d];
      }
      let norm = 0;
      for (let d = 0; d < DIM; d++) norm += avg[d] * avg[d];
      const inv = 1 / (Math.sqrt(norm) || 1);
      for (let d = 0; d < DIM; d++) avg[d] *= inv;
      return avg;
    });

    const mean = new Float32Array(DIM);
    for (const v of clipVecs) for (let d = 0; d < DIM; d++) mean[d] += v[d] / N;
    const centered = clipVecs.map(v => {
      const c = new Float32Array(DIM);
      for (let d = 0; d < DIM; d++) c[d] = v[d] - mean[d];
      return c;
    });

    function powerPC(ortho = null) {
      const w = new Float32Array(DIM);
      for (let d = 0; d < DIM; d++) w[d] = Math.sin(d * 1.618 + (ortho ? 7.3 : 1.1));
      for (let iter = 0; iter < 24; iter++) {
        const next = new Float32Array(DIM);
        for (let i = 0; i < N; i++) {
          const row = centered[i];
          let proj = 0;
          for (let d = 0; d < DIM; d++) proj += row[d] * w[d];
          for (let d = 0; d < DIM; d++) next[d] += proj * row[d];
        }
        if (ortho) {
          let dotO = 0;
          for (let d = 0; d < DIM; d++) dotO += next[d] * ortho[d];
          for (let d = 0; d < DIM; d++) next[d] -= dotO * ortho[d];
        }
        let norm = 0;
        for (let d = 0; d < DIM; d++) norm += next[d] * next[d];
        const inv = 1 / (Math.sqrt(norm) || 1);
        for (let d = 0; d < DIM; d++) w[d] = next[d] * inv;
      }
      return w;
    }

    const pc1 = powerPC();
    const pc2 = powerPC(pc1);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const rawPts = centered.map((row, idx) => {
      let x = 0, y = 0;
      for (let d = 0; d < DIM; d++) { x += row[d] * pc1[d]; y += row[d] * pc2[d]; }
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      return { clip: clips[idx], vec: clipVecs[idx], rx: x, ry: y };
    });

    const spanX = Math.max(1e-5, maxX - minX);
    const spanY = Math.max(1e-5, maxY - minY);
    starNodes = rawPts.map(p => ({
      clip: p.clip,
      vec: p.vec,
      x: 0.11 + 0.78 * ((p.rx - minX) / spanX),
      y: 0.11 + 0.78 * ((p.ry - minY) / spanY)
    }));

    // Gentle node separation so stars stay legible without distorting semantic neighborhoods
    for (let step = 0; step < 10; step++) {
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const dx = starNodes[j].x - starNodes[i].x;
          const dy = starNodes[j].y - starNodes[i].y;
          const dist = Math.hypot(dx, dy) || 0.001;
          if (dist < 0.068) {
            const push = (0.068 - dist) * 0.28;
            const ux = dx / dist, uy = dy / dist;
            starNodes[i].x = Math.max(0.08, Math.min(0.92, starNodes[i].x - ux * push));
            starNodes[i].y = Math.max(0.08, Math.min(0.92, starNodes[i].y - uy * push));
            starNodes[j].x = Math.max(0.08, Math.min(0.92, starNodes[j].x + ux * push));
            starNodes[j].y = Math.max(0.08, Math.min(0.92, starNodes[j].y + uy * push));
          }
        }
      }
    }
    pcaBasis = { mean, pc1, pc2, minX, spanX, minY, spanY };
  }

  function getQueryStarPos() {
    if (!pcaBasis || !items.length || !items[0].best) return null;
    // Anchor sits in the semantic gravity center of top-3 matches blended with linear PCA projection
    let cx = 0, cy = 0, wSum = 0;
    const topK = Math.min(4, items.length);
    for (let i = 0; i < topK; i++) {
      const node = starNodes.find(n => n.clip.key === items[i].clip.key);
      if (!node) continue;
      const w = Math.pow(0.55, i);
      cx += node.x * w; cy += node.y * w; wSum += w;
    }
    if (!wSum) return null;
    cx /= wSum; cy /= wSum;
    if (currentVector) {
      let rx = 0, ry = 0;
      for (let d = 0; d < DIM; d++) {
        const c = currentVector[d] - pcaBasis.mean[d];
        rx += c * pcaBasis.pc1[d]; ry += c * pcaBasis.pc2[d];
      }
      const px = Math.max(0.08, Math.min(0.92, 0.11 + 0.78 * ((rx - pcaBasis.minX) / pcaBasis.spanX)));
      const py = Math.max(0.08, Math.min(0.92, 0.11 + 0.78 * ((ry - pcaBasis.minY) / pcaBasis.spanY)));
      return { x: cx * 0.72 + px * 0.28, y: cy * 0.72 + py * 0.28 };
    }
    return { x: cx, y: cy };
  }

  function drawStarMap() {
    const canvas = $('starMap');
    if (!canvas || $('mapWrap').hidden) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.round(rect.width * dpr);
    const H = Math.round(rect.height * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    const w = rect.width, h = rect.height;

    ctx.fillStyle = '#f8f6f1';
    ctx.fillRect(0, 0, w, h);

    // Subtle cartography reticles
    ctx.strokeStyle = 'rgba(22,22,22,0.06)';
    ctx.lineWidth = 1;
    for (const r of [0.22, 0.38]) {
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, Math.min(w, h) * r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 14); ctx.lineTo(w * 0.5, h - 14);
    ctx.moveTo(14, h * 0.5); ctx.lineTo(w - 14, h * 0.5);
    ctx.stroke();

    if (!starNodes.length) {
      ctx.fillStyle = 'rgba(22,22,22,0.42)';
      ctx.font = '13px serif';
      ctx.textAlign = 'center';
      ctx.fillText('正在构建 512 维向量星图…', w * 0.5, h * 0.5);
      ctx.restore();
      return;
    }

    const visibleKeys = new Set(items.map(r => r.clip.key));
    const rankByKey = new Map(items.map((r, idx) => [r.clip.key, idx]));
    const activeKey = items[position]?.clip?.key;
    const anchorPos = mode === 'recall' ? getQueryStarPos() : null;

    // Semantic gravity lines from Memory Anchor to top-6 matched clips
    if (anchorPos) {
      const ax = anchorPos.x * w, ay = anchorPos.y * h;
      const topN = Math.min(6, items.length);
      for (let i = topN - 1; i >= 0; i--) {
        const node = starNodes.find(n => n.clip.key === items[i].clip.key);
        if (!node) continue;
        const nx = node.x * w, ny = node.y * h;
        const strength = 1 - i / topN;
        ctx.beginPath();
        const mx = (ax + nx) * 0.5 + (ny - ay) * 0.08;
        const my = (ay + ny) * 0.5 - (nx - ax) * 0.08;
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(mx, my, nx, ny);
        ctx.strokeStyle = i === 0
          ? 'rgba(158,42,32,0.72)'
          : 'rgba(158,42,32,' + (0.14 + strength * 0.34).toFixed(2) + ')';
        ctx.lineWidth = i === 0 ? 1.8 : 1.05;
        ctx.stroke();
      }
    }

    // Draw all 33 clip stars
    for (const node of starNodes) {
      const inPool = visibleKeys.has(node.clip.key);
      const rankIdx = rankByKey.get(node.clip.key);
      const isCurrent = node.clip.key === activeKey;
      const isHover = hoveredNode && hoveredNode.clip.key === node.clip.key;
      const x = node.x * w, y = node.y * h;

      let rad = inPool ? 4.2 : 2.6;
      if (mode === 'recall' && rankIdx !== undefined && rankIdx < 5) rad = 6.2 - rankIdx * 0.45;
      if (isCurrent || isHover) rad += 1.8;

      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      if (!inPool) {
        ctx.fillStyle = 'rgba(22,22,22,0.12)';
      } else if (isCurrent || (mode === 'recall' && rankIdx === 0)) {
        ctx.fillStyle = '#9e2a20';
      } else if (mode === 'recall' && rankIdx !== undefined && rankIdx < 5) {
        ctx.fillStyle = 'rgba(158,42,32,0.58)';
      } else {
        ctx.fillStyle = isHover ? '#161616' : 'rgba(22,22,22,0.48)';
      }
      ctx.fill();

      if (isCurrent || isHover) {
        ctx.beginPath();
        ctx.arc(x, y, rad + 4, 0, Math.PI * 2);
        ctx.strokeStyle = isCurrent ? 'rgba(158,42,32,0.55)' : 'rgba(22,22,22,0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Label top-3 matches or current clip cleanly
      if (inPool && (isCurrent || (mode === 'recall' && rankIdx !== undefined && rankIdx < 3))) {
        ctx.font = '11px "Song","Noto Serif SC",serif';
        ctx.fillStyle = isCurrent ? '#9e2a20' : 'rgba(22,22,22,0.72)';
        ctx.textAlign = x > w * 0.65 ? 'right' : 'left';
        const tx = x + (x > w * 0.65 ? -10 : 10);
        const shortTitle = node.clip.title.length > 9 ? node.clip.title.slice(0, 9) + '…' : node.clip.title;
        ctx.fillText((mode === 'recall' && rankIdx !== undefined ? '#' + (rankIdx + 1) + ' ' : '') + shortTitle, tx, y + 4);
      }
    }

    // Draw Vermilion Diamond Memory Anchor for active query
    if (anchorPos) {
      const ax = anchorPos.x * w, ay = anchorPos.y * h;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#9e2a20';
      ctx.fillRect(-5, -5, 10, 10);
      ctx.strokeStyle = '#f8f6f1';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-5, -5, 10, 10);
      ctx.restore();

      ctx.font = '11px "Song","Noto Serif SC",serif';
      ctx.fillStyle = '#9e2a20';
      ctx.textAlign = 'center';
      ctx.fillText(visualQueryMeta ? '画面锚点' : '记忆锚点', ax, ay - 12);
    }

    ctx.restore();
  }

  function showMapTooltip(node, clientX, clientY) {
    const tip = $('mapTip');
    if (!node) { tip.hidden = true; return; }
    const wrapRect = $('mapWrap').getBoundingClientRect();
    tip.replaceChildren();
    const img = document.createElement('img');
    img.alt = '';
    if (node.clip.cover) {
      img.referrerPolicy = 'no-referrer';
      img.src = node.clip.cover;
    } else if (node.clip.frames?.length) {
      img.src = node.clip.frames[Math.floor(node.clip.frames.length * 0.35)].path;
    }
    const title = document.createElement('strong');
    title.textContent = node.clip.title;
    const rankIdx = items.findIndex(r => r.clip.key === node.clip.key);
    const meta = document.createElement('small');
    meta.textContent = node.clip.field + (rankIdx >= 0 && mode === 'recall' ? ' · 匹配第 ' + (rankIdx + 1) + ' 名' : ' · ' + stamp(node.clip.duration));
    tip.append(img, title, meta);
    tip.hidden = false;

    const x = Math.max(8, Math.min(wrapRect.width - 218, clientX - wrapRect.left + 14));
    const y = Math.max(8, Math.min(wrapRect.height - 150, clientY - wrapRect.top - 16));
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  }

  function setAsideView(next) {
    asideView = next;
    $('viewList').setAttribute('aria-selected', String(next === 'list'));
    $('viewMap').setAttribute('aria-selected', String(next === 'map'));
    $('playlist').hidden = next !== 'list';
    $('mapWrap').hidden = next !== 'map';
    if (next === 'map') {
      loadVectors().then(() => drawStarMap()).catch(() => {});
      drawStarMap();
    } else {
      $('mapTip').hidden = true;
    }
  }

  const networkPool = () => clips.filter(clip => $('network').checked || !clip.source);
  const available = () => networkPool().filter(clip => mode === 'watch'
    ? !category.value || clip.field === category.value
    : !$('seen').checked || seen.has(clip.key));

  function updateCount() {
    const net = networkPool();
    const pool = available();
    const seenInNet = net.filter(c => seen.has(c.key)).length;
    if (mode === 'watch' && category.value) {
      $('count').textContent = '本分类 ' + pool.length + ' 条（共 ' + net.length + ' 条可搜）· ' + seenInNet + ' 条在放映页打开过';
    } else {
      $('count').textContent = pool.length + ' 条可搜 · ' + pool.filter(c => seen.has(c.key)).length + ' 条在放映页打开过';
    }
  }

  function openMedia(clip, time, { autoplay = false, muted = false, hideControls = false } = {}) {
    const isOnline = Boolean(clip.source);
    const startSec = Math.floor(time);

    if (isOnline) {
      const params = new URLSearchParams({ bvid: clip.key, autoplay: '0', danmaku: '0', t: String(startSec) });
      const original = new URL(clip.source);
      original.searchParams.set('t', String(startSec));
      if (clip.part) {
        params.set('page', String(clip.part));
        original.searchParams.set('p', String(clip.part));
      }
      $('source').href = original.href;
      $('source').hidden = false;
      $('hint').textContent = 'B 站播放器需联网。若加载受限或起点有偏差，可点「到 B 站播放」查看原片。';

      if (currentMediaState.isOnline && currentMediaState.key === clip.key && currentMediaState.time === startSec) {
        return;
      }

      const media = document.createElement('iframe');
      media.title = clip.title;
      media.allow = 'fullscreen; autoplay; picture-in-picture';
      media.src = 'https://player.bilibili.com/player.html?' + params;
      $('player').replaceChildren(media);
      currentMediaState = { key: clip.key, isOnline: true, time: startSec };
      return;
    }

    $('source').hidden = true;
    $('hint').textContent = '';

    const existing = $('player').querySelector('video');
    if (existing && !currentMediaState.isOnline && currentMediaState.key === clip.key && !hideControls) {
      existing.controls = true;
      existing.muted = muted;
      const seek = () => {
        existing.currentTime = time;
        if (autoplay) existing.play().catch(() => {});
      };
      if (existing.readyState >= 1) seek();
      else existing.addEventListener('loadedmetadata', seek, { once: true });
      currentMediaState.time = time;
      return;
    }

    const media = document.createElement('video');
    media.controls = !hideControls;
    media.muted = muted;
    media.playsInline = true;
    media.src = clip.mediaPath;
    media.addEventListener('loadedmetadata', () => {
      media.currentTime = time;
      if (autoplay) media.play().catch(() => {});
    }, { once: true });
    $('player').replaceChildren(media);
    currentMediaState = { key: clip.key, isOnline: false, time };
  }

  function renderFeedbackTags() {
    const host = $('feedbackTags');
    host.replaceChildren();
    if (mode !== 'recall' || !feedback.length) return;
    feedback.forEach((entry, idx) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'fb-tag ' + entry.type;
      chip.title = '点击移除该条反馈';
      chip.textContent = (entry.type === 'like'
        ? '相似：' + entry.title + ' ' + stamp(entry.time)
        : '排除：' + entry.title) + ' ×';
      chip.onclick = () => {
        feedback.splice(idx, 1);
        rerank();
      };
      host.append(chip);
    });
  }

  function renderSimTimeline(index, clip, best, frameScores, activeTime) {
    const host = $('simTimeline');
    if (!host) return;
    host.replaceChildren();
    if (!best || !frameScores || frameScores.length < 2) {
      host.hidden = true;
      return;
    }
    host.hidden = false;
    const minS = Math.min(...frameScores.map(f => f.score));
    const maxS = Math.max(...frameScores.map(f => f.score));
    const span = Math.max(0.04, maxS - minS);
    const peakFrame = frameScores.reduce((a, b) => a.score >= b.score ? a : b);

    const head = document.createElement('div');
    head.className = 'sim-head';
    const label = document.createElement('span');
    label.textContent = '帧语义相似度时间轴 · 点击热力峰跳转';
    const peakTag = document.createElement('b');
    peakTag.textContent = '峰值 ' + stamp(peakFrame.t);
    head.append(label, peakTag);

    const bars = document.createElement('div');
    bars.className = 'sim-bars';
    frameScores.forEach(fr => {
      const norm = Math.max(0.12, Math.min(1, (fr.score - minS) / span));
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sim-bar' + (norm > 0.78 ? ' peak' : (norm > 0.48 ? ' mid' : ''));
      btn.title = stamp(fr.t) + ' · 相对匹配度 ' + Math.round(norm * 100) + '%';
      btn.setAttribute('aria-label', '跳至 ' + stamp(fr.t) + '，匹配度 ' + Math.round(norm * 100) + '%');
      btn.setAttribute('aria-pressed', String(Math.abs(fr.t - activeTime) < 0.6));
      const fill = document.createElement('i');
      fill.style.height = Math.round(norm * 100) + '%';
      btn.append(fill);
      btn.onclick = () => choose(index, fr.t, { autoplay: true, scroll: false });
      bars.append(btn);
    });

    const axis = document.createElement('div');
    axis.className = 'sim-axis';
    const s0 = document.createElement('span'); s0.textContent = stamp(frameScores[0].t);
    const s1 = document.createElement('span'); s1.textContent = clip.frames.length + ' 帧预计算向量';
    const s2 = document.createElement('span'); s2.textContent = stamp(clip.duration || frameScores[frameScores.length - 1].t);
    axis.append(s0, s1, s2);

    host.append(head, bars, axis);
  }

  function choose(index, point, { autoplay = false, scroll = true, preserveMedia = false } = {}) {
    position = index;
    const { clip, best, frameScores } = items[index];
    if (mode === 'watch') {
      watchKey = clip.key;
      seen.add(clip.key);
    }
    const time = point ?? best?.t ?? 0;
    currentTime = time;
    updateCount();

    if (!preserveMedia) {
      openMedia(clip, time, { autoplay });
    }

    $('caption').textContent = clip.title + (mode === 'recall' ? ' · ' + stamp(time) : '');
    $('summary').textContent = clip.field + ' · ' + (clip.author ? 'UP 主 ' + clip.author : '本地样片') + (clip.part ? ' · 第 ' + clip.part + ' P' : '');
    $('counter').textContent = (index + 1) + ' / ' + items.length;
    $('prev').disabled = index === 0;
    $('next').disabled = index === items.length - 1;
    $('similarWatch').hidden = mode !== 'watch';
    $('seekPoints').replaceChildren();
    $('feedback').hidden = !best;
    $('undo').disabled = !feedback.length;
    $('skip').disabled = items.length < 2;
    renderFeedbackTags();
    renderSimTimeline(index, clip, best, frameScores, time);

    if (best) {
      const nearest = clip.anchors.reduce((a, b) => Math.abs(a.t - time) <= Math.abs(b.t - time) ? a : b);
      if (Math.abs(nearest.t - time) <= 2) {
        $('summary').textContent += ' · ' + (Math.abs(nearest.t - time) < 0.1 ? '' : '附近画面：') + nearest.caption;
      }
      for (const t of [...new Set([best.t, ...clip.anchors.map(a => a.t)])].sort((a, b) => a - b)) {
        const jump = document.createElement('button');
        jump.type = 'button';
        jump.textContent = stamp(t) + (t === best.t ? ' · 最相关' : '');
        jump.setAttribute('aria-pressed', String(t === time));
        jump.onclick = () => choose(index, t, { autoplay: true, scroll: false });
        $('seekPoints').append(jump);
      }
    }

    [...$('playlist').children].forEach((button, i) => button.setAttribute('aria-current', String(i === index)));
    const selected = $('playlist').children[index];
    if (scroll && selected && asideView === 'list') {
      selected.scrollIntoView({ block: 'nearest' });
    }
    if (asideView === 'map') drawStarMap();
  }

  function thumbnail(clip, best) {
    if (clip.source) {
      const poster = document.createElement('span');
      poster.className = 'poster online';
      poster.textContent = clip.field;
      if (clip.cover) {
        const image = document.createElement('img');
        image.alt = '';
        image.loading = 'lazy';
        image.decoding = 'async';
        image.referrerPolicy = 'no-referrer';
        image.onerror = () => image.remove();
        image.src = clip.cover;
        poster.append(image);
      }
      return poster;
    }
    const frame = best
      ? clip.frames.reduce((a, b) => Math.abs(a.t - best.t) <= Math.abs(b.t - best.t) ? a : b)
      : clip.frames[Math.floor(clip.frames.length * 0.35)];
    const poster = document.createElement('img');
    poster.className = 'poster';
    poster.alt = '';
    poster.loading = 'lazy';
    poster.src = frame.path;
    return poster;
  }

  function list(rows, start = 0, options = {}) {
    items = rows;
    $('playlist').replaceChildren();
    $('layout').hidden = !items.length;
    if (!items.length) {
      $('player').replaceChildren();
      $('feedbackTags').replaceChildren();
      currentMediaState = { key: null, isOnline: false, time: null };
      if (asideView === 'map') drawStarMap();
      return;
    }
    const topScore = items[0]?.best?.score;
    const minScore = items[items.length - 1]?.best?.score;
    const span = (topScore !== undefined && minScore !== undefined) ? Math.max(0.08, topScore - minScore) : 1;

    items.forEach(({ clip, best }, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'entry';
      const poster = thumbnail(clip, best);
      const text = document.createElement('span');
      const title = document.createElement('strong');
      const info = document.createElement('small');
      title.textContent = clip.title;
      info.textContent = (best ? '定位 ' + stamp(best.t) : stamp(clip.duration)) + ' · ' + (clip.source ? 'B 站' : '本地');
      text.append(title, info);
      if (best) {
        const rel = Math.max(0.06, Math.min(1, (best.score - minScore) / span));
        const track = document.createElement('span');
        track.className = 'rel-track';
        track.setAttribute('aria-hidden', 'true');
        const fill = document.createElement('i');
        fill.style.width = Math.round(rel * 100) + '%';
        track.append(fill);
        text.append(track);
      }
      button.append(poster, text);
      button.onclick = () => choose(i, undefined, { scroll: false });
      $('playlist').append(button);
    });
    choose(start, options.point, options);
  }

  function dot(vector, index) {
    let sum = 0;
    const base = index * DIM;
    for (let i = 0; i < DIM; i++) sum += vector[i] * features[base + i];
    return sum;
  }

  function queryCues(query) {
    const text = clean(query);
    const stripped = stripDe(text);
    const cues = new Map();

    for (let i = 0; i < text.length;) {
      let matched = null;
      for (const [form, term] of phrases) {
        if (form.length === 1 && general.has(term)) continue;
        if (text.startsWith(form, i)) {
          matched = [form, term];
          break;
        }
      }
      if (matched) {
        cues.set(matched[1], matched[0]);
        i += matched[0].length;
      } else {
        i++;
      }
    }

    if (vocabulary.has(text)) cues.set(vocabulary.get(text), text);
    else if (vocabulary.has(stripped)) cues.set(vocabulary.get(stripped), stripped);
    if (cues.size > 1) {
      for (const term of general) cues.delete(term);
    }
    return { text, stripped, cues };
  }

  function lexical({ text, stripped, cues }, anchor) {
    let matched = 0;
    let total = 0;
    let maxLen = 0;
    for (const [term, form] of cues) {
      const df = documents.get(term);
      if (!df) continue;
      const weight = Math.log1p(clips.length / df);
      total += weight;
      if (anchor.terms.has(term) || (form.length >= 2 && (anchor.normalizedCaption.includes(form) || anchor.strippedCaption.includes(form)))) {
        matched += weight;
        if (form.length > maxLen) maxLen = form.length;
      }
    }
    const coverage = total ? matched / total : 0;
    const exact = (text.length >= 2 && anchor.normalizedCaption.includes(text))
      || (stripped.length >= 2 && anchor.strippedCaption.includes(stripped));
    const strength = Math.min(1, Math.log1p(matched) / Math.log(4));
    const singleCharDamp = (!exact && maxLen === 1 && text.length >= 6) ? 0.25 : 1;
    return Math.max(exact ? 0.19 : 0, 0.20 * coverage * strength * singleCharDamp);
  }

  function rank(query, vector, visualOnly = false) {
    const cues = visualOnly ? { text: '', stripped: '', cues: new Map() } : queryCues(query);
    const skipped = new Set(feedback.filter(f => f.type === 'skip').map(f => f.key));
    const likes = feedback.filter(f => f.type === 'like').map(f => f.vector);
    const rows = available()
      .filter(clip => !skipped.has(clip.key))
      .map(clip => {
        const frames = clip.frames.map(frame => {
          const visualSim = dot(vector, frame.vector);
          const boost = likes.length ? 0.12 * likes.reduce((s, v) => s + dot(v, frame.vector), 0) / likes.length : 0;
          return { t: frame.t, score: visualSim + boost, rawVisual: visualSim, rawText: 0, lex: 0 };
        });
        if (visualOnly) {
          const best = frames.reduce((a, b) => a.score >= b.score ? a : b);
          return { clip, best, frameScores: frames };
        }
        const points = clip.anchors.map(anchor => {
          const visual = frames.reduce((a, b) => Math.abs(a.t - anchor.t) <= Math.abs(b.t - anchor.t) ? a : b);
          const description = dot(vector, anchor.vector);
          const lex = lexical(cues, anchor);
          return {
            t: anchor.t,
            score: visual.score + 0.28 * (description - 0.45) + lex,
            rawVisual: visual.rawVisual,
            rawText: description,
            lex
          };
        });
        const best = [...frames, ...points].reduce((a, b) => a.score >= b.score ? a : b);
        return { clip, best, frameScores: frames };
      });
    return rows.sort((a, b) => b.best.score - a.best.score);
  }

  function isLowConfidence(rows) {
    if (!rows.length) return true;
    const top = rows[0].best;
    if (top.lex >= 0.08) return false;
    if (rows.length >= 4) {
      const vis = rows.map(r => r.best.rawVisual).sort((a, b) => b - a);
      const medVis = vis[Math.floor(vis.length / 2)];
      return top.rawVisual < 0.39 || (top.rawVisual - medVis) < 0.045;
    }
    return top.rawVisual < 0.39 && top.rawText < 0.68;
  }

  function checkBlindBoxResult(rows) {
    if (!blindTarget) return null;
    const idx = rows.findIndex(r => r.clip.key === blindTarget.clip.key);
    if (idx === -1) return null;
    const delta = Math.abs(rows[idx].best.t - blindTarget.time);
    if (idx === 0) {
      const msg = '盲盒命中第 1 名！你精准找回了《' + blindTarget.clip.title + '》（时间仅差 ' + Math.round(delta) + ' 秒）。';
      blindTarget = null;
      $('revealBlind').hidden = true;
      return { msg, warn: false };
    }
    if (idx < 3) {
      const msg = '盲盒进入前 3（第 ' + (idx + 1) + ' 名：《' + blindTarget.clip.title + '》）！可继续补充细节冲击第 1 名。';
      return { msg, warn: false };
    }
    return { msg: '盲盒目标当前排在第 ' + (idx + 1) + ' 名，再补充一点画面细节或试试「向量星图」！', warn: false };
  }

  function triggerModelLoad() {
    if (ready || loading) return;
    loading = true;
    loadError = '';
    loadProgressText = '正在连接并加载本地模型…';
    setLoadProgress(0.05);
    engine.postMessage({ modelURL: new URL(MODEL_URL, location.href).href });
  }

  async function search() {
    const text = $('q').value.trim();
    visualQueryMeta = null;
    feedback = [];
    ticket++;
    const currentTicket = ticket;
    updateCount();

    if (!text) {
      activeQuery = '';
      currentVector = null;
      list([]);
      setNotice('请输入你记得的画面。');
      return;
    }
    if (!available().length) {
      list([]);
      setNotice('当前范围没有视频，可取消筛选或先去看短片。');
      return;
    }

    activeQuery = text;
    if (mode === 'recall') {
      const shareHash = '#search?q=' + encodeURIComponent(text);
      if (location.hash !== shareHash) history.replaceState(null, '', shareHash);
    }
    try {
      await loadVectors();
    } catch (error) {
      if (currentTicket !== ticket) return;
      setNotice(error.message || '帧向量加载失败，请刷新重试。', true);
      return;
    }
    if (currentTicket !== ticket || mode !== 'recall') return;

    if (ready) {
      setNotice('正在比较画面和描述…');
      engine.postMessage({ id: currentTicket, text });
    } else {
      triggerModelLoad();
      setNotice(loadProgressText || '正在加载本地模型，加载后会自动搜索…');
    }
  }

  /* ── 免下载模型：在放映页直接「以这一幕找相似」 ── */
  async function searchByCurrentFrame() {
    if (!items[position]) return;
    const clip = items[position].clip;
    const time = $('player').querySelector('video')?.currentTime ?? currentTime;
    const frame = clip.frames.reduce((a, b) => Math.abs(a.t - time) <= Math.abs(b.t - time) ? a : b);
    try {
      await loadVectors();
    } catch (err) {
      setNotice(err.message || '帧向量加载失败', true);
      return;
    }
    const vec = features.subarray(frame.vector * DIM, (frame.vector + 1) * DIM);
    feedback = [];
    activeQuery = '';
    $('q').value = '';
    currentVector = vec;
    visualQueryMeta = { clip, time: frame.t, vector: vec };
    applyMode('recall', { updateHash: true, skipClear: true });
    const rows = rank('', vec, true);
    setNotice('已按《' + clip.title + '》 ' + stamp(frame.t) + ' 的画面特征即时检索全库（无需下载文本模型），切到「向量星图」可看语义邻近分布。');
    // Put the most similar OTHER video in focus if available, or #1
    const startIdx = rows.length > 1 && rows[0].clip.key === clip.key ? 1 : 0;
    list(rows, startIdx);
  }

  /* ── 记忆盲盒：随机闪看 3.5 秒本地镜头，挑战凭一句话找回它 ── */
  function stopBlindTimer() {
    clearTimeout(blindTimer);
    clearInterval(blindTick);
    $('blindBanner').hidden = true;
  }

  function startBlindBox() {
    stopBlindTimer();
    const localClips = clips.filter(c => !c.source && c.anchors.length);
    if (!localClips.length) return;
    const pick = localClips[Math.floor(Math.random() * localClips.length)];
    const anchor = pick.anchors[Math.floor(Math.random() * pick.anchors.length)];
    blindTarget = { clip: pick, time: anchor.t };

    // Ensure recall mode without revealing playlist/title during 3.5s flash
    applyMode('recall', { updateHash: true, skipClear: true });
    $('q').value = '';
    activeQuery = '';
    visualQueryMeta = null;
    currentVector = null;
    feedback = [];
    $('playlist').replaceChildren();
    $('layout').hidden = false;
    $('caption').textContent = '记忆盲盒 · 记住眼前这 3 秒画面';
    $('summary').textContent = '倒计时结束后画面将隐藏，试着用自己的话找回它。';
    $('counter').textContent = '盲盒挑战';
    $('seekPoints').replaceChildren();
    if ($('simTimeline')) { $('simTimeline').replaceChildren(); $('simTimeline').hidden = true; }
    $('feedback').hidden = true;
    $('feedbackTags').replaceChildren();
    $('similarWatch').hidden = true;
    $('revealBlind').hidden = true;
    $('blindBanner').hidden = false;
    $('blindFill').style.width = '100%';
    setNotice('仔细看下方画面……');

    openMedia(pick, anchor.t, { autoplay: true, muted: true, hideControls: true });

    const totalMs = 3500;
    const startTs = performance.now();
    blindTick = setInterval(() => {
      const left = Math.max(0, 1 - (performance.now() - startTs) / totalMs);
      $('blindFill').style.width = Math.round(left * 100) + '%';
      $('blindStatus').textContent = '记住这 3 秒画面…… ' + (left * 3.5).toFixed(1) + 's';
    }, 60);

    blindTimer = setTimeout(() => {
      stopBlindTimer();
      list([]);
      $('revealBlind').hidden = false;
      setNotice('盲盒已封存！凭刚才的印象写一句话按回车，看看能否把那一幕找回前 3 名。');
      $('q').focus({ preventScroll: true });
    }, totalMs);
  }

  function handleLoadFailure(message) {
    loading = false;
    loadProgressText = '';
    setLoadProgress(null);
    loadError = message || '模型加载失败。请检查网络后重新搜索。';
    if (mode === 'recall') setNotice(loadError, true);
  }

  engine.onerror = () => handleLoadFailure('模型工作线程异常，请刷新页面后重试。');

  engine.onmessage = ({ data }) => {
    if (data.error) {
      if (data.phase === 'encode' && ready) {
        if (data.id === ticket && mode === 'recall') {
          setNotice('本次检索计算失败：' + data.error, true);
        }
      } else {
        handleLoadFailure(data.error + '。请检查网络后重新搜索。');
      }
      return;
    }

    if (data.progress) {
      const [done, total, cachedCount] = data.progress;
      setLoadProgress(done / total);
      loadProgressText = cachedCount === done
        ? '正在从本地缓存读取模型（' + done + '/' + total + '）…'
        : '正在下载搜索模型（' + done + '/' + total + '）…';
      if (mode === 'recall' && (activeQuery || loading)) {
        setNotice(loadProgressText);
      }
      return;
    }

    if (data.ready) {
      ready = true;
      loading = false;
      loadError = '';
      loadProgressText = '';
      setLoadProgress(null);
      if (mode === 'recall' && activeQuery) {
        setNotice('正在比较画面和描述…');
        engine.postMessage({ id: ticket, text: activeQuery });
      } else if (mode === 'recall') {
        setNotice('本地模型已就绪，输入画面描述后按回车即可搜索。');
      }
      return;
    }

    if (data.id !== ticket || mode !== 'recall') return;
    currentVector = data.vector;
    const rows = rank(activeQuery, currentVector, false);
    const blindRes = checkBlindBoxResult(rows);
    if (blindRes) {
      setNotice(blindRes.msg, blindRes.warn);
    } else if (isLowConfidence(rows)) {
      setNotice('当前描述与演示库画面匹配度偏低，目标可能不在库中；以下仍按最接近程度排列。', true);
    } else {
      setNotice('按画面和描述的相似程度排列。可点击时间点跳播，或切到右侧「向量星图」查看语义连线。');
    }
    list(rows);
  };

  function rerank({ preserveCurrentKey = null } = {}) {
    if (!currentVector) return;
    const isVis = Boolean(visualQueryMeta);
    const rows = rank(activeQuery, currentVector, isVis);
    const keepMedia = Boolean(preserveCurrentKey && rows.length && rows[0].clip.key === preserveCurrentKey);
    const opts = keepMedia ? { preserveMedia: true, point: currentTime, scroll: false } : {};
    list(rows, 0, opts);

    if (!feedback.length) {
      if (isVis) {
        setNotice('已恢复《' + visualQueryMeta.clip.title + '》的画面相似排序。');
      } else {
        setNotice(isLowConfidence(rows)
          ? '已恢复初始结果（当前描述匹配度偏低，目标可能不在库中）。'
          : '已恢复初始搜索结果。', isLowConfidence(rows));
      }
    } else if (keepMedia) {
      setNotice('已按当前画面重排（共 ' + feedback.length + ' 条反馈），右侧列表已优先列出最相似的镜头。');
    } else {
      setNotice('已应用 ' + feedback.length + ' 条反馈，按相似程度重新排列。');
    }
  }

  function applyMode(nextMode, { updateHash = false, skipClear = false } = {}) {
    const modeChanged = nextMode !== mode;
    mode = nextMode;
    if (mode === 'watch') stopBlindTimer();

    if (updateHash) {
      const targetHash = mode === 'recall' ? '#search' : '#watch';
      if (location.hash !== targetHash) {
        history.replaceState(null, '', targetHash);
      }
    }

    for (const name of ['watch', 'recall']) {
      $(name).setAttribute('aria-current', mode === name ? 'page' : 'false');
    }
    $('intro').hidden = mode !== 'watch';
    $('categoryFilter').hidden = mode !== 'watch';
    $('queryArea').hidden = $('seenFilter').hidden = mode !== 'recall';

    if (mode === 'watch') {
      const enabled = new Set(networkPool().map(clip => clip.field));
      for (const option of category.options) {
        option.disabled = Boolean(option.value) && !enabled.has(option.value);
      }
      if (category.selectedOptions[0]?.disabled) category.value = '';
      updateCount();
      const pool = available();
      const idx = Math.max(0, pool.findIndex(c => c.key === watchKey));
      list(pool.map(clip => ({ clip })), idx, { scroll: false });
      return;
    }

    updateCount();
    loadVectors().catch(() => {});
    if (skipClear) return;

    if (modeChanged && currentVector && (visualQueryMeta || (activeQuery && $('q').value.trim() === activeQuery))) {
      rerank();
      return;
    }

    if (!activeQuery && !visualQueryMeta) {
      list([]);
      if (loading && loadProgressText) setNotice(loadProgressText);
      else if (loadError) setNotice(loadError, true);
      else setNotice('输入后按回车，或直接点击下方示例描述。');
      $('q').focus({ preventScroll: true });
    }
  }

  function syncFromHash() {
    const parsed = parseSearchHash();
    if (parsed.recall) {
      if (mode !== 'recall') applyMode('recall');
      if (parsed.q && parsed.q !== activeQuery) {
        $('q').value = parsed.q;
        search();
      }
    } else if (location.hash === '#watch' || location.hash === '') {
      if (mode !== 'watch') applyMode('watch');
    }
  }

  function bindEvents() {
    $('go').onclick = $('recall').onclick = () => applyMode('recall', { updateHash: true });
    $('watch').onclick = () => applyMode('watch', { updateHash: true });
    $('prev').onclick = () => choose(position - 1);
    $('next').onclick = () => choose(position + 1);
    $('similarWatch').onclick = searchByCurrentFrame;
    $('blindBox').onclick = $('blindBoxRecall').onclick = startBlindBox;
    $('revealBlind').onclick = () => {
      if (!blindTarget) return;
      const t = blindTarget;
      blindTarget = null;
      $('revealBlind').hidden = true;
      setNotice('盲盒答案：《' + t.clip.title + '》 ' + stamp(t.time) + '（' + t.clip.field + '）。');
      list([{ clip: t.clip, best: { t: t.time, score: 1 } }], 0, { autoplay: true });
    };

    $('viewList').onclick = () => setAsideView('list');
    $('viewMap').onclick = () => setAsideView('map');

    const canvas = $('starMap');
    function findNearestStar(clientX, clientY, radius = 0.065) {
      if (!starNodes.length) return null;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const mx = (clientX - r.left) / r.width;
      const my = (clientY - r.top) / r.height;
      let nearest = null, bestD = radius;
      for (const node of starNodes) {
        const d = Math.hypot(node.x - mx, node.y - my);
        if (d < bestD) { bestD = d; nearest = node; }
      }
      return nearest;
    }
    canvas.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const nearest = findNearestStar(e.clientX, e.clientY, 0.055);
      if (nearest !== hoveredNode) {
        hoveredNode = nearest;
        canvas.style.cursor = nearest ? 'pointer' : 'crosshair';
        drawStarMap();
      }
      showMapTooltip(nearest, e.clientX, e.clientY);
    });
    canvas.addEventListener('pointerleave', () => {
      hoveredNode = null;
      showMapTooltip(null);
      drawStarMap();
    });
    canvas.addEventListener('click', e => {
      const target = findNearestStar(e.clientX, e.clientY, 0.085) || hoveredNode;
      if (!target) return;
      hoveredNode = target;
      drawStarMap();
      const idx = items.findIndex(r => r.clip.key === target.clip.key);
      if (idx >= 0) choose(idx, undefined, { autoplay: true, scroll: false });
      else {
        watchKey = target.clip.key;
        applyMode('watch', { updateHash: true });
      }
    });
    window.addEventListener('resize', () => { if (asideView === 'map') drawStarMap(); });

    document.querySelectorAll('.examples .example').forEach(btn => {
      btn.onclick = () => {
        $('q').value = btn.textContent.trim();
        search();
      };
    });

    $('like').onclick = () => {
      if (!items[position] || !features) return;
      const clip = items[position].clip;
      const time = $('player').querySelector('video')?.currentTime ?? currentTime;
      const frame = clip.frames.reduce((a, b) => Math.abs(a.t - time) <= Math.abs(b.t - time) ? a : b);
      const duplicate = feedback.some(f => f.type === 'like' && f.key === clip.key && Math.abs(f.time - frame.t) < 0.01);
      if (duplicate) {
        setNotice('已添加过这一刻的相似反馈，可切换右侧列表中的其他镜头查看。');
        return;
      }
      feedback.push({
        type: 'like',
        key: clip.key,
        title: clip.title,
        time: frame.t,
        vector: features.subarray(frame.vector * DIM, (frame.vector + 1) * DIM)
      });
      rerank({ preserveCurrentKey: clip.key });
    };

    $('skip').onclick = () => {
      if (!items[position]) return;
      const clip = items[position].clip;
      feedback.push({ type: 'skip', key: clip.key, title: clip.title });
      rerank();
    };

    $('undo').onclick = () => {
      if (!feedback.length) return;
      feedback.pop();
      rerank();
    };

    $('search').onsubmit = e => {
      e.preventDefault();
      search();
    };

    $('q').oninput = () => {
      if (!$('q').value.trim()) {
        ticket++;
        activeQuery = '';
        visualQueryMeta = null;
        currentVector = null;
        feedback = [];
        list([]);
        setNotice(loading && loadProgressText ? loadProgressText : '');
      }
    };

    $('network').onchange = $('seen').onchange = () => {
      if (mode === 'recall') {
        if (currentVector && (visualQueryMeta || (activeQuery && $('q').value.trim() === activeQuery))) {
          rerank();
        } else if ($('q').value.trim()) {
          search();
        } else {
          updateCount();
        }
      } else {
        applyMode('watch');
      }
    };

    category.onchange = () => applyMode('watch');
    window.addEventListener('hashchange', syncFromHash);

    window.addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape') {
        if (blindTarget) {
          stopBlindTimer();
          blindTarget = null;
          $('revealBlind').hidden = true;
          setNotice('已退出记忆盲盒挑战。');
          return;
        }
        if (document.activeElement === $('q') && $('q').value) {
          $('q').value = '';
          $('q').dispatchEvent(new Event('input'));
          return;
        }
      }
      const inField = ['INPUT', 'TEXTAREA', 'SELECT', 'VIDEO'].includes(document.activeElement?.tagName);
      if (inField) return;
      if (mode === 'recall' && e.key === '/') {
        e.preventDefault();
        $('q').focus();
        $('q').select();
      } else if (e.key === 'ArrowLeft' && position > 0 && items.length) {
        e.preventDefault();
        choose(position - 1);
      } else if (e.key === 'ArrowRight' && position < items.length - 1 && items.length) {
        e.preventDefault();
        choose(position + 1);
      }
    });
  }

  function parseSearchHash() {
    const h = location.hash || '';
    if (h === '#search') return { recall: true, q: '' };
    if (h.startsWith('#search?')) {
      const params = new URLSearchParams(h.slice('#search?'.length));
      return { recall: true, q: (params.get('q') || '').trim() };
    }
    return { recall: false, q: '' };
  }

  async function init() {
    try {
      const res = await fetch(CATALOG_URL);
      if (!res.ok) throw new Error('无法加载样片目录');
      const data = await res.json();
      clips = data.clips;
      watchKey = clips[0].key;

      const totalFrames = clips.reduce((sum, clip) => sum + clip.frames.length, 0);
      const onlineCount = clips.filter(clip => clip.source).length;
      const localCount = clips.length - onlineCount;

      $('onlineTotal').textContent = String(onlineCount);
      $('localTotal').textContent = String(localCount);
      document.querySelectorAll('[data-clip-count]').forEach(el => { el.textContent = String(clips.length); });
      document.querySelectorAll('[data-frame-count]').forEach(el => { el.textContent = String(totalFrames); });

      const categories = [...new Set(clips.map(clip => clip.field))].sort((a, b) => a.localeCompare(b, 'zh-CN'));
      for (const name of categories) category.add(new Option(name, name));

      buildLexicon();
      bindEvents();
      const parsed = parseSearchHash();
      applyMode(parsed.recall ? 'recall' : 'watch');
      if (parsed.recall && parsed.q) {
        $('q').value = parsed.q;
        search();
      }

      setTimeout(() => { loadVectors().catch(() => {}); }, 250);
    } catch (error) {
      $('count').textContent = '样片目录加载失败，请通过 HTTP 服务打开或刷新页面。';
      console.error(error);
    }
  }

  init();
})();
