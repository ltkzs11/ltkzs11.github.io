'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const MODEL_URL = 'assets/model-bb3c8dbc23b1/model.json';
  const CATALOG_URL = 'assets/catalog.json';
  const VECTORS_URL = 'assets/vectors.bin';
  const DIM = 512;

  const seen = new Set();
  const stamp = time => [Math.floor(time / 60), Math.floor(time % 60)].map(n => String(n).padStart(2, '0')).join(':');

  // These phrases describe the same visual cue. The index still requires that
  // the cue be tagged at a specific moment in a clip.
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
  // Strip structural particle '的' while preserving lexical words like 目的/的确/标的.
  const stripDe = s => s.replace(/(?<![目标打])的(?![确])/g, '');

  let clips = [];
  let features = null;
  let vectorsPromise = null;
  let canonical = new Map();
  let documents = new Map();
  let vocabulary = new Map();
  let phrases = [];

  let mode = null;
  let items = [];
  let position = 0;
  let watchKey = '';
  let ticket = 0;

  let ready = false;
  let loading = false;
  let loadError = '';
  let loadProgressText = '';
  let activeQuery = '';
  let currentVector = null;
  let feedback = [];
  let currentTime = 0;
  let currentMediaState = { key: null, isOnline: false, time: null };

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
          return features;
        })
        .catch(err => {
          vectorsPromise = null;
          throw err;
        });
    }
    return vectorsPromise;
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

  function openMedia(clip, time, { autoplay = false } = {}) {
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
    if (existing && !currentMediaState.isOnline && currentMediaState.key === clip.key) {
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
    media.controls = true;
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

  function choose(index, point, { autoplay = false, scroll = true, preserveMedia = false } = {}) {
    position = index;
    const { clip, best } = items[index];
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
    $('seekPoints').replaceChildren();
    $('feedback').hidden = !best;
    $('undo').disabled = !feedback.length;
    $('skip').disabled = items.length < 2;
    renderFeedbackTags();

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
    if (scroll && selected) {
      selected.scrollIntoView({ block: 'nearest' });
    }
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

    // Greedy longest-match scan supporting both multi-char phrases and
    // concrete single-char nouns in the curated vocabulary (e.g. 猫/海/鲸/虫).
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
    // Dampen an isolated single-character coincidence inside a long unrelated query (e.g. "锅" in "南极吃火锅").
    const singleCharDamp = (!exact && maxLen === 1 && text.length >= 6) ? 0.25 : 1;
    return Math.max(exact ? 0.19 : 0, 0.20 * coverage * strength * singleCharDamp);
  }

  function rank(query, vector) {
    const cues = queryCues(query);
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
        return { clip, best };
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
    const rows = rank(activeQuery, currentVector);
    if (isLowConfidence(rows)) {
      setNotice('当前描述与演示库画面匹配度偏低，目标可能不在库中；以下仍按最接近程度排列。', true);
    } else {
      setNotice('按画面和描述的相似程度排列。可点击时间点跳播，或通过下方按钮进一步筛选。');
    }
    list(rows);
  };

  function rerank({ preserveCurrentKey = null } = {}) {
    if (!currentVector) return;
    const rows = rank(activeQuery, currentVector);
    const keepMedia = Boolean(preserveCurrentKey && rows.length && rows[0].clip.key === preserveCurrentKey);
    const opts = keepMedia ? { preserveMedia: true, point: currentTime, scroll: false } : {};
    list(rows, 0, opts);

    if (!feedback.length) {
      setNotice(isLowConfidence(rows)
        ? '已恢复初始结果（当前描述匹配度偏低，目标可能不在库中）。'
        : '已恢复初始搜索结果。', isLowConfidence(rows));
    } else if (keepMedia) {
      setNotice('已按当前画面重排（共 ' + feedback.length + ' 条反馈），右侧列表已优先列出最相似的镜头。');
    } else {
      setNotice('已应用 ' + feedback.length + ' 条反馈，按相似程度重新排列。');
    }
  }

  function applyMode(nextMode, { updateHash = false } = {}) {
    const modeChanged = nextMode !== mode;
    mode = nextMode;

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

    if (modeChanged && activeQuery && currentVector && $('q').value.trim() === activeQuery) {
      rerank();
      return;
    }

    if (!activeQuery) {
      list([]);
      if (loading && loadProgressText) setNotice(loadProgressText);
      else if (loadError) setNotice(loadError, true);
      else setNotice('输入后按回车，或直接点击下方示例描述。');
      $('q').focus({ preventScroll: true });
    }
  }

  function syncFromHash() {
    if (location.hash === '#search') {
      if (mode !== 'recall') applyMode('recall');
    } else if (location.hash === '#watch' || location.hash === '') {
      if (mode !== 'watch') applyMode('watch');
    }
    // Ignore page-scroll anchors such as #how and #demo so search results
    // and active video playback are never reset.
  }

  function bindEvents() {
    $('go').onclick = $('recall').onclick = () => applyMode('recall', { updateHash: true });
    $('watch').onclick = () => applyMode('watch', { updateHash: true });
    $('prev').onclick = () => choose(position - 1);
    $('next').onclick = () => choose(position + 1);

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
        currentVector = null;
        feedback = [];
        list([]);
        setNotice(loading && loadProgressText ? loadProgressText : '');
      }
    };

    $('network').onchange = $('seen').onchange = () => {
      if (mode === 'recall') {
        if (currentVector && activeQuery && $('q').value.trim() === activeQuery) {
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
      applyMode(location.hash === '#search' ? 'recall' : 'watch');

      // Warm up vectors in the background after initial paint.
      setTimeout(() => { loadVectors().catch(() => {}); }, 300);
    } catch (error) {
      $('count').textContent = '样片目录加载失败，请通过 HTTP 服务打开或刷新页面。';
      console.error(error);
    }
  }

  init();
})();
