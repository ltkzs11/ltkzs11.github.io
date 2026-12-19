'use strict';

const stages = [...document.querySelectorAll('.chapter')].map(section => ({
  section,
  stage: section.querySelector('.stage'),
  canvas: section.querySelector('canvas'),
  pulse: -10
}));
const works = document.querySelector('#works');
const notice = document.querySelector('#announcement');
const motion = document.querySelector('#motion');
const mediaQuery = matchMedia('(prefers-reduced-motion: reduce)');
const pointer = { x: .7, y: .56 };
let paused = mediaQuery.matches;
let active;
let current;
let raf = 0;
const start = performance.now();
let lit = false;
const clamp = value => Math.max(0, Math.min(1, value));
const fract = x => x - Math.floor(x);

function random(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const rand = random(271);
const dust = Array.from({length: 650}, () => [rand(), rand(), rand(), rand()]);
const grain = document.createElement('canvas');
grain.width = grain.height = 256;
const grainContext = grain.getContext('2d');
const pixels = grainContext.createImageData(256, 256);
for (let i = 0; i < pixels.data.length; i += 4) {
  pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = rand() > .5 ? 246 : 17;
  pixels.data[i+3] = rand() * 19;
}
grainContext.putImageData(pixels, 0, 0);

function haze(ctx, x, y, radius, stops) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(x-radius, y-radius, radius*2, radius*2);
}
function polygon(ctx, points, fill) {
  ctx.beginPath();
  points.forEach(([x,y], index) => index ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();
  ctx.fillStyle=fill;
  ctx.fill();
}

function snow(ctx, w, h, time, age, progress) {
  const wind = .026 + pointer.x * .041 + (age < 1 ? (1-age) * .06 : 0);
  for (const [x,y,scale,light] of dust.slice(0, 220)) {
    const px = fract(x + time*wind*(.4+scale)) * w;
    const py = fract(y + time*.012*(.4+scale)) * h;
    ctx.fillStyle = `rgba(242,244,230,${(.14+light*.55)*(px/w*.7+.3)})`;
    ctx.fillRect(px, py, .55+scale*2.3, .6+scale*.85);
  }
  const palette = ['#27342d','#36453b','#626854','#9c9e81'];
  for (let i=0;i<160;i++) {
    const [x,y,s,k]=dust[i];
    const foot=y*.115+.91;
    const stem=(.018+s*s*.115)*h;
    const px=(x-.04)*1.09*w;
    const sway=(.15+Math.sin(time*1.55 + x*11+s*5)*.12 + pointer.x*.26 + progress*.08)*stem;
    ctx.strokeStyle=palette[Math.floor(k*palette.length)];
    ctx.lineWidth=.45+y*1.22;
    ctx.beginPath();
    ctx.moveTo(px, foot*h);
    ctx.quadraticCurveTo(px+sway*.10, foot*h-stem*.57, px+sway, foot*h-stem);
    ctx.stroke();
    if (s>.4) {
      ctx.fillStyle='#b9b69a';
      ctx.beginPath();
      ctx.ellipse(px+sway,foot*h-stem,1.2,3.3,.65,0,Math.PI*2);
      ctx.fill();
    }
  }
  if (age < .7) {
    ctx.strokeStyle=`rgba(250,247,212,${(1-age/.7)*.84})`;
    ctx.lineWidth=1.1;
    ctx.beginPath();
    ctx.moveTo(w*.53,h*.78);
    ctx.quadraticCurveTo(w*.74,h*.62,w*.91,h*.37);
    ctx.stroke();
  }
}

function stoneScene(w, h) {
  const layer = document.createElement('canvas');
  layer.width=w; layer.height=h;
  const ctx = layer.getContext('2d');
  const sky=ctx.createLinearGradient(0,0,w,h*.83);
  ['#111619','#282b26','#686252'].forEach((color,i)=>sky.addColorStop(i/2,color));
  ctx.fillStyle=sky; ctx.fillRect(0,0,w,h);
  const stone=random(659);
  for (let i=0;i<8;i++) {
    const baseline=h*(.61+i*.04);
    const ridge=Array.from({length:65},(_,j)=>[
      j*w/64,baseline+(Math.sin(j*.23+i)*.026+Math.cos(j*.51+i*4)*.008-stone()*.015)*h
    ]);
    polygon(ctx,[...ridge,[w,h],[0,h]],`rgba(${41-i*3},${43-i*3},${33-i*2},.54)`);
  }
  const size=Math.min(w,h);
  const vanishing = w*.69;
  const width = size*.29;
  const base = h*.76, top = h*.33;
  const face=ctx.createLinearGradient(vanishing-width,top,vanishing+width,base);
  face.addColorStop(0,'#373b32');face.addColorStop(.49,'#252926');face.addColorStop(1,'#191c1a');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(vanishing-width*.8, base);
  ctx.lineTo(vanishing-width*.67,top+size*.13);
  ctx.lineTo(vanishing-width*.45,top+size*.02);
  ctx.lineTo(vanishing-width*.15,top-size*.035);
  ctx.lineTo(vanishing+width*.07,top+size*.036);
  ctx.lineTo(vanishing+width*.32,top+size*.016);
  ctx.lineTo(vanishing+width*.66,top+size*.12);
  ctx.lineTo(vanishing+width*.82,base);
  ctx.closePath();
  ctx.moveTo(vanishing+width*.26,base);
  ctx.lineTo(vanishing+width*.23,top+size*.217);
  ctx.quadraticCurveTo(vanishing,top+size*.128,vanishing-width*.23,top+size*.217);
  ctx.lineTo(vanishing-width*.26,base);
  ctx.closePath();
  ctx.clip('evenodd');
  ctx.fillStyle=face;ctx.fillRect(0,0,w,h);
  for(let i=0;i<1050;i++) {
    const x=vanishing-width+stone()*2*width, y=top-size*.08+stone()*(base-top+size*.08);
    ctx.fillStyle=stone()>.44?'rgba(203,199,164,.07)':'rgba(4,7,7,.23)';
    ctx.fillRect(x,y,1+stone()*size*.041,.3+stone()*2);
  }
  ctx.restore();
  const shadow=ctx.createLinearGradient(0,h*.69,0,h);
  shadow.addColorStop(0,'#11161900');shadow.addColorStop(1,'#111514');
  ctx.fillStyle=shadow;ctx.fillRect(0,h*.69,w,h*.31);
  ctx.fillStyle=ctx.createPattern(grain,'repeat');
  ctx.fillRect(0,0,w,h);
  return layer;
}

function grace(ctx,w,h,time,age,progress,entry) {
  if(!entry.stone) entry.stone=stoneScene(w,h);
  ctx.drawImage(entry.stone,0,0,w,h);
  const x=w*.69,y=h*.704;
  haze(ctx,x,y,Math.min(w,h)*(.11+progress*.07),[[0,'#edc48186'],[.19,'#8a623c3d'],[1,'#a3743f00']]);
  for(let i=0;i<(lit?95:30);i++) {
    const [a,b,c,d]=dust[i];
    const p=fract(a+time*(.045+.021*c));
    const px=x+(p-.25)*(p-.25)*w*.235 + Math.sin(p*18+d*7)*w*.014;
    const py=y-p*p*h*.39 + (b-.5)*h*.068*(p+.3);
    ctx.fillStyle=`rgba(242,196,121,${Math.sin(p*Math.PI)*(.16+c*.55)})`;
    ctx.fillRect(px,py,.65+d*1.6,.55+d*.7);
  }
  if(lit) {
    const path=ctx.createLinearGradient(x,y,w*.91,h*.91);
    path.addColorStop(0,'#ecca87'); path.addColorStop(1,'#b2874b00');
    ctx.strokeStyle=path;
    ctx.lineWidth=1;
    for(let i=0;i<9;i++) {
      const t=(i+1)/12;
      const px=x+w*.224*t*t, py=y+h*.22*t;
      const r=1.7+(1-t)*2.3;
      ctx.strokeRect(px-r,py-r,r*2,r*2);
    }
  }
}

function tide(ctx,w,h,time,age,progress) {
  const size=Math.min(w,h);
  const x=w*.675+(pointer.x-.5)*size*.055, y=h*.54+(pointer.y-.5)*size*.045;
  const bg=ctx.createLinearGradient(0,0,w,h);
  bg.addColorStop(0,'#090d14');bg.addColorStop(.65,'#17232b');bg.addColorStop(1,'#252b2b');
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  haze(ctx,x,y,size*.57,[[0,'#805a375f'],[.35,'#8a72522b'],[1,'#916e3c00']]);
  for(const [a,b,c,d] of dust.slice(0,210)){
    ctx.fillStyle=`rgba(200,224,219,${.1+c*.45})`;
    ctx.fillRect(fract(a+time*.0015)*w,b*h,.45+d*1.3,.45+d*1.3);
  }
  ctx.save();
  ctx.translate(x,y);ctx.rotate(-.23);
  for(let band=0;band<8;band++){
    const wave=(age>=0&&age<3.6)?Math.sin(age*5-band*.53)*Math.exp(-age*.57)*.09:0;
    const radius=size*(.225+band*.023+wave+progress*.046);
    ctx.strokeStyle=`rgba(213,181,134,${.31-band*.029})`;
    ctx.lineWidth=band===0?1.65:.75;
    ctx.beginPath();
    ctx.ellipse(0,0,radius,radius*(.18+progress*.055),0,Math.PI*.93,Math.PI*2.43);
    ctx.stroke();
  }
  for(const [a,b,c,d] of dust){
    const angle=a*2*Math.PI+time*(.04+b*.065);
    const wave=(age>=0&&age<3.6)?Math.sin(angle-age*4)*Math.exp(-age*.55)*.073:0;
    const rad=size*(.19+b*b*.29+wave);
    const px=rad*Math.cos(angle), py=rad*Math.sin(angle)*(.16+progress*.057);
    ctx.fillStyle=`rgba(${c>.6?'222,183,124':'194,219,218'},${.13+d*.67})`;
    ctx.fillRect(px,py,.65+c*1.15,.55+c*.7);
  }
  ctx.restore();
  const core=ctx.createRadialGradient(x,y,0,x,y,size*.121);
  core.addColorStop(0,'#090d14');core.addColorStop(.89,'#090d14');core.addColorStop(1,'#0b111600');
  ctx.fillStyle=core;ctx.fillRect(x-size*.13,y-size*.13,size*.26,size*.26);
}

const renderers = {snow,grace,tide};
function draw(now) {
  raf=0;
  if (!active || document.hidden) return;
  const {canvas,stage,section}=active;
  const w=stage.clientWidth,h=stage.clientHeight;
  const scale=Math.min(devicePixelRatio,1.65);
  if (canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)) {
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    active.stone=null;
  }
  const ctx=canvas.getContext('2d');
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.clearRect(0,0,w,h);
  const time=paused?0:(now-start)/1000;
  const age=paused?100:time-active.pulse;
  renderers[section.id](ctx,w,h,time,age,active.progress,active);
  if (!paused) requestDraw();
}
function requestDraw() {
  if (!raf && !document.hidden) raf=requestAnimationFrame(draw);
}
function update() {
  const middle=innerHeight*.46;
  active=null;
  for (const entry of stages) {
    const rect=entry.section.getBoundingClientRect();
    if(rect.top>middle||rect.bottom<=middle)continue;
    active=entry;
    const progress=paused?0:clamp(-rect.top/Math.max(1,rect.height-innerHeight));
    entry.progress=progress;
    entry.stage.style.setProperty('--drift',`${progress*36}px`);
    entry.stage.style.setProperty('--fade',String(1-.25*progress));
    break;
  }
  const id=active?.section.id ?? (works.getBoundingClientRect().top<=middle?'works':'snow');
  if(current!==id){
    current=id;
    document.body.dataset.scene=id;
    document.querySelectorAll('.rail nav a').forEach(link=>{
      if(link.hash==='#'+id)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  requestDraw();
}
function setMotion(value) {
  paused=value;
  motion.setAttribute('aria-pressed',String(paused));
  motion.textContent=paused?'开启动态':'暂停动态';
  document.documentElement.style.scrollBehavior=paused?'auto':'';
  update();
}
motion.addEventListener('click',()=>setMotion(!paused));
mediaQuery.addEventListener('change',event=>setMotion(event.matches));
document.querySelectorAll('[data-action]').forEach(button=>{
  button.addEventListener('click',()=>{
    const id=button.dataset.action;
    const entry=stages.find(item=>item.section.id===id);
    entry.pulse=(performance.now()-start)/1000;
    if(id==='grace'){
      lit=!lit;
      button.setAttribute('aria-pressed',String(lit));
      button.lastChild.textContent=lit?' 印记已点亮':'点亮印记';
    }
    notice.textContent={snow:'风已掠过山坡。',grace:lit?'印记已点亮，光沿右下方延伸。':'印记已熄灭。',tide:'回声已扩散。'}[id];
    requestDraw();
  });
});
addEventListener('pointermove',event=>{
  if(paused||event.pointerType==='touch')return;
  pointer.x=clamp(event.clientX/innerWidth);
  pointer.y=clamp(event.clientY/innerHeight);
},{passive:true});
addEventListener('scroll',update,{passive:true});
addEventListener('resize',update,{passive:true});
document.addEventListener('visibilitychange',update);
setMotion(paused);
