(() => {
'use strict';
/* ============================================================
   聊天框战神 —— 一间白屋子，十幕全幅沉浸画幕，海伦德与希斯共振转场。
   0 风雪（影之刃零）  1 疾风（对马岛之魂）  2 赐福（艾尔登法环）
   3 太古屋（控制）    4 灯（心灵杀手）      5 视界（星际穿越）
   6 血月（血源诅咒）  7 倒悬虹（死亡搁浅）  8 夜之城（赛博朋克 2077）
   9 双星落（星球大战） 10 作品与观察者异象档案
   ============================================================ */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const body = document.body;

const CAPS = [
  ['风雪夜归人', '影之刃零', 'Snow falls. The blade returns.', '划动或点击 · 催动风雪'],
  ['千里快哉风', '对马岛之魂', 'A thousand miles of wind.', '划动画面 · 引动长风'],
  ['赐 福', '艾尔登法环', 'Grace, ahead.', '点击任意处 · 升起赐福微光'],
  ['太古屋', '控制', 'The Oldest House is bigger on the inside.', '长按画面 · 唤出 3D 海伦德净化'],
  ['灯', '心灵杀手', "It's not a lake. It's an ocean.", '拉右侧灯绳 · 关灯后移动光束寻字'],
  ['视 界', '星际穿越', 'Beyond the event horizon.', '拖拽画面 · 环绕黑洞轨道'],
  ['苍白血月', '血源诅咒', 'Seek the Paleblood to transcend the hunt.', '拖拽拨开月雾 · 点击激荡余烬'],
  ['倒悬虹', '死亡搁浅', 'Tomorrow is in your hands.', '点击发射地形扫描波 · 穿透时间雨'],
  ['夜之城', '赛博朋克 2077', 'Wake the f*** up, Samurai.', '划动偏转雨夜 · 点击触发 Relic 脉冲'],
  ['双星落', '星球大战', 'Two suns set over Tatooine.', '上下拖拽或点击 · 送双日西沉']
];
const NS = 10, WORKS = 10, HOUSE = 3, LAMP = 4, HOLE = 5, BLOOD = 6, STRAND = 7, CYBER = 8, DUNE = 9, INTRO = -1;
const KIND = [1, 4, 2, 7, 8, 2, 7, 5, 6];

const COMMON = `
precision highp float;
uniform vec2 R; uniform float T; uniform float S; uniform float P; uniform float K;
uniform vec2 M; uniform float Q; uniform float L; uniform float C; uniform float H; uniform float U;
uniform vec2 I; uniform vec2 V; uniform float G;
uniform sampler2D tv; uniform float AS;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ float n=h1(p); return vec2(n,h1(p+n+17.1)); }
float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
const mat2 m2=mat2(.8,.6,-.6,.8);
float fbm(vec2 p){ float a=0., w=.5; for(int i=0;i<5;i++){ a+=w*vn(p); p=m2*p*2.03; w*=.5; } return a; }
float fbm3(vec2 p){ float a=0., w=.5; for(int i=0;i<3;i++){ a+=w*vn(p); p=m2*p*2.03; w*=.5; } return a; }
float ease(float x){ x=clamp(x,0.,1.); return x<.5?4.*x*x*x:1.-pow(-2.*x+2.,3.)/2.; }
vec2 rot(vec2 p,float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c)*p; }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
float luma(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
vec2 coverUV(float ta,vec2 uv,float z,vec2 pan){
  float a=R.x/R.y; vec2 c=uv-.5;
  if(a>ta) c.y*=ta/a; else c.x*=a/ta;
  return clamp(c/z+pan+.5,.001,.999);
}
vec3 cover(sampler2D s,float ta,vec2 uv,float z,vec2 pan){
  return texture2D(s,coverUV(ta,uv,z,pan)).rgb;
}
// CAS 对比度自适应实时锐化：在不产生白边与重影的前提下消除低码率 WebP 的全屏放大模糊感
vec3 coverSharp(sampler2D s,float ta,vec2 uv,float z,vec2 pan,float amount){
  vec2 u=coverUV(ta,uv,z,pan);
  vec2 px=vec2(1./1600.,1./900.)/z;
  vec3 c=texture2D(s,u).rgb;
  vec3 n=texture2D(s,clamp(u+vec2(0.,px.y),.001,.999)).rgb;
  vec3 so=texture2D(s,clamp(u-vec2(0.,px.y),.001,.999)).rgb;
  vec3 e=texture2D(s,clamp(u+vec2(px.x,0.),.001,.999)).rgb;
  vec3 w=texture2D(s,clamp(u-vec2(px.x,0.),.001,.999)).rgb;
  vec3 mn=min(c,min(min(n,so),min(e,w)));
  vec3 mx=max(c,max(max(n,so),max(e,w)));
  vec3 avg=(n+so+e+w)*.25;
  float damp=clamp(1.-luma(mx-mn)*1.4,.2,1.);
  return clamp(c+(c-avg)*amount*damp,0.,1.);
}
`;

const SCENES = [
`/* 0 风雪（影之刃零）：保持原画锐度与冷冽水墨色调，单调相位 S 驱动丝滑风雪（绝不鬼畜倒放） */
float flake(vec2 uv,float sc,float sp,float sz,float dr,float seed){
  float asp=R.x/R.y;
  vec2 p=uv*vec2(asp,1.)*sc;
  p.y+=S*sp;
  p.x+=S*sp*dr + sin(T*.4+p.y*.32+seed)*.22;
  vec2 id=floor(p), f=fract(p)-.5;
  float h=h1(id+seed);
  vec2 o=(h2(id+seed+3.1)-.5)*.68;
  vec2 d=rot(f-o,-.38);
  d.x*=1.35; d.y*=.82;
  return smoothstep(sz,sz*.15,length(d))*step(.44,h);
}
vec3 sSnow(vec2 uv){
  float z=1.06+.028*(.5+.5*sin(T*.04));
  // 伪景深视差：前景（画面下半区）视差位移大于远景天空，拉出立体空间纵深
  float depth=smoothstep(.88,.14,uv.y);
  vec2 pan=vec2(.011*sin(T*.032),0.)+M*mix(.004,.016,depth);
  vec3 c=coverSharp(tv,AS,uv,z,pan,.62);
  float lum=luma(c);
  c=mix(vec3(lum),c,.76)*vec3(.93,.98,1.06);
  // 流动寒雾（使用单调递增相位 S，交互加速时丝滑顺行）
  float fog=fbm(vec2(uv.x*2.2-S*.075,uv.y*2.8+T*.015));
  float mist=fbm3(vec2(uv.x*4.2-S*.13,uv.y*3.4));
  c=mix(c,vec3(.76,.85,.94),smoothstep(.48,.96,fog)*.16*smoothstep(.88,.12,uv.y));
  c+=vec3(.72,.84,.96)*mist*(.055+U*.028);
  // 三层自然风雪（远景细雪 + 中景斜雪 + 轻柔前景虚化雪瓣）
  float s=flake(uv,15.,.88,.034,.58,1.)*.32
         +flake(uv,8.2,.72,.040,.62,9.)*.54
         +flake(uv,4.0,.52,.044,.68,21.)*.44;
  c+=vec3(.94,.97,1.)*s*(.85+.15*sin(T*.25));
  return aces(c*1.05);
}
void main(){ gl_FragColor=vec4(sSnow(gl_FragCoord.xy/R),1.); }
`,
`/* 1 疾风（对马岛之魂）：忠实守住印象派油画笔触，用单调相位 S 顺滑响应风势（绝不翻转抽搐） */
vec3 img(vec2 u){
  float depth=smoothstep(.82,.18,u.y);
  return coverSharp(tv,AS,u,1.05,M*mix(.004,.013,depth),.42);
}
float wang(vec2 u){ return .12+(fbm3(u*1.5+vec2(-S*.045,T*.018))-.5)*.72; }
vec3 strokes(vec2 uv,vec3 base,float sz,float seed,float detail){
  float asp=R.x/R.y;
  vec2 q=uv*vec2(asp,1.)/sz; vec2 g=floor(q);
  float p1=-1., p2=-1., m1=0., m2=0.; vec3 c1=base, c2=base;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 id=g+vec2(float(i),float(j));
    vec2 h=h2(id+seed);
    vec2 cq=id+.5+(h-.5)*.9;
    vec2 cu=cq*sz/vec2(asp,1.);
    float grass=smoothstep(.58,.38,cu.y);
    float wave=sin(cu.x*8.-S*1.95+cu.y*5.+h.x*.8);
    float a=wang(cu)*(1.-grass*.5)+grass*(.24+wave*.32);
    vec2 d=rot(q-cq,a);
    float Ls=1.06+h.y*.70, Ws=.3+h.x*.14;
    vec2 e=d/vec2(Ls,Ws);
    float m=smoothstep(1.,.55,dot(e,e));
    if(m<=.001) continue;
    vec3 sc=img(cu);
    sc*=.92+.16*h.y;
    sc*=1.+grass*.20*smoothstep(.54,1.,wave);
    sc*=.95+.05*sin(e.y*9.+h.x*30.);
    float pr=h1(id+seed+7.3);
    if(pr>p1){ p2=p1; m2=m1; c2=c1; p1=pr; m1=m; c1=sc; }
    else if(pr>p2){ p2=pr; m2=m; c2=sc; }
  }
  vec3 r=mix(base,c2,m2*detail); return mix(r,c1,m1*detail);
}
float leaf(vec2 uv,float sc,float sp,float seed){
  vec2 p=uv*vec2(R.x/R.y,1.)*sc;
  p.x-=S*sp;
  p.y+=sin(S*.95+p.x*.62+seed)*.36;
  vec2 id=floor(p), f=fract(p)-.5; float h=h1(id+seed);
  vec2 o=(h2(id+seed+2.)-.5)*.62; vec2 d=rot(f-o,S*2.0+h*6.); d.x*=.42;
  return smoothstep(.070,.018,length(d))*step(.88,h);
}
float windRibbon(vec2 uv,float y0,float amp,float freq,float sp){
  float y=y0+sin(uv.x*freq-S*sp+y0*9.)*amp+fbm3(vec2(uv.x*2.-S*.28,y0*4.))*.035;
  float ribbon=exp(-pow((uv.y-y)*52.,2.));
  float dash=smoothstep(.20,.85,sin(uv.x*4.2-S*sp*1.35+y0*15.));
  return ribbon*dash*smoothstep(0.,.18,uv.x)*smoothstep(1.,.82,uv.x);
}
vec3 sWind(vec2 uv){
  vec3 c=img(uv);
  vec2 dx=vec2(.006,0.), dy=vec2(0.,.008);
  float k=length(img(uv+dx)-img(uv-dx))+length(img(uv+dy)-img(uv-dy));
  c=strokes(uv,c,.034,1.,1.);
  c=strokes(uv,c,.019,9.,1.);
  c=strokes(uv,c,.0095,23.,smoothstep(.04,.18,k));
  float wr=windRibbon(uv,.66,.045,4.2,1.4)+windRibbon(uv,.48,.055,3.4,1.7)*.8+windRibbon(uv,.31,.04,5.,1.95)*.65;
  c+=vec3(.96,.95,.9)*wr*(.18+U*.14);
  float l=leaf(uv,7.,1.4,3.)+leaf(uv,4.,1.0,11.)*.82;
  c=mix(c,vec3(.98,.74,.34),clamp(l*.88,0.,1.));
  c=mix(vec3(luma(c)),c,1.18);
  c=c*.94+.045;
  c*=.97+.03*vn(gl_FragCoord.xy*.35);
  return c;
}
void main(){ gl_FragColor=vec4(sWind(gl_FragCoord.xy/R),1.); }
`,
`/* 2 赐福（艾尔登法环）：清晰黄金树原画 + 柔和体积圣光 + 点击处有机浮升的金尘微光（无生硬十字星） */
vec3 sGold(vec2 uv){
  float z=1.05+.026*(.5+.5*sin(T*.035));
  float depth=smoothstep(.86,.16,uv.y);
  vec2 pan=M*mix(.004,.015,depth);
  vec3 c=coverSharp(tv,AS,uv,z,pan,.58);
  float asp=R.x/R.y;
  vec2 d=(uv-vec2(.38,1.06))*vec2(asp,1.);
  float ang=atan(d.x,-d.y), r=length(d);
  float rays=fbm3(vec2(ang*6.5,S*.08))*fbm3(vec2(ang*17.+3.,-S*.12));
  float bloom=pow(rays,1.6)*(.62+U*.18)*smoothstep(1.38,.12,r);
  c+=vec3(1.,.82,.42)*bloom*(.45+.55*luma(c));

  // 点击处丝滑滑移并渐显柔和的赐福金雾光晕（连点如灵火随行，绝不生硬闪烁或瞬移）
  if(G>.01){
    vec2 gp=(uv-I)*vec2(asp,1.);
    float softCore=exp(-length(gp*vec2(1.1,.85))*14.)*(.45+.15*sin(T*2.4));
    float riseMist=exp(-abs(gp.x)*11.)*smoothstep(-.04,.06,gp.y)*exp(-max(gp.y,0.)*5.5)*fbm3(vec2(gp.x*10.,gp.y*8.-S*.65));
    c+=vec3(1.,.86,.48)*(softCore+riseMist*.95)*G*(.76+U*.18);
  }

  // 双层上升金尘（单调相位 S 驱动，丝滑上升不瞬移）
  for(int k=0;k<2;k++){
    float sc=k==0?7.5:13.5;
    vec2 p=uv*vec2(asp,1.)*sc; p.y-=S*(k==0?.18:.28); p.x+=sin(p.y*.55+T*.35+float(k)*4.)*.24;
    vec2 id=floor(p), f=fract(p)-.5; float h=h1(id+31.+float(k)*17.);
    float m=smoothstep(.085,0.,length(f-(h2(id)-.5)*.62))*step(.78,h)*(.5+.5*sin(T*2.4+h*40.));
    c+=vec3(1.,.84,.48)*m*(k==0?.62:.40)*(1.+U*.24);
  }
  c*=.98+.02*sin(T*.6);
  return aces(c*1.04);
}
void main(){ gl_FragColor=vec4(sGold(gl_FragCoord.xy/R),1.); }
`,
`/* 3 太古屋（控制 Control: Resonant）：深炭粗野主义巨柱圣殿 + 漆黑倒悬金字塔 + 克制而锋利的海伦德净化环 */
float sdBox(vec3 p,vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.); }
float sdInvPyr(vec3 p,float h,float w){
  float y=clamp((p.y+h)/(2.*h),0.,1.);
  float rad=y*w;
  vec2 d=abs(p.xz)-rad;
  float sides=(max(d.x,d.y))*.78;
  float caps=abs(p.y)-h;
  return max(sides,caps);
}
float sdHedronScene(vec3 p,float r){
  vec3 a=abs(p);
  float dOct=(a.x+a.y+a.z-r*1.42)*.57735;
  float dDod=max(max(a.x*.8507+a.y*.5257, a.y*.8507+a.z*.5257), a.z*.8507+a.x*.5257)-r;
  return mix(dDod,dOct,.38);
}
vec2 mapHouse(vec3 p){
  vec3 qp=p;
  qp.x=abs(qp.x)-3.9;
  qp.z=mod(qp.z+2.2,4.4)-2.2;
  float pillar=sdBox(qp-vec3(0.,2.4,0.),vec3(.62,3.6,.62));
  float beam=sdBox(vec3(p.x,p.y-5.3,qp.z),vec3(4.8,.45,.52));
  float walls=5.8-abs(p.x);
  float floorD=p.y;
  float ceilD=6.0-p.y;
  float arch=min(min(pillar,beam),min(walls,min(floorD,ceilD)));
  vec2 res=vec2(arch,1.);

  vec3 pp=p-vec3(M.x*.35,3.25+.14*sin(T*.65)+G*.48,-5.8+H*.22-G*.38);
  pp.xz=rot(pp.xz,.38+sin(T*.22)*.18+M.x*.22+G*1.4);
  float pyr=sdInvPyr(pp,1.55,1.25);
  if(pyr<res.x) res=vec2(pyr,2.);

  // 长按净化时，真正的 3D 旋转海伦德多面体自圣殿中央浮现
  if(G>.02){
    vec3 hp=p-vec3(M.x*.18,2.05+.18*sin(T*1.4),-1.6-G*.5);
    hp.xz=rot(hp.xz,T*1.05+G*2.4);
    hp.yz=rot(hp.yz,T*.75-G*1.6);
    float hed=sdHedronScene(hp,.16+G*.58);
    if(hed<res.x) res=vec2(hed,4.);
  }

  for(int i=0;i<4;i++){
    float fi=float(i);
    float side=mod(fi,2.)<1.?-1.:1.;
    vec3 bc=p-vec3(side*(2.15+.35*sin(fi*2.1)+G*.42), 1.55+.55*fi+.16*sin(T*.8+fi*1.7)+G*.75, -1.8-fi*1.9);
    bc.xz=rot(bc.xz,T*.28*side+fi+G*1.8);
    bc.xy=rot(bc.xy,T*.19+fi*1.3+G*.9);
    float blk=sdBox(bc,vec3(.24,.24,.24));
    if(blk<res.x) res=vec2(blk,3.);
  }
  return res;
}
vec3 calcHouseNormal(vec3 p){
  vec2 e=vec2(.0045,0.);
  return normalize(vec3(
    mapHouse(p+e.xyy).x-mapHouse(p-e.xyy).x,
    mapHouse(p+e.yxy).x-mapHouse(p-e.yxy).x,
    mapHouse(p+e.yyx).x-mapHouse(p-e.yyx).x
  ));
}
vec3 sHouse(vec2 uv){
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  float pulse=H;
  float pur=G;
  vec2 pw=p+vec2(sin(p.y*24.-T*10.),cos(p.x*18.+T*8.))*.003*(pulse+pur*.3);

  vec3 ro=vec3(M.x*.32,1.65+M.y*.12,5.6);
  vec3 ta=vec3(0.,2.25,-6.0);
  vec3 fw=normalize(ta-ro);
  vec3 rt=normalize(cross(vec3(0,1,0),fw)), up=cross(fw,rt);
  vec3 rd=normalize(pw.x*rt+pw.y*up+1.25*fw);

  float t=.1, mat=0., glow=0.;
  int steps=Q>.5?84:58;
  for(int i=0;i<84;i++){
    if(i>=steps) break;
    vec3 pos=ro+rd*t;
    vec2 h=mapHouse(pos);
    float abyss=exp(-length(pos.xy-vec2(0.,2.5))*.58)*smoothstep(-1.5,-13.,pos.z);
    glow+=abyss*.020;
    if(h.x<.0035){ mat=h.y; break; }
    t+=clamp(h.x*.76,.016,.88);
    if(t>26.) break;
  }

  // 海伦德净化保留建筑深沉暗调，只把深渊背光从猩红转为冷金琥珀，不把大殿洗灰洗白
  vec2 rpH=rot(p-vec2(0.,.05),T*.4*pur+.2);
  float hexField=max(abs(rpH.x)*.866+abs(rpH.y)*.5,abs(rpH.y));
  float shieldRad=pur*1.32;
  float inHedron=smoothstep(shieldRad+.06,shieldRad-.08,hexField)*step(.01,pur);
  vec3 hissTint=vec3(.92,.09,.05);
  vec3 hedronTint=vec3(.96,.72,.34);
  vec3 activeTint=mix(hissTint,hedronTint,inHedron*.88);

  float bgMist=fbm3(pw*3.4+vec2(0.,-T*.14));
  vec3 fogBase=mix(vec3(.13,.009,.011),vec3(.07,.065,.060),inHedron*.88);
  vec3 fogCol=fogBase*(.6+.5*bgMist)
             +activeTint*exp(-length((pw-vec2(0.,.05))*vec2(1.3,1.1))*3.5)*(.82+pulse*.24+pur*.22);
  vec3 col=fogCol;

  if(mat>.5 && t<26.){
    vec3 pos=ro+rd*t;
    vec3 n=calcHouseNormal(pos);
    vec3 lpRed=vec3(0.,2.8,-11.5);
    vec3 lpTop=vec3(0.,5.6,1.6);
    vec3 l1=normalize(lpRed-pos), l2=normalize(lpTop-pos);
    float d1=max(dot(n,l1),0.), d2=max(dot(n,l2),0.);
    float att1=1./(1.+.024*dot(lpRed-pos,lpRed-pos));
    float att2=1./(1.+.055*dot(lpTop-pos,lpTop-pos));
    float ao=clamp(mapHouse(pos+n*.35).x/.35,.15,1.);
    vec3 light1=mix(vec3(1.65,.13,.08),vec3(1.18,.88,.46),inHedron*.85);

    if(mat<1.5){
      float isFloor=step(.85,n.y);
      float inCarp=smoothstep(1.75,1.55,abs(pos.x))*isFloor;
      float board=.84+.16*smoothstep(.04,.14,abs(fract(pos.y*1.4)-.5));
      float grain=.82+.28*fbm3(pos.xz*.9+pos.xy*.7);
      vec3 concrete=vec3(.075,.082,.098)*board*grain;
      vec3 carpet=vec3(.18,.012,.016)*(.75+.4*fbm3(pos.xz*3.5));
      vec3 alb=mix(concrete,carpet,inCarp);
      col=alb*(light1*d1*2.0*att1 + vec3(.76,.86,1.05)*d2*1.45*att2 + vec3(.024,.028,.038)*ao);
      if(isFloor>.5){
        vec3 rf=reflect(rd,n);
        float sp=pow(max(dot(rf,l1),0.),18.)*att1;
        col+=activeTint*sp*.90*(1.-inCarp*.35);
      }
      if(n.y<-.85 && abs(pos.x)<1.15 && fract(pos.z*.227)>.62 && pos.z>-4.){
        col+=vec3(.92,.95,1.)*1.3;
      }
      float fog=1.-exp(-t*.065);
      col=mix(col,fogCol*.72,fog*.72);
    } else if(mat<2.5){
      float fres=pow(1.-max(dot(n,-rd),0.),2.8);
      vec3 sp=activeTint*pow(max(dot(reflect(rd,n),l1),0.),28.);
      col=vec3(.006,.006,.009) + activeTint*.035*d1 + vec3(.03,.04,.06)*d2*.45
         + activeTint*fres*(1.55+pulse*.9+pur*.7) + sp*.85;
      float fog=1.-exp(-t*.020);
      col=mix(col,fogCol*.45,fog*.18);
    } else if(mat<3.5){
      float fres=pow(1.-max(dot(n,-rd),0.),2.2);
      col=vec3(.032,.034,.042)*(light1*d1*att1+vec3(.7,.8,.95)*d2*att2+.10)
         +activeTint*fres*(1.05+pulse*.7+pur*.5);
      float fog=1.-exp(-t*.045);
      col=mix(col,fogCol*.65,fog*.42);
    } else {
      // 3D 海伦德晶体多面体：深邃冷蓝与熔金高对比棱面折射
      float fres=pow(1.-max(dot(n,-rd),0.),2.2);
      float sp=pow(max(dot(reflect(rd,n),l2),0.),32.);
      col=vec3(.05,.07,.11) + vec3(.34,.25,.14)*d2 + mix(vec3(.34,.68,.95),vec3(1.,.78,.38),fres)*fres*1.45 + vec3(1.,.94,.82)*sp*1.35;
    }
  }

  col+=activeTint*glow*(.88+pulse*.7+pur*.35);
  vec2 ringP=rot(p-vec2(0.,.06),T*.18);
  float hex=max(abs(ringP.x)*.866+abs(ringP.y)*.5,abs(ringP.y));
  float resWave=exp(-abs(hex-(.22+fract(T*.22)*.55))*48.)*(.16+pulse*.65)*smoothstep(.75,.15,hex);
  col+=mix(vec3(1.,.26,.14),vec3(1.,.84,.52),.28+inHedron*.7)*resWave;
  if(pur>.02){
    float hEdge=exp(-abs(hexField-shieldRad)*46.)*1.35;
    float hInner=exp(-abs(hexField-shieldRad*.68)*58.)*.55;
    col+=mix(vec3(1.,.86,.52),vec3(.75,.92,1.),.25)*(hEdge+hInner)*pur;
  }

  col*=1.-.54*pow(length(p*vec2(.74,1.)),2.1);
  col=aces(col*1.08);
  return pow(col,vec3(.4545));
}
void main(){ gl_FragColor=vec4(sHouse(gl_FragCoord.xy/R),1.); }
`,
`/* 4 灯（心灵杀手 Alan Wake）：关灯后真正坠入漆黑暗界，手电筒光束破开夜雾并清晰照出隐藏手稿 */
vec3 cauldronLake(vec2 uv){
  float hz=.43;
  vec3 sky=mix(vec3(.13,.18,.26),vec3(.024,.044,.082),smoothstep(hz,.88,uv.y));
  sky=mix(sky,vec3(.007,.013,.030),smoothstep(.58,1.,uv.y));
  float clouds=fbm(vec2(uv.x*2.4+T*.012,uv.y*4.8));
  sky=mix(sky,vec3(.15,.21,.30),smoothstep(.45,.86,clouds)*.55*smoothstep(hz,.62,uv.y));

  vec2 moonPos=vec2(.34,hz+.24);
  float moonGlow=exp(-length((uv-moonPos)*vec2(1.4,1.8))*4.6);
  float moonCore=smoothstep(.020,.009,length((uv-moonPos)*vec2(R.x/R.y,1.)));
  sky+=vec3(.42,.58,.82)*moonGlow*(.38+.25*(1.-L));
  sky+=vec3(.92,.96,1.)*moonCore*(.55+.35*(1.-L));

  float pine=(abs(fract(uv.x*75.)-.5)*2. + abs(fract(uv.x*135.+.3)-.5))*.008;
  float pine2=(abs(fract(uv.x*110.+.7)-.5)*2. + abs(fract(uv.x*210.)-.5))*.006;
  float mFar=hz+.08+.125*fbm3(vec2(uv.x*2.8+1.1,2.2));
  float mMid=hz+.035+.075*fbm3(vec2(uv.x*4.6+3.8,4.7))+pine;
  float isle=hz+.004+.036*exp(-pow((uv.x-.46)*9.5,2.))+pine2;

  vec3 c=sky;
  c=mix(c,vec3(.018,.032,.054),smoothstep(mFar+.004,mFar-.003,uv.y)*step(hz-.01,uv.y));
  c=mix(c,vec3(.010,.018,.032),smoothstep(mMid+.003,mMid-.002,uv.y)*step(hz-.01,uv.y));
  c=mix(c,vec3(.005,.009,.017),smoothstep(isle+.003,isle-.002,uv.y)*step(hz-.01,uv.y));

  vec2 lh=vec2(.20,hz+.072);
  float tower=step(abs(uv.x-lh.x),.0045+.002*(lh.y-uv.y))*step(hz,uv.y)*step(uv.y,lh.y);
  c=mix(c,vec3(.005,.008,.014),tower);
  float sweep=.28+.72*pow(.5+.5*sin(T*.72),2.);
  float lhCore=exp(-length((uv-lh)*vec2(R.x/R.y,1.))*92.);
  float beamDx=uv.x-lh.x;
  float beamDy=(uv.y-lh.y)-beamDx*.08;
  float lhBeam=exp(-pow(beamDy/max(.008+beamDx*.12,.008),2.))*smoothstep(0.,.06,beamDx)*exp(-beamDx*2.1)*sweep;
  c+=vec3(1.,.94,.78)*(lhCore*1.8+lhBeam*.52)*(.65+.55*(1.-L));

  vec2 cabin=vec2(.46,hz+.012);
  float cabWin=exp(-length((uv-cabin)*vec2(R.x/R.y,1.))*120.);
  float cabHalo=exp(-length((uv-cabin)*vec2(R.x/R.y,1.))*28.)*.20;
  c+=vec3(1.,.76,.38)*(cabWin*1.5+cabHalo*(1.+G*2.4));
  // 集齐 3 句暗界手稿后，湖心小屋升起一道柔和金色觉醒光柱
  if(G>.01){
    float pillar=exp(-abs(uv.x-cabin.x)*52.)*smoothstep(hz-.01,hz+.04,uv.y)*exp(-max(uv.y-hz,0.)*2.2);
    c+=vec3(1.,.84,.50)*pillar*G*.85;
  }

  float fogBand=fbm(vec2(uv.x*3.8-T*.022,uv.y*10.))*exp(-pow((uv.y-hz-.012)*19.,2.));
  c+=vec3(.13,.21,.31)*fogBand*.32;

  if(uv.y<hz+.005){
    float d=max(hz-uv.y,0.);
    float persp=1./(d+.038);
    float wv=fbm(vec2(uv.x*11.,persp*.55-T*.24))*.5+fbm3(vec2(uv.x*24.,persp*1.1-T*.38))*.32+sin(uv.x*58.+T*.9+persp*3.2)*.18;
    float glint=pow(clamp(wv*.95,0.,1.),3.2);
    vec3 w=mix(vec3(.022,.042,.072),vec3(.004,.009,.018),smoothstep(0.,.45,d));
    w+=vec3(.11,.21,.32)*glint*.26*(1.-d*.8);
    w+=vec3(.48,.66,.88)*exp(-pow((uv.x-.34)*6.2,2.))*smoothstep(0.,.38,d)*(.14+.52*glint);
    w+=vec3(1.,.74,.38)*exp(-pow((uv.x-.46)*32.,2.))*smoothstep(0.,.22,d)*(.16+.65*glint);
    w+=vec3(1.,.90,.66)*exp(-pow((uv.x-.20)*18.,2.))*smoothstep(0.,.28,d)*(.18+.62*glint);
    c=mix(w,c,smoothstep(hz-.004,hz+.005,uv.y));
  }
  return c;
}
vec3 sLamp(vec2 uv){
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  vec3 baseLake=cauldronLake(uv+M*vec2(.012,.006));
  // 关灯后真正坠入深邃子夜暗界（不再泛白发灰！），让手电筒与隐藏手稿清晰锐利
  vec3 col=baseLake*mix(.34,.82,L);

  float darkMode=1.-L;
  if(darkMode>.05){
    vec2 fd=(uv-I)*vec2(asp,1.);
    float fr=length(fd);
    float focus=mix(22.,30.,U);
    float beam=exp(-fr*fr*focus);
    float ring=exp(-pow((fr-mix(.17,.135,U))*32.,2.))*(.18+U*.14);
    // 手电筒照亮被黑暗吞噬的湖面与森林细节；暗界中点击可柔和聚光（Alan Wake 聚光机制）
    col=mix(col, baseLake*(.95+U*.18)+vec3(.04,.07,.11)*(1.+U*.35), clamp(beam*darkMode*.85,0.,1.));
    col+=vec3(.62,.76,.94)*(beam*(.08+U*.07)+ring*.55)*darkMode;
  }

  float lx=min(.54,asp*.33);
  float apex=.40;
  float yy=apex-p.y;
  float halfw=.07+.58*max(yy,0.);
  float cone=step(0.,yy)*smoothstep(halfw,halfw-.24,abs(p.x-lx))*smoothstep(1.05,.04,yy);
  float dust=fbm3(vec2(p.x*16.+T*.12,p.y*16.-T*.18));
  col+=vec3(1.,.72,.38)*cone*(.30+.14*dust)*L;

  float wire=step(abs(p.x-lx),.0028)*step(apex+.07,p.y);
  col=mix(col,vec3(.05,.045,.04),wire);
  float sy=smoothstep(.31,.33,p.y)*smoothstep(.45,.43,p.y);
  float sw=.048+.092*smoothstep(.45,.31,p.y);
  float dxShade=(p.x-lx)/max(sw,.001);
  float shade=sy*smoothstep(1.,0.92,abs(dxShade));
  vec3 brass=vec3(.09,.07,.045)+vec3(.42,.30,.15)*pow(max(0.,1.-abs(dxShade+.28)*1.6),3.)*(.25+.75*L);
  col=mix(col,brass,shade);
  float bulb=exp(-length((p-vec2(lx,.31))*vec2(1.,1.45))*24.);
  col+=vec3(1.,.86,.54)*bulb*1.85*L;

  float sway=sin(T*9.)*C*.038;
  float beadY=.04-C*.085;
  float cordFrac=clamp((.31-p.y)/max(.31-beadY,.001),0.,1.);
  float cordX=lx+.048+sway*cordFrac;
  float cordMask=step(abs(p.x-cordX),.0030)*step(beadY,p.y)*step(p.y,.31);
  cordMask*=.45+.55*step(.45,fract(p.y*54.));
  col=mix(col,vec3(.68,.54,.36)*(.45+.55*L),cordMask*.92);
  float bead=smoothstep(.016,.007,length(p-vec2(lx+.048+sway,beadY)));
  col=mix(col,vec3(.92,.74,.44),bead);
  col+=vec3(1.,.84,.50)*bead*.45*(.3+.7*L);

  col*=1.-.38*pow(length(p*vec2(.72,1.)),2.);
  col=aces(col*1.12);
  return pow(col,vec3(.4545));
}
void main(){ gl_FragColor=vec4(sLamp(gl_FragCoord.xy/R),1.); }
`,
`/* 5 视界（星际穿越 Gargantua）：IMAX 级史瓦西测地线黑洞 + 拖拽 360° 自由环绕轨道 */
vec3 starfield(vec3 d){
  vec3 c=vec3(0.);
  for(int k=0;k<2;k++){
    float sc=k==0?115.:260.;
    vec3 q=d*sc; vec3 id=floor(q); vec3 f=fract(q)-.5;
    float h=h3(id);
    if(h>.982-float(k)*.012){
      float s=smoothstep(.22,0.,length(f-(vec3(h3(id+1.),h3(id+2.),h3(id+3.))-.5)*.46));
      vec3 tint=mix(vec3(.68,.84,1.),vec3(1.,.88,.72),h3(id+5.));
      c+=s*tint*(k==0?1.8:.95);
    }
  }
  float plane=dot(d,normalize(vec3(.26,.88,.39)));
  float band=exp(-plane*plane*18.);
  float dust=fbm3(d.xz*3.8+vec2(d.y*2.,1.7));
  c+=mix(vec3(.10,.14,.25),vec3(.30,.21,.16),dust)*band*dust*.24;
  return c;
}
vec3 blackbody(float t){
  vec3 c=mix(vec3(.36,.05,.008),vec3(.96,.30,.04),smoothstep(0.,.36,t));
  c=mix(c,vec3(1.,.72,.28),smoothstep(.34,.74,t));
  c=mix(c,vec3(1.,.96,.88),smoothstep(.72,1.15,t));
  c=mix(c,vec3(.88,.94,1.08),smoothstep(1.12,1.45,t));
  return c;
}
vec3 sHole(vec2 uv){
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  vec2 pr=rot(p,-.16 + clamp(I.x*.05,-.12,.12));
  float yaw=.52+sin(T*.042)*.08+M.x*.06+I.x;
  float pit=clamp(.16+M.y*.04+I.y,-.48,.58);
  float dist=asp<1.?25.:19.0;
  vec3 ro=vec3(sin(yaw)*cos(pit),sin(pit),-cos(yaw)*cos(pit))*dist;
  vec3 fw=normalize(-ro);
  vec3 rt=normalize(cross(vec3(0,1,0),fw)), up=cross(fw,rt);
  vec3 v=normalize(pr.x*rt+pr.y*up+1.45*fw);

  vec3 pos=ro, col=vec3(0.);
  float tr=1., minR=1e9, diskGlow=0., captured=0.;
  vec3 cr=cross(pos,v); float hh=dot(cr,cr);
  int maxSteps=Q>.5?175:115;

  for(int i=0;i<175;i++){
    if(i>=maxSteps) break;
    float r=length(pos);
    float dt=clamp(.038*r,.016,.66);
    float r2=r*r;
    vec3 acc=-1.5*hh*pos/(r2*r2*r);
    v+=acc*dt;
    vec3 np=pos+v*dt;

    vec3 seg=np-pos;
    float segLen2=dot(seg,seg);
    float uSeg=clamp(-dot(pos,seg)/max(segLen2,1e-7),0.,1.);
    float segMinR=length(pos+seg*uSeg);
    minR=min(minR,segMinR);

    float hrNow=length(pos.xz);
    if(abs(pos.y)<.62 && hrNow>2.0 && hrNow<11.6){
      float vProf=exp(-pos.y*pos.y*48.)*smoothstep(2.0,3.0,hrNow)*smoothstep(11.6,4.8,hrNow);
      diskGlow+=vProf*dt*.038*tr;
    }

    if(pos.y*np.y<=0. && abs(pos.y-np.y)>1e-6){
      vec3 hp=mix(pos,np,pos.y/(pos.y-np.y));
      float hr=length(hp.xz);
      if(hr>1.62 && hr<11.2){
        float omega=1.35/pow(hr,1.45);
        float ang=atan(hp.z,hp.x)-T*omega;
        float spiral=ang+log(hr)*3.8;
        vec2 sc1=vec2(cos(spiral),sin(spiral));
        vec2 sc2=vec2(cos(spiral*2.),sin(spiral*2.));
        float rings=fbm3(sc1*1.45+vec2(hr*2.6-T*.05,hr*.75));
        float streaks=fbm(sc2*2.0+vec2(hr*5.0,-hr*1.2));
        float fine=pow(clamp(rings*.48+streaks*.62,0.,1.),1.5)*1.85;

        float radial=smoothstep(1.62,2.55,hr)*smoothstep(11.2,4.2,hr);
        float innerHot=exp(-(hr-1.85)*.62);

        vec3 tang=normalize(vec3(-hp.z,0.,hp.x));
        float beta=clamp(sqrt(.68/hr),0.,.62);
        float cs=dot(tang,-normalize(v));
        float doppler=pow(1./(1.-beta*cs*.82),2.5);

        float temp=clamp((.24+.90*innerHot+.32*fine)*pow(doppler,.50),0.,1.42);
        vec3 dc=blackbody(temp)*(.44+2.35*innerHot+1.05*fine)*doppler*(1.+U*.10);
        float frontDense=dot(hp,ro)>0. ? 1.35 : .88;
        float da=clamp(radial*(.68+.52*fine)*frontDense,0.,1.);
        col+=tr*dc*da;
        tr*=1.-da*.98;
        if(tr<.012) break;
      }
    }
    pos=np;
    if(r<1.02){ captured=1.; tr=0.; break; }
    if(r>dist*1.65) break;
  }

  float photonCore=exp(-pow((minR-1.51)*26.,2.));
  float photonHalo=exp(-pow((minR-1.52)*8.5,2.))*.16;
  float photonRing=(photonCore+photonHalo)*smoothstep(1.06,1.28,minR)*(1.-captured)*tr;
  col+=vec3(1.,.86,.58)*photonRing*(1.45+U*.22);
  col+=vec3(1.,.50,.18)*diskGlow*(1.1+U*.12);
  col+=tr*starfield(normalize(v))*.95;

  float flare=exp(-abs(pr.y)*20.)*exp(-abs(pr.x+.18)*2.5)*(.12+U*.06);
  col+=vec3(1.,.70,.38)*flare;

  col=aces(col*.60);
  return pow(col,vec3(.4545));
}
void main(){ gl_FragColor=vec4(sHole(gl_FragCoord.xy/R),1.); }
`,
`/* 6 苍白血月（血源诅咒 Bloodborne）：哥特内凹尖塔群 + 体积云雾绕月 + 月晕边缘光 + 细腻余烬 */
float gothicSpire(vec2 uv,float scale,float baseH,float seed,out float rim){
  float x=uv.x*scale+seed;
  float id=floor(x);
  float f=fract(x)-.5;
  float h=h1(vec2(id,seed));
  float h2v=h1(vec2(id+13.,seed*1.9));
  float towerH=baseH+h*.14;
  float halfW=.16+h2v*.14;
  // 真实哥特式内凹弧线尖顶（取代生硬直线三角形）+ 两侧小尖塔
  float tRoof=clamp((uv.y-towerH)/(.11+h*.15),0.,1.);
  float roofW=halfW*pow(1.-tRoof,1.65);
  float mainBody=smoothstep(halfW+.008,halfW-.008,abs(f))*smoothstep(towerH+.004,towerH-.004,uv.y);
  float mainRoof=smoothstep(roofW+.006,roofW-.006,abs(f))*step(towerH-.004,uv.y)*step(uv.y,towerH+.11+h*.15);
  float needle=smoothstep(.009,.002,abs(f))*step(towerH,uv.y)*smoothstep(towerH+.22+h*.18,towerH+.18+h*.18,uv.y);
  // 侧翼细小尖顶（哥特飞扶壁韵律）
  float subX=abs(abs(f)-halfW*.82);
  float subH=towerH*.78;
  float subRoof=smoothstep(.055*pow(max(0.,1.-(uv.y-subH)/.08),1.5)+.004,.001,subX)*step(subH-.08,uv.y)*step(uv.y,subH+.08);
  float m=max(max(mainBody,mainRoof),max(needle,subRoof));
  rim=smoothstep(.018,0.,abs(abs(f)-mix(halfW,roofW,step(towerH,uv.y))))*step(uv.y,towerH+.11+h*.15);
  return m;
}
vec3 sBlood(vec2 uv){
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  float fogClear=clamp(G,0.,1.);

  // 深邃压抑的亚楠血夜天穹
  vec3 sky=mix(vec3(.12,.028,.042),vec3(.020,.016,.036),smoothstep(.12,.82,uv.y));
  sky=mix(sky,vec3(.006,.005,.014),smoothstep(.60,1.,uv.y));

  // 巨型苍白血月（真实月海起伏 + 柔和临边昏暗 + 血红月华）
  vec2 mCtr=vec2(.50+M.x*.018,.63+M.y*.014);
  vec2 md=(uv-mCtr)*vec2(asp,1.);
  float mr=length(md);
  float moonRad=.210;
  float moonHalo=exp(-mr*2.8)*(.62+.24*fogClear+U*.20);
  float crimsonRing=exp(-pow((mr-moonRad*1.03)*28.,2.))*(.45+U*.25);
  sky+=vec3(.62,.13,.15)*moonHalo+vec3(.96,.24,.18)*crimsonRing;

  float moonMask=smoothstep(moonRad+.003,moonRad-.003,mr);
  if(moonMask>.001){
    vec2 mp=md/moonRad;
    float mz=sqrt(max(0.,1.-dot(mp,mp)));
    vec3 mn=normalize(vec3(mp,mz));
    float maria=fbm(mp*3.4+vec2(1.4,-.8));
    float craters=fbm3(mp*10.5+vec2(-2.1,3.4));
    float limb=pow(max(mz,0.),.48);
    vec3 moonCol=mix(vec3(.50,.28,.27),vec3(.98,.89,.82),smoothstep(.26,.76,maria*.72+craters*.36));
    moonCol*=mix(.55,1.12,limb);
    moonCol+=vec3(.44,.07,.06)*(1.-limb)*.70;
    float shade=smoothstep(-.48,.88,dot(mn,normalize(vec3(-.28,.35,.90))));
    moonCol*=.70+.30*shade;
    sky=mix(sky,moonCol,moonMask);
  }

  // 漂浮云絮轻掠血月（让血月真正融入亚楠夜空，而非贴片）
  float cloud1=fbm(vec2(uv.x*2.4-S*.028+M.x*.03,uv.y*4.5+1.2));
  float cloud2=fbm3(vec2(uv.x*5.8-S*.050,uv.y*7.2+4.1));
  float wisp=smoothstep(.44+fogClear*.24,.88,cloud1*.66+cloud2*.34)*smoothstep(.16,.84,uv.y);
  vec3 cloudCol=mix(vec3(.045,.018,.030),vec3(.36,.10,.12),exp(-mr*2.5));
  vec3 col=mix(sky,cloudCol,wisp*(.72-fogClear*.42));

  // 三层纵深哥特教堂与尖塔（远景溶入血雾 + 面对血月微弱边缘光）
  vec2 uFar=uv+vec2(M.x*.009,0.);
  vec2 uMid=uv+vec2(M.x*.020,0.);
  vec2 uNear=uv+vec2(M.x*.036,0.);
  float rFar, rMid, rNear;
  float sFar=gothicSpire(uFar,10.5,.15,3.1,rFar);
  float sMid=gothicSpire(uMid,7.2,.12,8.7,rMid);
  float sNear=gothicSpire(uNear,4.4,.09,15.3,rNear);

  // 星辰钟塔（Astral Clocktower）与精细玫瑰窗格
  vec2 ckPos=vec2(.32,.315);
  float ckBody=smoothstep(.032,.028,abs(uMid.x-ckPos.x))*step(uMid.y,.35);
  float tCk=clamp((uMid.y-.35)/.14,0.,1.);
  float ckRoof=smoothstep(.038*pow(1.-tCk,1.5)+.003,.001,abs(uMid.x-ckPos.x))*step(.35,uMid.y)*step(uMid.y,.49);
  vec2 rc=(uMid-ckPos)*vec2(asp,1.);
  float rcR=length(rc);
  float rcAng=atan(rc.y,rc.x);
  float roseSpoke=smoothstep(.09,.28,abs(sin(rcAng*6.)))*smoothstep(.004,.008,abs(rcR-.010));
  float ckRose=smoothstep(.016,.012,rcR)*(.35+.65*roseSpoke);

  float moonRimGlow=exp(-mr*1.9);
  vec3 farCol=mix(vec3(.048,.020,.032),vec3(.14,.045,.055),smoothstep(.06,.34,uv.y));
  col=mix(col,farCol,sFar*.78);
  col+=vec3(.55,.16,.16)*rFar*moonRimGlow*.20;

  // 远中景之间的血雾层次
  float mist1=fbm3(vec2(uv.x*3.0-S*.035,uv.y*7.5))*exp(-pow((uv.y-.22)*8.5,2.));
  col=mix(col,vec3(.22,.075,.095),mist1*(.52-fogClear*.20));

  float midMask=max(sMid,max(ckBody,ckRoof));
  vec3 midCol=vec3(.018,.010,.016)+vec3(.24,.06,.07)*rMid*moonRimGlow*.35;
  col=mix(col,midCol,midMask);
  col+=vec3(1.,.76,.46)*ckRose*.75;

  // 细小尖拱提灯窗（不再是粗糙大方块）
  vec2 lg=uMid*vec2(96.,64.);
  vec2 lid=floor(lg), lf=fract(lg)-.5;
  float lancet=smoothstep(.22,.06,abs(lf.x))*smoothstep(.34,.10,abs(lf.y))*step(.955,h1(lid+5.1))*sMid*step(.05,uMid.y)*step(uMid.y,.20);
  col+=vec3(1.,.58,.22)*lancet*.95;

  float mist2=fbm3(vec2(uv.x*4.2-S*.048,uv.y*10.))*exp(-pow((uv.y-.13)*11.,2.));
  col+=vec3(.20,.065,.082)*mist2*(.44-fogClear*.16);

  vec3 nearCol=vec3(.007,.005,.009)+vec3(.18,.04,.05)*rNear*moonRimGlow*.28;
  col=mix(col,nearCol,sNear);

  // 细微飘升余烬（点更小、明暗更自然）
  for(int k=0;k<2;k++){
    float sc=k==0?11.:20.;
    vec2 ep=uv*vec2(asp,1.)*sc;
    ep.y-=S*(k==0?.22:.36);
    ep.x+=sin(ep.y*.7+T*.5+float(k)*3.)*.28;
    vec2 id=floor(ep), f=fract(ep)-.5;
    float h=h1(id+41.+float(k)*19.);
    float em=smoothstep(.045,0.,length(f-(h2(id)-.5)*.64))*step(.88-U*.04,h)*(.45+.55*sin(T*3.5+h*40.));
    col+=vec3(1.,.32,.14)*em*(k==0?.82:.48)*(1.+U*.30);
  }

  col*=1.-.46*pow(length(p*vec2(.78,1.)),2.);
  col=aces(col*1.08);
  return pow(col,vec3(.4545));
}
void main(){ gl_FragColor=vec4(sBlood(gl_FragCoord.xy/R),1.); }
`,
`/* 7 倒悬虹（死亡搁浅 Death Stranding）：冰岛玄武岩山脊 + 倒悬彩虹 + 黑色脐带细丝 + 锐利 Odradek 地形扫描波 */
float ridgeH(float x,float freq,float seed){
  return fbm(vec2(x*freq+seed,seed*.37))*.16 + fbm3(vec2(x*freq*2.7-seed,1.4))*.045;
}
vec3 sStrand(vec2 uv){
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  float scan=G;

  // 冰岛阴郁雨雾天空（冷灰青渐变至湿润白雾地平线）
  vec3 sky=mix(vec3(.26,.32,.35),vec3(.085,.115,.138),smoothstep(.34,.96,uv.y));
  float clouds=fbm(vec2(uv.x*2.4+S*.022,uv.y*4.6));
  sky=mix(sky,vec3(.34,.40,.43),smoothstep(.45,.86,clouds)*.42*smoothstep(.32,.75,uv.y));

  // 标志性「倒悬彩虹」（克制低饱和的诡谲光谱）
  vec2 rbCtr=vec2(.52+M.x*.015,1.22+M.y*.01);
  float rbR=length((uv-rbCtr)*vec2(asp,1.));
  float rbBand=smoothstep(.58,.52,rbR)*smoothstep(.45,.51,rbR)*smoothstep(.44,.64,uv.y);
  float tSpec=clamp((rbR-.47)/.085,0.,1.);
  vec3 specCol=mix(vec3(.36,.68,.84),vec3(.84,.74,.44),smoothstep(0.,.5,tSpec));
  specCol=mix(specCol,vec3(.68,.42,.62),smoothstep(.5,1.,tSpec));
  sky+=specCol*rbBand*(.22+.06*sin(T*.4))*smoothstep(.88,.54,clouds);

  // 垂落的黑色脐带细丝（Strands，长短错落 + 底部消散入雾）
  for(int i=0;i<6;i++){
    float fi=float(i);
    float sx=.13+fi*.148+sin(fi*3.7)*.038+M.x*.012;
    float sway=sin(uv.y*6.0-S*.55+fi*2.1)*.007*(1.-uv.y);
    float distX=abs(uv.x-(sx+sway));
    float baseY=.38+.09*sin(fi*2.6);
    float topFade=smoothstep(.98,.74,uv.y)*smoothstep(baseY,baseY+.26,uv.y);
    float core=smoothstep(.0016,.0004,distX)*topFade;
    float halo=exp(-distX*340.)*.24*topFade;
    sky=mix(sky,vec3(.012,.015,.018),clamp(core+halo,0.,.82));
  }

  vec3 col=sky;
  float u1=uv.x+M.x*.010, u2=uv.x+M.x*.022, u3=uv.x+M.x*.038;
  float h1m=.38+ridgeH(u1,2.2,1.3);
  float h2m=.28+ridgeH(u2,3.1,4.8);
  float h3m=.15+ridgeH(u3,4.2,9.2);

  float m1=smoothstep(h1m+.004,h1m-.003,uv.y);
  float m2=smoothstep(h2m+.004,h2m-.003,uv.y);
  float m3=smoothstep(h3m+.004,h3m-.003,uv.y);

  float moss2=fbm3(vec2(u2*18.,uv.y*22.));
  float moss3=fbm3(vec2(u3*24.,uv.y*28.));
  vec3 c1=mix(vec3(.06,.08,.09),vec3(.18,.23,.25),smoothstep(.28,h1m,uv.y)*.55);
  vec3 c2=mix(vec3(.032,.042,.038),vec3(.11,.14,.09),smoothstep(.42,.75,moss2)*.55);
  vec3 c3=mix(vec3(.016,.020,.022),vec3(.075,.095,.058),smoothstep(.45,.78,moss3)*.55);

  col=mix(col,c1,m1);
  float vFog=fbm3(vec2(uv.x*3.2-S*.035,uv.y*8.))*exp(-pow((uv.y-.33)*12.,2.));
  col=mix(col,vec3(.32,.39,.42),vFog*.48);
  col=mix(col,c2,m2);
  float vFog2=fbm3(vec2(uv.x*4.4-S*.05,uv.y*10.))*exp(-pow((uv.y-.20)*14.,2.));
  col=mix(col,vec3(.24,.30,.33),vFog2*.36);
  col=mix(col,c3,m3);

  // 锐利细线条 Odradek 地形等高线扫描波（去除了厚重荧光圈，还原小岛工作室精密雷达质感）
  if(scan>.005 && scan<1.65){
    float sd=length((uv-I)*vec2(asp,1.));
    float ring=exp(-pow((sd-scan)*140.,2.))*.95 + exp(-pow((sd-scan)*32.,2.))*.16;
    float trail=smoothstep(scan+.01,scan-.18,sd)*smoothstep(scan-.34,scan-.06,sd);
    float terrainMask=max(m1,max(m2,m3));
    float elev=fract((uv.y+ridgeH(uv.x,3.1,4.8)*1.6)*32.);
    float contour=smoothstep(.042,0.,abs(elev-.5));
    float grid=max(smoothstep(.022,0.,abs(fract(uv.x*asp*18.)-.5)),smoothstep(.022,0.,abs(fract(uv.y*18.)-.5)))*.28;
    float fade=smoothstep(1.65,.92,scan);
    vec3 scanCol=mix(vec3(.28,.88,1.),vec3(1.,.78,.32),smoothstep(.02,.20,scan-sd));
    col+=scanCol*(ring*.72 + trail*(contour*.92+grid)*terrainMask)*fade;
  }

  // 细腻斜向时间雨（Timefall）
  for(int k=0;k<2;k++){
    float sc=k==0?46.:78.;
    vec2 rp=uv*vec2(asp,1.)*vec2(sc,sc*.14);
    rp.x+=uv.y*5.2;
    rp.y+=S*(k==0?3.8:5.6);
    vec2 id=floor(rp), f=fract(rp)-.5;
    float h=h1(id+float(k)*29.);
    float drop=smoothstep(.055,0.,abs(f.x-(h-.5)*.45))*smoothstep(.45,.08,abs(f.y))*step(.78,h);
    col+=vec3(.70,.80,.86)*drop*(k==0?.20:.11);
  }

  col*=1.-.36*pow(length(p*vec2(.76,1.)),2.);
  col=aces(col*1.06);
  return pow(col,vec3(.4545));
}
void main(){ gl_FragColor=vec4(sStrand(gl_FragCoord.xy/R),1.); }
`,
`/* 8 夜之城（赛博朋克 2077 Cyberpunk 2077）：精密高密度巨构天际线 + 体积霓虹雾 + 浮空车流 + 真实雨夜散景倒影 */
vec3 cityLayer(vec2 uv,float cols,float maxH,float seed,float depth,out float mask){
  float x=uv.x*cols+seed;
  float id=floor(x);
  float f=fract(x);
  float h=h1(vec2(id,seed));
  float h2v=h1(vec2(id+19.,seed*1.7));
  float bh=.24+h*maxH;
  // 真实巨构斜角/阶梯退台轮廓（荒坂塔式几何造型）
  float wEdge=step(.04,f)*step(f,.96);
  float tier1=step(.14,f)*step(f,.86)*step(uv.y,bh+.045*h2v);
  float tier2=step(.32,f)*step(f,.68)*step(uv.y,bh+.085*step(.52,h2v));
  float spire=smoothstep(.014,.003,abs(f-.5))*step(uv.y,bh+.15*step(.64,h2v));
  mask=max(max(wEdge*step(uv.y,bh),max(tier1,tier2)),spire);
  if(mask<.5) return vec3(0.);

  // 建筑立面暗部带微弱霓虹侧光渐变（不再是纯死黑平面）
  float sideLit=smoothstep(.15,.95,f)*(.4+.6*depth);
  vec3 base=mix(vec3(.024,.032,.054),vec3(.008,.010,.020),depth);
  base+=mix(vec3(.12,.02,.07),vec3(.01,.08,.12),step(.5,h))*sideLit*.32;

  // 高密度超精细微窗矩阵（比粗大像素块精细 4 倍，真实摩天楼尺度感）
  float colsW=14.+floor(h*14.);
  float rowsW=85.+floor(h2v*70.);
  vec2 wg=vec2(f*colsW, uv.y*rowsW);
  vec2 wid=floor(wg), wf=fract(wg);
  float floorBand=step(.38,h1(vec2(wid.y,id*3.1+seed))); // 整层办公室亮灭节奏
  float winOn=step(.62,h1(wid+vec2(id*7.3,seed)))*(.35+.65*floorBand);
  float winBox=step(.24,wf.x)*step(wf.x,.76)*step(.28,wf.y)*step(wf.y,.70)*step(uv.y,bh-.012)*wEdge;
  float pal=h1(vec2(id,seed+5.));
  vec3 accent=pal<.34 ? vec3(0.,.92,1.) : (pal<.68 ? vec3(1.,.18,.44) : (pal<.86 ? vec3(1.,.86,.14) : vec3(1.,.72,.44)));
  vec3 winCol=mix(vec3(1.,.84,.66),accent,step(.45,h1(wid*1.7+seed)));
  base+=winCol*winOn*winBox*(.32+.68*depth)*.78;

  // 极细竖向霓虹灯线与楼顶广告发光条
  float edgeGlow=smoothstep(.016,.002,abs(f-.08))*step(uv.y,bh-.008)*step(.56,h2v);
  float roofSign=smoothstep(.008,.002,abs(uv.y-(bh-.010)))*step(.18,f)*step(f,.82)*step(.45,h);
  base+=accent*(edgeGlow*.85+roofSign*1.15);

  // 屋顶航空警示红灯
  float beacon=exp(-length((vec2(f-.5,uv.y-(bh+.14*step(.64,h2v))))*vec2(26.,120.)))*step(.64,h2v)*(.35+.65*sin(T*3.2+id));
  base+=vec3(1.,.12,.18)*beacon*1.4;

  // 建筑底部自然溶入城市低空霓虹雾
  float baseMist=smoothstep(.46,.22,uv.y)*(1.-depth*.45);
  base=mix(base,mix(vec3(.03,.12,.18),vec3(.16,.04,.11),uv.x),baseMist*.55);
  return base;
}
vec3 nightCitySkyline(vec2 uv){
  // 湿润午夜霓虹雾空（深青黑→洋红赛博霾→地平线光晕）
  vec3 col=mix(vec3(.07,.038,.10),vec3(.010,.016,.036),smoothstep(.24,.88,uv.y));
  col+=vec3(.02,.20,.28)*exp(-pow((uv.y-.27)*5.2,2.))*.65;
  col+=vec3(.36,.04,.16)*exp(-pow((uv.x-.28)*2.4,2.))*exp(-pow((uv.y-.30)*3.8,2.))*.68;
  col+=vec3(.03,.28,.36)*exp(-pow((uv.x-.74)*2.6,2.))*exp(-pow((uv.y-.34)*3.6,2.))*.64;

  // 远空微细雨雾云层
  float skyCloud=fbm(vec2(uv.x*2.8-S*.018,uv.y*5.2));
  col+=vec3(.08,.06,.12)*smoothstep(.45,.88,skyCloud)*smoothstep(.35,.85,uv.y)*.32;

  // 柔和体积全息光柱（Corpo Plaza 既视感，去除了生硬条纹）
  float beam1=exp(-abs((uv.x-.30)-(uv.y-.24)*.16)*24.)*smoothstep(.24,.85,uv.y)*(.55+.20*sin(T*.7));
  float beam2=exp(-abs((uv.x-.71)+(uv.y-.24)*.14)*28.)*smoothstep(.24,.88,uv.y)*(.55+.20*cos(T*.55));
  col+=vec3(1.,.16,.46)*beam1*.32 + vec3(0.,.86,1.)*beam2*.30;

  // 三层纵深巨构建筑群 + 层间体积雨雾
  float m1, m2, m3;
  vec3 l1=cityLayer(uv+vec2(M.x*.008,0.),18.,.40,2.1,.22,m1);
  vec3 l2=cityLayer(uv+vec2(M.x*.020,0.),12.,.32,7.4,.58,m2);
  vec3 l3=cityLayer(uv+vec2(M.x*.036,0.),7.5,.22,13.9,1.0,m3);
  col=mix(col,l1,m1);
  float haze=fbm3(vec2(uv.x*3.6-S*.04,uv.y*7.))*exp(-pow((uv.y-.36)*7.,2.));
  col+=mix(vec3(.02,.22,.30),vec3(.30,.05,.16),uv.x)*haze*.36;
  col=mix(col,l2,m2);

  // 纤细高空浮空车（AV Spinner）光轨
  for(int k=0;k<3;k++){
    float fk=float(k);
    float laneY=.40+fk*.11+sin(uv.x*3.2+fk)*.010;
    float dir=mod(fk,2.)<1.?1.:-1.;
    float flow=uv.x*8.5 - S*(.42+fk*.16)*dir + fk*4.3;
    float id=floor(flow), fx=fract(flow)-.5;
    float active=step(.62,h1(vec2(id,fk+9.)));
    float streak=exp(-abs(uv.y-laneY)*380.)*smoothstep(.18,0.,abs(fx))*active;
    vec3 avCol=dir>0. ? vec3(1.,.18,.26) : vec3(.14,.92,1.);
    col+=avCol*streak*1.05;
  }

  col=mix(col,l3,m3);
  return col;
}
vec3 sCyber(vec2 uv){
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  float relic=U;
  float slice=sin(uv.y*120.+T*24.)*step(.78,h1(vec2(floor(uv.y*54.),floor(T*10.))));
  vec2 u=uv+vec2(slice*.007*relic,0.);

  float waterY=.24;
  vec3 col;
  if(u.y>=waterY){
    col=nightCitySkyline(u);
    if(relic>.03){
      float rCh=nightCitySkyline(u+vec2(.0035*relic,0.)).r;
      float bCh=nightCitySkyline(u-vec2(.0035*relic,0.)).b;
      col=mix(col,vec3(rCh,col.g,bCh),.50*relic);
    }
  } else {
    // 真实雨夜海湾/湿润柏油微碎波倒影（高频微纹 + 纵向散景拖影，彻底消除粗面条状扭曲）
    float d=waterY-u.y;
    float persp=1./(d+.045);
    float rip=(fbm3(vec2(u.x*26.,persp*.7-T*.45))-.5)*.010 + sin(u.x*160.+persp*4.+T*2.4)*.0018;
    vec2 refUV1=vec2(clamp(u.x+rip,.002,.998), clamp(waterY+d*1.18,.25,.98));
    vec2 refUV2=vec2(clamp(u.x-rip*.7,.002,.998), clamp(waterY+d*1.38,.25,.98));
    vec3 ref=(nightCitySkyline(refUV1)*.62+nightCitySkyline(refUV2)*.38)*mix(.62,.20,smoothstep(0.,waterY,d));
    float glint=pow(clamp(fbm3(vec2(u.x*32.,persp*.9-T*.55)),0.,1.),3.5);
    col=ref+vec3(.008,.014,.024)*.45;
    col+=vec3(1.,.18,.48)*exp(-abs(u.x-.30)*9.)*(.08+.42*glint)*smoothstep(0.,.22,d);
    col+=vec3(0.,.86,1.)*exp(-abs(u.x-.71)*9.)*(.08+.42*glint)*smoothstep(0.,.22,d);
  }
  col+=vec3(.36,.84,1.)*exp(-abs(u.y-waterY)*260.)*.28;

  // 纤细密集的赛博霓虹雨丝
  float slant=2.6+M.x*2.2;
  for(int k=0;k<2;k++){
    float sc=k==0?54.:88.;
    vec2 rp=uv*vec2(asp,1.)*vec2(sc,sc*.13);
    rp.x+=uv.y*slant;
    rp.y+=S*(k==0?4.2:6.0);
    vec2 id=floor(rp), f=fract(rp)-.5;
    float h=h1(id+float(k)*43.);
    float drop=smoothstep(.048,0.,abs(f.x-(h-.5)*.45))*smoothstep(.44,.08,abs(f.y))*step(.76,h);
    vec3 rTint=h>.88 ? vec3(1.,.32,.58) : vec3(.40,.90,1.);
    col+=rTint*drop*(k==0?.24:.13);
  }

  col+=vec3(0.,.92,1.)*abs(slice)*relic*.16;
  col*=1.-.40*pow(length(p*vec2(.76,1.)),2.);
  col=aces(col*1.08);
  return pow(col,vec3(.4545));
}
void main(){ gl_FragColor=vec4(sCyber(gl_FragCoord.xy/R),1.); }
`,
`/* 6 双星落（星球大战 · 塔图因）：单调相位 S 驱动沙风，亲手推动双日西沉入星夜 */
vec3 L1, L2;
float Hm(vec2 p){
  float hills=(fbm3(p*vec2(.0013,.00095))-.42)*21.;
  float roll=(fbm3(p*.008)-.5)*13.5;
  vec2 w=p*.016+vec2(fbm3(p*.004),fbm3(p*.004+3.7))*4.2;
  float r=1.-abs(sin(w.x+sin(w.y*.5)*.85));
  return hills+roll+r*r*3.4;
}
vec3 desertStars(vec3 rd,float night){
  if(night<.05 || rd.y<.01) return vec3(0.);
  vec3 q=rd*190.; vec3 id=floor(q); vec3 f=fract(q)-.5;
  float h=h3(id);
  float s=smoothstep(.22,0.,length(f-(vec3(h3(id+1.),h3(id+2.),h3(id+3.))-.5)*.45))*step(.978,h);
  float tw=.7+.3*sin(T*2.5+h*90.);
  return mix(vec3(.75,.86,1.),vec3(1.,.90,.75),h3(id+4.))*s*tw*night*smoothstep(.02,.25,rd.y)*1.4;
}
vec3 sky(vec3 rd,float disk,float dusk){
  float y=max(rd.y,0.);
  vec3 dayHz=vec3(.78,.32,.13), nightHz=vec3(.12,.06,.11);
  vec3 dayMid=vec3(.20,.085,.13), nightMid=vec3(.025,.028,.065);
  vec3 c=mix(mix(dayHz,nightHz,dusk),mix(dayMid,nightMid,dusk),smoothstep(0.,.15,y));
  c=mix(c,vec3(.009,.012,.030),smoothstep(.09,.52,y));
  float a=max(dot(rd,L1),0.), b=max(dot(rd,L2),0.);
  float sunFade=1.-dusk*.65;
  c+=(vec3(1.,.58,.24)*pow(a,10.)*.72+vec3(1.,.22,.05)*pow(b,12.)*.65)*sunFade;
  c+=disk*(vec3(1.,.76,.42)*pow(a,340.)*1.55+vec3(1.,.24,.03)*pow(b,220.)*2.4)*sunFade;
  float s1=smoothstep(.99918,.99944,a)*smoothstep(-.01,.02,L1.y);
  float s2=smoothstep(.99928,.99954,b)*smoothstep(-.01,.02,L2.y);
  c+=disk*vec3(1.,.96,.86)*12.*s1;
  c=mix(c,vec3(1.,.38,.06)*3.6,disk*s2);
  c+=disk*vec3(1.,.58,.14)*1.6*smoothstep(.99942,.99962,b)*smoothstep(-.01,.02,L2.y);
  vec2 cp=rd.xz/(rd.y+.055)*1.1+vec2(T*.008,0.);
  float cl=smoothstep(.50,.84,fbm(cp*vec2(.46,2.9)))*smoothstep(0.,.055,rd.y)*smoothstep(.36,.065,rd.y);
  c=mix(c,mix(vec3(.66,.24,.13),vec3(.14,.09,.16),dusk)*(.36+1.85*pow(a,5.)*sunFade),cl*.6);
  c+=disk*desertStars(rd,smoothstep(.35,.95,dusk));
  return c;
}
float rg(float fx){ return -.19+.050*exp(-pow((fx-.34)/.36,2.))+.006*sin(fx*6.5+1.); }
float box2(vec2 p,vec2 c,vec2 h,float px){ vec2 d=abs(p-c)-h; return 1.-smoothstep(-px,px,max(d.x,d.y)); }
float vap(vec2 p,float fx,float W,float sc,float px){
  float x=fx*W, y=rg(fx), hv=.082*sc; float m=0.;
  m=max(m,box2(p,vec2(x,y+hv*.5),vec2(.0016*sc,hv*.5),px));
  m=max(m,box2(p,vec2(x,y+hv*.58),vec2(.0095*sc,.0011*sc+px*.3),px));
  m=max(m,box2(p,vec2(x,y+hv*.82),vec2(.0065*sc,.0011*sc+px*.3),px));
  m=max(m,box2(p,vec2(x,y+hv*1.02),vec2(.0035*sc,.0042*sc),px));
  m=max(m,box2(p,vec2(x,y+hv*.09),vec2(.0062*sc,.012*sc),px));
  return m;
}
vec3 sDune(vec2 uv){
  float dusk=clamp(G,0.,1.);
  float s1=.205-dusk*.195-.016*(.5+.5*sin(T*.02));
  float s2=s1-.072;
  L1=normalize(vec3(sin(.002)*cos(s1),sin(s1),cos(.002)*cos(s1)));
  L2=normalize(vec3(sin(.132)*cos(s2),sin(s2),cos(.132)*cos(s2)));
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  vec3 fw=normalize(vec3(.11+M.x*.025,(asp<1.?.024:-.008)+M.y*.01,1.));
  float tt=T*.5;
  vec3 ro=vec3(.11*tt,0.,tt);
  ro.y=Hm(ro.xz)+3.4;
  vec3 rt=normalize(cross(vec3(0,1,0),fw)), up=cross(fw,rt);
  float fl=asp<1.?1.05:1.48;
  vec3 rd=normalize(p.x*rt+p.y*up+fl*fw);

  float t=1., hit=-1., lh=0.;
  int maxSteps=Q>.5?150:100;
  for(int i=0;i<150;i++){
    if(i>=maxSteps || rd.y>.03) break;
    vec3 q=ro+rd*t; float d=q.y-Hm(q.xz);
    if(d<0.){
      float a=lh, b=t;
      for(int j=0;j<4;j++){
        float mid=.5*(a+b);
        vec3 qm=ro+rd*mid;
        if(qm.y-Hm(qm.xz)<0.) b=mid; else a=mid;
      }
      hit=.5*(a+b);
      break;
    }
    lh=t;
    t+=clamp(d*.42,.05,.028*t+.24);
    if(t>3200.) break;
  }

  vec3 hz=sky(normalize(vec3(rd.x,.004,rd.z)),0.,dusk);
  vec3 col=rd.y<0.?hz*.72:sky(rd,1.,dusk);

  float az=atan(rd.x,rd.z);
  for(int k=0;k<3;k++){
    float fk=float(k);
    float rh=.005+.007*(2.-fk)+(fbm3(vec2(az*(3.8+fk*4.5)+fk*13.,fk*7.))-.38)*(.062-.016*fk);
    rh=max(rh,0.);
    float ridgeMask=smoothstep(rh+.004,rh-.002,rd.y);
    float sl=clamp((rh-rd.y)*36.,0.,1.);
    vec3 hc=mix(hz*.94,mix(vec3(.18,.07,.06),vec3(.04,.04,.07),dusk),(.24+.22*fk)*(1.-sl*.32));
    hc+=vec3(1.,.48,.22)*pow(max(dot(normalize(vec3(rd.x,0.,rd.z)),normalize(vec3(L1.x,0.,L1.z))),0.),32.)*.16*(1.-fk*.3)*(1.-dusk*.7);
    col=mix(col,hc,ridgeMask);
  }

  if(hit>0.){
    vec3 q=ro+rd*hit; float e=.18+hit*.003;
    float rip=cos(q.x*.85+q.z*.45+fbm3(q.xz*.07)*3.)*.035;
    vec3 n=normalize(vec3(Hm(q.xz-vec2(e,0))-Hm(q.xz+vec2(e,0))+rip,2.*e,Hm(q.xz-vec2(0,e))-Hm(q.xz+vec2(0,e))+rip*.6));
    vec3 alb=vec3(.44,.21,.10)*(.8+.4*fbm3(q.xz*.04));
    float d1=max(dot(n,L1),0.), d2=max(dot(n,L2),0.);
    float rim=pow(1.-max(dot(n,-rd),0.),4.);
    float sunVis=1.-dusk*.78;
    vec3 lin=(vec3(1.,.64,.34)*pow(d1,1.4)*3.4+vec3(1.,.28,.10)*pow(d2,1.5)*1.5)*sunVis
             +mix(vec3(.15,.075,.13),vec3(.06,.08,.16),dusk)*(.35+.65*n.y)*.65;
    vec3 rf=reflect(rd,n);
    float sh=pow(max(dot(rf,L1),0.),22.)*rim*sunVis;
    vec3 duneCol=alb*lin+vec3(1.,.58,.28)*sh*.24;
    float fg=1.-exp(-hit*.0014);
    float farFade=smoothstep(3000.,1100.,hit);
    duneCol=mix(duneCol,hz*.88,clamp(fg*fg*.95,0.,1.));
    col=mix(col,duneCol,farFade);
  }

  float sandWind=fbm(vec2(uv.x*2.4-S*.06,uv.y*14.))*smoothstep(.60,.26,uv.y);
  col+=mix(vec3(.96,.48,.24),vec3(.32,.42,.62),dusk)*sandWind*(.045+U*.025);

  float W=asp*.5, px=1.3/R.y;
  // 把蒸发塔与农庄剪影锁入与远景地形一致的视差深度，消除视移错位
  vec2 pf=p-vec2(M.x*.032,M.y*.010);
  float fx=pf.x/W;
  float m=1.-smoothstep(-px,px,pf.y-rg(fx));
  m=max(m,vap(pf,.44,W,1.42,px));
  m=max(m,vap(pf,.64,W,.96,px));
  m=max(m,vap(pf,-.28,W,.70,px));
  vec2 dc=vec2(-.58*W,rg(-.58));
  m=max(m,(1.-smoothstep(-px,px,length((pf-dc)*vec2(1.,1.28))-.035))*step(dc.y-.01,pf.y));
  float homeLight=exp(-length((pf-(dc+vec2(.012,.010)))*vec2(1.,1.))*85.)*smoothstep(.35,.85,dusk);
  float farmLight2=exp(-length((pf-vec2(.44*W,rg(.44)+.014))*vec2(1.,1.))*110.)*smoothstep(.48,.92,dusk);
  vec3 sc=mix(vec3(.048,.021,.017),vec3(.018,.020,.032),dusk)+vec3(1.,.46,.22)*.032*smoothstep(-.3,.25,pf.y)*(1.-dusk*.7);
  col=mix(col,sc,m)+vec3(1.,.74,.36)*(homeLight*1.2+farmLight2*.75);

  float flare=exp(-abs(p.y-.09)*18.)*exp(-abs(p.x+.04)*2.4)*(.11+U*.12)*(1.-dusk*.8);
  col+=vec3(1.,.62,.28)*flare;

  col=aces(col*1.06);
  return pow(col,vec3(.4545));
}
void main(){ gl_FragColor=vec4(sDune(gl_FragCoord.xy/R),1.); }
`
];

/* =========================================================================
   TRANS：克制、锋利、无脏色散的「控制·共振」3D 异象几何体转场
   ========================================================================= */
const TRANS = COMMON + `
uniform sampler2D ta; uniform sampler2D tb;
vec3 SA(vec2 u){ return texture2D(ta,clamp(u,.002,.998)).rgb; }
vec3 SB(vec2 u){ return texture2D(tb,clamp(u,.002,.998)).rgb; }

float sdHedron(vec3 p, float rad){
  vec3 a=abs(p);
  float dOct=(a.x+a.y+a.z-rad*1.42)*.57735;
  float dDod=max(max(a.x*.8507+a.y*.5257, a.y*.8507+a.z*.5257), a.z*.8507+a.x*.5257)-rad;
  return mix(dDod,dOct,.35);
}
float sdTorusRing(vec3 p, float rad, float th){
  vec2 q=vec2(length(p.xz)-rad, p.y);
  return length(q)-th;
}
float sdHissCluster(vec3 p, float e){
  float s=sin(e*3.14159);
  float d=1e5;
  for(int i=0;i<5;i++){
    float fi=float(i);
    float ang=fi*1.2566+e*2.1;
    float spread=(.28+.85*e)*(.78+.22*sin(fi*2.3));
    vec3 ctr=vec3(cos(ang)*spread, sin(ang*1.3+fi)*.46*spread, -.45+.45*sin(fi*1.7+e*2.));
    vec3 q=p-ctr;
    q.xz=rot(q.xz,e*2.8+fi*1.2);
    q.xy=rot(q.xy,e*2.0-fi*.9);
    vec3 a=abs(q);
    float oct=(a.x+a.y+a.z-(.20+.16*s))*.57735;
    float slab=max(max(a.x-.085,a.y-(.28+.14*s)),a.z-.085);
    d=min(d, mod(fi,2.)<1. ? oct : slab);
  }
  return d;
}
vec3 rot3(vec3 p,float ax,float ay){ p.xz=rot(p.xz,ay); p.yz=rot(p.yz,ax); return p; }
vec3 hedronNormal(vec3 p,float rad,float ax,float ay){
  vec2 e=vec2(.0025,0.);
  vec3 q=rot3(p,ax,ay);
  return normalize(vec3(
    sdHedron(rot3(p+e.xyy,ax,ay),rad)-sdHedron(q,rad),
    sdHedron(rot3(p+e.yxy,ax,ay),rad)-sdHedron(q,rad),
    sdHedron(rot3(p+e.yyx,ax,ay),rad)-sdHedron(q,rad)
  ));
}
vec3 hissNormal(vec3 p,float e){
  vec2 d=vec2(.003,0.);
  float c=sdHissCluster(p,e);
  return normalize(vec3(
    sdHissCluster(p+d.xyy,e)-c,
    sdHissCluster(p+d.yxy,e)-c,
    sdHissCluster(p+d.yyx,e)-c
  ));
}

// K=1 & K=9：海伦德共振（40 步高精抗锯齿暗晶多面体 + 细锐 3D 陀螺光环，彻底移除脏 RGB 彩点）
vec3 trHedron(vec2 uv,float p,bool fromWhite){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  vec2 c0=(uv-.5)*vec2(asp,1.);
  float r2=length(c0);

  vec2 ua=.5+(uv-.5)*(1.-.14*e);
  vec2 ub=.5+(uv-.5)*(1.+.12*(1.-e));
  vec3 colA=fromWhite ? vec3(1.) : SA(ua);
  vec3 colB=SB(ub);

  vec3 ro=vec3(0.,0.,2.65-e*.50);
  vec3 rd=normalize(vec3(c0,-1.55));
  float ax=.42+e*2.05, ay=.28+e*2.7;
  float rad=mix(.08,1.18,pow(e,1.28));
  float t=0., hit=-1., minD=1e5, ringGlow=0.;
  if(length(c0) < rad*1.65 + .22){
    for(int i=0;i<36;i++){
      vec3 q=ro+rd*t;
      float dPoly=sdHedron(rot3(q,ax,ay),rad);
      minD=min(minD,dPoly);
      vec3 r1p=rot3(q,ax*1.2+.7,ay*.75);
      vec3 r2p=rot3(q,-ax*.85,ay*1.3+1.15);
      float dRing=min(sdTorusRing(r1p,rad*1.24,.009), sdTorusRing(r2p,rad*1.48,.007));
      ringGlow+=exp(-max(dRing,0.)*36.)*.10*s;
      if(dPoly<.0025){ hit=t; break; }
      t+=max(dPoly*.85,.009);
      if(t>5.2) break;
    }
  }
  for(int k=0;k<6;k++){
    float tk=.7+float(k)*.32;
    if(hit>0. && tk>hit) break;
    vec3 q=ro+rd*tk;
    vec3 r1p=rot3(q,ax*1.2+.7,ay*.75);
    vec3 r2p=rot3(q,-ax*.85,ay*1.3+1.15);
    float dRing=min(sdTorusRing(r1p,rad*1.24,.009), sdTorusRing(r2p,rad*1.48,.007));
    ringGlow+=exp(-max(dRing,0.)*40.)*.18*s;
  }

  vec2 rp=rot(c0,(1.-e)*1.15);
  float poly=max(max(abs(rp.x)*.866+abs(rp.y)*.5, abs(rp.y)), abs(rp.x)*.5+abs(rp.y)*.866);
  float portalRad=mix(0.,1.62,pow(smoothstep(.10,.98,e),1.36));
  float inPortal=smoothstep(portalRad+.028,portalRad-.028,poly);
  vec3 col=mix(colA*(fromWhite?1.:1.-.22*s), colB, inPortal);

  if(hit>0. && p<.92){
    vec3 pos=ro+rd*hit;
    vec3 n=hedronNormal(pos,rad,ax,ay);
    float fres=pow(1.-max(dot(n,-rd),0.),2.6);
    vec2 refrUV=clamp(uv+n.xy*.055*(1.-e*.45),.01,.99);
    vec3 crystal=mix(SB(refrUV), colB, .35)*.82;
    vec3 spec=vec3(1.,.96,.90)*pow(max(dot(reflect(rd,n),normalize(vec3(.5,.7,1.))),0.),32.)*.55;
    vec3 edgeRim=mix(vec3(.88,.94,1.),vec3(1.,.86,.60),fres)*fres*.68;
    float aa=smoothstep(.006,.001,minD);
    float alpha=smoothstep(0.,.14,p)*smoothstep(.92,.58,p)*aa;
    col=mix(col, crystal + edgeRim + spec, alpha*.86);
  }

  col+=mix(vec3(1.,.93,.80),vec3(.78,.92,1.),.28)*min(ringGlow,.95);
  col+=vec3(1.,.95,.88)*smoothstep(.007,0.,abs(poly-portalRad))*s*.65;
  return col;
}

// K=2：希斯共振（精致悬浮黑曜石几何碎块 + 锋利猩红边光，无色散噪点）
vec3 trHiss(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  vec2 c0=(uv-.5)*vec2(asp,1.);
  float r2=length(c0);

  float wave=sin(r2*28.-p*16.)*exp(-r2*1.5)*s;
  vec2 shear=vec2(wave*.012,0.);
  vec3 colA=SA(uv+shear);
  vec3 colB=SB(uv-shear*.6);

  vec2 rd45=rot(c0,.7854+e*.40);
  float diam=abs(rd45.x)+abs(rd45.y);
  float openR=mix(0.,2.25,pow(smoothstep(.08,.96,e),1.25));
  float inB=smoothstep(openR+.05,openR-.05,diam);
  vec3 col=mix(colA*(1.-.26*s), colB, inB);

  vec3 ro=vec3(0.,0.,2.60-e*.30);
  vec3 rd=normalize(vec3(c0,-1.55));
  float t=0., hit=-1., hissHalo=0.;
  if(r2 < 1.38){
    for(int i=0;i<34;i++){
      vec3 q=ro+rd*t;
      float d=sdHissCluster(q,e);
      hissHalo+=exp(-max(d,0.)*36.)*.022*s;
      if(d<.0025){ hit=t; break; }
      t+=max(d*.85,.010);
      if(t>5.0) break;
    }
  }
  if(hit>0. && p<.94){
    vec3 pos=ro+rd*hit;
    vec3 n=hissNormal(pos,e);
    float fres=pow(1.-max(dot(n,-rd),0.),2.8);
    float diff=max(dot(n,normalize(vec3(.2,.4,1.))),0.);
    vec3 obsidian=vec3(.018,.008,.012)+vec3(.07,.014,.018)*diff+vec3(1.,.14,.08)*fres*1.15;
    vec3 refr=SB(clamp(uv+n.xy*.035,.01,.99))*.18;
    float alpha=smoothstep(0.,.12,p)*smoothstep(.94,.60,p);
    col=mix(col, obsidian+refr, alpha*.92);
  }
  col+=vec3(1.,.14,.08)*min(hissHalo,.42);
  col+=vec3(1.,.24,.14)*smoothstep(.009,0.,abs(diam-openR))*s*.82;
  return col;
}

// K=4：黄金海伦德天体仪（3D 正交金色光环 + 八边形开窗）
vec3 trGoldResonance(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  vec2 c0=(uv-vec2(.5,.52))*vec2(asp,1.);
  vec2 rp=rot(c0,e*.85);
  float oct=max(max(abs(rp.x),abs(rp.y)),(abs(rp.x)+abs(rp.y))*.7071);
  float rad=mix(0.,1.58,pow(e,1.25));
  float m=smoothstep(rad+.12,rad-.12,oct);

  vec3 ro=vec3(0.,0.,2.45-e*.42);
  vec3 rd=normalize(vec3(c0,-1.55));
  float ringGlow=0.;
  for(int k=0;k<10;k++){
    float tk=.8+float(k)*.24;
    vec3 q=ro+rd*tk;
    float d1=sdTorusRing(rot3(q,e*2.2+.5,e*1.6),mix(.24,1.22,e),.012);
    float d2=sdTorusRing(rot3(q,-e*1.7+1.1,e*2.4),mix(.15,.90,e),.010);
    ringGlow+=exp(-min(max(d1,0.),max(d2,0.))*34.)*.16*s;
  }

  vec2 ua=.5+(uv-.5)*(1.-.10*e);
  vec2 ub=.5+(uv-.5)*(1.+.10*(1.-e));
  vec3 col=mix(SA(ua), SB(ub), m);
  col+=vec3(1.,.84,.46)*(min(ringGlow,1.1)+exp(-abs(oct-rad)*28.)*s*.85);
  return col;
}

vec3 trAstral(vec2 uv,float p){
  float asp=R.x/R.y;
  float s=sin(p*3.14159);
  vec2 c0=(uv-.5)*vec2(asp,1.);
  float k=max(abs(c0.x),abs(c0.y));
  float rg=floor(k*7.5);
  float e=ease((p-rg*.05)/.48);
  float dir=mod(rg,2.)<1.?1.:-1.;
  vec2 ra=rot(c0,dir*e*1.5708), rb=rot(c0,dir*(e-1.)*1.5708);
  vec3 c=e<.5?SA(ra/vec2(asp,1.)+.5):SB(rb/vec2(asp,1.)+.5);
  float ln=abs(fract(k*7.5+.5)-.5)/7.5;
  c=mix(c,c*.55,s*.42);
  c+=vec3(1.,.94,.84)*smoothstep(.0028,0.,ln)*s*.85;
  return c;
}

vec3 trTide(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  float waveY=mix(-.25,1.22,e);
  float n=fbm3(vec2(uv.x*asp*4.-T*.8,uv.y*8.))*.052 + sin(uv.x*asp*14.+T*4.)*.010;
  float line=waveY+n;
  float below=smoothstep(line+.04,line-.04,uv.y);
  vec3 old=SA(uv+vec2(0.,s*.018));
  vec3 nxt=SB(uv+vec2(n*.22*(1.-e),0.));
  vec3 crest=vec3(.62,.86,.98)*exp(-pow((uv.y-line)*34.,2.))*s*.95;
  return mix(old,nxt,below)+crest;
}

// K=8：灯火坍缩成黑洞奇点（4→5 叙事一镜到底：中心光斑向奇点收束后炸开光子环视界）
vec3 trSingularity(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  vec2 c0=(uv-.5)*vec2(asp,1.);
  float r=length(c0);
  float pinch=smoothstep(0.,.45,p)*smoothstep(.72,.38,p);
  float rad=mix(.01,1.52,pow(smoothstep(.16,1.,e),1.32));
  float pull=exp(-abs(r-rad)*7.5)*s;
  vec2 swirl=rot(c0,pull*.95+pinch*.35)/(vec2(asp,1.));
  vec3 old=SA(.5+swirl*(1.-.42*e));
  vec3 nxt=SB(.5+c0/(vec2(asp,1.))*(1.+.14*(1.-e)));
  float m=smoothstep(rad+.075,rad-.075,r);
  vec3 c=mix(old*(1.-.38*pinch),nxt,m);
  // 先收束出冷白手电奇点核心，再展开炽金光子环
  float core=exp(-r*r*38.)*pinch*1.15;
  c+=vec3(.82,.92,1.)*core;
  c+=vec3(1.,.82,.48)*exp(-abs(r-rad)*28.)*s*1.25;
  return c;
}

vec3 trPrismField(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  vec2 q=uv*vec2(asp,1.);
  float n=fbm3(q*2.6+vec2(T*.06,0.))*.55 + (uv.x*.35+uv.y*.25);
  float th=mix(-.25,1.25,e);
  float m=smoothstep(th+.14,th-.14,n);
  vec2 ua=.5+(uv-.5)*(1.-.06*e);
  vec2 ub=.5+(uv-.5)*(1.+.06*(1.-e));
  vec3 c=mix(SA(ua),SB(ub),m);
  c+=vec3(.98,.92,.84)*smoothstep(.05,0.,abs(n-th))*s*.38;
  return c;
}

vec3 trans(vec2 uv){
  if(K<.5) return trPrismField(uv,P);
  if(K<1.5) return trHedron(uv,P,false);
  if(K<2.5) return trHiss(uv,P);
  if(K<4.5) return trGoldResonance(uv,P);
  if(K<6.5) return trAstral(uv,P);
  if(K<7.5) return trTide(uv,P);
  if(K<8.5) return trSingularity(uv,P);
  return trHedron(uv,P,true);
}

void main(){
  vec2 uv=gl_FragCoord.xy/R;
  vec3 c= P<=0. ? SB(uv) : trans(uv);
  vec2 v=(uv-.5)*vec2(1.,.86);
  c*=1.-.18*pow(length(v)*1.25,2.2);
  c+=(h1(uv*R+fract(T*7.)*91.)-.5)*.020;
  gl_FragColor=vec4(c,1.);
}`;

/* ── WebGL ─────────────────────── */
const cv = $('#stage'), plate = $('.plate');
const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const IMGS = ['film/snow.webp', 'film/wind.webp', 'film/gold.webp'];
const aspects = [16 / 9, 1600 / 680, 16 / 9];
let ok = !!gl, progs = [], trans = null, fbos = [null, null], imgTex = [], imgEls = [];

function compile(src) {
  const sh = (type, s) => {
    const o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    return o;
  };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, src));
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; 'R T S P K M Q L C H U I V G AS tv ta tb'.split(' ').forEach(n => u[n] = gl.getUniformLocation(p, n));
  return { p, u };
}
function mkTex() {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([20, 20, 24]));
  ['TEXTURE_WRAP_S', 'TEXTURE_WRAP_T'].forEach(k => gl.texParameteri(gl.TEXTURE_2D, gl[k], gl.CLAMP_TO_EDGE));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return t;
}
function mkFbo(w, h) {
  const t = mkTex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { f, t, w, h };
}
function uploadImage(i) {
  const im = imgEls[i];
  if (!ok || !im || !im.complete || !im.naturalWidth || !imgTex[i]) return;
  gl.bindTexture(gl.TEXTURE_2D, imgTex[i]);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
  aspects[i] = im.naturalWidth / im.naturalHeight;
}
function initGL() {
  if (!gl) return false;
  try {
    progs = []; fbos = [null, null]; imgTex = [];
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    trans = compile(TRANS);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    IMGS.forEach((_, i) => { imgTex.push(mkTex()); uploadImage(i); });
    ok = true;
    body.classList.remove('nogl');
    return true;
  } catch (e) { console.error(e); ok = false; body.classList.add('nogl'); return false; }
}
if (ok) initGL();
else body.classList.add('nogl');

