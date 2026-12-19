'use strict';
const $=s=>document.querySelector(s);
const gallery=$('#gallery'),cord=$('#pull'),nextLink=$('.next'),shade=$('#shutter');
const shots=Array.from(document.querySelectorAll('.shot'));
const names=shots.map(el=>el.dataset.id).concat('works');
const views=shots.map(el=>el.querySelector('canvas:last-of-type'));
const layers=views.map(el=>el.getContext('2d'));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

const tau=2*Math.PI, {cos,sin,exp,abs}=Math;
const frac=v=>v-Math.floor(v),clamp=v=>Math.max(0,Math.min(1,v));
const ease=v=>(v=clamp(v),v*v*(3-2*v));
let seed=392;
const rand=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
const points=Array.from({length:1650},()=>[rand(),rand(),rand(),rand()]);
let w,h,unit,dpi,ctx,frame=0,clock=0,prev=0,transition=null,waiting=false;
let scene=Math.max(0,names.indexOf(location.hash.substring(1)));
let px=0,py=0,tx=0,ty=0,zoomAt=-90,strike=-90,wind=-90,drop=0,drag=null;
const since=shots.map(()=>0);
const glass=$('.window .view'),suns=$('.binary');
let horizon,gravity=$('#gravity');
const backup=new Image();
function warm(){
  if(horizon!==undefined)return;
  backup.onload=request;
  try{
    horizon=makeHorizon(gravity);
    horizon?.loading.then(request).catch(()=>{horizon=null;backup.src='film/orbit.webp';request()});
  }catch{horizon=null}
  if(!horizon)backup.src='film/orbit.webp';
  gravity.addEventListener('webglcontextlost',()=>{horizon=null;backup.src='film/orbit.webp';request()});
}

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

