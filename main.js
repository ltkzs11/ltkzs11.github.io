(() => {
'use strict';
/* ============================================================
   聊天框战神 —— 一间白屋子，十二幕全幅沉浸画幕，海伦德与希斯共振转场。
   0 竹影（影之刃零）  1 疾风（对马岛之魂）  2 赐福（艾尔登法环）
   3 太古屋（控制）    4 灯（心灵杀手）      5 视界（星际穿越）
   6 枪口（007）       7 血月（血源诅咒）    8 倒悬虹（死亡搁浅）
   9 夜之城（赛博朋克 2077） 10 总攻击（女神异闻录 5 皇家版）
   11 双星落（星球大战） 12 作品与观察者异象档案
   ============================================================ */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const body = document.body;

const CAPS = [
  ['竹 影', '影之刃零', 'Ink leaves fall. The blade returns.', '划动挥出墨刃 · 点击出鞘寒芒'],
  ['千里快哉风', '对马岛之魂', 'A thousand miles of wind.', '拂动弯曲油画笔触 · 引动指引长风'],
  ['赐 福', '艾尔登法环', 'Grace, ahead.', '移动提灯照亮暗迹 · 点击锚定赐福指引'],
  ['太古屋', '控制', 'The Oldest House is bigger on the inside.', '长按画面 · 撕开纯白灵界与倒悬金字塔'],
  ['灯', '心灵杀手 2', "It's not a lake. It's an ocean.", '拉右侧灯绳 · 关灯用手电烧穿暗界寻字'],
  ['视 界', '星际穿越', 'Beyond the event horizon.', '拖拽画面 · 环绕黑洞轨道'],
  ['枪 口', '007 · 詹姆斯·邦德', 'Bond. James Bond.', '点击开枪 · 击穿画面'],
  ['血 月', '血源诅咒', 'Seek the Paleblood to transcend the hunt.', '拖拽或点击 · 提升灵视揭开苍白血月'],
  ['倒悬虹', '死亡搁浅', 'Tomorrow is in your hands.', '点击发射 Odradek 3D 地形等高线扫描'],
  ['夜之城', '赛博朋克 2077', 'Wake the f*** up, Samurai.', '移动 Kiroshi 义眼扫描 · 点击触发黑墙侵入'],
  ['总攻击', '女神异闻录 5 皇家版', "The show's over.", '点击发动 ALL-OUT ATTACK 终结画面 · 雨宫莲'],
  ['双星落', '星球大战', 'Two suns set over Tatooine.', '上下拖拽或点击 · 送双日西沉']
];
const NS = 12, WORKS = 12, HOUSE = 3, LAMP = 4, HOLE = 5, BOND = 6, BLOOD = 7, STRAND = 8, CYBER = 9, P5R = 10, DUNE = 11, INTRO = -1;
const KIND = [1, 4, 2, 7, 8, 11, 14, 15, 13, 12, 16];

const COMMON = `
precision highp float;
uniform vec2 R; uniform float T; uniform float S; uniform float P; uniform float K;
uniform vec2 M; uniform float Q; uniform float L; uniform float C; uniform float H; uniform float U; uniform float W;
uniform vec2 I; uniform vec2 V; uniform float G;
uniform vec2 TR[8]; uniform float TA[8];
uniform sampler2D tv; uniform sampler2D tv2; uniform sampler2D td; uniform float AS; uniform float AS2;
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
float sdSeg(vec2 p,vec2 a,vec2 b){
  vec2 pa=p-a, ba=b-a;
  float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.);
  return length(pa-ba*h);
}
vec2 coverUV(float ta,vec2 uv,float z,vec2 pan){
  float a=R.x/R.y; vec2 c=uv-.5;
  if(a>ta) c.y*=ta/a; else c.x*=a/ta;
  return clamp(c/z+pan+.5,.001,.999);
}
// 真实 2.5D 深度图两步视差映射：前景与背景按真实空间深度错位，零边缘撕裂
vec2 depthUV(float ta,vec2 uv,float z,vec2 pan,float amp){
  vec2 base=coverUV(ta,uv,z,pan);
  float d1=texture2D(td,base).r;
  vec2 u1=clamp(base-M*(d1-.42)*amp,.002,.998);
  float d2=texture2D(td,u1).r;
  return clamp(base-M*((d1+d2)*.5-.42)*amp,.002,.998);
}
vec3 cover(sampler2D s,float ta,vec2 uv,float z,vec2 pan){
  return texture2D(s,coverUV(ta,uv,z,pan)).rgb;
}
vec3 coverSharpUV(sampler2D s,vec2 u,float z,float amount){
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
vec3 coverSharp(sampler2D s,float ta,vec2 uv,float z,vec2 pan,float amount){
  return coverSharpUV(s,coverUV(ta,uv,z,pan),z,amount);
}
`;

const SCENES = [
`/* 0 风雪（影之刃零）：专属交互「墨刃割雪」—— 8 点水墨刀风轨迹 + 物理吹散雪花 + 点击出鞘寒芒（镜头沉稳，零雷同视差） */
/* 墨竹叶：细长柳叶形，尖端收锋，叶脉留白，随风翻转飘落 */
float flake(vec2 uv,float sc,float sp,float sz,float dr,float seed){
  float asp=R.x/R.y;
  vec2 p=uv*vec2(asp,1.)*sc;
  p.y+=S*sp*.8;
  p.x+=S*sp*dr + sin(T*.35+p.y*.3+seed)*.3;
  vec2 id=floor(p), f=fract(p)-.5;
  float h=h1(id+seed);
  vec2 o=(h2(id+seed+3.1)-.5)*.5;
  float spin=T*(.6+h*1.2)*(h>.7?1.:-1.)+h*6.28;
  vec2 d=rot(f-o,-.7+sin(spin)*.9);
  float flip=.35+.65*abs(cos(spin*.7));          // 翻面时叶片变窄
  float L=sz*7.5, Wd=sz*1.5*flip;
  float x=d.x/L;                                   // -1..1 沿叶长
  float prof=Wd*pow(max(1.-x*x,0.),.75)*(1.-.35*smoothstep(-.2,1.,x)); // 基部略圆、尖端收锋
  float edge=abs(d.y)-prof;
  float m=(1.-smoothstep(-.004,.004,edge))*step(abs(x),1.);
  float vein=exp(-abs(d.y)/(Wd*.09+1e-4))*.45*step(abs(x),.85);
  return m*(1.-vein)*step(.62,h);
}
vec3 sSnow(vec2 uv){
  float asp=R.x/R.y;
  float z=1.06+.020*(.5+.5*sin(T*.038));
  vec2 pan=vec2(.006*sin(T*.030)+(asp<.85?-.06:0.),0.);

  // 计算 8 点鼠标水墨刀风轨迹（空间定格弧线 + 挥刀切向空气折射 + 银锋墨晕）
  vec2 pAsp=uv*vec2(asp,1.);
  float inkBand=0., steelEdge=0., wakePush=0.;
  vec2 refrDir=vec2(0.);
  for(int i=0;i<7;i++){
    vec2 a=TR[i]*vec2(asp,1.), b=TR[i+1]*vec2(asp,1.);
    float segLen=length(b-a);
    float fade=TA[i]*smoothstep(.0015,.010,segLen);
    if(fade>.01){
      float dist=sdSeg(pAsp,a,b);
      float taper=1.-float(i)/7.5;
      float w=mix(.004,.020,taper)*(.75+.55*min(segLen*18.,1.));
      float brushNoise=.70+.60*fbm3(pAsp*26.+vec2(float(i)*3.1,-T*2.2));
      inkBand=max(inkBand, exp(-pow(dist/max(w*2.4,.005),2.))*fade*brushNoise);
      steelEdge=max(steelEdge, exp(-pow(dist/max(w*.38,.0022),2.))*fade*taper);
      float push=exp(-dist*13.)*fade;
      wakePush=max(wakePush,push);
      vec2 dir=normalize(b-a+vec2(1e-5));
      refrDir+=vec2(-dir.y,dir.x)*push*sin(dist*48.-T*9.);
    }
  }

  // 刀风扰动真实背景采样（极轻镜头视差，重心全在刀风切雪手感）
  vec2 du=depthUV(AS,uv,z,pan,.008)+refrDir*.009;
  du=clamp(du,.002,.998);
  float d=texture2D(td,du).r;
  vec3 c=coverSharpUV(tv,du,z,.64);
  float lum=luma(c);
  c=mix(vec3(lum),c,.74)*vec3(.92,.98,1.06);

  // 点击出鞘寒芒：沿横向斩出一道锋利的银白弧光并震散附近寒雾
  vec2 cp=(uv-I)*vec2(asp,1.);
  float slashCut=exp(-abs(cp.y-cp.x*.18)*58.)*exp(-abs(cp.x)*2.4)*U;
  float slashRing=exp(-pow((length(cp)-(.04+(1.-U)*.46))*24.,2.))*U*.65;

  // 深度感知寒雾（刀风与出鞘寒芒所过之处物理破开寒雾）
  float farMask=smoothstep(.76,.18,d);
  float fogClear=clamp(wakePush*.90+slashRing*1.2,0.,1.);
  float fog=fbm(vec2(uv.x*2.2-S*.075,uv.y*2.8+T*.015));
  float mist=fbm3(vec2(uv.x*4.2-S*.13,uv.y*3.4));
  c=mix(c,vec3(.76,.85,.94),smoothstep(.44,.94,fog)*.20*farMask*(1.-fogClear*.75));
  c+=vec3(.72,.84,.96)*mist*(.042+U*.02)*(.45+.55*farMask);

  // 水墨刀痕：深沉墨韵边缘 + 冷冽银白刀锋高光（武侠水墨质感，清晰克制）
  c=mix(c, c*.18+vec3(.01,.02,.04), clamp(inkBand*.72,0.,.72));
  c+=vec3(.86,.95,1.)*(steelEdge*1.15 + slashCut*1.25 + slashRing*.55);

  // 三层 Z 深度遮挡风雪：刀风经过时将附近雪花向外卷散涡旋！
  vec2 snowWarp=uv - refrDir*.055;
  float sFar=flake(snowWarp,11.,.5,.026,.9,1.)*.42*smoothstep(.58,.24,d);
  float sMid=flake(snowWarp,6.2,.42,.03,1.,9.)*.66*smoothstep(.88,.48,d);
  float sNear=flake(snowWarp,3.,.34,.034,1.1,21.)*.86;
  vec3 ink=vec3(.012,.018,.022);
  c=mix(c,ink+c*.12,clamp(sFar,0.,1.)*.55);
  c=mix(c,ink+c*.08,clamp(sMid,0.,1.)*.78);
  c=mix(c,ink,clamp(sNear,0.,1.)*.92);
  return aces(c*1.05);
}
void main(){ gl_FragColor=vec4(sSnow(gl_FragCoord.xy/R),1.); }
`,
`/* 1 疾风（对马岛之魂）：专属交互「拂风写意」—— 鼠标速度实时弯曲油画笔触 + 光标局部写实聚焦 + 拂出指引长风与飞叶 */
vec3 img(vec2 u){
  float asp=R.x/R.y;
  vec2 focus=vec2(asp<.85?-.16:0.,0.);
  vec2 du=depthUV(AS,u,1.05,focus,.009);
  return coverSharpUV(tv,du,1.05,.46);
}
float wang(vec2 u){
  float asp=R.x/R.y;
  float base=.12+(fbm3(u*1.5+vec2(-S*.045,T*.018))-.5)*.72;
  // 鼠标拂过之处：油画笔触顺着你的移动方向局部伏倒弯曲，像手拂过湿润油彩与花海！
  vec2 toPtr=(u-TR[0])*vec2(asp,1.);
  float inf=exp(-dot(toPtr,toPtr)*11.);
  float vMag=min(length(V),1.3);
  float targetAng=vMag>.02 ? atan(V.y, V.x) : base;
  return mix(base, targetAng, inf*min(vMag*1.4,.85));
}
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
    float a=wang(cu)*(1.-grass*.42)+grass*(.24+wave*.32);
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
  float asp=R.x/R.y;
  vec3 raw=img(uv);
  vec2 dx=vec2(.006,0.), dy=vec2(0.,.008);
  float k=length(img(uv+dx)-img(uv-dx))+length(img(uv+dy)-img(uv-dy));

  // 动态写意聚焦：光标凝视处油画笔触收细显露武士与彼岸花锐利细节，外围保持奔放写意笔触
  float gaze=exp(-dot((uv-TR[0])*vec2(asp,1.), (uv-TR[0])*vec2(asp,1.))*7.5);
  vec3 c=strokes(uv,raw,.034,1.,1.-gaze*.55);
  c=strokes(uv,c,.019,9.,1.-gaze*.28);
  c=strokes(uv,c,.0095,23.,clamp(smoothstep(.04,.18,k)+gaze*.75,0.,1.));

  // 随鼠标轨迹生成的三条白色「指引之风」丝带（对马岛招牌交互！）
  vec2 pAsp=uv*vec2(asp,1.);
  float guideTrail=0.;
  for(int i=0;i<7;i++){
    vec2 a=TR[i]*vec2(asp,1.), b=TR[i+1]*vec2(asp,1.);
    float segLen=length(b-a);
    float fade=TA[i]*smoothstep(.002,.010,segLen);
    if(fade>.01){
      vec2 dir=normalize(b-a+vec2(1e-5));
      vec2 nrm=vec2(-dir.y,dir.x);
      float w1=sdSeg(pAsp+nrm*.022*sin(T*3.8+float(i)*1.2), a, b);
      float w2=sdSeg(pAsp-nrm*.026*cos(T*3.2+float(i)*1.5), a, b);
      float w3=sdSeg(pAsp, a, b);
      guideTrail=max(guideTrail, (exp(-w1*95.)*.85+exp(-w2*110.)*.70+exp(-w3*130.)*.60)*fade);
    }
  }

  float wr=windRibbon(uv,.66,.045,4.2,1.4)+windRibbon(uv,.48,.055,3.4,1.7)*.8+windRibbon(uv,.31,.04,5.,1.95)*.65;

  // 阵风（约每 8 秒一股）：急速起势、缓慢平息——风带骤然增亮、落叶加速、前锋横扫过画面
  float gph=fract(S*.125);
  float gust=pow(smoothstep(0.,.18,gph)*smoothstep(1.,.42,gph),1.6);
  float gustBand=exp(-pow((uv.x-(gph*1.35-.30))*3.1,2.));
  wr+=windRibbon(uv,.44+gph*.16,.052,5.6,2.3)*gust*1.15 + windRibbon(uv,.22-gph*.10,.045,6.6,2.9)*gust*.8;
  float streak=exp(-pow((uv.y-(.52+.14*sin(uv.x*9.5-S*2.6)))*58.,2.));
  c+=vec3(.98,.97,.92)*(wr*(.16+U*.18)*(1.+gust*.85) + guideTrail*.78 + streak*gustBand*gust*.34);
  float l=leaf(uv,7.,1.4*(1.+gust*1.25),3.)+leaf(uv,4.,1.0*(1.+gust*1.25),11.)*.82;
  c=mix(c,vec3(.98,.74,.34),clamp(l*.88,0.,1.));
  c=mix(vec3(luma(c)),c,1.18);
  c=c*.94+.045;
  c*=.97+.03*vn(gl_FragCoord.xy*.35);
  return c;
}
void main(){ gl_FragColor=vec4(sWind(gl_FragCoord.xy/R),1.); }
`,
`/* 2 赐福（艾尔登法环）：神之门官方画面 + 2.5D 深度法线实时金光重打光 + 点击锚定赐福向门心拉出指引光弧 */
vec3 sGold(vec2 uv){
  float asp=R.x/R.y;
  float z=1.06+.022*(.5+.5*sin(T*.035));
  vec2 pan=vec2(0.);
  vec2 du=depthUV(AS,uv,z,pan,.012);
  float d=texture2D(td,du).r;
  vec3 c=coverSharpUV(tv,du,z,.58);

  // 由真实深度图梯度即时重建 3D 表面法线：鼠标化身一盏漂浮的赐福金灯，照亮暗处哥特古塔与沼泽浮雕！
  vec2 eps=vec2(.006,.006*asp);
  float dL=texture2D(td,clamp(du-vec2(eps.x,0.),.002,.998)).r;
  float dR=texture2D(td,clamp(du+vec2(eps.x,0.),.002,.998)).r;
  float dB=texture2D(td,clamp(du-vec2(0.,eps.y),.002,.998)).r;
  float dT=texture2D(td,clamp(du+vec2(0.,eps.y),.002,.998)).r;
  vec3 surfN=normalize(vec3((dL-dR)*4.8, (dB-dT)*4.8, .35));

  vec2 lPos=TR[0];
  vec2 d2d=(uv-lPos)*vec2(asp,1.);
  float r2d=length(d2d);
  vec3 lVec=vec3(-d2d, .22);
  vec3 lDir=normalize(lVec);
  float atten=exp(-r2d*r2d*7.5);
  float ndl=max(dot(surfN,lDir),0.);
  float rimBase=(1.-max(surfN.z,0.));
  float rim=rimBase*rimBase*atten;
  // 真实 2.5D 深度法线金光重打光：光标化作一盏赐福灵火，照亮暗处哥特古塔与石壁浮雕！
  c+=c*vec3(1.35,.92,.36)*(.55+2.1*ndl)*atten*1.45;
  float lanternHalo=exp(-r2d*r2d*28.)*(.42+.10*sin(T*3.2));
  float lanternCore=exp(-r2d*r2d*2400.)*1.35 + exp(-r2d*r2d*320.)*.48;
  float flareH=exp(-abs(d2d.y)*110.)*exp(-abs(d2d.x)*14.)*.55;
  c+=vec3(1.,.88,.48)*(rim*.55 + lanternHalo + lanternCore + flareH);

  // 黄金树远空体积圣光（受深度遮挡）
  vec2 gSrc=vec2(.50,1.02);
  vec2 dd=(uv-gSrc)*vec2(asp,1.);
  float ang=atan(dd.x,-dd.y), r=length(dd);
  float rays=fbm3(vec2(ang*6.5,S*.08))*fbm3(vec2(ang*17.+3.,-S*.12));
  float skyOcc=smoothstep(.82,.16,d);
  float bloom=pow(max(rays,.001),1.55)*(.62+U*.18)*smoothstep(1.38,.12,r)*(.30+.70*skyOcc);
  c+=vec3(1.,.82,.42)*bloom*(.45+.55*luma(c));

  // 点击锚定的赐福点 + 蜿蜒指向黄金树的「赐福指引光弧」（Guidance of Grace）
  if(G>.01){
    vec2 gp=(uv-I)*vec2(asp,1.);
    float gr=length(gp);
    float graceCore=exp(-gr*gr*1400.)*1.85 + exp(-gr*gr*95.)*(.65+.18*sin(T*2.8));
    float graceWing=exp(-abs(gp.y)*95.)*exp(-abs(gp.x)*11.)*.75 + exp(-abs(gp.x)*110.)*exp(-abs(gp.y)*18.)*.55;
    float riseMist=exp(-abs(gp.x)*14.)*smoothstep(-.03,.06,gp.y)*exp(-max(gp.y,0.)*5.2)*fbm3(vec2(gp.x*12.,gp.y*9.-S*.75));
    // 从赐福点 I 弯向神之门门心的金色流动指引丝带
    vec2 treePt=vec2(.50,.88);
    vec2 ab=treePt-I;
    float tArc=clamp(dot(uv-I,ab)/max(dot(ab,ab),1e-5),0.,1.);
    vec2 arcPt=mix(I,treePt,tArc)+vec2(sin(tArc*3.14159)*.08+sin(tArc*9.-T*2.4)*.015, cos(tArc*7.-T*2.)*.010)*sin(tArc*3.14159);
    float dArc=length((uv-arcPt)*vec2(asp,1.));
    float flow=.50+.50*sin(tArc*18.-T*4.2);
    float guideArc=(exp(-dArc*58.)*1.35 + exp(-dArc*18.)*.38)*sin(tArc*3.14159)*(.55+.45*flow);
    c+=vec3(1.,.90,.50)*(graceCore + graceWing + riseMist*1.1 + guideArc)*G*(.95+U*.20);
  }

  for(int k=0;k<2;k++){
    float sc=k==0?7.5:13.5;
    vec2 p=uv*vec2(asp,1.)*sc; p.y-=S*(k==0?.18:.28); p.x+=sin(p.y*.55+T*.35+float(k)*4.)*.24;
    vec2 id=floor(p), f=fract(p)-.5; float h=h1(id+31.+float(k)*17.);
    float m=smoothstep(.085,0.,length(f-(h2(id)-.5)*.62))*step(.78,h)*(.5+.5*sin(T*2.4+h*40.));
    float occ=k==0 ? 1. : smoothstep(.78,.28,d);
    c+=vec3(1.,.84,.48)*m*occ*(k==0?.58:.42)*(1.+U*.24);
  }
  c*=.98+.02*sin(T*.6);
  return aces(c*1.04);
}
void main(){ gl_FragColor=vec4(sGold(gl_FragCoord.xy/R),1.); }
`,
`/* 3 太古屋（控制 Control）：2.5D 粗野主义混凝土巨厅 ↔ 长按撕开「纯白灵界 + 3D 委员会倒悬黑金字塔 + 3D 海伦德晶体」 */
float sdHedronScene(vec3 p,float r){
  vec3 a=abs(p);
  float dOct=(a.x+a.y+a.z-r*1.42)*.57735;
  float dDod=max(max(a.x*.8507+a.y*.5257, a.y*.8507+a.z*.5257), a.z*.8507+a.x*.5257)-r;
  return mix(dDod,dOct,.36);
}
float sdRing3(vec3 p,float rad,float th){
  return length(vec2(length(p.xz)-rad, p.y))-th;
}
float sdInvPyr(vec3 p, float h){
  // 委员会倒悬黑金字塔（尖端朝下悬于纯白灵界中央）
  p.y=-p.y;
  p.y+=h*.42;
  float m2=h*h+.25;
  p.xz=abs(p.xz);
  p.xz=(p.z>p.x)?p.zx:p.xz;
  p.xz-=.5;
  vec3 q=vec3(p.z, h*p.y-.5*p.x, h*p.x+.5*p.y);
  float s=max(-q.x,0.);
  float t=clamp((q.y-.5*p.z)/(m2+.25),0.,1.);
  float a=m2*(q.x+s)*(q.x+s)+q.y*q.y;
  float b=m2*(q.x+.5*t)*(q.x+.5*t)+(q.y-m2*t)*(q.y-m2*t);
  float d2=min(q.y,-q.x*m2-q.y*.5)>0.?0.:min(a,b);
  return sqrt((d2+q.z*q.z)/m2)*sign(max(q.z,-p.y));
}
float sdBox3(vec3 p,vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.); }
vec3 rot3H(vec3 p,float ax,float ay){ p.xz=rot(p.xz,ay); p.yz=rot(p.yz,ax); return p; }
float mapAstral(vec3 p,float pur){
  vec3 qp=p-vec3(0.,.38+.06*sin(T*1.1),-1.55);
  qp.xz=rot(qp.xz,T*.18+M.x*.35);
  float d=sdInvPyr(qp/1.55, 1.15)*1.55;
  // 四块悬浮黑曜石大理石方柱（灵界标志性漂浮石阵）
  for(int i=0;i<4;i++){
    float fi=float(i);
    float ang=fi*1.5708+T*.14+.45;
    vec3 ctr=vec3(cos(ang)*1.75, -.42+.18*sin(T*.7+fi*1.9), -1.75+sin(ang)*1.05);
    vec3 qb=p-ctr;
    qb.xz=rot(qb.xz,T*.22+fi);
    d=min(d, sdBox3(qb, vec3(.16,.34+.08*mod(fi,2.),.16)));
  }
  return d;
}
vec3 astralNorm(vec3 p,float pur){
  vec2 e=vec2(.003,0.);
  float c=mapAstral(p,pur);
  return normalize(vec3(mapAstral(p+e.xyy,pur)-c,mapAstral(p+e.yxy,pur)-c,mapAstral(p+e.yyx,pur)-c));
}
vec3 renderAstralPlane(vec2 p,float pur){
  // 纯白灵界（Astral Plane）：洁白虚空 + 远方洁白雾海 + 漆黑倒悬金字塔与悬浮黑石
  vec3 ro=vec3(M.x*.22, -.05+M.y*.12, 2.65);
  vec3 rd=normalize(vec3(p, -1.65));
  vec3 bg=mix(vec3(.88,.90,.92), vec3(.98,.985,.99), smoothstep(-.35,.45,rd.y));
  // 灵界底部的洁白混凝土微网格雾
  if(rd.y<-.02){
    float tf=(-1.25-ro.y)/rd.y;
    vec3 fp=ro+rd*tf;
    float gx=smoothstep(.022,0.,abs(fract(fp.x*.65)-.5));
    float gz=smoothstep(.022,0.,abs(fract(fp.z*.65)-.5));
    float fog=exp(-tf*.14);
    bg=mix(bg, vec3(.80,.82,.85), max(gx,gz)*.25*fog);
  }
  float t=0., hit=-1.;
  for(int i=0;i<40;i++){
    vec3 q=ro+rd*t;
    float d=mapAstral(q,pur);
    if(d<.0025){ hit=t; break; }
    t+=d*.88;
    if(t>9.5) break;
  }
  if(hit>0.){
    vec3 pos=ro+rd*hit;
    vec3 n=astralNorm(pos,pur);
    float diff=max(dot(n,normalize(vec3(.4,.85,.5))),0.);
    float rim=pow(1.-max(dot(n,-rd),0.),3.0);
    // 玄武岩哑光黑曜石质感 + 极克制的金白棱线反光
    float vein=fbm3(pos.xy*4.5+pos.z*2.5);
    vec3 stone=vec3(.025,.028,.034)+vec3(.07,.075,.085)*diff+vec3(.18,.15,.09)*pow(vein,3.)*.35+vec3(.78,.82,.88)*rim*.32;
    float fog=1.-exp(-hit*.10);
    return mix(stone, bg, fog*.36);
  }
  return bg;
}
vec3 hedNorm(vec3 p,float r,float ax,float ay){
  vec2 e=vec2(.0022,0.);
  float c=sdHedronScene(rot3H(p,ax,ay),r);
  return normalize(vec3(
    sdHedronScene(rot3H(p+e.xyy,ax,ay),r)-c,
    sdHedronScene(rot3H(p+e.yxy,ax,ay),r)-c,
    sdHedronScene(rot3H(p+e.yyx,ax,ay),r)-c
  ));
}
// 海伦德神圣几何：放射圣光 + 三层旋转六芒圣环 + 超立方体（tesseract）施莱格尔投影
vec3 sacredHalo(vec2 p,float pur){
  vec2 q=p-vec2(0.,.02);
  float r=length(q);
  float a=atan(q.y,q.x);
  vec3 g=vec3(0.);
  float rays=pow(.5+.5*sin(a*18.+T*.35),8.)*exp(-r*3.4);
  g+=vec3(1.,.90,.62)*rays*.26*pur;
  for(int i=0;i<3;i++){
    float fi=float(i);
    float rr=.10+fi*.075;
    vec2 hq=rot(q,T*(.12+fi*.05)*(mod(fi,2.)<.5?1.:-1.));
    float hex=max(abs(hq.x)*.866+abs(hq.y)*.5,abs(hq.y));
    g+=vec3(1.,.86,.50)*exp(-abs(hex-rr)*52.)*(.22-fi*.05)*pur;
  }
  vec2 tq=rot(q,T*.2);
  float outer=max(abs(tq.x)*.866+abs(tq.y)*.5,abs(tq.y));
  vec2 iq=rot(q,-T*.26+.5);
  float inner=max(abs(iq.x)*.866+abs(iq.y)*.5,abs(iq.y));
  float oE=exp(-abs(outer-.16)*70.);
  float iE=exp(-abs(inner-.085)*70.);
  float spoke=exp(-abs(fract(a/6.2831853*6.+.5)-.5)*90.)*smoothstep(.085,.16,r)*smoothstep(.17,.15,r);
  g+=vec3(.98,.92,.66)*(oE*.5+iE*.5+spoke*.3)*pur;
  g+=vec3(1.,.96,.82)*exp(-r*r*90.)*.5*pur;
  return g;
}
vec3 sHouse(vec2 uv){
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  float pulse=H, pur=G;
  float z=1.06+.024*(.5+.5*sin(T*.038));
  vec2 ripple=vec2(sin(p.y*22.-T*7.5),cos(p.x*16.+T*6.))*.0028*(pulse+.08);
  vec2 du=depthUV(AS,uv,z,ripple,.028);
  float dScene=texture2D(td,du).r;
  vec3 base=coverSharpUV(tv,du,z,.58);

  // 点击时沿建筑纵深扩散的希斯猩红共振驻波（深处巨厅猩红脉动，前景巨柱保持冷峻）
  float hissWave=pow(.5+.5*sin(dScene*22.-T*6.2), 4.)*(.08+pulse*.85);
  float deepMist=smoothstep(.65,.12,dScene);
  base+=vec3(.92,.12,.08)*hissWave*(.25+.75*deepMist);

  // 六边形海伦德共振裂隙：长按直接将黑暗太古屋撕开为纯白灵界（Astral Plane）！
  vec2 rpH=rot(p-vec2(0.,.02),T*.28*pur+.2);
  float hexField=max(abs(rpH.x)*.866+abs(rpH.y)*.5,abs(rpH.y));
  float shieldRad=pur*1.32;
  float inAstral=smoothstep(shieldRad+.04,shieldRad-.05,hexField)*smoothstep(.01,.06,pur);

  vec3 col=base;
  if(inAstral>.005){
    vec3 astralCol=renderAstralPlane(p,pur);
    col=mix(col, astralCol, inAstral);
  }

  vec2 ringP=rot(p-vec2(0.,.02),T*.16);
  float hex=max(abs(ringP.x)*.866+abs(ringP.y)*.5,abs(ringP.y));
  float resWave=exp(-abs(hex-(.20+fract(T*.20)*.58))*44.)*(.10+pulse*.48)*smoothstep(.76,.14,hex);
  col+=mix(vec3(1.,.20,.10),vec3(.88,.72,.34),inAstral*.85)*resWave;

  // 长按时在裂隙边缘悬起 3D 折射海伦德多面体与正交陀螺光环
  if(pur>.02){
    vec3 ro=vec3(0.,0.,2.85);
    vec3 rd=normalize(vec3(p-vec2(0.,.02),-1.65));
    float ax=T*.65+pur*1.6, ay=T*.95+pur*2.2;
    float rad=.05+pur*.26*(1.-.35*smoothstep(.65,1.,pur));
    float t=0., hit=-1., minD=1e5, ringGlow=0.;
    if(length(p-vec2(0.,.02)) < rad*2.2 + .22){
      for(int i=0;i<34;i++){
        vec3 q=ro+rd*t;
        float d=sdHedronScene(rot3H(q,ax,ay),rad);
        minD=min(minD,d);
        float dr=min(sdRing3(rot3H(q,ax*1.2+.6,ay*.7),rad*1.42,.006), sdRing3(rot3H(q,-ax*.8,ay*1.3+1.1),rad*1.72,.005));
        ringGlow+=exp(-max(dr,0.)*46.)*.10*pur;
        if(d<.002){ hit=t; break; }
        t+=max(d*.82,.008);
        if(t>5.2) break;
      }
    }
    if(hit>0.){
      vec3 pos=ro+rd*hit;
      vec3 n=hedNorm(pos,rad,ax,ay);
      float fres=pow(1.-max(dot(n,-rd),0.),2.3);
      float sp=pow(max(dot(reflect(rd,n),normalize(vec3(.5,.8,1.))),0.),36.);
      vec3 crystal=mix(vec3(.14,.18,.24),vec3(.92,.96,1.),fres*.85)+vec3(1.,.86,.52)*fres*.65+vec3(1.,.98,.92)*sp*1.1+vec3(1.,.92,.62)*pow(max(dot(n,-rd),0.),3.)*.28;
      float aa=smoothstep(.0055,.0008,minD);
      col=mix(col, crystal, clamp(pur*1.15,0.,1.)*aa*.82);
    }
    col+=mix(vec3(.96,.78,.40),vec3(.58,.84,1.),.32)*min(ringGlow,.85);
    col+=sacredHalo(p,pur);
    float hEdge=exp(-abs(hexField-shieldRad)*48.)*1.2;
    col+=mix(vec3(1.,.84,.48),vec3(.92,.24,.16),.35)*hEdge*pur;
  }

  col*=1.-.30*pow(length(p*vec2(.76,1.)),2.)*(1.-inAstral*.65);
  return aces(col*1.04);
}
void main(){ gl_FragColor=vec4(sHouse(gl_FragCoord.xy/R),1.); }
`,
`/* 4 灯（心灵杀手 2 Alan Wake 2）：双世界手电筒烧穿 —— 巨釜湖雾夜松林（tv）↔ 关灯后手电光束烧穿现出暗界（tv2）与 3 页隐藏手稿 */
vec3 sLamp(vec2 uv){
  float asp=R.x/R.y;
  float px=1.6/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  float z=1.06+.022*(.5+.5*sin(T*.032));
  float portrait=step(asp,.85);
  vec2 pan1=vec2(portrait*.08,0.);
  vec2 du1=depthUV(AS,uv,z,pan1,.020);
  vec3 lakeDay=coverSharpUV(tv,du1,z,.54);

  // 轻细雨夜涟漪与远方松林薄雾
  float waterMask=smoothstep(.34,.08,uv.y);
  float ripple=fbm3(vec2(uv.x*20.,uv.y*30.-T*.32));
  lakeDay+=vec3(.20,.30,.38)*pow(ripple,3.0)*waterMask*.18;
  float fogBand=fbm(vec2(uv.x*3.2-T*.02,uv.y*8.))*exp(-pow((uv.y-.45)*10.,2.));
  lakeDay+=vec3(.10,.16,.20)*fogBand*.22;

  // 3/3 集齐隐藏手稿后，巨釜湖中心光柱彻底觉醒
  if(G>.01){
    float pillar=exp(-abs(uv.x-.56)*42.)*smoothstep(.16,.38,uv.y)*exp(-max(uv.y-.38,0.)*1.2);
    lakeDay+=vec3(1.,.86,.54)*pillar*G*1.15;
  }

  // 开灯时为潮湿静谧的巨釜湖夜色；拉灭台灯后堕入近乎伸手不见五指的暗界
  vec3 col=lakeDay*mix(.14,.94,L);

  float darkMode=1.-L;
  if(darkMode>.03){
    // 暗界里层影像（Alan Wake 2 Dark Place：TYPEWRITERS & MIRROR PEAK 红霓虹雾夜）
    vec2 pan2=vec2(portrait*-.14,0.)+M*.014;
    vec3 darkWorld=coverSharp(tv2,AS2,uv,z,pan2,.56);
    vec2 fd=(uv-I)*vec2(asp,1.);
    float fr=length(fd);
    float focus=mix(11.5,16.5,U);
    // 手电筒烧穿通道：光束中心直接穿透现实，显现暗界里层影像！
    float burn=exp(-fr*fr*focus);
    float core=exp(-fr*fr*focus*2.4);
    float ring=exp(-pow((fr-mix(.22,.17,U))*26.,2.))*(.26+U*.18);
    float edgeNoise=fbm3(uv*12.+vec2(T*.4,-T*.3))*.14;
    float portal=smoothstep(.08,.76,burn+edgeNoise*burn)*darkMode;
    col=mix(col, darkWorld*(1.12+U*.28)+vec3(.04,.07,.10)*core, clamp(portal,0.,1.));
    col+=vec3(.78,.88,1.)*(core*(.14+U*.10)+ring*.55)*darkMode;
  }

  // 竖屏下台灯左移避开右侧章节轨，避免手指拉绳误触切幕
  float lx=mix(min(.54,asp*.33), asp*.11, portrait);
  float apex=.40;
  float yy=apex-p.y;
  float halfw=.07+.58*max(yy,0.);
  float cone=smoothstep(-px*6.,px*6.,yy)*smoothstep(halfw,halfw-.24,abs(p.x-lx))*smoothstep(1.05,.04,yy);
  float dust=fbm3(vec2(p.x*16.+T*.12,p.y*16.-T*.18));
  col+=vec3(1.,.74,.40)*cone*(.28+.14*dust)*L;

  float wire=smoothstep(.0028+px,.0028-px,abs(p.x-lx))*smoothstep(apex+.06-px,apex+.06+px,p.y);
  col=mix(col,vec3(.05,.045,.04),wire);
  float sy=smoothstep(.31-px,.325+px,p.y)*smoothstep(.45+px,.435-px,p.y);
  float sw=(.048+.092*smoothstep(.45,.31,p.y))*mix(1.,.72,portrait);
  float dxShade=(p.x-lx)/max(sw,.001);
  float shade=sy*smoothstep(1.+px*6.,0.94-px*6.,abs(dxShade));
  vec3 brass=vec3(.09,.07,.045)+vec3(.42,.30,.15)*pow(max(0.,1.-abs(dxShade+.28)*1.6),3.)*(.25+.75*L);
  col=mix(col,brass,shade);
  float bulb=exp(-length((p-vec2(lx,.31))*vec2(1.,1.45))*24.);
  col+=vec3(1.,.86,.54)*bulb*1.65*L;

  float sway=sin(T*9.)*C*.038;
  float beadY=.04-C*.085;
  float cordFrac=clamp((.31-p.y)/max(.31-beadY,.001),0.,1.);
  float cordX=lx+.048+sway*cordFrac;
  float cordLine=smoothstep(.0026+px,.0026-px,abs(p.x-cordX))
                *smoothstep(beadY-px,beadY+px,p.y)*smoothstep(.31+px,.31-px,p.y);
  float beads=.52+.48*smoothstep(.32,.68,sin(p.y*340.)*.5+.5);
  col=mix(col,vec3(.68,.54,.36)*(.45+.55*L),cordLine*beads*.92);
  float bead=smoothstep(.015+px,.008-px,length(p-vec2(lx+.048+sway,beadY)));
  col=mix(col,vec3(.92,.74,.44),bead);
  col+=vec3(1.,.84,.50)*bead*.42*(.3+.7*L);

  col*=1.-.34*pow(length(p*vec2(.72,1.)),2.);
  return aces(col*1.06);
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
  float dist=asp<1.?31.5:24.0;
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

  // 永恒号官方画面：保留十二舱段与中央飞船的真实结构，只作缓慢漂移
  vec2 ec=vec2(asp<1.?.115:.47,asp<1.?.35:.28);
  ec+=vec2(sin(T*.07)*.004,cos(T*.05)*.003);
  vec2 eq=rot(pr-ec,-.20+sin(T*.045)*.018);
  float er=asp<1.?.050:.066;
  vec2 euv=eq/(er*2.)+.5;
  vec4 ship=texture2D(tv2,clamp(euv,.001,.999));
  float shipMask=ship.a*step(0.,euv.x)*step(euv.x,1.)*step(0.,euv.y)*step(euv.y,1.);

  col=pow(aces(col*.60),vec3(.4545));
  vec3 shipC=pow(aces(ship.rgb*1.22),vec3(.82));
  col=mix(col,shipC,shipMask*.96);
  return col;
}
void main(){ gl_FragColor=vec4(sHole(gl_FragCoord.xy/R),1.); }
`,
`/* 6 枪口（007 · 詹姆斯·邦德）：经典枪管白圈剪影缓慢推近 + 点击枪响白闪，子弹击穿画面碎镜与 noir 子弹时间 */
vec3 sBond(vec2 uv){
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  float wash=clamp(G,0.,1.);
  float flash=clamp(W,0.,1.);

  // 枪管视点缓缓推近（呼吸式缩放 + 轻深度视差）
  float z=1.05+.028*(.5+.5*sin(T*.024));
  vec2 pan=vec2(.005*sin(T*.021),-.004*cos(T*.017));
  vec2 du=depthUV(AS,uv,z,pan,.016);
  vec3 c=coverSharpUV(tv,du,z,.46);

  // 枪响白闪：枪口中心星芒爆发（快速衰减）
  float fr=length(p*vec2(1.,1.08));
  float ang=atan(p.y,p.x);
  float burst=exp(-pow(fr*2.9,2.))*flash;
  float star=pow(max(abs(sin(ang*4.)),.001),22.)*exp(-fr*2.1);
  c+=vec3(1.,.97,.9)*burst*1.35;
  c+=vec3(1.)*star*flash*.85;

  // 枪响碎玻璃：子弹击穿画面，不规则碎片网格各自折射底层枪管影像，棱线高光 + 中心冲击白晕
  float crackAmt=wash;
  float cr=length(p);
  float warp=fbm3(p*7.)*.6;
  float sa=atan(p.y,p.x)/6.2831853*14. + warp*.4;
  float ring=cr*5.5 + warp*.5;
  vec2 cell=vec2(sa,ring);
  vec2 cid=floor(cell);
  vec2 cf=fract(cell);
  float edgeX=smoothstep(.0,.07,min(cf.x,1.-cf.x));
  float edgeY=smoothstep(.0,.07,min(cf.y,1.-cf.y));
  float crackEdge=1.-min(edgeX,edgeY);
  float shardMask=smoothstep(.015,.12,cr)*crackAmt;
  vec2 shardOff=(h2(cid)-.5)*.022*crackAmt*smoothstep(.0,.10,cr);
  vec3 refrC=coverSharpUV(tv,clamp(du+shardOff,.002,.998),z,.46);
  c=mix(c,refrC,shardMask*.62);
  c+=vec3(.95,.97,1.)*crackEdge*shardMask*.7;
  c+=vec3(1.)*exp(-cr*cr*46.)*crackAmt*.5;
  // 逼真血痕：自冲击点沿重力垂落，主干粗细不均、边缘湿润高光、前沿伴生血珠
  float flow=smoothstep(.0,.6,wash);
  float down=1.-smoothstep(-.12,-.02,p.y);
  float bx=p.x + sin(p.y*7.)*.006 + (fbm3(vec2(p.y*12.,3.))-.5)*.012;
  float width=.004+.006*fbm3(vec2(p.y*20.,7.));
  float trunk=smoothstep(width,width*.3,abs(bx))*smoothstep(.02,.10,cr)*smoothstep(.62,.12,cr)*down;
  float drip=exp(-pow((cr-.34)*16.,2.))*smoothstep(.012,0.,abs(bx))*down;
  vec3 bloodCol=vec3(.40,.012,.018);
  c=mix(c,bloodCol,trunk*flow*.92);
  c+=vec3(.72,.14,.10)*pow(trunk,3.)*flow*.30;
  c=mix(c,bloodCol*.85,drip*flow*.85);
  // 子弹时间 noir：高对比去饱和 + 重暗角 + 胶片颗粒
  float noir=crackAmt*.55;
  c=mix(c,vec3(luma(c))*vec3(1.,.98,.94),noir*.5);
  c*=1.-.32*crackAmt*pow(length(p*vec2(.8,1.)),2.);
  c+=(h1(uv*R+T*60.)-.5)*.045*crackAmt;

  c*=1.-.20*pow(length(p*vec2(.80,1.)),2.);
  return aces(c*1.04);
}
void main(){ gl_FragColor=vec4(sBond(gl_FragCoord.xy/R),1.); }
`,
`/* 7 血月（血源诅咒 Bloodborne）：双世界「灵视」揭示 —— 雅南灰雾街巷（tv）↔ 拖拽/点击提升灵视撕开苍白血月（tv2） */
vec3 sBlood(vec2 uv){
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  float insight=clamp(G,0.,1.);
  float z=1.06+.024*(.5+.5*sin(T*.034));
  vec2 du=depthUV(AS,uv,z,vec2(0.),.020);
  vec3 street=coverSharpUV(tv,du,z,.54);
  vec3 moonWorld=coverSharp(tv2,AS2,uv,z,M*.014,.56);

  // 灵视（Insight）水银波纹撕裂：从天幕上方苍白血月处向外荡开，揭露隐藏在表象后的巨大血月
  float nTear=fbm(uv*3.8+vec2(T*.06,-T*.04))*.28 + fbm3(uv*9.5-T*.12)*.10;
  float moonDist=length((uv-vec2(.50,.66))*vec2(asp*.72,1.));
  float thresh=mix(-.25, 1.55, insight);
  float reveal=smoothstep(thresh+.14, thresh-.14, moonDist+nTear-.18)*smoothstep(.005,.05,insight);
  float seam=exp(-abs((moonDist+nTear-.18)-thresh)*24.)*smoothstep(.02,.18,insight)*smoothstep(1.,.82,insight);

  // 表层雅南带克制的苍白雾气；里层血月呈现炽烈绯红暗夜对比
  float lum=luma(street);
  street=mix(vec3(lum),street,.84)*vec3(.95,.96,1.02);
  vec3 c=mix(street, moonWorld*vec3(1.06,.96,.96), reveal);
  c+=vec3(1.,.28,.16)*seam*(.75+U*.45);

  // 流动的雅南低空夜雾（随灵视升高逐渐化作绯红血雾）
  float fog1=fbm(vec2(uv.x*2.4-S*.032+M.x*.03,uv.y*3.6+1.2));
  float fog2=fbm3(vec2(uv.x*4.8-S*.055,uv.y*5.2+3.7));
  float fogMask=smoothstep(.44,.94,fog1*.65+fog2*.35)*smoothstep(.88,.08,uv.y);
  vec3 fogTint=mix(vec3(.22,.24,.28), vec3(.34,.08,.09), reveal);
  c=mix(c, fogTint, fogMask*(.30-.12*reveal));

  // 飘升的血月余烬火星（灵视越高余烬越炽盛）
  for(int k=0;k<2;k++){
    float sc=k==0?11.:19.;
    vec2 ep=uv*vec2(asp,1.)*sc;
    ep.y-=S*(k==0?.20:.34);
    ep.x+=sin(ep.y*.65+T*.45+float(k)*3.)*.26;
    vec2 id=floor(ep), f=fract(ep)-.5;
    float h=h1(id+41.+float(k)*19.);
    float em=smoothstep(.046,0.,length(f-(h2(id)-.5)*.64))*step(.89-reveal*.08-U*.04,h)*(.45+.55*sin(T*3.2+h*40.));
    c+=vec3(1.,.34,.14)*em*(k==0?.82:.46)*(.45+.85*reveal+U*.28);
  }

  c*=1.-.34*pow(length(p*vec2(.76,1.)),2.);
  return aces(c*1.05);
}
void main(){ gl_FragColor=vec4(sBlood(gl_FragCoord.xy/R),1.); }
`,
`/* 8 倒悬虹（死亡搁浅 Death Stranding）：4K 冰岛苍茫山脊 + 2.5D 真深度图视差 + 真 3D 深度驱动 Odradek 等高线声纳 */
vec3 sStrand(vec2 uv){
  float asp=R.x/R.y;
  float px=1.5/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  float scan=G;
  float scanRev=smoothstep(.05,.6,scan)*smoothstep(1.68,1.1,scan);
  float z=1.06+.024*(.5+.5*sin(T*.030));
  vec2 focus=vec2(asp<.85?-.08:0.,0.);
  vec2 du=depthUV(AS,uv,z,focus,.022);
  float d=texture2D(td,du).r;
  vec3 c=coverSharpUV(tv,du,z,.52);

  // 远空雾海中浮现低饱和「倒悬彩虹」（受深度图约束，只浮在远天云雾上）
  float skyMask=smoothstep(.42,.08,d)*smoothstep(.54,.78,uv.y);
  vec2 rbCtr=vec2(.54+M.x*.015,1.24+M.y*.01);
  float rbR=length((uv-rbCtr)*vec2(asp,1.));
  float rbBand=smoothstep(.58,.52,rbR)*smoothstep(.45,.51,rbR)*skyMask;
  float tSpec=clamp((rbR-.47)/.085,0.,1.);
  vec3 specCol=mix(vec3(.34,.68,.84),vec3(.82,.74,.46),smoothstep(0.,.5,tSpec));
  specCol=mix(specCol,vec3(.64,.42,.60),smoothstep(.5,1.,tSpec));
  c+=specCol*rbBand*(.32+.07*sin(T*.4))*(1.+scanRev*2.6);

  // 远天雾海后垂落的三道黑色脐带细丝（数量克制、只浮在远景，不压过前景山姆）
  float strandOcc=smoothstep(.52,.16,d);
  for(int i=0;i<3;i++){
    float fi=float(i);
    float sx=.30+fi*.20+sin(fi*3.7)*.03+M.x*.008;
    float sway=sin(uv.y*5.0-S*.45+fi*2.1)*.005*(1.-uv.y);
    float distX=abs(uv.x-(sx+sway));
    float baseY=.62+.05*sin(fi*2.6);
    float topFade=smoothstep(.99,.82,uv.y)*smoothstep(baseY,baseY+.20,uv.y);
    float strand=smoothstep(.0012+px,.0003,distX)*topFade*strandOcc;
    c=mix(c,vec3(.02,.03,.035),strand*.42);
  }

  // Odradek 真 3D 地形声纳扫描波：按真实深度图 Z 值沿山脊、河谷与远山立体展开等高线！
  if(scan>.005 && scan<1.68){
    vec2 uOrig=coverUV(AS,I,z,focus);
    float dOrig=texture2D(td,uOrig).r;
    float sd=length(vec3((uv-I)*vec2(asp,1.), (d-dOrig)*.85));
    float ring=exp(-pow((sd-scan)*140.,2.))*.95 + exp(-pow((sd-scan)*32.,2.))*.16;
    float trail=smoothstep(scan+.01,scan-.20,sd)*smoothstep(scan-.38,scan-.06,sd);
    float terrainMask=smoothstep(.10,.30,d);
    // 真实深度等高线 + 微细正交测绘网格
    float elev=fract(d*16. + uv.y*3.2);
    float contour=smoothstep(.055,0.,abs(elev-.5));
    float grid=max(smoothstep(.020,0.,abs(fract(uv.x*asp*18.)-.5)),smoothstep(.020,0.,abs(fract(uv.y*18.)-.5)))*.22;
    float fade=smoothstep(1.68,.92,scan);
    vec3 scanCol=mix(vec3(.24,.88,1.),vec3(1.,.76,.28),smoothstep(.02,.22,scan-sd));
    c+=scanCol*(ring*.72 + trail*(contour*.88+grid)*terrainMask)*fade;
  }

  // 扫描彩蛋：声纳扫过后，远方雾海中浮现黑色 BT 剪影（小而远，一条脐带垂向远天）
  float btOcc=smoothstep(.48,.12,d);
  for(int i=0;i<3;i++){
    float fi=float(i);
    vec2 bp=vec2(.30+fi*.20+sin(fi*4.1)*.02, .66+.045*sin(fi*2.3)+.010*sin(T*.5+fi*1.7));
    vec2 q=(uv-bp)*vec2(asp,1.)*1.7;
    float body=exp(-pow(length(q*vec2(1.,1.8)),2.)*120.);
    float head=exp(-pow(length((q-vec2(0.,.030))*vec2(1.,1.1)),2.)*300.);
    float bt=clamp(body*.75+head,0.,1.)*btOcc*scanRev;
    c=mix(c,vec3(.012,.015,.020),bt*.88);
    float cord=smoothstep(.0011,0.,abs(q.x+sin(q.y*6.+T*.4+fi)*.003))*smoothstep(.03,.34,q.y)*btOcc*scanRev;
    c=mix(c,vec3(.02,.022,.028),cord*.4);
  }

  // 细腻斜向时间雨（Timefall）
  for(int k=0;k<2;k++){
    float sc=k==0?48.:82.;
    vec2 rp=uv*vec2(asp,1.)*vec2(sc,sc*.14);
    rp.x+=uv.y*4.8;
    rp.y+=S*(k==0?3.6:5.4);
    vec2 id=floor(rp), f=fract(rp)-.5;
    float h=h1(id+float(k)*29.);
    float drop=smoothstep(.055,0.,abs(f.x-(h-.5)*.45))*smoothstep(.45,.08,abs(f.y))*step(.78,h);
    c+=vec3(.74,.84,.88)*drop*(k==0?.20:.11);
  }

  c*=1.-.28*pow(length(p*vec2(.76,1.)),2.);
  return aces(c*1.05);
}
void main(){ gl_FragColor=vec4(sStrand(gl_FragCoord.xy/R),1.); }
`,
`/* 9 夜之城（赛博朋克 2077）：官方雨后露台粉色全息 billboard + 2.5D 深度视差 + 鼠标 Kiroshi 义眼建筑线框扫描 + 点击黑墙猩红侵入波 */
vec3 sCyber(vec2 uv){
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  float breach=G;
  float z=1.06+.020*(.5+.5*sin(T*.032));
  vec2 focus=vec2(asp<.85?.08:0.,0.);
  vec2 du=depthUV(AS,uv,z,focus,.022);
  float d=texture2D(td,du).r;

  // 实时 Sobel 建筑/车身轮廓提取（驱动 Kiroshi 义眼与黑墙赛博线框！）
  vec2 px=vec2(1.4/1920.,1.4/1080.);
  float lL=luma(texture2D(tv,clamp(du-vec2(px.x,0.),.002,.998)).rgb);
  float lR=luma(texture2D(tv,clamp(du+vec2(px.x,0.),.002,.998)).rgb);
  float lB=luma(texture2D(tv,clamp(du-vec2(0.,px.y),.002,.998)).rgb);
  float lT=luma(texture2D(tv,clamp(du+vec2(0.,px.y),.002,.998)).rgb);
  float edge=clamp(length(vec2(lR-lL,lT-lB))*6.5,0.,1.);

  vec3 c=coverSharpUV(tv,du,z,.56);

  // 1) 鼠标 Kiroshi 义眼实时扫描视窗：光标扫过车身与摩天大楼时透出青金精密建筑线框与微距刻度
  vec2 kd=(uv-TR[0])*vec2(asp,1.);
  float kr=length(kd);
  float kLens=exp(-kr*kr*26.);
  float kRing=exp(-pow((kr-.19)*68.,2.))*.65 + exp(-pow((kr-.215)*90.,2.))*.25;
  float kCross=(smoothstep(.0022,0.,abs(kd.x))*step(.018,abs(kd.y))*step(abs(kd.y),.055)
               +smoothstep(.0022,0.,abs(kd.y))*step(.018,abs(kd.x))*step(abs(kd.x),.055))*.45;
  float scanLines=.82+.18*sin(uv.y*280.-T*6.);
  vec3 kiroshiCol=mix(c*.55+vec3(.01,.05,.08), c*.75, .45)*scanLines
                 +vec3(.12,.94,1.)*pow(edge,1.25)*1.45
                 +vec3(1.,.18,.52)*pow(edge,2.5)*.65;
  c=mix(c, kiroshiCol, kLens*.72);
  c+=vec3(.18,.95,1.)*(kRing*.52 + kCross);

  // 扫描彩蛋：边缘行者 —— 露西与大卫站在露台栏杆后，义眼扫过即显形（实色剪影 + 霓虹描边 + 常驻微光提示）
  vec2 eggUV=vec2(.50,.40);
  float eggNear=exp(-pow(length((TR[0]-eggUV)*vec2(asp,1.))*3.0,2.));
  float eggRev=clamp(.18+eggNear,0.,1.);
  if(eggRev>.02){
    vec2 ep=(uv-eggUV)*vec2(asp,1.);
    vec2 dq=ep-vec2(-.055,-.015);
    float david=clamp(exp(-pow(length(dq*vec2(1.1,1.)),2.)*70.)*.9+exp(-pow(length((dq-vec2(0.,.075))*vec2(1.,1.)),2.)*220.),0.,1.);
    vec2 lq=ep-vec2(.055,-.012);
    float lucy=clamp(exp(-pow(length(lq*vec2(1.15,1.)),2.)*74.)*.9+exp(-pow(length((lq-vec2(0.,.078))*vec2(1.,1.)),2.)*210.),0.,1.);
    float hair=exp(-pow(length((lq-vec2(0.,.088))*vec2(1.4,1.)),2.)*150.);
    vec3 fig=mix(vec3(0.),vec3(.92,.74,.16),david);
    fig=mix(fig,vec3(.80,.83,.90),lucy);
    fig=mix(fig,vec3(.97,.98,1.),hair*.9);
    float figM=clamp(david+lucy+hair*.5,0.,1.);
    c=mix(c,fig,eggRev*figM*.92);
    float rimD=exp(-pow((length(dq*vec2(1.1,1.))-.13)*22.,2.));
    float rimL=exp(-pow((length(lq*vec2(1.15,1.))-.13)*22.,2.));
    c+=vec3(.25,.9,1.)*(rimD+rimL)*eggRev*.35;
  }

  // 2) 点击触发「往日之影 · 黑墙（Blackwall）猩红侵入波」：沿 2.5D 深度扫过全城，瞬间化作黑曜石与猩红数据线框！
  if(breach>.005 && breach<1.75){
    float bd=length((uv-I)*vec2(asp,1.));
    float front=exp(-pow((bd-breach)*44.,2.));
    float band=smoothstep(breach+.02,breach-.16,bd)*smoothstep(breach-.52,breach-.08,bd);
    float fade=smoothstep(1.75,1.0,breach);
    float slice=sin(uv.y*120.+T*26.)*step(.76,h1(vec2(floor(uv.y*58.),floor(T*12.))));
    vec3 bwBg=vec3(.025,.006,.010)+vec3(1.,.10,.14)*pow(edge,1.1)*1.95
             +vec3(1.,.32,.18)*abs(slice)*.55
             +vec3(.95,.08,.16)*smoothstep(.92,1.,fbm3(uv*vec2(48.,14.)+vec2(0.,T*3.)))*.45;
    c=mix(c, bwBg, clamp(band*.88*fade,0.,1.));
    c+=vec3(1.,.16,.20)*front*1.35*fade;
  }

  // 远空霓虹招牌呼吸辉光 + 高楼间游弋的远景浮空车尾灯
  float hi=smoothstep(.60,1.,luma(c));
  c+=c*hi*(.10+.05*sin(T*1.6+uv.x*4.));
  float farMask=smoothstep(.65,.18,d);
  for(int i=0;i<3;i++){
    float fi=float(i);
    float ay=.54+fi*.10;
    float ax=fract(T*(.032+fi*.011)*(mod(fi,2.)<.5?1.:-1.)+fi*.37);
    vec2 ap=(uv-vec2(ax,ay))*vec2(asp,1.);
    float av=exp(-length(ap*vec2(1.,4.5))*48.);
    c+=mix(vec3(1.,.24,.28),vec3(.32,.92,1.),mod(fi,2.))*av*.65*farMask;
  }

  // 深度分层赛博霓虹斜雨（远雨落在荒坂塔群间、近雨掠过跑车前景）
  float slant=2.2+M.x*2.0;
  for(int k=0;k<2;k++){
    float sc=k==0?52.:86.;
    vec2 rp=uv*vec2(asp,1.)*vec2(sc,sc*.13);
    rp.x+=uv.y*slant;
    rp.y+=S*(k==0?4.0:5.8);
    vec2 id=floor(rp), f=fract(rp)-.5;
    float h=h1(id+float(k)*43.);
    float drop=smoothstep(.048,0.,abs(f.x-(h-.5)*.45))*smoothstep(.44,.08,abs(f.y))*step(.78,h);
    float occ=k==1 ? smoothstep(.82,.25,d) : 1.;
    vec3 rTint=h>.88 ? vec3(1.,.28,.56) : vec3(.38,.92,1.);
    c+=rTint*drop*occ*(k==0?.20:.12);
  }

  c*=1.-.28*pow(length(p*vec2(.76,1.)),2.);
  return aces(c*1.05);
}
void main(){ gl_FragColor=vec4(sCyber(gl_FragCoord.xy/R),1.); }
`,
`/* 10 总攻击（女神异闻录 5 皇家版）：官方终幕海报 + 红白漫画放射速度线 + 点击发动 ALL-OUT ATTACK 白闪终结 */
vec3 sP5r(vec2 uv){
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  float punch=clamp(G,0.,1.);
  float zoom=1.+.16*punch;
  float z=(1.06+.016*(.5+.5*sin(T*.028)))*zoom;
  vec2 du=depthUV(AS,uv,z,M*.012,.014);
  vec3 c=coverSharpUV(tv,du,z,.46);

  // 海报中央放射的漫画速度线（红白交替，终结脉冲下加速旋开）
  vec2 qc=(uv-vec2(.45,.52))*vec2(asp,1.);
  float rq=length(qc);
  float ang=atan(qc.y,qc.x)+T*(.10+punch*1.25);
  float spoke=pow(max(abs(sin(ang*11.)),.001),42.);
  float rays=spoke*smoothstep(.07,.85,rq);
  float alt=step(.5,fract((ang*11.)/6.2831));
  c+=mix(vec3(1.,.02,.03),vec3(1.),alt)*rays*(.34+.40*punch);

  // 猩红暗角呼吸氛围
  float vig=1.-.16*pow(length(p*vec2(.82,1.)),2.);
  c*=vig;
  c+=vec3(.06,.005,.008)*(1.-vig)*2.4;

  // 点击：白色终幕闪光 + 斜向刃光残影，海报急速推近再回稳
  if(punch>.001){
    c=mix(c,vec3(1.),punch*punch*.78);
    float slash=pow(max(abs(sin(ang*3.)),.001),10.);
    c+=vec3(1.,.06,.04)*slash*punch*smoothstep(.10,.6,rq)*.8;
  }
  return aces(c*1.06);
}
void main(){ gl_FragColor=vec4(sP5r(gl_FragCoord.xy/R),1.); }
`,
`/* 11 双星落（星球大战 · 塔图因）：官方剧照高清化 + 真人卢克背影烘焙 + 轻深度视差 + 双日西沉星夜（真实卢克背影/圆顶农庄/湿气冷凝机） */
vec3 sDune(vec2 uv){
  float asp=R.x/R.y;
  float dusk=clamp(G,0.,1.);
  float z=1.0+.012*(.5+.5*sin(T*.03));
  float narrow=clamp((1.6-asp)/1.1,0.,1.);
  vec2 pan=vec2(.02+.10*narrow,0.);
  vec2 du=depthUV(AS,uv,z,pan,.007);
  float d=texture2D(td,du).r;
  float skyM=smoothstep(.525,.543,du.y)*(1.-smoothstep(.34,.48,d));

  float shim=sin(du.y*140.+T*1.6)*.0007*(1.-dusk)*smoothstep(.534,.400,du.y)*(1.-skyM);
  vec3 c=coverSharpUV(tv,clamp(du+vec2(shim,0.),.002,.998),z,.5);

  // 天空整体重绘：原双日擦除，改为可西沉的程序双星，暮色转星夜
  float y=du.y;
  vec3 dayC=mix(vec3(.467,.373,.510),vec3(.620,.408,.451),smoothstep(.534,.711,y));
  dayC=mix(dayC,vec3(.667,.424,.392),smoothstep(.711,.876,y));
  vec3 nightC=mix(vec3(.055,.045,.085),vec3(.030,.034,.080),smoothstep(.534,.711,y));
  nightC=mix(nightC,vec3(.016,.020,.052),smoothstep(.711,.876,y));
  vec3 skyC=mix(dayC,nightC,dusk)*mix(.86,1.,smoothstep(0.,.5,du.x));

  float sunShift=.13*clamp((1.3-asp)/.8,0.,1.);
  vec2 sW=vec2(.790-sunShift,.6806-.26*dusk);
  vec2 sR=vec2(.835-sunShift,.5827-.19*dusk);
  float dw=length((du-sW)*vec2(AS,1.));
  float dr=length((du-sR)*vec2(AS,1.));
  float sunDim=1.-dusk*.55;
  skyC+=vec3(1.,.85,.72)*exp(-dw*dw*700.)*.20*sunDim;
  skyC+=vec3(1.,.45,.30)*exp(-dr*dr*420.)*.16*sunDim;
  float diskW=1.-smoothstep(.0255,.0275,dw);
  float diskR=1.-smoothstep(.0285,.0305,dr);
  skyC=mix(skyC,vec3(.973,.949,.969)*1.06,diskW);
  skyC=mix(skyC,vec3(.875,.361,.329)*1.02,diskR);
  skyC+=vec3(1.,.55,.40)*.20*(1.-smoothstep(.0305,.045,dr))*(1.-diskR)*sunDim;

  float night=smoothstep(.35,.9,dusk);
  vec2 sp=du*vec2(260.,130.);
  vec2 id=floor(sp), f=fract(sp)-.5;
  float h=h1(id);
  float star=smoothstep(.07,0.,length(f-(h2(id)-.5)*.7))*step(.982,h);
  star*=.7+.3*sin(T*2.2+h*90.);
  skyC+=mix(vec3(.75,.86,1.),vec3(1.,.90,.75),h1(id+4.))*star*night*1.2*smoothstep(.551,.667,y);

  vec3 groundC=c*mix(vec3(1.),vec3(.36,.38,.52),dusk);
  c=mix(groundC,skyC,skyM);

  float lampOn=smoothstep(.40,.85,dusk)*(.88+.12*sin(T*1.3));
  float door=exp(-pow(length((du-vec2(.163,.391))*vec2(AS,1.)),2.)*2400.)*1.1
            +exp(-pow(length((du-vec2(.163,.383))*vec2(AS,1.)),2.)*160.)*.16;
  float win1=exp(-pow(length((du-vec2(.762,.369))*vec2(AS,1.)),2.)*3600.)*.8;
  float win2=exp(-pow(length((du-vec2(.835,.356))*vec2(AS,1.)),2.)*3600.)*.7;
  c+=vec3(1.,.72,.38)*(door+win1+win2)*lampOn;

  float drift=fbm3(vec2(du.x*7.-S*.22,du.y*46.));
  float gM=smoothstep(.534,.463,y)*(1.-skyM);
  c+=mix(vec3(.60,.44,.34),vec3(.10,.12,.22),dusk)*drift*gM*.05;

  vec2 q=(uv-.5)*vec2(asp,1.);
  c*=1.-.10*dot(q,q);
  return aces(c*1.04);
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

  // 控制共振（红色共振参考）：旧世界缓缓浸入炽红底光，中心向外荡开共振脉冲环，旧景回声残影向上漂浮
  float redMood=s*exp(-pow((e-.52)*3.6,2.));
  col=mix(col, vec3(.68,.05,.03), redMood*.40*(1.-inB));
  float ringPulse=fract(r2*5.0-p*2.2);
  col+=vec3(1.,.10,.04)*smoothstep(.12,.02,ringPulse)*s*.85*exp(-r2*.55)*(1.-inB);
  for(int k=1;k<=2;k++){
    float kk=float(k);
    vec2 echoUV=uv+vec2(0.,-.024*kk*e)+normalize(c0+vec2(1e-4))*.032*kk*e;
    col+=SA(echoUV)*vec3(.32,.06,.04)*.30*s*exp(-kk*1.15)*(1.-e)*(1.-inB);
  }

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
  // 坠入吸积盘：多普勒蓝移/红移贴边着色
  float dopp=clamp(dot(normalize(c0+vec2(1e-4)),vec2(.92,-.25)),0.,1.);
  c+=vec3(.38,.55,1.)*exp(-abs(r-rad)*36.)*s*.55*(1.-dopp);
  c+=vec3(1.,.52,.28)*exp(-abs(r-rad)*32.)*s*.42*dopp;
  // 向内收敛的星光细丝随坠落加速，外围渐暗逼近视界
  float ang=atan(c0.y,c0.x);
  float spoke=pow(max(sin(ang*13.+floor(ang*6.5+3.)*2.4),0.),30.);
  float spokeR=.10+pow(smoothstep(.08,.95,e),1.55)*1.55;
  c+=vec3(.85,.93,1.)*smoothstep(.055,.006,abs(r-spokeR))*spoke*s*.32;
  c*=1.-.24*pinch*(1.-exp(-r*r*7.));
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

// K=10：P5R 总攻击转场——纯白爆闪 + 猩红斜斩撕开幕布 + 漫画放射速度线
vec3 trAllOut(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  vec2 c0=(uv-.5)*vec2(asp,1.);
  vec2 n=normalize(vec2(.72,.69));
  float dl=dot(c0,n);
  float pos=mix(-1.75,1.75,smoothstep(.08,.94,e));
  float wdt=mix(.015,.30,s)+.02*(1.-s);
  float band=smoothstep(wdt,0.,abs(dl-pos));
  float past=smoothstep(wdt,0.,dl-pos);
  float flash=smoothstep(0.,.06,p)*smoothstep(.24,.09,p);
  vec3 old=SA(uv*(1.-.03*e))*mix(1.,.22,flash);
  vec3 nxt=SB(uv*(1.+.05*(1.-e)));
  vec3 c=mix(old,nxt*1.04,past);
  // 刃带：白芯 + 猩红双刃
  vec3 blade=vec3(1.)*smoothstep(wdt*.34,0.,abs(dl-pos));
  blade+=vec3(1.,.05,.03)*smoothstep(wdt*.75,wdt*.28,abs(dl-pos))*.9;
  c=mix(c,blade,band);
  // 刃后漫画速度线
  float ang=atan(c0.y,c0.x+.32);
  float lines=pow(max(abs(sin(ang*14.)),.001),30.)*smoothstep(pos+.14,pos-.95,dl)*(.30+.6*flash);
  c+=vec3(1.)*lines*s;
  c+=vec3(1.)*flash*1.15;
  float vig=1.-.22*pow(length(c0*vec2(.9,1.)),2.);
  return c*vig;
}

// K=11：007 经典枪管开场 —— 螺旋膛线枪管浮现，圆形枪孔由小到大展开新画幕
vec3 trBarrel(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  vec2 ctr=mix(vec2(.60,.54),vec2(.5,.5),smoothstep(0.,.55,e));
  vec2 q=(uv-ctr)*vec2(asp,1.);
  float dist=length(q);
  float ang=atan(q.y,q.x);

  float rad=mix(.015,2.35*max(asp,1.),pow(e,2.3));
  float aa=2.2/R.y;
  float inAp=smoothstep(rad+aa,rad-aa,dist);

  vec2 ub=.5+(uv-.5)*(1.+.08*(1.-e));
  vec3 colB=SB(ub);
  vec3 colA=SA(.5+(uv-.5)*(1.-.06*e));

  // 枪管钢材：螺旋膛线 + 径向拉丝 + 顶部金属反光
  float spiral=ang*7.+log(dist+.06)*4.2-e*2.2;
  float groove=sin(spiral);
  float rif=smoothstep(.15,.85,groove)*.5+smoothstep(-.2,-.9,groove)*.5;
  float brush=vn(vec2(ang*36.,dist*90.))*.5+vn(vec2(ang*90.,dist*22.))*.5;
  float lightDir=.55+.45*clamp(dot(normalize(q+vec2(1e-4)),normalize(vec2(-.6,.8))),-1.,1.);
  vec3 steel=mix(vec3(.012,.013,.016),vec3(.085,.09,.105),rif)*(.75+.5*brush);
  steel*=.55+.75*lightDir;
  steel+=vec3(.16,.17,.20)*pow(lightDir,6.)*smoothstep(.9,.15,dist)*.6;
  // 枪孔金属缘口与内侧阴影
  float rim=smoothstep(.016+.004,.0,abs(dist-rad));
  steel+=vec3(.62,.66,.72)*rim*(.35+.65*lightDir);
  steel+=vec3(.30,.32,.38)*exp(-abs(dist-rad)*26.)*.35;
  float innerShade=smoothstep(rad,rad+.16,dist);
  steel*=.35+.65*innerShade;

  float barrelIn=smoothstep(0.,.22,p);
  vec3 col=mix(colA,steel,barrelIn*(1.-inAp));
  col=mix(col,colB,inAp);
  // 膛线随展开收尾时整体微暗角收束注意力
  col*=1.-.14*pow(length((uv-.5)*vec2(asp,1.)),2.)*(1.-e);
  return col;
}

// K=12：P5R 总攻击切入 —— 雨宫莲半张脸三片锯齿碎片从猩红底汇聚，再展开官方终幕海报
// 斜切玻璃碎片：直边、两端斜削成尖角，没有规则锯齿
float sdJokerShard(vec2 q,float fi){
  float a=(h1(vec2(fi,7.))-.5)*.9, b=(h1(vec2(fi,9.))-.5)*.9;
  float ends=max(q.x-.80+q.y*(1.1+a), -q.x-.80-q.y*(1.1+b));
  float topE=q.y-(.17+q.x*(.03+.03*a));
  float botE=-q.y-(.17-q.x*(.03+.03*b));
  return max(ends,max(topE,botE));
}
vec3 trJoker(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  float imp=exp(-pow((p-.32)*16.,2.));
  uv+=(h2(vec2(floor(p*90.),3.))-.5)*.014*imp;
  vec2 q0=(uv-.5)*vec2(asp,1.);

  vec2 qc=q0-vec2(.18,0.);
  float rq=length(qc), ang=atan(qc.y,qc.x);
  vec3 red=mix(vec3(.62,.03,.07),vec3(.30,.005,.03),smoothstep(.1,1.1,rq));
  float spokes=pow(max(abs(sin(ang*14.+.4)),.001),26.);
  red*=1.-spokes*.35*smoothstep(.15,.8,rq);
  red+=vec3(1.,.9,.85)*pow(max(abs(sin(ang*14.+.4)),.001),60.)*.10*imp;
  vec3 scene=red;

  float zoom=1.+pow(smoothstep(.58,1.,p),1.6)*5.;
  float sc=clamp(asp/1.9,.2,1.);
  float aa=1.6/R.y/sc;
  for(int i=0;i<3;i++){
    float fi=float(i);
    float t=clamp((p-fi*.035)/.30,0.,1.);
    float te=1.-pow(1.-t,3.);
    vec2 off=vec2(fi==1.?1.9:-1.8,fi==0.?.55:(fi==1.?-.35:-.6))*(1.-te);
    float rotA=(fi-1.)*.6*(1.-te)-.10;
    vec2 q=rot(q0/zoom-off,rotA)/sc;
    float tilt=.32;                                   // 碎片之间的裂缝是斜的
    float qy=q.y-q.x*tilt;
    float lo=-.20+fi*.13333, hi=lo+.13333;
    float band=(fi<.5?1.:smoothstep(lo-aa,lo+aa,qy))*(fi>1.5?1.:1.-smoothstep(hi-aa,hi+aa,qy));
    float alpha=smoothstep(0.,.06,t);
    float sd=sdJokerShard(q,fi);
    float interior=(1.-smoothstep(-aa,aa,sd))*band*alpha;
    vec2 tu=vec2(.5+q.x/1.56*.711,.5+q.y/.32);
    vec3 face=texture2D(tv,clamp(tu,.002,.998)).rgb;
    float sheen=exp(-abs(q.x*.6+q.y-.05+fi*.07)*30.)*.18;   // 玻璃面上一道斜向反光
    scene=mix(scene,face+sheen,interior);
    float frameM=smoothstep(-.022-aa,-.022+aa,sd)*(1.-smoothstep(.004,.004+aa*2.,sd))*band*alpha;
    scene=mix(scene,vec3(.97,.96,.95),frameM);
  }

  vec3 colB=SB(.5+(uv-.5)*(1.+.05*(1.-e)));
  float m=smoothstep(.62,.96,p);
  float fr=(p-.60)/.36;
  float dd=dot(uv-.5,normalize(vec2(.8,.45)));
  float slash=exp(-abs(dd-(fr*1.6-.55))*26.)*smoothstep(.60,.66,p)*(1.-smoothstep(.92,1.,p));
  vec3 col=mix(scene,colB,m);
  col+=vec3(1.)*slash*.9;
  col+=vec3(1.)*imp*.22;
  return col;
}

// K=13：黑客帝国式绿色数字雨 —— 字符瀑倾泻而下，夜之城在数据流中逐行显影
vec3 trMatrix(vec2 uv,float p){
  float tt=p*3.2;
  float colW=1./46.;
  float ci=floor(uv.x/colW);
  float rnd=h1(vec2(ci,7.));
  float yTop=1.-uv.y;

  // 整幅画面随雨幕向下解码；列随机数只形成细小字符锯齿，不产生竖向色带
  float decodeRow=floor(yTop*46.);
  float cellNoise=h1(vec2(ci,decodeRow));
  float wave=p*1.72-.30;
  float field=yTop+(rnd-.5)*.055+(cellNoise-.5)*.065;
  float reveal=1.-smoothstep(wave-.11,wave+.08,field);
  vec3 colA=SA(uv)*(1.-smoothstep(0.,.30,p));
  vec3 colB=SB(.5+(uv-.5)*(1.+.04*(1.-p)));
  vec3 base=mix(colA,colB,reveal);
  // 解码前锋是一带明灭的字符，而非实心扫描条
  float front=exp(-abs(field-wave)*31.)*step(.48,cellNoise);
  base+=vec3(.15,1.,.35)*front*.22*(1.-smoothstep(.76,1.,p));

  // 双层字符雨：下落头亮白绿、拖尾渐暗、字符随时间换字
  float rainA=0., headA=0.;
  for(int L=0;L<2;L++){
    float fl=float(L);
    float cw=colW*(1.+fl*.8);
    float c2=floor(uv.x/cw);
    float r2=h1(vec2(c2,3.+fl*11.));
    float speed=(.42+.40*r2)*(1.+fl*.35);
    float hd=fract(tt*speed+r2*7.);
    float d=yTop-hd*1.25;
    float row=floor(yTop*(34.+fl*14.));
    float chr=step(.42,h1(vec2(c2,row)+floor(tt*9.+r2*9.)*.31));
    float cellX=step(.12,fract(uv.x/cw))*step(fract(uv.x/cw),.88);
    float cellY=step(.10,fract(yTop*(34.+fl*14.)))*step(fract(yTop*(34.+fl*14.)),.90);
    // 字符内部的假字形笔划
    float glyph=step(.25,h1(vec2(c2*31.+floor(fract(uv.x/cw)*3.),row*17.+floor(fract(yTop*(34.+fl*14.))*3.))));
    float trail=d>0.?exp(-d*5.5):0.;
    float head=exp(-abs(d)*95.);
    rainA+=trail*chr*cellX*cellY*glyph*(.9-fl*.35);
    headA+=head*cellX*(.9-fl*.3);
  }
  float rainVis=(1.-reveal*.85)*(1.-smoothstep(.72,1.,p));
  vec3 col=base*(1.-rainVis*.55);
  col+=vec3(.10,.95,.30)*rainA*rainVis*.85;
  col+=vec3(.65,1.,.75)*headA*rainVis*1.1;
  col*=1.-.16*pow(length((uv-.5)*vec2(R.x/R.y,1.)),2.)*(1.-p);
  return col;
}

// K=14：血源灵视裂隙 —— 三道水银裂口撕开现实，苍白边光后显出雅南
vec3 trInsight(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  vec2 ua=.5+(uv-.5)*(1.-.055*e);
  vec3 old=SA(ua);
  old=mix(old,vec3(luma(old))*vec3(.43,.45,.50),s*.58);
  vec3 nxt=SB(.5+(uv-.5)*(1.+.045*(1.-e)));
  float reveal=0., rim=0., shade=0.;
  for(int i=0;i<3;i++){
    float fi=float(i);
    float center=.20+fi*.30+(uv.y-.5)*(fi-1.)*.16;
    center+=(fbm3(vec2(uv.y*8.+fi*7.,fi*2.))-.5)*.075;
    center+=sin(uv.y*25.+fi*4.)*.006;
    float dist=abs(uv.x-center);
    float width=pow(e,1.18)*(.33+fi*.018);
    float open=smoothstep(.015,.10,p);
    reveal=max(reveal,(1.-smoothstep(width,width+.012,dist))*open);
    rim=max(rim,exp(-abs(dist-width)*72.)*s);
    shade=max(shade,exp(-abs(dist-width)*20.)*s);
  }
  vec3 col=mix(old,nxt,reveal);
  col*=1.-shade*.15*(1.-reveal);
  col+=vec3(.74,.84,.88)*rim*.46;
  col+=vec3(.48,.025,.035)*rim*rim*.28;
  float mote=step(.965,h1(floor(uv*vec2(asp,1.)*90.)+floor(T*2.)))*rim;
  col+=vec3(.86,.91,1.)*mote*.35;
  return mix(col,nxt,smoothstep(.86,1.,p));
}

// K=15：死亡搁浅时间雨 —— 湿玻璃雨痕中，Odradek 橙色等高线自右向左扫描新地形
vec3 trTimefall(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  float colId=floor(uv.x*asp*95.);
  float rh=h1(vec2(colId,17.));
  vec2 rp=vec2(fract(uv.x*asp*95.),fract(uv.y*11.+T*3.2+rh*9.));
  float drop=smoothstep(.065,.008,abs(rp.x-.5))*smoothstep(.92,.12,rp.y)*step(.57,rh);
  vec3 old=SA(uv+vec2(0.,drop*.010*s));
  old=mix(old,vec3(luma(old))*vec3(.54,.62,.66),s*.52);
  float terrain=fbm3(uv*vec2(3.6,5.2)+vec2(0.,T*.025));
  float front=mix(1.18,-.18,e);
  float field=uv.x+(terrain-.5)*.105;
  float reveal=smoothstep(front-.055,front+.055,field)*smoothstep(0.,.07,p);
  vec3 nxt=SB(uv+vec2(0.,sin(uv.x*32.+T*1.4)*.0025*s));
  vec3 col=mix(old,nxt,reveal);
  float scan=exp(-abs(field-front)*42.)*s;
  float contour=1.-smoothstep(.025,.065,abs(fract(terrain*15.-p*2.)-.5));
  col+=vec3(1.,.48,.12)*(scan*.48+contour*reveal*s*.12);
  col+=vec3(.58,.76,.80)*drop*s*.24;
  col*=1.-drop*s*.10;
  return mix(col,nxt,smoothstep(.88,1.,p));
}

// K=16：塔图因风沙揭幕 —— 猩红残影碎成沙粒，热浪与横向风带露出双星荒漠
vec3 trDuneSand(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  float gust=fbm3(vec2(uv.x*3.-T*.22,uv.y*7.));
  float front=mix(-.22,1.22,e);
  float line=front+(gust-.5)*.17+sin(uv.y*15.+T*.5)*.018;
  float reveal=(1.-smoothstep(line-.035,line+.035,uv.x))*smoothstep(0.,.06,p);
  vec2 drift=vec2(s*.022*(gust-.5),0.);
  vec3 old=SA(uv+drift);
  old=mix(old,old*vec3(1.08,.72,.48),s*.38);
  vec3 nxt=SB(uv+vec2(0.,sin(uv.x*38.+T*1.8)*.0028*s));
  vec3 col=mix(old,nxt,reveal);
  float band=exp(-abs(uv.x-line)*10.)*s;
  vec2 sp=uv*vec2(asp*22.,130.)+vec2(-T*9.,0.);
  vec2 id=floor(sp), f=fract(sp)-.5;
  float h=h1(id);
  float grain=smoothstep(.42,.04,abs(f.y))*smoothstep(.48,.12,abs(f.x))*step(.56,h);
  float dust=band*(.32+.68*grain);
  vec3 sand=mix(vec3(.38,.16,.10),vec3(.88,.61,.34),gust);
  col=mix(col,sand,clamp(dust*.72,0.,.88));
  col+=vec3(1.,.73,.43)*exp(-abs(uv.x-line)*36.)*s*.22;
  return mix(col,nxt,smoothstep(.88,1.,p));
}

vec3 trans(vec2 uv){
  if(K<.5) return trPrismField(uv,P);
  if(K<1.5) return trHedron(uv,P,false);
  if(K<2.5) return trHiss(uv,P);
  if(K<4.5) return trGoldResonance(uv,P);
  if(K<6.5) return trAstral(uv,P);
  if(K<7.5) return trTide(uv,P);
  if(K<8.5) return trSingularity(uv,P);
  if(K<9.5) return trHedron(uv,P,true);
  if(K<10.5) return trAllOut(uv,P);
  if(K<11.5) return trBarrel(uv,P);
  if(K<12.5) return trJoker(uv,P);
  if(K<13.5) return trMatrix(uv,P);
  if(K<14.5) return trInsight(uv,P);
  if(K<15.5) return trTimefall(uv,P);
  return trDuneSand(uv,P);
}

// 全站后处理 FXAA 抗锯齿：顺着亮度边缘方向亚像素平滑，彻底抹除所有斜边、地平线与 3D 轮廓锯齿
vec3 fxaa(vec2 uv){
  vec2 px=1./R;
  vec3 cM=SB(uv);
  vec3 cNW=SB(uv+vec2(-px.x, px.y));
  vec3 cNE=SB(uv+vec2( px.x, px.y));
  vec3 cSW=SB(uv+vec2(-px.x,-px.y));
  vec3 cSE=SB(uv+vec2( px.x,-px.y));
  float lM=luma(cM), lNW=luma(cNW), lNE=luma(cNE), lSW=luma(cSW), lSE=luma(cSE);
  float lMin=min(lM,min(min(lNW,lNE),min(lSW,lSE)));
  float lMax=max(lM,max(max(lNW,lNE),max(lSW,lSE)));
  if(lMax-lMin < max(.035, lMax*.09)) return cM;
  vec2 dir=vec2(-((lNW+lNE)-(lSW+lSE)), ((lNW+lSW)-(lNE+lSE)));
  float dirReduce=max((lNW+lNE+lSW+lSE)*.03125, .0078125);
  float rcpDirMin=1./(min(abs(dir.x),abs(dir.y))+dirReduce);
  dir=clamp(dir*rcpDirMin, vec2(-4.), vec2(4.))*px;
  vec3 rgbA=.5*(SB(uv+dir*(1./3.-.5))+SB(uv+dir*(2./3.-.5)));
  vec3 rgbB=rgbA*.5+.25*(SB(uv+dir*-.5)+SB(uv+dir*.5));
  float lB=luma(rgbB);
  return (lB<lMin || lB>lMax) ? rgbA : rgbB;
}

void main(){
  vec2 uv=gl_FragCoord.xy/R;
  vec3 c= P<=0. ? fxaa(uv) : trans(uv);
  vec2 v=(uv-.5)*vec2(1.,.86);
  c*=1.-.18*pow(length(v)*1.25,2.2);
  c+=(h1(uv*R+fract(T*7.)*91.)-.5)*.016;
  gl_FragColor=vec4(c,1.);
}`;

/* ── WebGL ─────────────────────── */
const cv = $('#stage'), plate = $('.plate');
const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const IMGS = [
  'film/snow.webp',
  'film/wind.webp',
  'film/gold.webp',
  'film/house.webp',
  'film/lake.webp',
  'film/bond.webp',
  'film/strand.webp',
  'film/cyber.webp',
  'film/lake_dark.webp',
  'film/bond.webp',
  'film/p5r.webp',
  'film/snow_d.webp',
  'film/wind_d.webp',
  'film/gold_d.webp',
  'film/house_d.webp',
  'film/lake_d.webp',
  'film/bond_d.webp',
  'film/strand_d.webp',
  'film/cyber_d.webp',
  'film/p5r_d.webp',
  'film/blood.webp',
  'film/blood_moon.webp',
  'film/blood_d.webp',
  'film/tatooine.webp',
  'film/tatooine_d.webp',
  'film/joker.webp',
  'film/endurance.webp'
];
const DEPTH_START = 10;
const SCENE_TEX = { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 6: 5, 7: 20, 8: 6, 9: 7, 10: 10, 11: 23 };
const SCENE_TEX2 = { 4: 8, 5: 26, 7: 21 };
const SCENE_DEPTH = { 0: 11, 1: 12, 2: 13, 3: 14, 4: 15, 6: 16, 7: 22, 8: 17, 9: 18, 10: 19, 11: 24 };
const aspects = [
  16 / 9, 1600 / 680, 16 / 9, 16 / 9, 16 / 9, 1.6, 16 / 9, 16 / 9,
  16 / 9, 1.6, 16 / 9,
  16 / 9, 1600 / 680, 16 / 9, 16 / 9, 16 / 9, 1.6, 16 / 9, 16 / 9, 16 / 9,
  16 / 9, 16 / 9, 16 / 9,
  16 / 9, 16 / 9,
  1900 / 300,
  1
];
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
  const u = {};
  'R T S P K M Q L C H U I V G W AS AS2 tv tv2 td ta tb TR TA'.split(' ').forEach(n => {
    u[n] = gl.getUniformLocation(p, n) || gl.getUniformLocation(p, n + '[0]');
  });
  return { p, u };
}
function mkTex(initRgb = [20, 20, 24]) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(initRgb));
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
  const fmt = i >= 26 ? gl.RGBA : gl.RGB;
  gl.texImage2D(gl.TEXTURE_2D, 0, fmt, fmt, gl.UNSIGNED_BYTE, im);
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
    IMGS.forEach((_, i) => { imgTex.push(mkTex(i >= DEPTH_START ? [107, 107, 107] : [20, 20, 24])); uploadImage(i); });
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
  im.src = src + '?v=22';
});