cv.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  ok = false; progs = []; fbos = [null, null]; imgTex = []; trans = null;
});
cv.addEventListener('webglcontextrestored', () => {
  if (initGL()) { resize(); requestRender(); }
});

function prog(i) {
  if (!ok) return null;
  if (!progs[i]) { try { progs[i] = compile(COMMON + SCENES[i]); } catch (e) { console.error(e); progs[i] = null; } }
  return progs[i];
}
function prewarm(i) {
  if (!ok || i < 0 || i >= NS || progs[i]) return;
  const run = () => { if (ok && !progs[i]) prog(i); };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 1200 });
  else setTimeout(run, 350);
}
IMGS.forEach((src, i) => {
  const im = new Image(); im.decoding = 'async';
  imgEls[i] = im;
  im.onload = () => { uploadImage(i); requestRender(); };
  im.src = src + '?v=11';
});

/* ── 尺寸与动态 Retina 超清渲染（DRS） ─── */
let heavyScale = coarse ? .58 : .86;
const heavy = i => i === HOLE || i === DUNE || i === HOUSE;
const capEl = $('.cap'), noteEl = $('#note'), hintEl = $('.hint');
const manuscriptEl = $('#manuscript'), msCountEl = $('#msCount'), dilationEl = $('#dilation');
let lastInteractAt = 0;