function room(t){
  const sway=reduced.matches?0:sin(t*1.38)*.85+px*.45;
  cord.style.transform='rotate('+sway+'deg) translateY('+drop+'px)';
  glass.style.transform='scale(1.04) translate('+(-px*.77+sin(t*.13)*.45)+'%,'+(py*.55)+'%)';
  for(let i=0;i<82;i++){
    const [a,b,c,d]=points[i];
    const x=frac(a+t*.006*c)*w,y=frac(b+t*.008*d)*h;
    ctx.globalAlpha=(.12+.19*sin(d*99+t*.84)**2)*c;
    fill('#fff2c5',x,y,.5+c*2,.5+c*2);
  }
}
function line(x,y,u,v,c,s=1){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=c;ctx.lineWidth=s;ctx.stroke();
}
function oval(x,y,a,b,rotation,c){
  ctx.beginPath();ctx.ellipse(x,y,a,b,rotation,0,tau);ctx.fillStyle=c;ctx.fill();
}
const body=new Path2D('M-6 -68 Q-17 -64 -19 -54 L-29 -31 -20 -32 -31 -12 -16 -16 -23 -6 -5 -12 1 -23 10 -13 23 -16 18 -24 11 -43 13 -50 21 -40 26 -43 15 -63 5 -68Z');
const hat=new Path2D('M-25 -70 Q-7 -78 0 -86 L24 -72 Q4 -69 -25 -70');
function traveler(x,y,s,t,run=false,sign=1,slash=0){
  const stride=t*10.6;
  const bounce=run?abs(sin(stride))*3:sin(t*1.7)*.68;
  ctx.save();ctx.translate(x,y);ctx.scale(sign*s,s);
  ctx.lineJoin='round';ctx.lineCap='round';
  for(const side of [-1,1]){
    const p=stride+side*Math.PI/2;
    let kx=side*(run?5+sin(p)*2:10),ky=-17+(run?7*cos(p):0);
    const heel=run?13*clamp(sin(p)+.45):0;
    const ax=side*(run?6:17);
    path(()=>{ctx.moveTo(side*4,-36);ctx.lineTo(kx,ky);ctx.lineTo(ax,-2-heel);ctx.lineTo(ax+4,-1-heel)},'#0b141a',6);
    line(ax-1,-5-heel,kx-1,ky,'#32333a',1.3);
  }
  ctx.translate(run?sin(stride)*1.5:0,-bounce);
  ctx.rotate(run?.04*sin(stride):slash*.22);
  ctx.fillStyle='#0d171d';ctx.fill(body);
  for(let j=0;j<9;j++){
    const end=-24+j*5;
    line((j-4)*1.6,-43,end*.86+sin(t*5+j*.2)*2,-15-(j%3)*3,j%2?'#172429':'#1f292a',1.5);
  }
  line(-12,-44,9,-45,'#62402e',3);
  line(-11,-45,7,-46,'#b49360',.7);
  if(run){
    for(const side of [-1,1]){
      const p=sin(stride)*side;
      line(side*11,-58,side*(18+3*p),-43+8*p,'#13181d',9);
      line(side*17,-44+8*p,side*17,-53+7*p,'#282e33',5);
    }
    line(-26,-20,23,-77,'#453029',3);line(12,-63,21,-75,'#b29b6f',1);
  }else{
    ctx.save();ctx.translate(23,-42);ctx.rotate(.42-1.38*slash);
    path(()=>{ctx.moveTo(0,0);ctx.quadraticCurveTo(31,0,61,-6)},'#e1e4df',1.15);
    line(-5,0,2,0,'#614936',3);line(2,3,2,-4,'#b09b6b',1.6);ctx.restore();
  }
  oval(0,-71,7,9,.13,'#121a1c');
  ctx.fillStyle='#11191a';ctx.fill(hat);
  line(-22,-71,21,-73,'#524837',1);
  for(let i=0;i<11;i++)line(0,-84,-17+3.5*i,-72,'#c7a57038',.58);
  for(let j=0;j<2;j++){
    const p=t*5+j;
    const f=run?1:-1;
    path(()=>{ctx.moveTo(-5,-64);ctx.bezierCurveTo(18*f,-66+6*sin(p),27*f,-50+sin(p+.9)*8,(49-j*12)*f,-60+sin(p+2)*8+j*6)},j?'#9a2517':'#ce4028',j?1.6:3);
  }
  ctx.restore();
}
function rain(t){
  const floor=h*.775;
  const strikeAge=t-strike;
  const beat=exp(-(((strikeAge-.23)*6)**2));
  const span=Math.min(w*.22,unit*.29);
  const step=span*.27*beat;
  const left=w*.5-span+step,right=w*.5+span-step;
  const s=unit/500;
  // A low, rain-polished bridge, open in the centre of the frame.
  fill('#172428',0,floor,w,h-floor);
  for(let i=0;i<530;i++){
    const [a,b,c,d]=points[i];
    fill(c>.52?'#7c96932e':'#080b0d56',w*a,floor+b*h*.23,w*.16*d,.4+c*1.8);
  }
  for(const sign of [-1,1]){
    ctx.save();ctx.translate(w/2,0);ctx.scale(sign,1);
    const start=span*1.23;
    for(let i=0;i<3;i++)line(start,floor-unit*(.025+i*.034),w*.5,floor-unit*(.025+i*.034),'#111b1e',unit*.011);
    for(let x=start;x<w*.55;x+=unit*.16){
      fill('#0e181d',x,floor-.124*unit,.024*unit,.124*unit);
      fill('#273438',x-unit*.006,floor-.128*unit,.036*unit,.01*unit);
    }
    const pole=start+unit*.012;
    line(pole,floor-unit*.12,pole,floor-unit*.34,'#171d1f',4);
    line(pole-unit*.044,floor-unit*.329,pole+unit*.016,floor-unit*.329,'#12191c',4);
    const lamp=pole-unit*.035,cy=floor-unit*.269;
    line(lamp,cy, lamp,floor-unit*.33,'#171c1d');
    ctx.shadowBlur=24;ctx.shadowColor='#ff5c22';
    oval(lamp,cy,unit*.014,unit*.024,0,'#ef5021');
    oval(lamp,cy,unit*.007,unit*.018,0,'#ffb650');ctx.shadowBlur=0;
    for(let j=-2;j<=2;j++)line(lamp-unit*.012,cy+j*unit*.009,lamp+unit*.012,cy+j*unit*.009,'#6d221680');
    for(let j=0;j<80;j++){
      const [a,b,c]=points[j];
      fill('#fe723147',lamp+unit*(a-.5)*.053,floor+frac(b+t*.12)*unit*.23,c*unit*.016,1.4);
    }
    ctx.restore();
  }
  for(let i=0;i<95;i++){
    const [a,b,c]=points[i],q=frac(t*(1.4+c)+b);
    ctx.globalAlpha=1-q;
    path(()=>ctx.ellipse(a*w,floor+c*h*.224,unit*.022*q,unit*.003*q,0,0,tau),'#b7d2d878',.65);
  }
  ctx.globalAlpha=1;
  traveler(left,floor,s,t,false,1,beat);
  traveler(right,floor,s*.89,t+.8,false,-1,beat*.85);
  if(beat>.04){
    ctx.globalAlpha=beat;
    ctx.shadowBlur=15;ctx.shadowColor='#b2e3ff';
    line(left,floor-54*s,right,floor-37*s,'#ecfaff',1.8);
    ctx.shadowBlur=0;ctx.globalAlpha=1;
  }
  for(let i=0;i<520;i++){
    const [a,b,c]=points[i],x=frac(a+t*(.09+c*.065))*w,y=frac(b+t*(.55+c*.7))*h;
    line(x,y,x+4+6*c,y-13-28*c,c>.82?'#d4ebee70':'#c9dfed40',.36+c*.69);
  }
}
function snow(t){
  const wave=exp(-((t-wind-1.8)**2)*.65);
  const far=1-exp(-t*.076);
  const foot=h*(.887-.274*far);
  const x=w*(.43+.086*far+.011*sin(t*.85));
  const s=unit*(.0023-.00193*far);
  oval(x,foot,28*s,3*s,0,'#31200d66');
  traveler(x,foot,s,t,true);
  for(let i=0;i<1300;i++){
    const [a,b,c,d]=points[i];
    const y=h*(.666+b*.395-.043*cos(6*a));
    if(y<foot&&abs(a*w-x)<s*23)continue;
    const side=Math.min(1,abs(a-.5)*3+.19);
    const tall=(.008+.114*b*b)*unit*(.32+c)*side;
    const lift=sin(t*2.1-a*12+b*3)*.23+wave*.45;
    const end=a*w+tall*(.54+lift+px*.16),tip=y-tall*(1-lift*.3);
    const color=d>.72?'#f3de97':d>.44?'#bdac52':'#676427';
    path(()=>{ctx.moveTo(a*w,y);ctx.quadraticCurveTo(a*w+tall*.14,y-tall*.6,end,tip)},color,.6+b*1.21);
    if(i%9===1){
      const r=1+b*b*unit*.006;
      for(let j=-1;j<2;j++)oval(end+j*r*.68,tip-.6*r,r*.77,r*.86,j*.73,c>.4?'#da3920':'#fff1d3');
      oval(end,tip,r*.48,r*.37,0,'#933513');
    }
  }
  for(let i=0;i<5;i++){
    const v=frac(t*.155+i*.029);
    ctx.globalAlpha=Math.min(1,(.11+wave*.29)*sin(Math.PI*v)**2);
    path(()=>{
      for(let j=0;j<=34;j++){
        const a=v*1.65-.57+j*.013;
        const y=.59+(i-2)*.009+.042*sin(a*6+t*.88)+.018*cos(a*12+t);
        ctx.lineTo(a*w,y*h);
      }
    },'#fffbe8',.7+i*.28);
  }
  ctx.globalAlpha=1;
  for(let i=0;i<195;i++){
    const [a,b,c,d]=points[i],x=frac(a+t*(.022+c*.049)+.018*sin(t+d*7)+wave*.13)*w,y=frac(b+t*(.017+c*.029))*h;
    oval(x,y,.6+c*c*2.4,.5+c*c*1.5,-.5,'#fffef4bd');
  }
}
function tide(t){
  const z=t-zoomAt,zoom=z>0?Math.sin(Math.PI*clamp(z/3))**2:0;
  const rendered=horizon?.draw(w,h,dpi,t,px,py,zoom);
  gravity.style.visibility=rendered?'visible':'hidden';
  if(!rendered&&backup.naturalWidth){
    const factor=Math.min(w/backup.width*1.21,h/backup.height)*(1.01+zoom*.24);
    ctx.fillStyle='#080808';ctx.fillRect(0,0,w,h);
    for(let i=0;i<540;i++){
      const [a,b,c]=points[i];
      fill('#f6edd99e',a*w,b*h,c*1.6,c*1.6);
    }
    ctx.drawImage(backup,(w-backup.width*factor)/2,(h-backup.height*factor)/2,backup.width*factor,backup.height*factor);
  }
}
function dune(t){
  const phase=clamp(t/29);
  suns.style.transform='translate3d('+(-2*phase)+'%,'+(phase*27)+'%,0)';
  ctx.globalAlpha=.66*ease((phase-.5)*2);
  fill('#120f21');ctx.globalAlpha=1;
  for(let i=0;i<350;i++){
    const [a,b,c]=points[i];
    fill('#fec98946',w*frac(a+t*(.019+c*.026)),h*(.72+b*.28+.01*sin(a+t)),.9+c*2,.63);
  }
}
const render=[room,rain,snow,tide,gate,dune];
function request(){
  if(!frame&&!document.hidden&&scene!==6)frame=requestAnimationFrame(draw);
}
function paint(n){
  const surface=views[n],width=Math.round(w*dpi),height=Math.round(h*dpi);
  if(surface.width!==width||surface.height!==height){
    surface.width=width;
    surface.height=height;
  }
  ctx=layers[n];
  ctx.setTransform(dpi,0,0,dpi,0,0);
  ctx.clearRect(0,0,w,h);
  ctx.save();
  render[n](reduced.matches?0:clock-since[n]);
  ctx.restore();
}
function show(n){
  const works=n===6;
  scene=n;
  gallery.dataset.scene=names[n];
  delete gallery.dataset.transition;
  document.body.classList.toggle('lock',!works);
  shots.forEach((shot,i)=>{
    shot.hidden=i!==(works?5:n);
    if(shot.hidden&&views[i].width>1)views[i].width=views[i].height=1;
    shot.inert=i!==n;
    shot.style.cssText='';
    shot.querySelector('h1').style.opacity='';
  });
  nextLink.hash=names[n+1]||'works';
  nextLink.setAttribute('aria-label',n===5?'查看记忆锚点':'下一幕');
  shade.style.opacity=0;
  transition=null;
  if(works){
    paint(5);
    $('#works').focus({preventScroll:true});
    window.scrollTo({top:gallery.offsetHeight,behavior:reduced.matches?'instant':'smooth'});
  }else{
    window.scrollTo(0,0);
    if(n===2||n===3)warm();
    request();
  }
}
function draw(now){
  frame=0;
  if(scene===6)return;
  const dt=Math.min(.064,(now-prev)/1000)||0;
  prev=now;
  clock+=dt;
  px+=(tx-px)*(1-exp(-dt*4));py+=(ty-py)*(1-exp(-dt*4));
  if(!drag)drop*=exp(-dt*10);
  paint(scene);
  if(transition){
    const {to,from,start}=transition,enter=from===0;
    const p=clamp((clock-start)/(enter?2.24:1.62));
    const a=shots[from],b=shots[to];
    const blend=ease((p-.13)/.72),push=ease(p);
    const direction=to>from?1:-1;
    paint(to);
    a.style.transform='scale('+ (1+direction*push*(enter?1.16:.116))+')';
    b.style.transform='scale('+(1+(1-push)*(enter?.18:.086))+')';
    b.style.opacity=blend;
    a.querySelector('h1').style.opacity=1-ease(p*4);
    b.querySelector('h1').style.opacity=ease((p-.57)/.43);
    shade.style.opacity=(enter?.82:.28)*sin(Math.PI*p)**4;
    if(p===1)show(to);
  }
  if(!reduced.matches||transition)request();
}
function resize(){
  w=gallery.clientWidth;h=gallery.clientHeight;unit=Math.min(w,h);
  dpi=Math.min(devicePixelRatio,1.65,Math.sqrt(2600000/(w*h)));
  if(scene===6)paint(5);
  else request();
}
async function go(to,replace=true){
  if(to<0||to>6||waiting||transition||to===scene)return;
  if(replace)history.replaceState(null,'','#'+names[to]);
  if(scene===6||to===6||reduced.matches){show(to);return}
  waiting=true;
  if(to===3)warm();
  const incoming=shots[to];
  const assets=Array.from(incoming.querySelectorAll('img')).map(img=>img.decode());
  if(to===3&&horizon)assets.push(horizon.loading);
  await Promise.race([Promise.allSettled(assets),new Promise(r=>setTimeout(r,1300))]);
  waiting=false;
  since[to]=clock;
  if(to===3)zoomAt=-90;
  if(to===1)strike=-90;
  if(to===2)wind=-90;
  gallery.dataset.transition='active';
  incoming.hidden=false;
  incoming.style.cssText='z-index:2;opacity:0;will-change:transform,opacity';
  shots[scene].style.willChange='transform';
  shots[scene].inert=true;
  transition={to,from:scene,start:clock};
  request();
}
function pull(){
  if(scene===0&&!transition&&!waiting){
    drop=reduced.matches?0:Math.max(drop,56);
    go(1);
  }
}
cord.onpointerdown=e=>{
  if(e.button!==0)return;
  drag=e.clientY+1;
  cord.setPointerCapture(e.pointerId);
};
cord.onpointermove=e=>{
  if(drag){
    drop=Math.min(116,Math.max(0,e.clientY+1-drag));
    request();
  }
};
cord.onpointercancel=()=>{drag=null;drop=0;request()};
cord.onpointerup=()=>{drag=null;if(drop>15)pull()};
cord.onclick=e=>{e.preventDefault();pull()};
nextLink.onclick=e=>{e.preventDefault();go(scene+1)};
$('#seal').onclick=e=>{e.preventDefault();go(5)};
$('#resonance').onclick=()=>{zoomAt=clock-since[3];request()};
gallery.onpointermove=e=>{tx=e.clientX/w-.5;ty=e.clientY/h-.5};
gallery.onclick=e=>{
  if(e.target.closest('button,a')||transition)return;
  if(scene===1)strike=clock-since[1];
  if(scene===2)wind=clock-since[2];
  if(scene===5)since[5]=clock;
  request();
};
let sum=0,lastWheel=0,touchY;
function step(direction){
  if(scene===0&&direction>0)pull();
  else go(scene+direction);
}
addEventListener('wheel',e=>{
  if(e.ctrlKey||abs(e.deltaX)>abs(e.deltaY))return;
  if(scene===6){
    if(scrollY<=1&&e.deltaY<0)go(5);
    return;
  }
  e.preventDefault();
  const gap=e.timeStamp-lastWheel;
  lastWheel=e.timeStamp;
  if(transition||waiting){sum=0;return}
  if(gap>190||Math.sign(sum)!==Math.sign(e.deltaY))sum=0;
  sum+=e.deltaY*(e.deltaMode?32:1);
  if(abs(sum)>48){step(Math.sign(sum));sum=0}
},{passive:false});
gallery.addEventListener('touchstart',e=>{
  touchY=e.touches.length===1&&!e.target.closest('#pull')?e.touches[0].clientY:null;
},{passive:true});
gallery.addEventListener('touchend',e=>{
  if(touchY===null||e.touches.length)return;
  const dy=touchY-e.changedTouches[0].clientY;
  if(abs(dy)>44&&(scene!==6||scrollY<=1&&dy<0))step(Math.sign(dy));
  touchY=null;
});
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  if(scene===6&&scrollY>1)return;
  if(e.code==='Space'&&e.target.closest('button,a'))return;
  const direction=['ArrowDown','ArrowRight','PageDown','Space'].includes(e.code)?1:
    ['ArrowUp','ArrowLeft','PageUp'].includes(e.code)?-1:0;
  if(direction){e.preventDefault();step(direction)}
  if(e.code==='Home'){e.preventDefault();go(0)}
  if(e.code==='End'){e.preventDefault();go(6)}
});
addEventListener('hashchange',()=>{
  const n=Math.max(0,names.indexOf(location.hash.slice(1)));
  if(transition){show(transition.to)}
  go(n,false);
});
addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){prev=performance.now();request()}});
reduced.onchange=()=>{if(transition)show(transition.to);request()};
history.scrollRestoration='manual';
resize();show(scene);
