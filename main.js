(() => {
'use strict';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DPR = Math.min(devicePixelRatio || 1, 1.5);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rand = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, t) => a + (b - a) * t;

/* ── 1D 值噪声，用于山脊和沙丘 ─────────────────────── */
function noise1(seed) {
  const n = 512, v = Float32Array.from({ length: n }, (_, i) => {
    const x = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x);
  });
  const f = x => { const i = Math.floor(x), t = x - i, s = t * t * (3 - 2 * t);
    return lerp(v[((i % n) + n) % n], v[(((i + 1) % n) + n) % n], s); };
  return (x, oct = 4) => { let a = 0, amp = 1, fr = 1, sum = 0;
    for (let o = 0; o < oct; o++) { a += f(x * fr + o * 17) * amp; sum += amp; amp *= .5; fr *= 2; }
    return a / sum; };
}

/* ── 场景画布 ─────────────────────── */
const scenes = {};
function stage(id, setup) {
  const sec = document.getElementById(id), cv = $('canvas', sec), ctx = cv.getContext('2d');
  const s = { sec, cv, ctx, w: 0, h: 0, t: 0, visible: false, still: !!sec.querySelector('.still[style]'), ...setup };
  const fit = () => {
    s.w = sec.clientWidth; s.h = sec.clientHeight;
    cv.width = Math.round(s.w * DPR); cv.height = Math.round(s.h * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    s.init && s.init(s);
  };
  s.fit = fit; fit();
  scenes[id] = s;
  return s;
}

/* 序 · 灯：灯光里的浮尘 */
stage('room', {
  init(s) { s.p = Array.from({ length: 60 }, () => ({ x: rand(.25, .75) * s.w, y: rand(.1, 1) * s.h, r: rand(.4, 1.6), v: rand(.05, .25), ph: rand(0, 6) })); },
  draw(s, dt) {
    const { ctx, w, h } = s; ctx.clearRect(0, 0, w, h);
    const warm = +getComputedStyle(s.sec).getPropertyValue('--warm') || 0;
    if (!warm) return;
    for (const d of s.p) {
      d.y -= d.v * dt * .03; d.x += Math.sin(s.t * .0004 + d.ph) * .12;
      if (d.y < h * .08) { d.y = h; d.x = rand(.25, .75) * w; }
      const inCone = Math.abs(d.x - w / 2) < (d.y / h) * w * .45;
      if (!inCone) continue;
      ctx.globalAlpha = .35 * warm * (1 - d.y / h * .6);
      ctx.fillStyle = '#ffdcaa'; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
});

/* 壹 · 烟雨：斜雨 + 流雾 */
stage('rain', {
  init(s) {
    s.drops = Array.from({ length: Math.round(s.w * s.h / 2600) }, () => s.mk(true));
    s.mist = Array.from({ length: 7 }, (_, i) => ({ x: rand(0, s.w), y: s.h * (.45 + i * .08), r: rand(.3, .55) * s.w, v: rand(.006, .02) }));
  },
  mk(any) { const z = Math.random(); return { x: rand(-.2, 1.1) * this.w, y: any ? rand(0, this.h) : rand(-60, -10), z, l: 10 + z * 28, v: .5 + z * 1.1 }; },
  draw(s, dt) {
    const { ctx, w, h } = s; ctx.clearRect(0, 0, w, h);
    for (const m of s.mist) {
      m.x += m.v * dt; if (m.x - m.r > w) m.x = -m.r;
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
      g.addColorStop(0, 'rgba(200,210,215,.07)'); g.addColorStop(1, 'rgba(200,210,215,0)');
      ctx.fillStyle = g; ctx.fillRect(m.x - m.r, m.y - m.r, m.r * 2, m.r * 2);
    }
    ctx.lineCap = 'round';
    for (const d of s.drops) {
      d.y += d.v * dt; d.x -= d.v * dt * .18;
      if (d.y > h) Object.assign(d, s.mk(false));
      ctx.strokeStyle = `rgba(215,225,230,${.08 + d.z * .22})`; ctx.lineWidth = .5 + d.z * .7;
      ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + d.l * .18, d.y - d.l); ctx.stroke();
    }
  }
});

/* 贰 · 雪：三层景深 + 阵风 */
stage('snow', {
  init(s) { s.f = Array.from({ length: Math.round(s.w * s.h / 3800) }, () => s.mk(true)); },
  mk(any) { const z = Math.random() ** 2; return { x: rand(-.2, 1.2) * this.w, y: any ? rand(0, this.h) : -20, z, r: .6 + z * 3.4, v: .02 + z * .07, ph: rand(0, 6) }; },
  draw(s, dt) {
    const { ctx, w, h, t } = s; ctx.clearRect(0, 0, w, h);
    const gust = .05 + Math.max(0, Math.sin(t * .00035)) ** 3 * .32;
    for (const f of s.f) {
      f.y += f.v * dt; f.x += (gust * (.4 + f.z) + Math.sin(t * .001 + f.ph) * .02) * dt;
      if (f.y > h + 10 || f.x > w + 30) Object.assign(f, s.mk(false));
      ctx.globalAlpha = .25 + f.z * .65;
      ctx.fillStyle = '#f4f6f8';
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
});

/* 叁 · 风：引路之风。草浪、落叶、风痕；划动改变风向 */
stage('wind', {
  dir: { x: 1, y: -.05 }, target: { x: 1, y: -.05 },
  init(s) {
    const n = Math.round(s.w / 3.2);
    s.grass = Array.from({ length: n }, (_, i) => ({ x: i / n * s.w + rand(-3, 3), hgt: rand(.1, .24) * s.h, ph: rand(0, 6), tone: Math.random() }));
    s.grass.sort((a, b) => a.tone - b.tone);
    s.leaves = Array.from({ length: 70 }, () => s.mkLeaf(true));
    s.trails = [];
  },
  mkLeaf(any) { const d = this.dir; return {
    x: any ? rand(0, this.w) : (d.x > 0 ? -20 : this.w + 20), y: any ? rand(.2, .95) * this.h : rand(.2, .95) * this.h,
    s: rand(3, 6), rot: rand(0, 6), vr: rand(-.004, .004), v: rand(.12, .32),
    c: Math.random() < .78 ? `hsl(${rand(352, 372) % 360},${rand(55, 75)}%,${rand(38, 52)}%)` : '#efe6d6' }; },
  draw(s, dt) {
    const { ctx, w, h, t, dir, target } = s; ctx.clearRect(0, 0, w, h);
    dir.x = lerp(dir.x, target.x, .02); dir.y = lerp(dir.y, target.y, .02);
    const base = h * 1.02;
    // 风痕
    if (Math.random() < .06) s.trails.push({ x: dir.x > 0 ? rand(-.2, .5) * w : rand(.5, 1.2) * w, y: rand(.25, .8) * h, life: 0, len: rand(160, 360), amp: rand(6, 18) });
    ctx.lineWidth = 1;
    s.trails = s.trails.filter(tr => (tr.life += dt * .0006) < 1);
    for (const tr of s.trails) {
      const a = Math.sin(tr.life * Math.PI) * .22;
      ctx.strokeStyle = `rgba(255,248,235,${a})`; ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const k = i / 24, px = tr.x + dir.x * (tr.life * 500 + k * tr.len), py = tr.y + dir.y * k * tr.len + Math.sin(k * 6 + tr.life * 8) * tr.amp;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.stroke();
    }
    // 草浪：风压 + 沿风向传播的波（有剧照时不画）
    if (!s.still) for (const g of s.grass) {
      const wave = Math.sin(g.x * .008 - t * .0022 * Math.sign(dir.x || 1) + g.ph * .15);
      const bend = (dir.x * (.35 + .25 * wave)) * g.hgt;
      const l = 30 + g.tone * 38;
      ctx.strokeStyle = `hsla(${34 + g.tone * 10},${30 + g.tone * 25}%,${l}%,${.55 + g.tone * .4})`;
      ctx.lineWidth = .8 + g.tone * 1.1;
      ctx.beginPath(); ctx.moveTo(g.x, base);
      ctx.quadraticCurveTo(g.x + bend * .3, base - g.hgt * .6, g.x + bend, base - g.hgt + Math.abs(bend) * .25);
      ctx.stroke();
    }
    // 落叶
    for (const L of s.leaves) {
      L.x += dir.x * L.v * dt; L.y += (dir.y * L.v + Math.sin(t * .002 + L.rot) * .04 + .02) * dt; L.rot += L.vr * dt;
      if (L.x < -30 || L.x > w + 30 || L.y > h + 20 || L.y < -20) Object.assign(L, s.mkLeaf(false));
      ctx.save(); ctx.translate(L.x, L.y); ctx.rotate(L.rot); ctx.scale(1, Math.cos(L.rot * 1.7));
      ctx.fillStyle = L.c; ctx.beginPath(); ctx.ellipse(0, 0, L.s, L.s * .45, 0, 0, 7); ctx.fill(); ctx.restore();
    }
  }
});
{ // 划动改变风向（对马岛的触摸板引路）
  const s = scenes.wind; let last = null;
  s.sec.addEventListener('pointermove', e => {
    if (last) { const dx = e.clientX - last.x, dy = e.clientY - last.y, m = Math.hypot(dx, dy);
      if (m > 14) { s.target.x = dx / m; s.target.y = Math.max(-.4, Math.min(.4, dy / m)); } }
    last = { x: e.clientX, y: e.clientY };
  });
  s.sec.addEventListener('pointerleave', () => last = null);
}

/* 肆 · 金：远山、光之巨树、上升的金色光尘 */
stage('erd', {
  init(s) {
    const { w, h } = s, nA = noise1(3), nB = noise1(9);
    const bg = s.bg = document.createElement('canvas'); bg.width = w * DPR; bg.height = h * DPR;
    const c = bg.getContext('2d'); c.scale(DPR, DPR);
    const cx = w / 2, crownY = h * .28;
    // 树冠辉光
    let g = c.createRadialGradient(cx, crownY, 0, cx, crownY, h * .75);
    g.addColorStop(0, 'rgba(255,236,180,.85)'); g.addColorStop(.12, 'rgba(255,200,110,.45)');
    g.addColorStop(.4, 'rgba(190,120,40,.14)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    // 不画树：只留一道自地平线升起的光柱，树留给剧照
    c.globalCompositeOperation = 'lighter';
    g = c.createLinearGradient(cx - w * .03, 0, cx + w * .03, 0);
    g.addColorStop(0, 'rgba(255,210,140,0)'); g.addColorStop(.5, 'rgba(255,220,150,.22)'); g.addColorStop(1, 'rgba(255,210,140,0)');
    c.fillStyle = g; c.fillRect(cx - w * .03, 0, w * .06, h * .8);
    c.globalCompositeOperation = 'source-over';
    // 远山（大气透视）
    const ridge = (n, yb, amp, sc, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
      for (let x = 0; x <= w; x += 4) c.lineTo(x, yb - n(x * sc) * amp); c.lineTo(w, h); c.fill(); };
    ridge((x)=>nA(x,6)**1.6, h * .8, h * .3, .003, 'rgba(78,52,28,.7)');
    ridge((x)=>nB(x,6)**1.4, h * .92, h * .2, .0045, 'rgba(24,16,10,.95)');
    // 渺小的人
    const fx = w * .36, fy = h * .92 - nB(fx * .0045, 6) ** 1.4 * h * .2;
    c.fillStyle = '#0b0705'; c.fillRect(fx - 1.2, fy - 9, 2.4, 9); c.beginPath(); c.arc(fx, fy - 10.5, 1.6, 0, 7); c.fill();
    s.motes = Array.from({ length: 90 }, () => ({ x: rand(0, w), y: rand(0, h), r: rand(.6, 2.2), v: rand(.01, .04), ph: rand(0, 6) }));
  },
  draw(s, dt) {
    const { ctx, w, h, t } = s; ctx.clearRect(0, 0, w, h);
    if (!s.still) { ctx.globalAlpha = .9 + Math.sin(t * .0008) * .1; ctx.drawImage(s.bg, 0, 0, w, h); ctx.globalAlpha = 1; }
    ctx.globalCompositeOperation = 'lighter';
    for (const m of s.motes) {
      m.y -= m.v * dt; m.x += Math.sin(t * .0007 + m.ph) * .15;
      if (m.y < -10) { m.y = h + 10; m.x = rand(0, w); }
      const a = (.4 + .6 * Math.sin(t * .002 + m.ph) ** 2) * .7;
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 4);
      g.addColorStop(0, `rgba(255,226,160,${a})`); g.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = g; ctx.fillRect(m.x - m.r * 4, m.y - m.r * 4, m.r * 8, m.r * 8);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
});

/* 伍 · 双星落：苍茫平原、缓丘、两轮落日 */
stage('dune', {
  init(s) {
    const { w, h } = s; s.hz = h * .64;
    const layers = [
      { n: noise1(1), base: .64, amp: .04, sc: .0016, top: [170, 130, 140], bot: [196, 150, 136], haze: .55 },
      { n: noise1(4), base: .69, amp: .04, sc: .0024, top: [176, 132, 112], bot: [140, 100, 84], haze: .35 },
      { n: noise1(7), base: .77, amp: .05, sc: .0019, top: [150, 106, 82], bot: [90, 60, 46], haze: .18 },
      { n: noise1(11), base: .9, amp: .07, sc: .0013, top: [78, 46, 30], bot: [28, 17, 12], haze: 0 }
    ];
    s.ground = document.createElement('canvas'); s.ground.width = w * DPR; s.ground.height = h * DPR;
    const c = s.ground.getContext('2d'); c.scale(DPR, DPR);
    layers.forEach((L, li) => {
      const y = x => h * L.base - L.n(x * L.sc, 5) * h * L.amp - (li ? 0 : Math.max(0, 1 - Math.abs(x / w - .82) * 6) * h * .035);
      const g = c.createLinearGradient(0, h * (L.base - L.amp), 0, h);
      g.addColorStop(0, `rgb(${L.top})`); g.addColorStop(1, `rgb(${L.bot})`);
      c.fillStyle = g; c.beginPath(); c.moveTo(0, h);
      for (let x = 0; x <= w; x += 3) c.lineTo(x, y(x)); c.lineTo(w, h); c.fill();
      // 受光的脊线
      c.strokeStyle = `rgba(255,190,130,${.35 - li * .07})`; c.lineWidth = 1;
      c.beginPath(); for (let x = 0; x <= w; x += 3) x ? c.lineTo(x, y(x) + .5) : c.moveTo(x, y(x) + .5); c.stroke();
      // 风蚀纹
      if (li >= 2) { c.globalAlpha = .08; c.strokeStyle = '#000';
        for (let k = 0; k < 40; k++) { const yy = rand(y(0) + 10, h); c.beginPath();
          for (let x = 0; x <= w; x += 8) c.lineTo(x, yy + Math.sin(x * .01 + k) * 3 + (y(x) - y(0)) * .3); c.stroke(); }
        c.globalAlpha = 1; }
      if (li === 2) { // 脊上的人与长影
        const fx = w * .3, fy = y(fx);
        c.fillStyle = 'rgba(20,10,6,.35)'; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx - 140, fy + 6); c.lineTo(fx - 140, fy + 8); c.lineTo(fx, fy + 1.5); c.fill();
        c.fillStyle = '#1a0e08'; c.fillRect(fx - 1.5, fy - 12, 3, 12); c.beginPath(); c.arc(fx, fy - 14, 2.1, 0, 7); c.fill();
      }
      // 层间雾
      if (L.haze) { const hg = c.createLinearGradient(0, h * (L.base - .02), 0, h * (L.base + .1));
        hg.addColorStop(0, `rgba(236,188,170,${L.haze * .5})`); hg.addColorStop(1, 'rgba(236,188,170,0)');
        c.fillStyle = hg; c.fillRect(0, h * (L.base - .02), w, h * .12); }
    });
    s.dust = Array.from({ length: 50 }, () => ({ x: rand(0, w), y: rand(.55, 1) * h, v: rand(.01, .05), r: rand(.5, 1.5) }));
  },
  draw(s, dt) {
    const { ctx, w, h, t, hz } = s;
    const sink = reduce ? 0 : Math.min(1, t / 90000); // 一分半钟缓缓下沉
    // 天空
    const sky = ctx.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, '#1c1630'); sky.addColorStop(.35, '#4a3552'); sky.addColorStop(.7, '#a07084'); sky.addColorStop(.9, '#d9a294'); sky.addColorStop(1, '#f0c6a4');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    // 两轮落日
    const suns = [{ x: w * .7, y: hz - h * (.24 - sink * .1), r: Math.max(14, w * .016), core: '#fff1e2', glow: [255, 225, 200] },
                  { x: w * .76, y: hz - h * (.13 - sink * .1), r: Math.max(12, w * .013), core: '#f06a4a', glow: [255, 110, 80] }];
    ctx.globalCompositeOperation = 'lighter';
    for (const S of suns) {
      const g = ctx.createRadialGradient(S.x, S.y, S.r * .5, S.x, S.y, S.r * 14);
      g.addColorStop(0, `rgba(${S.glow},.55)`); g.addColorStop(.25, `rgba(${S.glow},.12)`); g.addColorStop(1, `rgba(${S.glow},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, hz + 40);
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const S of suns) { ctx.fillStyle = S.core; ctx.beginPath(); ctx.arc(S.x, S.y, S.r, 0, 7); ctx.fill(); }
    // 地平线热浪
    ctx.drawImage(s.ground, 0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    const hg = ctx.createLinearGradient(0, hz - 30, 0, hz + 40);
    hg.addColorStop(0, 'rgba(255,180,120,0)'); hg.addColorStop(.5, `rgba(255,170,110,${.12 + Math.sin(t * .001) * .03})`); hg.addColorStop(1, 'rgba(255,180,120,0)');
    ctx.fillStyle = hg; ctx.fillRect(0, hz - 30, w, 70);
    ctx.globalCompositeOperation = 'source-over';
    // 浮沙
    ctx.fillStyle = 'rgba(255,210,170,.35)';
    for (const d of s.dust) { d.x += d.v * dt; if (d.x > w) d.x = 0; ctx.fillRect(d.x, d.y + Math.sin(t * .001 + d.x) * 2, d.r, d.r); }
  }
});

/* ── 主循环：只画看得见的场景 ─────────────────────── */
let lastT = performance.now();
function loop(now) {
  const dt = Math.min(50, now - lastT); lastT = now;
  for (const s of Object.values(scenes)) if (s.visible) { s.t += dt; s.draw(s, reduce ? 0 : dt); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => Object.values(scenes).forEach(s => s.fit()), 150); });

const vis = new IntersectionObserver(es => es.forEach(e => {
  const s = scenes[e.target.id]; if (s) { s.visible = e.isIntersecting; if (reduce && s.visible) s.draw(s, 0); }
}), { threshold: 0 });
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('seen'); }), { threshold: .45 });
$$('.scene').forEach(el => { vis.observe(el); seen.observe(el); });

/* 赐福导航高亮 */
const marks = $$('.grace a');
const nav = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) marks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
}), { rootMargin: '-45% 0px -45% 0px' });
$$('main > section').forEach(el => nav.observe(el));

/* ── 序 · 灯：拉一下，换一个宇宙 ─────────────────────── */
const room = $('#room'), cord = $('#cord'), flash = $('.flash', room), typed = $('.typed', room), typedSpan = $('span', typed);
const worlds = $$('.world', room), down = $('.down', room);
const lines = [
  { text: "It's not a lake. It's an ocean.", href: '#rain' },
  { text: "It's not a loop. It's a spiral.", href: '#rain' },
  { text: '一蓑烟雨任平生', zh: 1, href: '#rain' },
  { text: '大雪满弓刀', zh: 1, href: '#snow' },
  { text: '风起于青蘋之末', zh: 1, href: '#wind' },
  { text: 'Arise now, ye Tarnished.', href: '#erd' },
  { text: '大漠孤烟直，长河落日圆', zh: 1, href: '#dune' }
];
let world = 0, typing = 0, busy = false;
function type(i) {
  const L = lines[i], id = ++typing; typed.toggleAttribute('lang', false);
  if (L.zh) typed.setAttribute('lang', 'zh');
  typedSpan.textContent = '';
  if (reduce) { typedSpan.textContent = L.text; return; }
  let k = 0; (function step() { if (id !== typing) return;
    typedSpan.textContent = L.text.slice(0, ++k);
    if (k < L.text.length) setTimeout(step, L.zh ? 140 : rand(45, 110)); })();
}
function show(i) {
  worlds.forEach((el, k) => el.classList.toggle('on', k === i));
  room.dataset.world = i; down.setAttribute('href', lines[i].href); type(i);
}
function pull() {
  if (busy) return; busy = true; room.classList.add('pulled');
  const next = (world + 1) % worlds.length;
  // 灯丝闪烁：灭—亮—灭—换世界—亮
  const seq = reduce ? [[0, 1, 0]] : [[0, .92, 0], [70, 0, 1], [140, .96, 0], [260, .96, 0], [300, 0, 1]];
  seq.forEach(([at, op, warm], idx) => setTimeout(() => {
    flash.style.opacity = op; room.style.setProperty('--warm', warm);
    if (idx === seq.length - 2 || reduce) { world = next; show(world); }
    if (idx === seq.length - 1) busy = false;
  }, at));
}
show(0);

// 拖拽灯绳：往下拉过一段距离即触发；轻点也算拉（触屏友好）；键盘回车/空格
let drag = null;
cord.addEventListener('pointerdown', e => { drag = { y: e.clientY, x: e.clientX, d: 0, t: performance.now() }; cord.setPointerCapture(e.pointerId); });
cord.addEventListener('pointermove', e => {
  if (!drag) return;
  drag.d = Math.max(0, Math.min(70, e.clientY - drag.y));
  const sway = Math.max(-12, Math.min(12, (e.clientX - drag.x) * -.15));
  cord.style.transform = `translateY(${drag.d}px) rotate(${sway}deg)`;
});
const release = e => {
  if (!drag) return; const { d, t } = drag; drag = null;
  cord.style.transition = 'transform .5s cubic-bezier(.3,1.6,.5,1)'; cord.style.transform = '';
  setTimeout(() => cord.style.transition = '', 500);
  if (e.type === 'pointerup' && (d > 28 || (d < 6 && performance.now() - t < 300))) pull();
};
cord.addEventListener('pointerup', release); cord.addEventListener('pointercancel', release);
cord.addEventListener('click', e => { if (e.detail === 0) pull(); });
})();