const FALLBACK_BG = [
  'url(film/snow.webp?v=11)',
  'url(film/wind.webp?v=11)',
  'url(film/gold.webp?v=11)',
  'radial-gradient(circle at 50% 48%, #520a0d 0%, #140507 58%, #060608 100%)',
  'radial-gradient(circle at 38% 36%, #1f334a 0%, #09111c 56%, #03060a 100%)',
  'radial-gradient(circle at 50% 50%, #f5b96b 0%, #5c260a 22%, #070508 55%, #020204 100%)',
  'radial-gradient(circle at 50% 34%, #b53838 0%, #3a1019 30%, #0d0814 70%, #050408 100%)',
  'linear-gradient(180deg, #273238 0%, #4e5d64 46%, #1a2324 72%, #0c1213 100%)',
  'radial-gradient(circle at 72% 34%, #006680 0%, #2a0d2e 42%, #080914 82%, #04050a 100%)',
  'linear-gradient(180deg, #161428 0%, #5e241c 45%, #a8481d 68%, #24100a 100%)'
];
function applyFallback(n) {
  if (ok || n < 0 || n >= NS) return;
  plate.style.backgroundImage = FALLBACK_BG[n];
}

function plateSize() { const r = plate.getBoundingClientRect(); return [Math.max(2, r.width), Math.max(2, r.height)]; }
function sceneSize(i, inTransition, highRes) {
  const [w, h] = plateSize(), dpr = Math.min(devicePixelRatio || 1, 2);
  let budget;
  if (heavy(i)) {
    budget = (highRes ? 2.15e6 : 1.02e6) * heavyScale;
  } else {
    budget = highRes ? 3.5e6 : 2.1e6;
  }
  if (inTransition) budget *= heavy(i) ? .55 : .78;
  const sc = Math.min(dpr, Math.sqrt(budget / (w * h)));
  return [Math.max(2, Math.round(w * sc)), Math.max(2, Math.round(h * sc))];
}
function resize() {
  const [w, h] = plateSize(), dpr = Math.min(devicePixelRatio || 1, 2);
  const sc = Math.min(dpr, Math.sqrt(3.6e6 / (w * h)));
  cv.width = Math.max(2, Math.round(w * sc));
  cv.height = Math.max(2, Math.round(h * sc));
  requestRender();
}
function fboFor(slot, i, inTransition, highRes) {
  const [w, h] = sceneSize(i, inTransition, highRes), F = fbos[slot];
  if (!F || F.w !== w || F.h !== h) {
    if (F) { gl.deleteFramebuffer(F.f); gl.deleteTexture(F.t); }
    fbos[slot] = mkFbo(w, h);
  }
  return fbos[slot];
}

