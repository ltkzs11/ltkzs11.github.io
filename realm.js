'use strict';

const gallery = document.querySelector('#gallery');
const canvas = gallery.querySelector('canvas');
const ctx = canvas.getContext('2d');
const cord = document.querySelector('#pull');
const motion = document.querySelector('#motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const titles = {rain:'影境武林', snow:'风雪草原', tide:'宇宙黑洞', gate:'神之门', dune:'沙丘'};
const scenes = Object.keys(titles);
let scene, pending, changed, pulse = -100, paused = reduced.matches;
let w, h, unit, dpi, frame, pullStart, suppressClick=false;
const pointer = {x:.5, y:.5};
const tau = Math.PI * 2;
const frac = x => x - Math.floor(x);
let seed = 421;
const rand = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296;
const points = Array.from({length:1700},()=>[rand(),rand(),rand(),rand()]);

function fill(color, x=0,y=0,width=w,height=h) {
  ctx.fillStyle=color;
  ctx.fillRect(x,y,width,height);
}
function path(draw,color,width=1) {
  ctx.beginPath(); draw();
  ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke();
}
function polygon(points,color) {
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function ridge(base, peaks, color) {
  polygon([...peaks.map(([x,y])=>[w*x,h*(base-y)]),[w,h],[0,h]],color);
}
function grain(amount, color) {
  ctx.fillStyle=color;
  for(let i=0;i<amount;i++){
    const [x,y,z]=points[i];
    ctx.fillRect(x*w,y*h,.5+z*1.4,.6);
  }
}
function silhouette(x,y,s,accent) {
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  polygon([[-7,-56],[7,-56],[12,-39],[5,-33],[17,-11],[6,-9],[8,0],[3,0],[-2,-12],[-5,0],[-11,0],[-9,-13],[-19,-11],[-8,-37]],'#15191b');
  polygon([[-15,-53],[0,-65],[12,-53],[19,-50],[-18,-50]],'#111517');
  path(()=>{ctx.moveTo(-5,-30);ctx.lineTo(-29,-7)},accent,.9);
  path(()=>{ctx.moveTo(7,-44);ctx.quadraticCurveTo(22,-53,34,-48)},accent,1.25);
  ctx.restore();
}
function rain(t) {
  fill('#323f43');
  ctx.globalAlpha=.84;
  ridge(.76,[[0,.39],[.15,.24],[.24,.45],[.41,.17],[.55,.35],[.7,.52],[.88,.3],[1,.43]],'#536568');
  ridge(.83,[[0,.28],[.17,.27],[.33,.13],[.48,.16],[.66,.21],[.8,.12],[1,.35]],'#344345');
  ctx.globalAlpha=1;
  fill('#1b272a',0,h*.73,w,h*.27);
  const x=w*.24,y=h*.64,s=unit*.21;
  fill('#131d20',x-s*.48,y-s*.16,s*.96,s*.54);
  polygon([[x-s*.81,y-s*.13],[x-s*.49,y-s*.20],[x,y-s*.53],[x+s*.49,y-s*.20],[x+s*.81,y-s*.13],[x,y-s*.20]],'#13191c');
  fill('#b28147',x-s*.25,y-.08*s,s*.105,s*.105);fill('#9e593a',x+s*.05,y-.08*s,s*.10,s*.105);
  ctx.save();ctx.translate(0,h*.91);ctx.scale(1,-.21);
  fill('#a47643',x-s*.25,0,s*.105,s);fill('#8b4e39',x+s*.05,0,s*.10,s*.85);
  ctx.restore();
  silhouette(w*.67,h*.83,unit/540,'#a74834');
  for(const [a,b,c] of points.slice(0,480)){
    const x=frac(a+t*(.10+c*.08))*w,y=frac(b+t*(.62+c*.62))*h;
    path(()=>{ctx.moveTo(x,y);ctx.lineTo(x-5-c*7,y-15-c*29)},c>.8?'#dcebe34d':'#aabfc137',.6+c*.65);
  }
}
function snow(t) {
  fill('#a4c6d1');
  ridge(.69,[[0,.14],[.15,.26],[.31,.10],[.5,.42],[.56,.47],[.64,.39],[.75,.12],[1,.29]],'#637fa0');
  polygon([[w*.30,h*.59],[w*.50,h*.27],[w*.56,h*.22],[w*.64,h*.30],[w*.75,h*.57],[w*.63,h*.48],[w*.57,h*.36],[w*.51,h*.42],[w*.47,h*.38]],'#ebe4d4');
  ridge(.77,[[0,.22],[.19,.16],[.44,.12],[.61,.14],[.83,.08],[1,.18]],'#8d9761');
  ridge(.87,[[0,.2],[.16,.12],[.41,.06],[.60,.13],[.86,.05],[1,.19]],'#a89558');
  ridge(1,[[0,.24],[.23,.17],[.47,.12],[.68,.09],[1,.23]],'#606f49');
  silhouette(w*.54,h*.73,unit/710,'#993f2c');
  for(const [a,b,c,d] of points.slice(0,930)){
    const y=.69+b*.35, length=(.01+c*.14)*h*(y-.48);
    const x=a*w,bend=length*(.38+Math.sin(t*2+a*15)*.24+pointer.x*.24);
    path(()=>{ctx.moveTo(x,y*h);ctx.quadraticCurveTo(x+bend*.1,y*h-length*.6,x+bend,y*h-length)},['#c4aa65','#ddc38c','#e6dfbd','#414d36'][Math.floor(d*4)],.4+b*1.25);
  }
  for(const [a,b,c] of points.slice(100,275)){
    const x=frac(a+t*.024)*w,y=frac(b+t*.027)*h;
    fill('#fffaf0a6',x,y,.7+c*2.3,.7+c*1.6);
  }
}
function tide(t) {
  fill('#060812');
  const x=w*.5,y=h*.51;
  const age=t-pulse;
  for(const [a,b,c,d] of points.slice(0,920)){
    const dx=a*w-x,dy=b*h-y;
    const distance=Math.hypot(dx,dy);
    const warp=distance>unit*.12 ? 1+unit*.012/distance : 1;
    ctx.globalAlpha=.23+c*.61;
    fill(d>.91?'#b9d4ff':'#f1f3ff',x+dx*warp,y+dy*warp,.45+c*c*1.6,.45+c*c*1.6);
  }
  ctx.globalAlpha=1;
  const ring=unit*.135;
  ctx.save();ctx.translate(x,y);ctx.rotate(-.18+(pointer.x-.5)*.13);
  for(let i=0;i<28;i++){
    const r=ring*(1.03+i*.086);
    const wave=Math.exp(-Math.max(age,0)*1.2)*Math.sin(age*9-i*.25)*unit*.02;
    const radius=Math.max(3,r+wave);
    path(()=>ctx.ellipse(0,0,radius,radius*.24,.04,i*.05,Math.PI+i*.073),i<8?'#eac59755':'#d65f3e27',i<5?2:1);
  }
  for(const [a,b,c,d] of points.slice(310)){
    const r=ring*(1.11+b*b*1.9);
    const angle=a*tau+t*(.12+(1-b)*.76);
    const x=Math.cos(angle)*r,y=Math.sin(angle)*r*.235+(c-.5)*unit*.024;
    const color=['#fabd77','#ffe4b2','#c85c43','#9da8f5'][Math.floor(d*4)];
    ctx.globalAlpha=.15+c*.66;
    path(()=>{ctx.moveTo(x,y);ctx.lineTo(x-Math.sin(angle)*(.8+c*6),y+Math.cos(angle)*1.8)},color,.45+c*.9);
  }
  ctx.globalAlpha=1;
  ctx.beginPath();ctx.arc(0,0,ring*.95,0,tau);ctx.fillStyle='#020307';ctx.fill();
  ctx.globalCompositeOperation='screen';
  for(let i=0;i<26;i++){
    const r=ring*(.97+i*.018);
    ctx.shadowColor=i<6?'#ffac59':'#b752c3';ctx.shadowBlur=i<8?9:4;
    path(()=>ctx.ellipse(0,-ring*.045,r,r*(1.03+i*.008),-.1,Math.PI*1.03,Math.PI*1.99),i<5?'#ffd995b9':i<12?'#cb81454c':'#6d73c42c',i<3?1.8:.7);
  }
  for(let i=0;i<6;i++){
    const r=ring*(1.05+i*.14);
    path(()=>ctx.ellipse(0,ring*.08,r,r*.565,0,.12,Math.PI-.02),'#e79e5d8c',.95);
  }
  ctx.restore();
}
function gate(t) {
  fill('#38342f');
  ridge(.84,[[0,.39],[.11,.44],[.25,.28],[.35,.35],[.45,.19],[.65,.17],[.78,.35],[.89,.41],[1,.30]],'#51473b');
  ridge(.92,[[0,.28],[.19,.15],[.4,.21],[.6,.21],[.85,.15],[1,.3]],'#27282a');
  const x=w/2, s=unit, foot=h*.71;
  for(const sign of [-1,1]){
    const slab=[[.082,0],[.118,-.46],[.085,-.53],[.13,-.59],[.31,-.52],[.26,-.16],[.34,0]].map(([a,b])=>[x+a*s*sign,foot+b*s]);
    polygon(slab,sign<0?'#1a1b1d':'#242327');
    ctx.save();ctx.beginPath();slab.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.clip();
    for(const [a,b,c] of points.slice(0,490)){
      path(()=>{ctx.moveTo(x+sign*(.07+a*.29)*s,foot-b*s*.63);ctx.lineTo(x+sign*(.08+a*.29)*s,foot-b*s*.63+c*s*.03)},'#92806a45',.6+c*2);
    }
    ctx.restore();
  }
  grain(1300,'#c7ac7d30');
  ctx.save();ctx.shadowColor='#ffc573';ctx.shadowBlur=14;
  for(let i=0;i<7;i++){
    const off=i*.007*s;
    path(()=>{ctx.moveTo(x-s*.165-off,h*.86+off);ctx.quadraticCurveTo(x+s*.25,h*.76,x+Math.sin(t*.7)*s*.006,h*.64)},i<2?'#f8cf82':'#cc945047',i<2?1.7:.8);
  }
  ctx.restore();
}
function dune(t) {
  fill('#d8b189');
  ctx.beginPath();ctx.arc(w*.75,h*.30,unit*.11,0,tau);ctx.fillStyle='#efc994';ctx.fill();
  const layers=[['#ba845e',.55,.065],['#d09d6b',.65,.095],['#a8714f',.74,.13],['#c08c5e',.88,.17],['#754d3c',.98,.11]];
  layers.forEach(([color,y,amp],i)=>{
    ctx.beginPath();ctx.moveTo(0,h);
    for(let j=0;j<=100;j++){
      const x=j/100;
      ctx.lineTo(w*x,h*(y+Math.sin(x*3.5+i*1.19)*amp+Math.sin(x*6+i)*amp*.22));
    }
    ctx.lineTo(w,h);ctx.closePath();ctx.fillStyle=color;ctx.fill();
  });
  for(const [a,b,c] of points.slice(0,900)){
    const x=frac(a+t*(.019+c*.037))*w,y=(.47+b*.54)*h;
    fill(c>.5?'#f7d6aa4a':'#3b292c39',x,y,.45+c*1.8,.55);
  }
  silhouette(w*.47,h*.70,unit/950,'#775241');
}

const renderers={rain,snow,tide,gate,dune};
function draw(now) {
  frame=0;
  const t=paused?0:now*.001;
  const elapsed=pending?(now-changed)/750:1;
  if(pending&&elapsed>=.48) scene=pending;
  if(pending&&elapsed>=1){pending=null;gallery.dataset.transition='';}
  ctx.setTransform(dpi,0,0,dpi,0,0);
  renderers[scene](t);
  if(pending) {
    const beat=Math.sin(Math.PI*Math.min(1,elapsed));
    ctx.save();ctx.translate(w*.5,h*.5);ctx.rotate(elapsed*Math.PI*.55);
    ctx.fillStyle='#070811';
    const area=beat*Math.hypot(w,h);
    ctx.fillRect(-area/2,-area/2,area,area);
    for(let i=0;i<8;i++){
      const size=area*(.64+i*.12);
      ctx.strokeStyle=i%2?'#d24f43':'#ebdfb7';ctx.globalAlpha=beat*.66;ctx.lineWidth=1;
      ctx.rotate(.10);
      ctx.strokeRect(-size/2,-size/2,size,size);
    }
    ctx.restore();
  }
  if (!document.hidden && (!paused || pending)) frame=requestAnimationFrame(draw);
}
function request() {if(!frame)frame=requestAnimationFrame(draw);}
function resize(){
  w=gallery.clientWidth;h=gallery.clientHeight;unit=Math.min(w,h);dpi=Math.min(1.5,devicePixelRatio);
  canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi);request();
}
function navigate() {
  const id=location.hash.slice(1);
  const next=titles[id]?id:scene||'rain';
  if(next!==(pending||scene)){
    if(scene&&!paused){pending=next;changed=performance.now();gallery.dataset.transition='active';}
    else {scene=next;pending=null;}
  }
  gallery.dataset.scene=next;
  document.querySelector('#scene').textContent=titles[next];
  cord.hash=scenes[(scenes.indexOf(next)+1)%scenes.length];
  for(const link of document.querySelectorAll('nav a')){
    if(link.hash==='#'+(id==='works'?id:next)) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
  if(id!=='works') window.scrollTo(0,0);
  request();
}
function setMotion(value){
  paused=value;
  if(paused&&pending){scene=pending;pending=null;gallery.dataset.transition='';}
  motion.setAttribute('aria-pressed',String(value));
  motion.setAttribute('aria-label',value?'开启动态':'暂停动态');
  request();
}
motion.onclick=()=>setMotion(!paused);
reduced.onchange=event=>setMotion(event.matches);
gallery.onpointermove=event=>{pointer.x=event.clientX/w;pointer.y=event.clientY/h;};
document.querySelector('#resonance').onclick=()=>{pulse=performance.now()*.001;request();};
cord.onpointerdown=event=>{suppressClick=false;pullStart=event.clientY;cord.setPointerCapture(event.pointerId);};
cord.onpointermove=event=>{
  if(pullStart!==undefined) cord.style.translate='0 '+Math.min(85,Math.max(0,event.clientY-pullStart))+'px';
};
cord.onpointerup=event=>{
  if(event.clientY-pullStart>18){
    suppressClick=true;
    location.hash=cord.hash;
  }
  pullStart=undefined;cord.style.translate='';
};
cord.onpointercancel=()=>{pullStart=undefined;cord.style.translate='';};
cord.onclick=event=>{if(suppressClick&&event.detail>0)event.preventDefault();suppressClick=false;};
addEventListener('hashchange',navigate);
addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)request();});
resize();navigate();setMotion(paused);