/* ── 尺寸与动态 Retina 超清渲染（DRS） ─── */
let heavyScale = coarse ? .62 : .90;
const heavy = i => i === HOLE;
const capEl = $('.cap'), noteEl = $('#note'), hintEl = $('.hint');
const manuscriptEl = $('#manuscript'), msCountEl = $('#msCount'), dilationEl = $('#dilation');
let lastInteractAt = 0;

const FALLBACK_BG = [
  'url(film/snow.webp?v=16)',
  'url(film/wind.webp?v=16)',
  'url(film/gold.webp?v=19)',
  'url(film/house.webp?v=16)',
  'url(film/lake.webp?v=16)',
  'radial-gradient(circle at 50% 50%, #f5b96b 0%, #5c260a 22%, #070508 55%, #020204 100%)',
  'url(film/bond.webp?v=16)',
  'url(film/blood.webp?v=16)',
  'url(film/strand.webp?v=16)',
  'url(film/cyber.webp?v=16)',
  'linear-gradient(135deg, #241018 0%, #4a0f14 45%, #151019 100%)',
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
    budget = (highRes ? 2.65e6 : 1.15e6) * heavyScale;
  } else {
    budget = highRes ? 4.2e6 : 2.3e6;
  }
  if (inTransition) budget *= heavy(i) ? .55 : .78;
  const sc = Math.min(dpr, Math.sqrt(budget / (w * h)));
  return [Math.max(2, Math.round(w * sc)), Math.max(2, Math.round(h * sc))];
}
function resize() {
  const [w, h] = plateSize(), dpr = Math.min(devicePixelRatio || 1, 2);
  const sc = Math.min(dpr, Math.sqrt(4.2e6 / (w * h)));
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
const trailXY = new Float32Array(16);
const trailAge = new Float32Array(8);
for (let i = 0; i < 8; i++) { trailXY[i * 2] = 0.5; trailXY[i * 2 + 1] = 0.5; trailAge[i] = 0; }
const snowClick = { u: 0.5, v: 0.5 };
const gracePos = { u: 0.68, v: 0.26, tu: 0.68, tv: 0.26, planted: 0, plantedTarget: 0 };
let holdingHouse = false, purify = 0;
let lakeAwaken = 0, lakeAwakenNotified = false;
const holeOrbit = { yaw: 0, pit: 0, tYaw: 0, tPit: 0 };
let bondWash = 0, bondWashTarget = 0, bondFlash = 0;
let bloodClear = 0, bloodClearTarget = 0;
let scanWave = 0, scanActive = false;
const scanPos = { u: 0.5, v: 0.35 };
let cyberBreach = 0, cyberBreachActive = false;
const cyberPos = { u: 0.5, v: 0.5 };
let duneDusk = 0, duneDuskTarget = 0, duneDir = 1;
let p5Punch = 0;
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
  firedBond: false,
  clearedBlood: false,
  scannedStrand: false,
  pulsedCyber: false,
  allOut: false,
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
  if (i === 0) { ix = snowClick.u; iy = snowClick.v; }
  else if (i === 2) { ix = gracePos.u; iy = gracePos.v; gVal = gracePos.planted; }
  else if (i === HOUSE) { gVal = purify; }
  else if (i === LAMP) { ix = mouse.u; iy = mouse.v; gVal = lakeAwaken; }
  else if (i === HOLE) { ix = holeOrbit.yaw; iy = holeOrbit.pit; }
  else if (i === BOND) { gVal = bondWash; }
  else if (i === BLOOD) { gVal = bloodClear; }
  else if (i === STRAND) { ix = scanPos.u; iy = scanPos.v; gVal = scanWave; }
  else if (i === CYBER) { ix = cyberPos.u; iy = cyberPos.v; gVal = cyberBreach; }
  else if (i === P5R) { gVal = p5Punch; }
  else if (i === DUNE) { gVal = duneDusk; }

  gl.uniform2f(P.u.I, ix, iy);
  gl.uniform2f(P.u.V, strokeVel.x, strokeVel.y);
  gl.uniform1f(P.u.G, gVal);
  gl.uniform1f(P.u.W, i === BOND ? bondFlash : 0);
  if (P.u.TR) gl.uniform2fv(P.u.TR, trailXY);
  if (P.u.TA) gl.uniform1fv(P.u.TA, trailAge);

  const texIdx = SCENE_TEX[i];
  if (texIdx !== undefined) {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, imgTex[texIdx]);
    gl.uniform1i(P.u.tv, 0); gl.uniform1f(P.u.AS, aspects[texIdx]);
  }
  const tex2Idx = SCENE_TEX2[i];
  if (tex2Idx !== undefined && P.u.tv2) {
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, imgTex[tex2Idx]);
    gl.uniform1i(P.u.tv2, 1);
    if (P.u.AS2) gl.uniform1f(P.u.AS2, aspects[tex2Idx]);
  }
  const depthIdx = SCENE_DEPTH[i];
  if (depthIdx !== undefined && P.u.td) {
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, imgTex[depthIdx]);
    gl.uniform1i(P.u.td, 2);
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
const aoEl = $('#aoTitle');
let aoTimer = 0;
const awEl = $('#awTitle');
const cyberEggEl = $('#cyberEgg');
let awTimer = 0;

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
  for (let k = 0; k < 8; k++) { trailXY[k * 2] = mouse.u; trailXY[k * 2 + 1] = mouse.v; trailAge[k] = 0; }
  if (n !== LAMP) { activeManuscript = -1; manuscriptEl.classList.remove('on'); }
  if (n !== CYBER) cyberEggEl.classList.remove('on');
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
  if (awEl) {
    if (n !== LAMP) { clearTimeout(awTimer); awEl.classList.remove('go'); }
    else if (prev !== LAMP) {
      clearTimeout(awTimer);
      awEl.classList.remove('go');
      void awEl.offsetWidth;
      awEl.classList.add('go');
      awTimer = setTimeout(() => awEl.classList.remove('go'), 2700);
    }
  }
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
  // 8 点光标轨迹保持空间弧线定格，仅随时间柔和消融（驱动 01 墨刃刀风 / 02 指引之风 / 03 赐福提灯 / 09 Kiroshi 义眼）
  trailXY[0] += (mouse.u - trailXY[0]) * (reduce ? 1 : .38);
  trailXY[1] += (mouse.v - trailXY[1]) * (reduce ? 1 : .38);
  for (let k = 0; k < 8; k++) {
    trailAge[k] = Math.max(0, trailAge[k] - dtSec * (0.95 + k * 0.08));
  }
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
      note('（海伦德棱镜撕开太古屋——纯白灵界与倒悬黑金字塔显现。）', 3600);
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
  bondWash += (bondWashTarget - bondWash) * .045;
  bondFlash = Math.max(0, bondFlash - dtSec * 3.4);
  bloodClear += (bloodClearTarget - bloodClear) * .068;
  p5Punch = Math.max(0, p5Punch - dtSec * 1.7);
  if (scanActive) {
    scanWave += dtSec * 1.05;
    if (scanWave >= 1.68) { scanActive = false; scanWave = 0; }
  }
  if (cyberBreachActive) {
    cyberBreach += dtSec * 1.22;
    if (cyberBreach >= 1.78) { cyberBreachActive = false; cyberBreach = 0; }
  }
  const awakenTarget = dossier.manuscripts.size >= 3 ? 1 : 0;
  lakeAwaken += (awakenTarget - lakeAwaken) * (reduce ? 1 : .045);
  updateDarkPlaceManuscript();

  body.classList.toggle('lamp-off', !lampOn && cur === LAMP);
  if (ok && cur !== INTRO && (cur !== WORKS || busy)) {
    if (busy && (kind < 8.5 || kind >= 9.5)) renderScene(0, sA, now, true);
    renderScene(1, sB, now, busy);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
    gl.useProgram(trans.p); const u = trans.u;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, (busy && (kind < 8.5 || kind >= 9.5)) ? fbos[0].t : fbos[1].t); gl.uniform1i(u.ta, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fbos[1].t); gl.uniform1i(u.tb, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, imgTex[25] || imgTex[0]); gl.uniform1i(u.tv, 2);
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
  '风雪还没停', '那阵风吹过草海', '神之门的圣光还在', '太古屋里有回声',
  '巨釜湖的灯灭了', '视界外的光', '枪响之后玻璃碎裂', '苍白血月升起来了', '倒悬虹落在云里',
  '夜之城的雨还在下', '总攻击的残影还在闪', '双日落进沙海了'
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

  if (cur === CYBER && !busy) {
    const near = Math.hypot(mouse.u - .50, mouse.v - .40) < .16 && !body.classList.contains('zen');
    cyberEggEl.classList.toggle('on', near);
  }

  const dx = (e.clientX - lastPtrX) / Math.max(1, innerWidth);
  const dy = -(e.clientY - lastPtrY) / Math.max(1, innerHeight);
  lastPtrX = e.clientX; lastPtrY = e.clientY;
  const moveStep = Math.hypot(dx, dy);
  if (moveStep > 0.004 && cur >= 0 && cur < NS && !busy) {
    const distFromHead = Math.hypot(mouse.u - trailXY[2], mouse.v - trailXY[3]);
    if (distFromHead > 0.018 || trailAge[1] < 0.05) {
      for (let k = 7; k >= 1; k--) {
        trailXY[k * 2] = trailXY[(k - 1) * 2];
        trailXY[k * 2 + 1] = trailXY[(k - 1) * 2 + 1];
        trailAge[k] = trailAge[k - 1] * 0.94;
      }
    }
    trailXY[0] = mouse.u;
    trailXY[1] = mouse.v;
    trailAge[0] = Math.min(1, 0.72 + moveStep * 14);
    if (cur === 0 && moveStep > 0.008) {
      strokeVel.x = Math.max(-1.4, Math.min(1.4, strokeVel.x + dx * 4.5));
      strokeVel.y = Math.max(-1.4, Math.min(1.4, strokeVel.y + dy * 4.5));
      dossier.slashedSnow = true;
    }
  }

  if (cur === 1 && !busy) {
    strokeVel.x = Math.max(-1.4, Math.min(1.4, strokeVel.x + dx * 4.8));
    strokeVel.y = Math.max(-1.0, Math.min(1.0, strokeVel.y + dy * 3.8));
    if (moveStep > 0.012) dossier.steeredWind = true;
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
  mouse.u = e.clientX / Math.max(1, innerWidth);
  mouse.v = 1 - e.clientY / Math.max(1, innerHeight);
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
    const lx = asp < .85 ? asp * .11 : Math.min(.54, asp * .33);
    const cordX = lx + .048;
    const nearCord = Math.abs(nx - cordX) < (asp < .85 ? .16 : .20) && ny > -.14 && ny < .48;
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
        : '（你拉灭了台灯。移动手电光束烧穿现实、透视暗界并寻字。）');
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
    note('（希斯驻波穿过太古屋巨厅。长按画面以海伦德撕开纯白灵界。）');
    requestRender();
    return;
  }
  if (cur === 0) {
    snowClick.u = u; snowClick.v = v;
    impulseTarget = Math.min(1, impulseTarget + 0.55);
    dossier.slashedSnow = true;
    note('（寒锋出鞘，破开风雪。滑动鼠标可挥出墨刃刀风。）', 2400);
    requestRender();
    return;
  }
  if (cur === 1) {
    impulseTarget = Math.min(1, impulseTarget + 0.42);
    dossier.steeredWind = true;
    note('（指引之风拂过彼岸花海。移动鼠标可弯曲油画笔触。）', 2400);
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
    note('（赐福已锚定——指引光弧正指向神之门。移动鼠标可提灯照亮遗迹。）', 2600);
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
  if (cur === BOND) {
    lastInteractAt = performance.now();
    bondFlash = 1;
    bondWashTarget = bondWashTarget > .5 ? 0 : 1;
    impulseTarget = Math.min(1, impulseTarget + 0.5);
    dossier.firedBond = true;
    note(bondWashTarget > .5
      ? '（枪响。子弹击穿画面，玻璃碎裂。）'
      : '（血幕退去，枪管白圈恢复平静。再次点击可开枪。）', 2800);
    requestRender();
    return;
  }
  if (cur === BLOOD) {
    lastInteractAt = performance.now();
    impulseTarget = Math.min(1, impulseTarget + 0.38);
    bloodClearTarget = bloodClearTarget < .35 ? .52 : bloodClearTarget < .90 ? 1.0 : 0.0;
    dossier.clearedBlood = true;
    note(bloodClearTarget > .85
      ? '（灵视洞开——天幕背后的苍白血月彻底显现。再次点击可退回雅南雾巷。）'
      : bloodClearTarget > .2
        ? '（灵视渐升，血月正从雅南灰雾背后浮现……继续点击或拖拽彻底揭开。）'
        : '（血月隐去，雅南退回苍白雾巷。）', 2800);
    requestRender();
    return;
  }
  if (cur === STRAND) {
    lastInteractAt = performance.now();
    scanPos.u = u; scanPos.v = v; scanWave = 0.01; scanActive = true;
    impulseTarget = Math.min(1, impulseTarget + 0.34);
    dossier.scannedStrand = true;
    note('（Odradek 3D 地形扫描波沿冰岛山脊与河谷展开。）', 2600);
    requestRender();
    return;
  }
  if (cur === CYBER) {
    lastInteractAt = performance.now();
    cyberPos.u = u; cyberPos.v = v; cyberBreach = 0.01; cyberBreachActive = true;
    impulseTarget = Math.min(1, impulseTarget + 0.42);
    dossier.pulsedCyber = true;
    note('（黑墙侵入波扫过荒坂塔与夜之城。移动光标可用 Kiroshi 义眼透视线框。）', 2800);
    requestRender();
    return;
  }
  if (cur === P5R) {
    lastInteractAt = performance.now();
    p5Punch = 1;
    impulseTarget = Math.min(1, impulseTarget + 0.62);
    dossier.allOut = true;
    if (aoEl) {
      clearTimeout(aoTimer);
      aoEl.classList.remove('off');
      aoEl.classList.add('go');
      aoTimer = setTimeout(() => {
        aoEl.classList.remove('go');
        aoEl.classList.add('off');
      }, 1200);
    }
    note('（ALL-OUT ATTACK！总攻击终结画面定格，漫画速度线旋开。）', 2600);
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
  else if (k === '0') go(DUNE);
});
$$('[data-go]').forEach(b => b.addEventListener('click', () => {
  lockUntil = 0;
  const n = +b.dataset.go;
  if (cur === INTRO && n === 0) return send();
  go(n);
}));
$('#mobPrev')?.addEventListener('click', () => { lockUntil = 0; step(-1); });
$('#mobNext')?.addEventListener('click', () => { lockUntil = 0; step(1); });
$('.skip').addEventListener('click', e => { e.preventDefault(); go(WORKS); });

/* ── 观察者异象档案 + 记忆锚点样片胶片预览带 ─────────────────────── */
const observerEl = $('#observer');
function tickObserver() {
  const secs = Math.floor((performance.now() - bornAt) / 1000);
  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');

  const badges = [
    ['墨刃割雪', dossier.slashedSnow],
    ['拂风弯画', dossier.steeredWind],
    ['赐福指引', dossier.plantedGrace],
    ['撕开纯白灵界', dossier.purifiedHouse],
    ['烧穿暗界', dossier.toggledLamp],
    ['暗界手稿 ' + dossier.manuscripts.size + '/3', dossier.manuscripts.size > 0],
    ['环绕黑洞', dossier.orbitedHole],
    ['枪口血洗', dossier.firedBond],
    ['灵视现血月', dossier.clearedBlood],
    ['3D Odradek 扫描', dossier.scannedStrand],
    ['黑墙侵入', dossier.pulsedCyber],
    ['总攻击终结', dossier.allOut],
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