/* ── 纯净观影模式（H 键） ─── */
const zenBtn = $('#zenBtn');
let zen = false;
function setZen(next) {
  zen = Boolean(next);
  body.classList.toggle('zen', zen);
  if (zenBtn) {
    zenBtn.setAttribute('aria-pressed', String(zen));
    zenBtn.textContent = zen ? '显' : '隐';
  }
}
if (zenBtn) zenBtn.addEventListener('click', () => setZen(!zen));

/* ── 状态与各幕专属第四面墙互动状态 ─────────────────────── */
let cur = INTRO, sA = 0, sB = 0, pr = 0, tStart = 0, dur = 1450, kind = 0, busy = false, lockUntil = 0;
let pendingGo = null;
let lampOn = true, lampL = 1, cord = 0, cordTarget = 0, lastLampToggle = 0;
let houseAlert = 0, alertTarget = 0, impulse = 0, impulseTarget = 0;
let simTime = 0; // 单调递增相位，避免 T * U 引起的粒子瞬移与鬼畜闪烁
let rafId = 0, dirty = false;

const mouse = { x: 0, y: 0, tx: 0, ty: 0, u: 0.5, v: 0.5 };
const strokeVel = { x: 0, y: 0 };
const gracePos = { u: 0.68, v: 0.26, tu: 0.68, tv: 0.26, planted: 0, plantedTarget: 0 };
let holdingHouse = false, purify = 0;
let lakeAwaken = 0, lakeAwakenNotified = false;
const holeOrbit = { yaw: 0, pit: 0, tYaw: 0, tPit: 0 };
let bloodClear = 0, bloodClearTarget = 0;
let scanWave = 0, scanActive = false;
const scanPos = { u: 0.5, v: 0.35 };
let duneDusk = 0, duneDuskTarget = 0, duneDir = 1;
let lastVisitedScene = -1;

const MANUSCRIPTS = [
  { u: 0.22, v: 0.56, text: '“你没发出去的那句话，湖水替你记住了。”' },
  { u: 0.48, v: 0.46, text: '“In the Dark Place, light is a blade.”' },
  { u: 0.36, v: 0.25, text: '“It’s not a loop. It’s a spiral.”' }
];
let activeManuscript = -1;

const visited = new Set();
const bornAt = performance.now();
const dossier = {
  slashedSnow: false,
  steeredWind: false,
  plantedGrace: false,
  purifiedHouse: false,
  toggledLamp: false,
  manuscripts: new Set(),
  orbitedHole: false,
  earthHours: 0,
  clearedBlood: false,
  scannedStrand: false,
  pulsedCyber: false,
  setSuns: false
};

function renderScene(slot, i, now, inTransition) {
  const P = prog(i); if (!P) return;
  const highRes = !inTransition && !ptrDown && (now - lastInteractAt > 260);
  const F = fboFor(slot, i, inTransition, highRes);
  gl.bindFramebuffer(gl.FRAMEBUFFER, F.f); gl.viewport(0, 0, F.w, F.h);
  gl.useProgram(P.p);
  gl.uniform2f(P.u.R, F.w, F.h);
  gl.uniform1f(P.u.T, reduce ? 0 : now / 1000);
  gl.uniform1f(P.u.S, reduce ? 0 : simTime);
  gl.uniform2f(P.u.M, mouse.x, mouse.y);
  gl.uniform1f(P.u.Q, (!inTransition && heavyScale > .52) ? 1 : 0);
  gl.uniform1f(P.u.L, lampL);
  gl.uniform1f(P.u.C, cord);
  gl.uniform1f(P.u.H, houseAlert);
  gl.uniform1f(P.u.U, impulse);

  let ix = mouse.u, iy = mouse.v, gVal = 0;
  if (i === 2) { ix = gracePos.u; iy = gracePos.v; gVal = gracePos.planted; }
  else if (i === HOUSE) { gVal = purify; }
  else if (i === LAMP) { ix = mouse.u; iy = mouse.v; gVal = lakeAwaken; }
  else if (i === HOLE) { ix = holeOrbit.yaw; iy = holeOrbit.pit; }
  else if (i === BLOOD) { gVal = bloodClear; }
  else if (i === STRAND) { ix = scanPos.u; iy = scanPos.v; gVal = scanWave; }
  else if (i === DUNE) { gVal = duneDusk; }

  gl.uniform2f(P.u.I, ix, iy);
  gl.uniform2f(P.u.V, strokeVel.x, strokeVel.y);
  gl.uniform1f(P.u.G, gVal);

  if (i < IMGS.length) {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, imgTex[i]);
    gl.uniform1i(P.u.tv, 0); gl.uniform1f(P.u.AS, aspects[i]);
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

function shouldAnimate() {
  if (!ok || document.hidden) return false;
  if (cur === INTRO || (cur === WORKS && !busy)) return false;
  if (reduce && !busy && !dirty) return false;
  return true;
}
function ensureLoop() {
  if (!rafId && shouldAnimate()) rafId = requestAnimationFrame(frame);
}
function requestRender() {
  dirty = true;
  ensureLoop();
}

const capT = $('.cap-t'), capN = $('.cap-n'), countB = $('.count b');
const railBtns = $$('.rail button');

function setChrome(n) {
  body.classList.toggle('intro', n === INTRO);
  body.classList.toggle('cinema', n >= 0 && n < NS);
  if (n === INTRO || n === WORKS) setZen(false);
  for (let i = 0; i <= WORKS; i++) body.classList.toggle('s' + i, i === n);
  railBtns.forEach(b => b.setAttribute('aria-current', +b.dataset.go === n ? 'true' : 'false'));
  if (n >= 0 && n < NS) {
    visited.add(n);
    lastVisitedScene = n;
    hintEl.textContent = (n === 0 ? '向下滚动 · ' : '') + CAPS[n][3];
    applyFallback(n);
  }
  if (n !== LAMP) { activeManuscript = -1; manuscriptEl.classList.remove('on'); }
}
function caption(n, delay) {
  capEl.classList.add('off');
  if (n < 0 || n >= NS) return;
  setTimeout(() => {
    if (cur !== n) return;
    capT.textContent = CAPS[n][2];
    capN.textContent = CAPS[n][0] + ' · ' + CAPS[n][1];
    countB.textContent = String(n + 1).padStart(2, '0');
    capEl.classList.remove('off');
  }, delay);
}
let noteTimer = 0, lastNoteMsg = '', lastNoteAt = 0;
function note(msg, ms = 3200) {
  const now = performance.now();
  // 连点时如果同一句提示正在展示或刚展示过，仅顺延计时，不再反复闪烁刷屏
  if (msg === lastNoteMsg && now - lastNoteAt < 3400 && noteEl.classList.contains('on')) {
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => noteEl.classList.remove('on'), ms);
    return;
  }
  lastNoteMsg = msg; lastNoteAt = now;
  clearTimeout(noteTimer);
  noteEl.textContent = msg; noteEl.classList.add('on');
  noteTimer = setTimeout(() => noteEl.classList.remove('on'), ms);
}

function go(n) {
  n = Math.max(INTRO, Math.min(WORKS, n));
  if (n === cur) { pendingGo = null; return; }
  if (busy) { pendingGo = n; return; }
  pendingGo = null;
  holdingHouse = false;
  impulseTarget = 0; alertTarget = 0; cordTarget = 0; lastNoteMsg = '';
  const prev = cur; cur = n;
  clearTimeout(noteTimer); noteEl.classList.remove('on');
  if (prev === INTRO) clearTimeout(enterTimer);
  setChrome(n);
  if (n === INTRO) { caption(-1); resetChat(); lockUntil = performance.now() + 900; return; }
  if (n === WORKS) { tickObserver(); loadFilmstrip(); $('#works').focus({ preventScroll: true }); caption(-1); lockUntil = performance.now() + 950; return; }
  const target = n;
  if (prev === INTRO) {
    sA = sB = target; prog(target); resize();
    busy = !reduce; body.classList.toggle('busy', busy);
    kind = 9;
    tStart = performance.now(); pr = busy ? .0001 : 0; dur = reduce ? 10 : 1400;
    caption(n, reduce ? 0 : 840);
    lockUntil = performance.now() + (reduce ? 200 : 1350);
    requestRender();
    prewarm(target + 1);
    return;
  }
  if (prev === WORKS && target === sB) {
    caption(n, 380);
    lockUntil = performance.now() + 900;
    requestRender();
    prewarm(target + 1);
    prewarm(target - 1);
    return;
  }
  busy = true; body.classList.add('busy');
  sA = sB; sB = target;
  kind = Math.abs(sA - sB) > 1 ? 0 : KIND[Math.min(sA, sB)];
  tStart = performance.now(); pr = .0001; prog(sB);
  dur = reduce ? 10 : 1400;
  caption(n, dur * .55);
  lockUntil = performance.now() + dur + 120;
  requestRender();
  prewarm(target + 1);
  prewarm(target - 1);
}

let lastFrameTs = 0;
function updateDarkPlaceManuscript() {
  if (msCountEl) {
    const n = dossier.manuscripts.size;
    msCountEl.textContent = n >= 3 ? '暗界残页 3 / 3 · 湖心已亮' : '暗界残页 ' + n + ' / 3';
    msCountEl.classList.toggle('done', n >= 3);
  }
  if (cur !== LAMP || lampL > 0.35) {
    if (activeManuscript !== -1) { activeManuscript = -1; manuscriptEl.classList.remove('on'); }
    return;
  }
  let found = -1;
  for (let i = 0; i < MANUSCRIPTS.length; i++) {
    const m = MANUSCRIPTS[i];
    const dist = Math.hypot(mouse.u - m.u, mouse.v - m.v);
    if (dist < 0.14) { found = i; break; }
  }
  if (found !== activeManuscript) {
    activeManuscript = found;
    if (found >= 0) {
      const m = MANUSCRIPTS[found];
      manuscriptEl.textContent = m.text;
      manuscriptEl.style.left = (m.u * 100) + '%';
      manuscriptEl.style.top = ((1 - m.v) * 100) + '%';
      manuscriptEl.classList.add('on');
      dossier.manuscripts.add(found);
      if (dossier.manuscripts.size >= 3 && !lakeAwakenNotified) {
        lakeAwakenNotified = true;
        note('（三页手稿已集齐——远岸湖心小屋的光柱在暗界中亮了起来。）', 4200);
      }
    } else {
      manuscriptEl.classList.remove('on');
    }
  }
}

function frame(now) {
  rafId = 0;
  const dtSec = lastFrameTs ? Math.min(0.1, (now - lastFrameTs) / 1000) : 0.016;
  lastFrameTs = now;

  if (busy) {
    pr = Math.min(1, (now - tStart) / dur);
    if (pr >= 1) {
      busy = false; body.classList.remove('busy'); sA = sB; pr = 0;
      if (pendingGo !== null && pendingGo !== cur) {
        const next = pendingGo; pendingGo = null; go(next);
      }
    }
  }

  // 单调平滑推进模拟相位：划动/点击经由软阻尼包络顺向蓄势，连续点击绝不瞬移、抽搐或频闪
  const velMag = Math.min(1.4, Math.hypot(strokeVel.x, strokeVel.y));
  simTime += dtSec * (1 + impulse * 1.15 + velMag * 0.8);

  mouse.x += (mouse.tx - mouse.x) * (reduce ? 1 : .055);
  mouse.y += (mouse.ty - mouse.y) * (reduce ? 1 : .055);
  strokeVel.x *= .92; strokeVel.y *= .92;
  lampL += ((lampOn ? 1 : 0) - lampL) * (reduce ? 1 : .09);
  cordTarget = reduce ? 0 : cordTarget * .84;
  cord += (cordTarget - cord) * (reduce ? 1 : .20);
  alertTarget = reduce ? 0 : alertTarget * .93;
  houseAlert += (alertTarget - houseAlert) * (reduce ? 1 : .11);
  impulseTarget = reduce ? 0 : impulseTarget * .91;
  impulse += (impulseTarget - impulse) * (reduce ? 1 : .14);
  gracePos.u += (gracePos.tu - gracePos.u) * (reduce ? 1 : .13);
  gracePos.v += (gracePos.tv - gracePos.v) * (reduce ? 1 : .13);
  gracePos.planted += (gracePos.plantedTarget - gracePos.planted) * (reduce ? 1 : .10);

  if (cur === HOUSE && holdingHouse) {
    purify = Math.min(1, purify + dtSec * 0.65);
    if (purify > 0.85 && !dossier.purifiedHouse) {
      dossier.purifiedHouse = true;
      note('（海伦德共振展开——太古屋里的希斯侵蚀被暂时净化。）', 3400);
    }
  } else {
    purify = Math.max(0, purify - dtSec * 0.42);
  }

  holeOrbit.yaw += (holeOrbit.tYaw - holeOrbit.yaw) * .09;
  holeOrbit.pit += (holeOrbit.tPit - holeOrbit.pit) * .09;
  if (cur === HOLE && !busy) {
    dossier.earthHours += dtSec * 17.0;
    const totalMins = Math.floor(dossier.earthHours * 60);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    dilationEl.textContent = '视界引力时间膨胀 · 地球已过去 ' + hrs + ' 小时 ' + String(mins).padStart(2, '0') + ' 分';
  }

  duneDusk += (duneDuskTarget - duneDusk) * .065;
  bloodClear += (bloodClearTarget - bloodClear) * .075;
  bloodClearTarget *= .994;
  if (scanActive) {
    scanWave += dtSec * 1.05;
    if (scanWave >= 1.68) { scanActive = false; scanWave = 0; }
  }
  const awakenTarget = dossier.manuscripts.size >= 3 ? 1 : 0;
  lakeAwaken += (awakenTarget - lakeAwaken) * (reduce ? 1 : .045);
  updateDarkPlaceManuscript();

  body.classList.toggle('lamp-off', !lampOn && cur === LAMP);
  if (ok && cur !== INTRO && (cur !== WORKS || busy)) {
    if (busy && kind < 8.5) renderScene(0, sA, now, true);
    renderScene(1, sB, now, busy);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
    gl.useProgram(trans.p); const u = trans.u;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, (busy && kind < 8.5) ? fbos[0].t : fbos[1].t); gl.uniform1i(u.ta, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fbos[1].t); gl.uniform1i(u.tb, 1);
    gl.uniform2f(u.R, cv.width, cv.height); gl.uniform1f(u.T, reduce ? 0 : now / 1000);
    gl.uniform1f(u.P, busy ? Math.max(.0001, Math.min(.9999, pr)) : 0); gl.uniform1f(u.K, kind);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    perf(now);
    dirty = false;
  }
  if (shouldAnimate()) rafId = requestAnimationFrame(frame);
}
let pf = [], lastNow = 0;
function perf(now) {
  const dt = now - lastNow; lastNow = now;
  if (!(heavy(sA) || heavy(sB)) || dt > 200) { pf = []; return; }
  pf.push(dt); if (pf.length < 28) return;
  const avg = pf.reduce((a, b) => a + b) / pf.length; pf = [];
  if (avg > 21 && heavyScale > .32) heavyScale *= .84;
}

/* ── 开场：聊天框（一键发送 + 二周目重返白屋子记忆回响） ── */
const chat = $('#chatBox'), txt = $('.txt', chat);
const MSG = '我喜欢你';
const ECHOES = [
  '风雪还没停', '那阵风吹过草海', '黄金树还在亮着', '太古屋里有回声',
  '巨釜湖的灯灭了', '视界外的光', '苍白血月升起来了', '倒悬虹落在云里',
  '夜之城的雨还在下', '双日落进沙海了'
];
const ASK = '你刚刚欲言又止想说什么？', SENT = '哈哈没事';
let typed = 0, typer = 0, sending = false, enterTimer = 0;

function typeOn() {
  clearTimeout(typer); typed = 0; txt.textContent = ''; chat.classList.remove('ready');
  const activeMsg = (visited.size > 0 && lastVisitedScene >= 0 && ECHOES[lastVisitedScene])
    ? ECHOES[lastVisitedScene] : MSG;
  const step = () => {
    txt.textContent = activeMsg.slice(0, ++typed);
    if (typed < activeMsg.length) typer = setTimeout(step, 220 + Math.random() * 200);
    else { chat.classList.add('ready'); prewarm(0); }
  };
  typer = setTimeout(step, reduce ? 0 : 880);
}
function resetChat() {
  sending = false; clearTimeout(enterTimer);
  $$('.bubble').forEach(b => b.remove()); chat.classList.remove('sent');
  const q = document.createElement('div'); q.className = 'bubble in';
  const s = document.createElement('span'); s.textContent = ASK; q.appendChild(s);
  chat.appendChild(q); typeOn();
}
function send() {
  if (sending || cur !== INTRO) return;
  sending = true;
  clearTimeout(typer); txt.textContent = '';
  const b = document.createElement('div'); b.className = 'bubble';
  b.innerHTML = '<span></span><small>已读</small>';
  b.firstChild.textContent = SENT;
  chat.appendChild(b); chat.classList.add('sent');
  prewarm(0);
  enterTimer = setTimeout(() => { if (cur === INTRO) go(0); }, reduce ? 0 : 1300);
}
chat.addEventListener('click', send);
chat.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); send(); } });

/* ── 7 幕专属第四面墙指针/拖拽/长按互动 ─────────────────────── */
let ptrDown = false, ptrMoved = false, ptrStartX = 0, ptrStartY = 0, lastPtrX = 0, lastPtrY = 0, holdTimer = 0;

addEventListener('pointermove', e => {
  mouse.tx = (e.clientX / innerWidth - .5) * 2;
  mouse.ty = -(e.clientY / innerHeight - .5) * 2;
  mouse.u = e.clientX / Math.max(1, innerWidth);
  mouse.v = 1 - e.clientY / Math.max(1, innerHeight);

  const dx = (e.clientX - lastPtrX) / Math.max(1, innerWidth);
  const dy = -(e.clientY - lastPtrY) / Math.max(1, innerHeight);
  lastPtrX = e.clientX; lastPtrY = e.clientY;

  if (cur === 1 && !busy) {
    strokeVel.x = Math.max(-1.4, Math.min(1.4, strokeVel.x + dx * 4.2));
    strokeVel.y = Math.max(-1.0, Math.min(1.0, strokeVel.y + dy * 3.2));
    if (Math.hypot(dx, dy) > 0.012) dossier.steeredWind = true;
  }

  if (!ptrDown || busy) return;
  if (Math.hypot(e.clientX - ptrStartX, e.clientY - ptrStartY) > 10) ptrMoved = true;

  if (cur === 0 && ptrMoved) {
    lastInteractAt = performance.now();
    strokeVel.x = Math.max(-1.4, Math.min(1.4, strokeVel.x + dx * 5.2));
    strokeVel.y = Math.max(-1.4, Math.min(1.4, strokeVel.y + dy * 5.2));
    impulseTarget = Math.min(1, Math.max(impulseTarget, 0.72));
    dossier.slashedSnow = true;
    requestRender();
  } else if (cur === HOLE) {
    lastInteractAt = performance.now();
    holeOrbit.tYaw += dx * 3.4;
    holeOrbit.tPit = Math.max(-0.48, Math.min(0.56, holeOrbit.tPit - dy * 2.2));
    dossier.orbitedHole = true;
    requestRender();
  } else if (cur === BLOOD && ptrMoved) {
    lastInteractAt = performance.now();
    bloodClearTarget = Math.min(1, bloodClearTarget + Math.hypot(dx, dy) * 2.4);
    dossier.clearedBlood = true;
    requestRender();
  } else if (cur === CYBER && ptrMoved) {
    lastInteractAt = performance.now();
    impulseTarget = Math.min(0.65, impulseTarget + Math.hypot(dx, dy) * 1.4);
    requestRender();
  } else if (cur === DUNE && ptrMoved) {
    lastInteractAt = performance.now();
    duneDuskTarget = Math.max(0, Math.min(1, duneDuskTarget - dy * 2.2));
    duneDir = dy >= 0 ? -1 : 1;
    if (duneDuskTarget > 0.72) dossier.setSuns = true;
    requestRender();
  }
});

plate.addEventListener('pointerdown', e => {
  if (e.button !== 0 || cur < 0 || cur >= NS || busy) return;
  ptrDown = true; ptrMoved = false;
  ptrStartX = lastPtrX = e.clientX; ptrStartY = lastPtrY = e.clientY;
  plate.classList.add('dragging');
  if (cur === HOUSE) {
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => {
      if (ptrDown && cur === HOUSE) {
        holdingHouse = true;
        note('（正在以海伦德共振推开希斯……继续按住）', 2400);
        requestRender();
      }
    }, 280);
  }
});

function endPointer(e) {
  if (!ptrDown) return;
  const wasMoved = ptrMoved, wasHolding = holdingHouse;
  ptrDown = false; holdingHouse = false;
  clearTimeout(holdTimer);
  plate.classList.remove('dragging');
  if (wasMoved || wasHolding || cur < 0 || cur >= NS || busy) return;

  const r = plate.getBoundingClientRect();
  const asp = r.width / r.height;
  const nx = ((e.clientX - r.left) / r.width - .5) * asp;
  const ny = -((e.clientY - r.top) / r.height - .5);
  const u = (e.clientX - r.left) / r.width;
  const v = 1 - (e.clientY - r.top) / r.height;
  interact(nx, ny, u, v);
}
addEventListener('pointerup', endPointer);
addEventListener('pointercancel', endPointer);

function interact(nx, ny, u = 0.5, v = 0.5) {
  if (cur === LAMP) {
    const asp = innerWidth / Math.max(1, innerHeight);
    const cordX = Math.min(.54, asp * .33) + .048;
    const nearCord = Math.abs(nx - cordX) < .20 && ny > -.14 && ny < .48;
    if (nearCord || ny === null) {
      const now = performance.now();
      if (now - lastLampToggle < 360) {
        cordTarget = Math.min(1, cordTarget + 0.35);
        requestRender();
        return;
      }
      lastLampToggle = now;
      lampOn = !lampOn; cordTarget = 1;
      dossier.toggledLamp = true;
      note(lampOn
        ? '（你把灯拉亮了。暖光落下，巨釜湖退回迷雾之后。）'
        : '（你拉灭了台灯。移动手电筒照亮湖面，点击可聚光。）');
      requestRender();
    } else if (!lampOn) {
      // 暗界中点击任意湖面柔和聚光（Alan Wake 聚光手感，绝不弹出啰嗦提示）
      impulseTarget = Math.min(1, impulseTarget + 0.42);
      requestRender();
    } else {
      cordTarget = Math.min(0.45, cordTarget + 0.25);
      note('（黄铜拉绳在右侧灯罩下方。试着拉动它。）', 2600);
      requestRender();
    }
    return;
  }
  if (cur === HOUSE) {
    alertTarget = Math.min(1, alertTarget + 0.44);
    note('（共振波穿过太古屋。长按画面可唤出海伦德共振净化它。）');
    requestRender();
    return;
  }
  if (cur === 0) {
    impulseTarget = Math.min(1, impulseTarget + 0.38);
    dossier.slashedSnow = true;
    note('（风雪渐紧，寒雾掠过刀锋。）', 2200);
    requestRender();
    return;
  }
  if (cur === 1) {
    impulseTarget = Math.min(1, impulseTarget + 0.38);
    dossier.steeredWind = true;
    note('（指引之风穿草而过，金叶翻飞。）', 2200);
    requestRender();
    return;
  }
  if (cur === 2) {
    if (gracePos.plantedTarget < 0.5) {
      gracePos.u = u; gracePos.v = v;
    }
    gracePos.tu = u; gracePos.tv = v; gracePos.plantedTarget = 1;
    impulseTarget = Math.min(1, impulseTarget + 0.32);
    dossier.plantedGrace = true;
    note('（一缕赐福微光随指尖缓缓流转。）', 2400);
    requestRender();
    return;
  }
  if (cur === HOLE) {
    lastInteractAt = performance.now();
    impulseTarget = Math.min(1, impulseTarget + 0.30);
    holeOrbit.tYaw += 0.22;
    dossier.orbitedHole = true;
    note('（轨道缓缓偏转。按住拖拽可 360° 环绕黑洞。）', 2600);
    requestRender();
    return;
  }
  if (cur === BLOOD) {
    lastInteractAt = performance.now();
    impulseTarget = Math.min(1, impulseTarget + 0.38);
    bloodClearTarget = Math.min(1, bloodClearTarget + 0.22);
    dossier.clearedBlood = true;
    note('（月晕微震，灰烬随风升起。拖拽可拨开月前浓雾。）', 2400);
    requestRender();
    return;
  }
  if (cur === STRAND) {
    lastInteractAt = performance.now();
    scanPos.u = u; scanPos.v = v; scanWave = 0.01; scanActive = true;
    impulseTarget = Math.min(1, impulseTarget + 0.34);
    dossier.scannedStrand = true;
    note('（Odradek 地形扫描波自指尖展开，照出雨幕下的冰岛山脊。）', 2600);
    requestRender();
    return;
  }
  if (cur === CYBER) {
    lastInteractAt = performance.now();
    impulseTarget = Math.min(1, impulseTarget + 0.42);
    dossier.pulsedCyber = true;
    note('（Relic 生物芯片泛起一瞬微弱故障波纹。夜之城的雨还在下。）', 2600);
    requestRender();
    return;
  }
  if (cur === DUNE) {
    lastInteractAt = performance.now();
    let next = duneDuskTarget + duneDir * 0.24;
    if (next >= 1) { next = 1; duneDir = -1; }
    else if (next <= 0) { next = 0; duneDir = 1; }
    duneDuskTarget = next;
    impulseTarget = Math.min(1, impulseTarget + 0.28);
    if (duneDuskTarget > 0.72) dossier.setSuns = true;
    note(duneDuskTarget > 0.78
      ? '（双日沉入沙海，塔图因星夜与农庄灯光亮起。继续点或拖拽可缓缓回到黄昏。）'
      : '（双日缓缓西沉。也可上下拖拽连续控制日落。）', 2600);
    requestRender();
  }
}

plate.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    if (cur === HOUSE) { holdingHouse = true; requestRender(); }
    else interact(0, null, 0.5, 0.5);
  }
});
plate.addEventListener('keyup', e => {
  if (e.key === ' ' && cur === HOUSE) holdingHouse = false;
});

/* ── 滚轮 / 触摸 / 快捷键输入 ─────────────────────── */
const works = $('#works');
let acc = 0, accT = 0;
function step(d) {
  if (cur === INTRO) { if (d > 0) send(); return; }
  go(cur + d);
}
addEventListener('wheel', e => {
  if (cur === WORKS && works.contains(e.target)) return;
  e.preventDefault();
  const now = performance.now();
  if (now < lockUntil) { acc = 0; return; }
  if (now - accT > 200) acc = 0; accT = now;
  acc += e.deltaY;
  if (Math.abs(acc) > 48) { step(Math.sign(acc)); acc = 0; }
}, { passive: false });
works.addEventListener('wheel', e => {
  if (cur !== WORKS) return;
  if (e.deltaY < -20 && works.scrollTop <= 0 && performance.now() > lockUntil) { e.preventDefault(); go(WORKS - 1); }
}, { passive: false });

let ty = null, worksAtTop = false;
addEventListener('touchstart', e => {
  // 场景内需要单指拖拽互动时，禁止把单指滑动画幕误判成翻页切幕
  if (cur === HOLE || cur === DUNE || cur === BLOOD || cur === CYBER || (cur === LAMP && !lampOn)) return;
  ty = e.touches[0].clientY;
  worksAtTop = cur === WORKS && works.scrollTop <= 0;
}, { passive: true });
addEventListener('touchend', e => {
  if (ty === null) return; const dy = ty - e.changedTouches[0].clientY; ty = null;
  if (Math.abs(dy) < 55 || performance.now() < lockUntil) return;
  if (cur === WORKS) { if (dy < 0 && worksAtTop && works.scrollTop <= 0) go(WORKS - 1); return; }
  step(Math.sign(dy));
}, { passive: true });

addEventListener('keydown', e => {
  if (cur === INTRO) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); send(); }
    return;
  }
  if (e.key === 'h' || e.key === 'H') { if (cur >= 0 && cur < NS) { e.preventDefault(); setZen(!zen); } return; }
  if (e.key === 'Escape' && zen) { e.preventDefault(); setZen(false); return; }
  if (e.target === plate) return;
  if (cur === WORKS && e.key !== 'Escape' && !(e.key === 'ArrowUp' && works.scrollTop <= 0)) return;
  const k = e.key;
  if (['ArrowDown', 'PageDown', ' '].includes(k)) { e.preventDefault(); step(1); }
  else if (['ArrowUp', 'PageUp'].includes(k)) { e.preventDefault(); step(-1); }
  else if (k === 'Home' || k === 'Escape') go(INTRO);
  else if (k === 'w' || k === 'W' || k === 'End') go(WORKS);
  else if (k >= '1' && k <= '9') go(+k - 1);
  else if (k === '0') go(9);
});
$$('[data-go]').forEach(b => b.addEventListener('click', () => {
  lockUntil = 0;
  const n = +b.dataset.go;
  if (cur === INTRO && n === 0) return send();
  go(n);
}));
$('.skip').addEventListener('click', e => { e.preventDefault(); go(WORKS); });

/* ── 观察者异象档案 + 记忆锚点样片胶片预览带 ─────────────────────── */
const observerEl = $('#observer');
function tickObserver() {
  const secs = Math.floor((performance.now() - bornAt) / 1000);
  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');

  const badges = [
    ['催动风雪', dossier.slashedSnow],
    ['引动长风', dossier.steeredWind],
    ['升起赐福', dossier.plantedGrace],
    ['3D 海伦德净化', dossier.purifiedHouse],
    ['拉灭台灯', dossier.toggledLamp],
    ['暗界手稿 ' + dossier.manuscripts.size + '/3', dossier.manuscripts.size > 0],
    ['环绕黑洞', dossier.orbitedHole],
    ['拨开血月雾', dossier.clearedBlood],
    ['Odradek 扫描', dossier.scannedStrand],
    ['Relic 脉冲', dossier.pulsedCyber],
    ['送落双日', dossier.setSuns]
  ];

  observerEl.replaceChildren();
  const title = document.createElement('p');
  title.className = 'obs-title';
  title.textContent = '观察者异象档案 · VISITOR DOSSIER';

  const line = document.createElement('p');
  const bTime = document.createElement('b'); bTime.textContent = mm + ':' + ss;
  line.append('在白屋子停留 ', bTime, ' · 浏览 ' + visited.size + ' / ' + NS + ' 幕');
  if (dossier.earthHours >= 1) {
    const bEarth = document.createElement('b');
    bEarth.textContent = dossier.earthHours.toFixed(1) + ' 小时';
    line.append(' · 黑洞旁地球已流逝 ', bEarth);
  }
  observerEl.append(title, line);

  const tags = document.createElement('div');
  tags.className = 'obs-tags';
  for (const [label, lit] of badges) {
    const sp = document.createElement('span');
    sp.textContent = label;
    if (lit) sp.className = 'lit';
    tags.append(sp);
  }
  observerEl.append(tags);
}
setInterval(() => { if (cur === WORKS && !document.hidden) tickObserver(); }, 1000);
tickObserver();

let stripLoaded = false;
async function loadFilmstrip() {
  if (stripLoaded) return;
  stripLoaded = true;
  const host = $('#filmstrip');
  if (!host) return;
  try {
    const res = await fetch('memory-anchor/assets/catalog.json');
    if (!res.ok) return;
    const { clips } = await res.json();
    const picks = clips.slice(0, 14);
    for (const clip of picks) {
      const a = document.createElement('a');
      a.href = './memory-anchor/#search';
      const img = document.createElement('img');
      img.alt = clip.title;
      img.loading = 'lazy';
      img.decoding = 'async';
      if (clip.cover) {
        img.referrerPolicy = 'no-referrer';
        img.src = clip.cover;
      } else if (clip.frames?.length) {
        img.src = 'memory-anchor/' + clip.frames[Math.floor(clip.frames.length * 0.35)].path;
      }
      const sm = document.createElement('small');
      sm.textContent = clip.field + ' · ' + clip.title;
      a.append(img, sm);
      host.append(a);
    }
  } catch {}
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    lastNow = performance.now();
    lastFrameTs = 0;
    if (cur === WORKS) tickObserver();
    ensureLoop();
  }
});
addEventListener('resize', resize);
setChrome(INTRO); resize(); resetChat(); caption(-1);
ensureLoop();
})();
