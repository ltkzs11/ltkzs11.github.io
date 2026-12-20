(() => {
'use strict';
/* ============================================================
   聊天框战神 —— 一间白屋子，七幕全幅画幕，海伦德与希斯共振转场。
   0 风雪（影之刃零）  1 疾风（对马岛之魂）  2 赐福（艾尔登法环）
   3 太古屋（控制）    4 灯（心灵杀手）      5 视界（星际穿越）
   6 双星落（星球大战） 7 作品
   ============================================================ */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const body = document.body;

const CAPS = [
  ['风雪夜归人', '影之刃零', 'Snow falls. The blade returns.', '点击画面 · 唤起剑风'],
  ['千里快哉风', '对马岛之魂', 'A thousand miles of wind.', '点击画面 · 引动长风'],
  ['赐 福', '艾尔登法环', 'Grace, ahead.', '点击画面 · 点亮赐福'],
  ['太古屋', '控制', 'The Oldest House is bigger on the inside.', '点击画面 · 触发共振'],
  ['灯', '心灵杀手', "It's not a lake. It's an ocean.", '点击右侧灯绳 · 开关台灯'],
  ['视 界', '星际穿越', 'Beyond the event horizon.', '点击画面 · 凝望奇点'],
  ['双星落', '星球大战', 'Two suns set over Tatooine.', '点击画面 · 扬起沙风']
];
const NS = 7, WORKS = 7, HOUSE = 3, LAMP = 4, HOLE = 5, DUNE = 6, INTRO = -1;
// 相邻幕之间的异象几何共振转场：
// 0-1 海伦德棱体(1) | 1-2 黄金共振环(4) | 2-3 希斯裂隙(2)
// 3-4 暗潮共振(7)   | 4-5 奇点共振(8)   | 5-6 星界回廊(6)
// 跨幕任意跳转：谐振晶面场(0)
const KIND = [1, 4, 2, 7, 8, 6];

const COMMON = `
precision highp float;
uniform vec2 R; uniform float T; uniform float P; uniform float K;
uniform vec2 M; uniform float Q; uniform float L; uniform float C; uniform float H; uniform float U;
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
vec3 cover(sampler2D s,float ta,vec2 uv,float z,vec2 pan){
  float a=R.x/R.y; vec2 c=uv-.5;
  if(a>ta) c.y*=ta/a; else c.x*=a/ta;
  c=c/z+pan; return texture2D(s,clamp(c+.5,.001,.999)).rgb;
}
`;

const SCENES = [
`/* 0 风雪（影之刃零）：水墨风雪意境——轻微写意晕染、斜掠刀风雪线、前景虚化雪瓣 */
float streak(vec2 uv,float sc,float sp,float sz,float dr,float seed){
  float asp=R.x/R.y;
  vec2 p=uv*vec2(asp,1.)*sc;
  float gust=1.+U*1.8;
  p.y+=T*sp*gust; p.x+=T*sp*dr*gust+sin(T*.45+p.y*.3+seed)*.28;
  vec2 id=floor(p), f=fract(p)-.5;
  float h=h1(id+seed);
  vec2 o=(h2(id+seed+3.1)-.5)*.68;
  vec2 d=rot(f-o,-.42);
  d.x*=1.8+U*1.5; d.y*=.68;
  return smoothstep(sz,sz*.1,length(d))*step(.38,h);
}
vec3 sSnow(vec2 uv){
  float z=1.06+.03*(.5+.5*sin(T*.04));
  vec2 pan=vec2(.014*sin(T*.035),0.)+M*.012;
  vec3 c0=cover(tv,AS,uv,z,pan);
  vec2 dir=vec2(.0038,-.0022)*(1.+U*.8);
  vec3 c=(c0*.44 + cover(tv,AS,uv+dir,z,pan)*.22 + cover(tv,AS,uv-dir,z,pan)*.22
        + cover(tv,AS,uv+dir*2.2,z,pan)*.06 + cover(tv,AS,uv-dir*2.2,z,pan)*.06);
  // 水墨明暗与冷青色调
  float lum=luma(c);
  float edge=length(cover(tv,AS,uv+vec2(.003,0.),z,pan)-cover(tv,AS,uv-vec2(.003,0.),z,pan));
  c=mix(vec3(lum),c,.68)*vec3(.92,.98,1.08);
  c=mix(c,c*.55,smoothstep(.08,.28,edge)*.35);
  // 寒雾游移
  float fog=fbm(vec2(uv.x*2.2-T*.085,uv.y*2.8+T*.02));
  float fog2=fbm3(vec2(uv.x*4.5-T*.16,uv.y*3.5));
  c=mix(c,vec3(.78,.86,.95),smoothstep(.45,.95,fog)*.18*smoothstep(.85,.1,uv.y));
  c+=vec3(.7,.82,.96)*fog2*.06*(1.+U*.9);
  // 三层风雪（柔焦近景雪瓣 + 中景斜风雪线 + 远景细雪）
  float s=streak(uv,15.,.92,.034,.62,1.)*.32
         +streak(uv,8.2,.76,.040,.66,9.)*.54
         +streak(uv,3.6,.56,.050,.72,21.)*.52;
  c+=vec3(.93,.97,1.)*s*(.85+.15*sin(T*.3));
  // 剑风冷芒（点击触发）
  float slash=exp(-abs((uv.y-.52)-(uv.x-.5)*.28)*26.)*smoothstep(0.,1.,U)*sin(uv.x*3.14159);
  c+=vec3(.85,.94,1.)*slash*.28;
  return aces(c*1.08);
}
void main(){ gl_FragColor=vec4(sSnow(gl_FragCoord.xy/R),1.); }
`,
`/* 1 疾风（对马岛之魂）：印象派油画笔触 + 指引长风丝带 + 翻涌芒草与落叶 */
vec3 img(vec2 u){ return cover(tv,AS,u,1.05,M*.009); }
float wang(vec2 u){ return .12+(fbm3(u*1.5+vec2(-T*.05,T*.02))-.5)*.72; }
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
    float wave=sin(cu.x*8.-T*(2.+U*1.5)+cu.y*5.+h.x*.8);
    float a=wang(cu)*(1.-grass*.5)+grass*(.24+wave*.34);
    vec2 d=rot(q-cq,a);
    float Ls=1.08+h.y*.72, Ws=.3+h.x*.14;
    vec2 e=d/vec2(Ls,Ws);
    float m=smoothstep(1.,.55,dot(e,e));
    if(m<=.001) continue;
    vec3 sc=img(cu);
    sc*=.92+.16*h.y;
    sc*=1.+grass*.22*smoothstep(.52,1.,wave);
    sc*=.95+.05*sin(e.y*9.+h.x*30.);
    float pr=h1(id+seed+7.3);
    if(pr>p1){ p2=p1; m2=m1; c2=c1; p1=pr; m1=m; c1=sc; }
    else if(pr>p2){ p2=pr; m2=m; c2=sc; }
  }
  vec3 r=mix(base,c2,m2*detail); return mix(r,c1,m1*detail);
}
float leaf(vec2 uv,float sc,float sp,float seed){
  vec2 p=uv*vec2(R.x/R.y,1.)*sc; p.x-=T*sp*(1.+U*.9); p.y+=sin(T*1.05+p.x*.65+seed)*.38;
  vec2 id=floor(p), f=fract(p)-.5; float h=h1(id+seed);
  vec2 o=(h2(id+seed+2.)-.5)*.62; vec2 d=rot(f-o,T*2.2+h*6.); d.x*=.42;
  return smoothstep(.072,.018,length(d))*step(.88,h);
}
float windRibbon(vec2 uv,float y0,float amp,float freq,float sp){
  float y=y0+sin(uv.x*freq-T*sp+y0*9.)*amp+fbm3(vec2(uv.x*2.-T*.3,y0*4.))*.04;
  float ribbon=exp(-pow((uv.y-y)*48.,2.));
  float dash=smoothstep(.15,.85,sin(uv.x*4.5-T*sp*1.4+y0*15.));
  return ribbon*dash*smoothstep(0.,.18,uv.x)*smoothstep(1.,.82,uv.x);
}
vec3 sWind(vec2 uv){
  vec3 c=img(uv);
  vec2 dx=vec2(.006,0.), dy=vec2(0.,.008);
  float k=length(img(uv+dx)-img(uv-dx))+length(img(uv+dy)-img(uv-dy));
  c=strokes(uv,c,.034,1.,1.);
  c=strokes(uv,c,.019,9.,1.);
  c=strokes(uv,c,.0095,23.,smoothstep(.04,.18,k));
  // 对马岛标志性的指引白金风缕
  float wr=windRibbon(uv,.66,.05,4.2,1.5)+windRibbon(uv,.48,.06,3.4,1.8)*.85+windRibbon(uv,.31,.045,5.,2.1)*.7;
  c+=vec3(.96,.95,.9)*wr*(.24+U*.38);
  float l=leaf(uv,7.,1.45,3.)+leaf(uv,4.,1.05,11.)*.85;
  c=mix(c,vec3(.98,.74,.34),clamp(l*.9,0.,1.));
  c=mix(vec3(luma(c)),c,1.18);
  c=c*.94+.045;
  c*=.97+.03*vn(gl_FragCoord.xy*.35);
  return c;
}
void main(){ gl_FragColor=vec4(sWind(gl_FragCoord.xy/R),1.); }
`,
`/* 2 赐福（艾尔登法环）：油画朦胧质感 + 黄金树体积圣光 + 赐福指引金缕与上升金尘 */
vec3 sGold(vec2 uv){
  float z=1.04+.03*(.5+.5*sin(T*.035));
  vec2 pan=M*.01;
  vec3 c0=cover(tv,AS,uv,z,pan);
  // 轻微古典油画柔焦晕染，与对马岛写意呼应
  vec2 o1=vec2(.0032,.0022), o2=vec2(-.0026,.0034);
  vec3 c=c0*.48+cover(tv,AS,uv+o1,z,pan)*.15+cover(tv,AS,uv-o1,z,pan)*.15
         +cover(tv,AS,uv+o2,z,pan)*.11+cover(tv,AS,uv-o2,z,pan)*.11;
  float asp=R.x/R.y;
  vec2 d=(uv-vec2(.38,1.06))*vec2(asp,1.);
  float ang=atan(d.x,-d.y), r=length(d);
  float rays=fbm3(vec2(ang*6.5,T*.09))*fbm3(vec2(ang*17.+3.,-T*.14));
  float bloom=pow(rays,1.55)*(.68+U*.55)*smoothstep(1.4,.12,r);
  c+=vec3(1.,.82,.42)*bloom*(.45+.55*luma(c));
  // 赐福指引流光弧线
  float arcY=.36+.14*sin(uv.x*3.6-T*.35)+.04*fbm3(vec2(uv.x*4.-T*.5,2.));
  float grace=exp(-pow((uv.y-arcY)*28.,2.))*smoothstep(.1,.55,uv.x)*smoothstep(.95,.55,uv.x);
  c+=vec3(1.,.86,.48)*grace*(.26+U*.48)*(.75+.25*sin(uv.x*16.-T*3.));
  // 双层上升金尘
  for(int k=0;k<2;k++){
    float sc=k==0?7.5:13.5;
    vec2 p=uv*vec2(asp,1.)*sc; p.y-=T*(k==0?.18:.28)*(1.+U*.6); p.x+=sin(p.y*.55+T*.35+float(k)*4.)*.24;
    vec2 id=floor(p), f=fract(p)-.5; float h=h1(id+31.+float(k)*17.);
    float m=smoothstep(.085,0.,length(f-(h2(id)-.5)*.62))*step(.78,h)*(.5+.5*sin(T*2.4+h*40.));
    c+=vec3(1.,.84,.48)*m*(k==0?.65:.42)*(1.+U*.7);
  }
  c*=.98+.02*sin(T*.6);
  return aces(c*1.06);
}
void main(){ gl_FragColor=vec4(sGold(gl_FragCoord.xy/R),1.); }
`,
`/* 3 太古屋（控制 Control）：粗野主义巨柱殿堂 + 倒悬黑金字塔 + 希斯猩红共振 + 悬浮巨石与凝视者 */
float bx(vec3 ro, vec3 rd, vec3 c, vec3 h, out vec3 n){
  vec3 m=1./rd; vec3 n1=m*(ro-c); vec3 k=abs(m)*h;
  vec3 t1=-n1-k, t2=-n1+k;
  float tN=max(max(t1.x,t1.y),t1.z), tF=min(min(t2.x,t2.y),t2.z);
  if(tN>tF||tF<0.) return -1.;
  n = tN>0. ? -sign(rd)*step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz) : sign(rd)*step(t2.yzx,t2.xyz)*step(t2.zxy,t2.xyz);
  return tN>0.?tN:tF;
}
float sph(vec3 ro, vec3 rd, vec3 c, float r){
  vec3 oc=ro-c; float b=dot(oc,rd); float cc=dot(oc,oc)-r*r; float h=b*b-cc;
  if(h<0.) return -1.; h=sqrt(h); float t=-b-h; return t>0.?t:-1.;
}
float cap3(vec3 ro, vec3 rd, vec3 a, vec3 b, float r){
  vec3 ba=b-a, oa=ro-a;
  float baba=dot(ba,ba), bard=dot(ba,rd), baoa=dot(ba,oa);
  float rda=dot(rd,oa), oaoa=dot(oa,oa);
  float AA=baba-bard*bard, BB=baba*rda-baoa*bard, CC=baba*oaoa-baoa*baoa-r*r*baba;
  float hh=BB*BB-AA*CC;
  if(hh>0.){
    float t=(-BB-sqrt(hh))/AA; float y=baoa+t*bard;
    if(y>0.&&y<baba) return t;
    vec3 oc=ro-(y<0.?a:b); float b2=dot(oc,rd); float c2=dot(oc,oc)-r*r; float hd=b2*b2-c2;
    if(hd>0.){ t=-b2-sqrt(hd); if(t>0.) return t; }
  }
  return -1.;
}
vec3 sHouse(vec2 uv){
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  // 希斯共振微颤（点击时加强）
  float pulse=H;
  vec2 pWarp=p+vec2(sin(p.y*22.-T*9.),cos(p.x*18.+T*7.))*.004*pulse;
  vec3 ro=vec3(M.x*.22,1.62+M.y*.08,8.4);
  vec3 fw=normalize(vec3(M.x*.04,.01+M.y*.02,-1.));
  vec3 rt=normalize(cross(vec3(0,1,0),fw)), up=cross(fw,rt);
  vec3 rd=normalize(pWarp.x*rt+pWarp.y*up+1.12*fw);

  float t=1e9; vec3 n=vec3(0,1,0); vec3 alb=vec3(.04); float em=0.; float matId=0.;
  vec3 q; vec3 nn; float tt;

  // 红毯地面与反光大理石边
  if(rd.y<-.001){
    tt=-ro.y/rd.y; q=ro+rd*tt;
    if(abs(q.x)<5.8&&q.z>-4.&&q.z<11.&&tt<t){
      t=tt; n=vec3(0,1,0); matId=1.;
      float inCarp=smoothstep(1.95,1.8,abs(q.x));
      float carpTex=fbm3(q.xz*vec2(4.,10.))*.5+.5;
      float tile=smoothstep(.02,.04,abs(fract(q.x*.6)-.5))*smoothstep(.02,.04,abs(fract(q.z*.6)-.5));
      alb=mix(vec3(.032,.034,.04)*(.8+.2*tile),vec3(.22,.018,.024)*(.7+.5*carpTex),inCarp);
    }
  }
  // 粗野主义混凝土天花板与长条冷白顶灯
  if(rd.y>.001){
    tt=(4.6-ro.y)/rd.y; q=ro+rd*tt;
    if(abs(q.x)<5.8&&q.z>-4.&&q.z<11.&&tt<t){
      t=tt; n=vec3(0,-1,0); matId=2.;
      alb=vec3(.028,.03,.036);
      float strip=step(abs(q.x),1.35)*step(.55,fract(q.z*.32));
      if(strip>.5 && q.z>-.5 && q.z<7.2){
        alb=vec3(.92,.88,.84);
        em=1.3*(.65+.35*fbm3(vec2(q.x*5.,T*6.)));
      }
    }
  }
  // 左右粗野主义混凝土壁
  if(abs(rd.x)>.001){
    float sx=rd.x<0.?-5.8:5.8;
    tt=(sx-ro.x)/rd.x; q=ro+rd*tt;
    if(q.y>0.&&q.y<4.6&&q.z>-4.&&q.z<11.&&tt<t){
      t=tt; n=vec3(-sign(rd.x),0,0); matId=2.;
      float slats=smoothstep(.04,.1,abs(fract(q.y*1.2)-.5));
      alb=vec3(.03,.032,.04)*(.75+.25*slats)*(.8+.35*fbm3(q.zy*1.4));
    }
  }
  // 尽头宏伟混凝土门框（中间敞开通往猩红深渊）
  if(rd.z<-.001){
    tt=(-2.2-ro.z)/rd.z; q=ro+rd*tt;
    if(abs(q.x)<5.8&&q.y>0.&&q.y<4.6&&tt<t){
      if(!(abs(q.x)<1.65&&q.y<3.4)){
        t=tt; n=vec3(0,0,1); matId=2.;
        alb=vec3(.022,.024,.032)*(.85+.3*fbm3(q.xy*1.6));
      }
    }
  }
  // 两侧粗野主义巨柱（冷灰清水混凝土与深红形成强烈冷暖对比）
  for(int i=0;i<6;i++){
    float fi=float(i);
    float side=mod(fi,2.)<1.?-1.:1.;
    float zz=-.4+floor(fi*.5)*2.5;
    vec3 c=vec3(side*3.25,2.3,zz);
    vec3 h=vec3(.48,2.3,.48);
    tt=bx(ro,rd,c,h,nn);
    if(tt>0.&&tt<t){ t=tt; n=nn; matId=2.; alb=vec3(.095,.102,.118)*(.84+.24*h1(vec2(fi,4.))); }
  }
  // 悬浮的粗野主义混凝土异象碎块
  for(int i=0;i<4;i++){
    float fi=float(i);
    float side=mod(fi,2.)<1.?-1.:1.;
    vec3 c=vec3(side*(2.15+.45*h1(vec2(fi,2.))), 1.35+.75*h1(vec2(fi,5.))+.12*sin(T*.7+fi*2.1), .8+fi*1.45);
    vec3 h=vec3(.22,.22,.22)*(.75+.5*h1(vec2(fi,8.)));
    tt=bx(ro,rd,c,h,nn);
    if(tt>0.&&tt<t){ t=tt; n=nn; matId=3.; alb=vec3(.11,.115,.13); }
  }

  // 走廊深处悬浮人形剪影（雕塑感肩线与垂落风衣轮廓，不再是胶囊火柴人）
  float fy=1.24+.07*sin(T*.75);
  vec3 fc=vec3(M.x*.18*(.45+pulse*.8), fy, -1.15+pulse*.85);
  tt=sph(ro,rd,fc+vec3(0.,.66,0.),.095);
  if(tt>0.&&tt<t){ t=tt; n=normalize(ro+rd*tt-(fc+vec3(0.,.66,0.))); matId=4.; alb=vec3(.04,.04,.05); }
  tt=cap3(ro,rd,fc+vec3(-.15,.46,0.),fc+vec3(.15,.46,0.),.065);
  if(tt>0.&&tt<t){ t=tt; vec3 hp=ro+rd*tt; n=normalize(hp-(fc+vec3(0.,.46,0.))); matId=4.; alb=vec3(.035,.035,.045); }
  tt=cap3(ro,rd,fc+vec3(0.,.06,0.),fc+vec3(0.,.47,0.),.115);
  if(tt>0.&&tt<t){ t=tt; vec3 hp=ro+rd*tt; n=normalize(vec3(hp.x-fc.x,0.,hp.z-fc.z)); matId=4.; alb=vec3(.03,.03,.04); }
  tt=cap3(ro,rd,fc+vec3(-.17,.14,0.),fc+vec3(-.14,.44,0.),.036);
  if(tt>0.&&tt<t){ t=tt; n=vec3(-1,0,.4); matId=4.; alb=vec3(.03,.03,.04); }
  tt=cap3(ro,rd,fc+vec3(.17,.14,0.),fc+vec3(.14,.44,0.),.036);
  if(tt>0.&&tt<t){ t=tt; n=vec3(1,0,.4); matId=4.; alb=vec3(.03,.03,.04); }
  tt=cap3(ro,rd,fc+vec3(-.055,-.30,0.),fc+vec3(-.04,.10,0.),.042);
  if(tt>0.&&tt<t){ t=tt; n=vec3(0,0,1); matId=4.; alb=vec3(.025,.025,.035); }
  tt=cap3(ro,rd,fc+vec3(.055,-.27,0.),fc+vec3(.04,.10,0.),.042);
  if(tt>0.&&tt<t){ t=tt; n=vec3(0,0,1); matId=4.; alb=vec3(.025,.025,.035); }

  // 猩红深渊背景 + 委员会倒悬黑金字塔 + 体积红雾
  vec3 col;
  if(t>1e8){
    vec2 bg=(pWarp-vec2(0.,.04));
    float mist=fbm(bg*3.6+vec2(0.,-T*.14));
    float mist2=fbm3(bg*7.-vec2(T*.08,T*.18));
    col=vec3(.34,.022,.024)*(.45+.75*mist) + vec3(.88,.11,.06)*exp(-length(bg*vec2(1.5,1.25))*3.8)*(.6+.5*mist2);
    // 倒悬黑金字塔（立体明暗棱面 + 底部冷红光环）
    vec2 py=bg-vec2(0.,.11+.012*sin(T*.6));
    float halfW=(py.y+.15)*.54;
    float inPyr=step(py.y,.25)*step(-.15,py.y)*step(abs(py.x),halfW);
    float facet=smoothstep(-.008,.008,py.x);
    vec3 pyrCol=mix(vec3(.012,.012,.016),vec3(.055,.026,.030),facet);
    float ridge=exp(-abs(py.x)*95.)*inPyr;
    float rimP=smoothstep(.010,0.,abs(abs(py.x)-halfW))*step(-.15,py.y)*step(py.y,.25);
    col=mix(col,pyrCol+vec3(.45,.10,.08)*ridge,inPyr);
    col+=vec3(1.,.24,.14)*rimP*.85;
  } else {
    vec3 pos=ro+rd*t;
    vec3 lp1=vec3(0.,4.3,3.5);
    vec3 lp2=vec3(0.,1.9,-3.8);
    vec3 l1=normalize(lp1-pos), l2=normalize(lp2-pos);
    float d1=max(dot(n,l1),0.), d2=max(dot(n,l2),0.);
    float att1=1./(1.+.038*dot(lp1-pos,lp1-pos));
    float att2=1./(1.+.065*dot(lp2-pos,lp2-pos));
    // 墙面水平模板纹理与角落环境光遮蔽
    float ao=smoothstep(0.,.65,pos.y)*smoothstep(0.,.5,4.6-pos.y);
    float board=matId>1.5 && matId<2.5 ? (.85+.15*smoothstep(.05,.15,abs(fract(pos.y*1.6)-.5))) : 1.;
    vec3 baseAlb=matId>1.5 && matId<2.5 ? alb*vec3(1.55,1.62,1.75)*board : alb;
    col=baseAlb*(vec3(.78,.86,1.02)*d1*1.45*att1 + vec3(1.25,.12,.09)*d2*1.65*att2 + vec3(.032,.036,.048)*ao);
    col+=alb*em*1.7;
    // 悬浮人体的锐利猩红逆光轮廓
    if(matId>3.5){
      float rim=pow(1.-max(dot(n,-rd),0.),2.2);
      col+=vec3(1.,.24,.14)*rim*(1.35+pulse*.95);
    }
    // 红毯与抛光地面的猩红与冷白反射
    if(matId>.5 && matId<1.5){
      vec3 rf=reflect(rd,n);
      float sp2=pow(max(dot(rf,l2),0.),16.)*att2;
      float sp1=pow(max(dot(rf,l1),0.),24.)*att1;
      col+=vec3(.95,.14,.10)*sp2*.75 + vec3(.55,.65,.8)*sp1*.18;
    }
    float fog=1.-exp(-t*.052);
    col=mix(col,vec3(.07,.014,.018),fog*.78);
  }

  // 走廊体积红光束 + 希斯共振声波环
  float beam=exp(-abs(p.x)*4.2)*smoothstep(-.48,.42,p.y)*(.16+pulse*.24);
  col+=vec3(.92,.12,.08)*beam*(.65+.35*fbm3(p*3.+vec2(0.,T*.25)));
  float ringR=length(p*vec2(1.,1.15));
  float wave=sin(ringR*28.-T*6.5)*exp(-ringR*2.2)*smoothstep(0.,.15,pulse);
  col+=vec3(1.,.2,.12)*max(wave,0.)*pulse*.55;

  col*=1.-.55*pow(length(p*vec2(.75,1.0)),2.1);
  col=aces(col*1.06);
  return pow(col,vec3(.4545));
}
void main(){ gl_FragColor=vec4(sHouse(gl_FragCoord.xy/R),1.); }
`,
`/* 4 灯（心灵杀手 Alan Wake）：冷郁太平洋西北暮色、巨釜湖松林群山、远岸灯塔与物理摆动黄铜拉绳台灯 */
vec3 lakeView(vec2 u){
  float hz=.38;
  // 压抑深邃的蓝灰暮色天空与远处一丝暗金残霞
  vec3 sky=mix(vec3(.18,.21,.27),vec3(.045,.075,.135),smoothstep(hz,.82,u.y));
  sky=mix(sky,vec3(.012,.022,.048),smoothstep(.55,1.,u.y));
  float cl=fbm(vec2(u.x*2.8+T*.012,u.y*5.6));
  sky=mix(sky,vec3(.13,.18,.26),smoothstep(.42,.82,cl)*.62*smoothstep(hz,.58,u.y));
  // 远空一丝暗金/冷月微光
  float dusk=exp(-pow((u.x-.64)*4.4,2.)-pow((u.y-hz-.05)*8.,2.));
  sky+=mix(vec3(.52,.36,.24),vec3(.32,.52,.78),1.-L)*dusk*(.42+.35*(1.-L));

  // 太平洋西北连绵松林火山脊（清晰冷暗山影 + 湖面浓雾）
  float m1=hz+.05+.12*fbm3(vec2(u.x*3.0+1.1,2.2))+.014*sin(u.x*58.);
  float m2=hz+.015+.07*fbm3(vec2(u.x*5.2+4.3,5.1))+.012*sin(u.x*96.);
  vec3 c=sky;
  c=mix(c,vec3(.018,.032,.054),smoothstep(m1+.007,m1-.007,u.y)*step(hz-.01,u.y));
  c=mix(c,vec3(.010,.018,.032),smoothstep(m2+.006,m2-.006,u.y)*step(hz-.01,u.y));
  // 山脚湖岸低空薄雾
  float shoreMist=fbm3(vec2(u.x*4.2-T*.025,u.y*12.))*exp(-pow((u.y-hz-.015)*18.,2.));
  c+=vec3(.18,.26,.36)*shoreMist*(.32+.35*(1.-L));

  // 远岸灯塔孤光（心灵杀手意象）
  vec2 lh=vec2(.28,hz+.052);
  float lhDot=exp(-length((u-lh)*vec2(1.,1.5))*46.);
  float sweep=.35+.65*max(0.,sin(T*.75));
  float lhBeam=exp(-abs((u.y-lh.y)-(u.x-lh.x)*.14)*28.)*smoothstep(0.,.42,u.x-lh.x)*exp(-(u.x-lh.x)*3.6)*sweep;
  c+=vec3(1.,.90,.66)*(lhDot*1.35+lhBeam*.42)*(.65+.65*(1.-L));

  // 巨釜湖暗涌水波与倒影
  if(u.y<hz){
    float d=hz-u.y;
    vec3 w=mix(vec3(.042,.072,.115),vec3(.009,.018,.034),smoothstep(0.,.42,d));
    float wv=fbm(vec2(u.x*7.5,d*28.-T*.16))*.5+fbm3(vec2(u.x*16.,d*42.-T*.24))*.35+sin(u.x*34.+T*.7+d*58.)*.15;
    w+=vec3(.14,.22,.32)*wv*.15*(1.-d);
    vec3 reflCol=mix(vec3(.56,.40,.26),vec3(.36,.60,.88),1.-L);
    w+=reflCol*exp(-pow((u.x-.64)*4.4,2.))*smoothstep(0.,.28,d)*.28*(.35+.65*wv);
    w+=vec3(1.,.88,.62)*exp(-pow((u.x-.28)*16.,2.))*smoothstep(0.,.26,d)*.34*(.45+.55*wv)*(.65+.55*(1.-L));
    float mist=fbm3(vec2(u.x*3.4-T*.04,d*9.));
    w+=vec3(.12,.26,.38)*smoothstep(.52,.9,mist)*smoothstep(.32,0.,d)*(.15+.34*(1.-L));
    c=w;
  }
  c=mix(c,sky,smoothstep(hz-.008,hz+.008,u.y));
  return c;
}
vec3 sLamp(vec2 uv){
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  // 室内深胡桃木墙与氛围底色
  vec3 col=vec3(.018,.015,.013)*mix(.3,1.2,L)+vec3(.006,.013,.022)*(1.-L);

  // 宽幅木窗（偏左，给右侧台灯留出呼吸空间）
  vec2 wc=vec2(-.12*min(asp,1.6),-.02), w=vec2(.58*min(asp*.72,1.15),.37);
  vec2 q=(p-wc)/w;
  float inw=step(abs(q.x),1.)*step(abs(q.y),1.);
  if(inw>.5){
    vec2 winUV=q*.5+.5;
    // 极轻柔的雨丝雾气折射，替代生硬的白点
    float rainVeil=fbm3(vec2(winUV.x*38.,winUV.y*4.5+T*.35));
    vec3 outside=lakeView(winUV+vec2(0.,(rainVeil-.5)*.004));
    // 关灯后窗外巨釜湖骤然清晰深邃（"It's not a lake. It's an ocean."）
    outside=outside*mix(1.75,.95,L)+vec3(.025,.065,.105)*(1.-L);
    outside+=vec3(.32,.44,.58)*smoothstep(.68,.95,rainVeil)*.09;
    // 开灯时玻璃上有一丝温暖室内的柔和反光
    outside+=vec3(.34,.22,.11)*L*.14*smoothstep(-.3,1.,q.x);
    col=outside;
  }
  // 窗棂（极简十字细框）
  float mullion=max(1.-smoothstep(.008,.016,abs(q.x)), 1.-smoothstep(.010,.018,abs(q.y-.16)));
  float border=max(1.-smoothstep(.012,.024,abs(abs(q.x)-1.)), 1.-smoothstep(.014,.026,abs(abs(q.y)-1.)));
  float frameM=clamp(max(mullion*.65,border),0.,1.)*inw;
  col=mix(col,vec3(.028,.022,.018)*mix(.5,1.2,L),frameM);

  // 右侧垂吊黄铜台灯（位置随屏幕比例自适应）
  float lx=min(.56,asp*.36);
  float apex=.42;
  float yy=apex-p.y;
  // 柔和体积光锥与浮尘
  float halfw=.06+.52*max(yy,0.);
  float cone=step(0.,yy)*smoothstep(halfw,halfw-.16,abs(p.x-lx))*smoothstep(.98,.06,yy);
  float dust=fbm3(vec2(p.x*18.+T*.12,p.y*18.-T*.18));
  col+=vec3(1.,.74,.40)*cone*(.24+.12*dust)*L;
  // 吊线与黄铜灯罩（带 3D 圆柱高光）
  float wire=step(abs(p.x-lx),.003)*step(apex+.07,p.y);
  col=mix(col,vec3(.08,.07,.06),wire);
  float sy=smoothstep(.33,.35,p.y)*smoothstep(.46,.44,p.y);
  float sw=.055+.085*smoothstep(.46,.33,p.y);
  float dxShade=(p.x-lx)/max(sw,.001);
  float shade=sy*smoothstep(1.,0.92,abs(dxShade));
  vec3 brass=vec3(.12,.09,.055)+vec3(.36,.26,.14)*pow(max(0.,1.-abs(dxShade+.25)*1.6),3.)*(.4+.6*L);
  col=mix(col,brass,shade);
  // 灯泡炽热光晕
  float bulb=exp(-length((p-vec2(lx,.33))*vec2(1.,1.4))*22.);
  col+=vec3(1.,.86,.56)*bulb*1.6*L;

  // 物理摆动串珠拉绳（C 控制下拉与摆动）
  float sway=sin(T*9.)*C*.035;
  float beadY=.05-C*.085;
  float cordFrac=clamp((.33-p.y)/max(.33-beadY,.001),0.,1.);
  float cordX=lx+.045+sway*cordFrac;
  float cordMask=step(abs(p.x-cordX),.0032)*step(beadY,p.y)*step(p.y,.33);
  cordMask*=.45+.55*step(.45,fract(p.y*52.));
  col=mix(col,vec3(.62,.50,.34)*(.55+.45*L),cordMask*.9);
  float bead=smoothstep(.016,.007,length(p-vec2(lx+.045+sway,beadY)));
  col=mix(col,vec3(.88,.70,.42),bead);
  col+=vec3(1.,.82,.48)*bead*.45*(.4+.6*L);

  col*=1.-.32*pow(length(p*vec2(.72,1.)),2.);
  col=aces(col*1.12);
  return pow(col,vec3(.4545));
}
void main(){ gl_FragColor=vec4(sLamp(gl_FragCoord.xy/R),1.); }
`,
`/* 5 视界（星际穿越 Gargantua）：影院级史瓦西测地线黑洞 + 多普勒炽热吸积盘 + 光子环 + 变形变形宽银幕耀斑 */
vec3 starfield(vec3 d){
  vec3 c=vec3(0.);
  for(int k=0;k<2;k++){
    float sc=k==0?105.:240.;
    vec3 q=d*sc; vec3 id=floor(q); vec3 f=fract(q)-.5;
    float h=h3(id);
    if(h>.982-float(k)*.012){
      float s=smoothstep(.24,0.,length(f-(vec3(h3(id+1.),h3(id+2.),h3(id+3.))-.5)*.48));
      vec3 tint=mix(vec3(.68,.82,1.),vec3(1.,.88,.72),h3(id+5.));
      c+=s*tint*(k==0?1.7:.95);
    }
  }
  // 倾斜的星际尘埃银河带（在引力透镜下会弯折成爱因斯坦弧）
  float plane=dot(d,normalize(vec3(.28,.88,.38)));
  float band=exp(-plane*plane*16.);
  float dust=fbm3(d.xz*3.5+vec2(d.y*2.,1.7));
  c+=mix(vec3(.12,.15,.26),vec3(.32,.24,.20),dust)*band*dust*.26;
  return c;
}
vec3 blackbody(float t){
  vec3 c=mix(vec3(.48,.09,.02),vec3(1.,.42,.08),smoothstep(0.,.35,t));
  c=mix(c,vec3(1.,.84,.54),smoothstep(.3,.72,t));
  c=mix(c,vec3(.92,.96,1.1),smoothstep(.72,1.25,t));
  return c;
}
vec3 sHole(vec2 uv){
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  // 轻微银幕倾角（~11°），让吸积盘呈现 IMAX 巨幕的压迫与动势
  vec2 pr=rot(p,-.18);
  float yaw=.52+sin(T*.045)*.09+M.x*.10;
  float pit=.18+M.y*.06;
  float dist=(asp<1.?25.:18.2)-U*1.5;
  vec3 ro=vec3(sin(yaw)*cos(pit),sin(pit),-cos(yaw)*cos(pit))*dist;
  vec3 fw=normalize(-ro);
  vec3 rt=normalize(cross(vec3(0,1,0),fw)), up=cross(fw,rt);
  vec3 v=normalize(pr.x*rt+pr.y*up+1.42*fw);

  vec3 pos=ro, col=vec3(0.);
  float tr=1., minR=1e9, diskGlow=0.;
  vec3 cr=cross(pos,v); float hh=dot(cr,cr);
  int maxSteps=Q>.5?175:115;

  for(int i=0;i<175;i++){
    if(i>=maxSteps) break;
    float r=length(pos);
    minR=min(minR,r);
    // 靠近光子球步长加密，彻底消除内缘锯齿
    float dt=clamp(.038*r,.016,.68);
    float r2=r*r;
    vec3 acc=-1.5*hh*pos/(r2*r2*r);
    v+=acc*dt;
    vec3 np=pos+v*dt;

    // 贴合盘面的柔和体积散射（保持黑洞本影绝对漆黑深邃）
    float hrNow=length(pos.xz);
    if(abs(pos.y)<.26 && hrNow>2.3 && hrNow<11.5){
      float vProf=exp(-pos.y*pos.y*58.)*smoothstep(2.3,2.9,hrNow)*smoothstep(11.5,5.2,hrNow);
      diskGlow+=vProf*dt*.048*tr;
    }

    // 精确检测穿过赤道吸积盘平面
    if(pos.y*np.y<=0. && abs(pos.y-np.y)>1e-6){
      vec3 hp=mix(pos,np,pos.y/(pos.y-np.y));
      float hr=length(hp.xz);
      if(hr>2.15 && hr<11.8){
        // 无接缝周期采样：用 cos/sin(spiral) 彻底消除 ±π 接缝线
        float omega=1.35/pow(hr,1.45);
        float ang=atan(hp.z,hp.x)-T*omega;
        float spiral=ang+log(hr)*3.6;
        vec2 sc1=vec2(cos(spiral),sin(spiral));
        vec2 sc2=vec2(cos(spiral*2.),sin(spiral*2.));
        float rings=fbm3(sc1*1.45+vec2(hr*2.4-T*.05,hr*.7));
        float streaks=fbm(sc2*1.9+vec2(hr*4.6,hr*-1.3));
        float fine=pow(clamp(rings*.5+streaks*.6,0.,1.),1.55)*1.85;

        float radial=smoothstep(2.15,2.75,hr)*smoothstep(11.8,4.6,hr);
        float innerHot=exp(-(hr-2.3)*.58);

        // 相对论多普勒聚束（增强红移/蓝移暖冷张力）
        vec3 tang=normalize(vec3(-hp.z,0.,hp.x));
        float beta=clamp(sqrt(.72/hr),0.,.64);
        float cs=dot(tang,-normalize(v));
        float doppler=pow(1./(1.-beta*cs*.84),2.65);

        float temp=clamp((.32+.92*innerHot+.34*fine)*pow(doppler,.52),0.,1.35);
        vec3 dc=blackbody(temp)*(.52+2.35*innerHot+1.15*fine)*doppler*(1.+U*.32);
        float da=clamp(radial*(.26+.74*fine),0.,1.);
        col+=tr*dc*da;
        tr*=1.-da*.86;
      }
    }
    pos=np;
    if(r<1.02){ tr=0.; break; }
    if(r>dist*1.65) break;
  }

  // 锐利细致的爱因斯坦光子环（被前景吸积盘自然遮挡，无重影白圈）
  float photonRing=exp(-pow((minR-1.52)*22.,2.))*smoothstep(1.02,1.28,minR)*tr;
  col+=vec3(1.,.88,.68)*photonRing*(1.8+U*.75);

  // 吸积盘体积散射辉光
  col+=vec3(1.,.58,.24)*diskGlow*(1.2+U*.35);

  // 背景被弯曲的深空星野
  col+=tr*starfield(normalize(v))*.92;

  // 变形宽银幕水平柔光耀斑
  float flare=exp(-abs(pr.y)*18.)*exp(-abs(pr.x+.18)*2.6)*(.14+U*.18);
  col+=vec3(1.,.74,.44)*flare;

  col=aces(col*.62);
  return pow(col,vec3(.4545));
}
void main(){ gl_FragColor=vec4(sHole(gl_FragCoord.xy/R),1.); }
`,
`/* 6 双星落（星球大战 · 塔图因）：苍茫 3D 沙丘海洋、双落日大气散射、远山台地与湿气蒸发器剪影 */
vec3 L1, L2;
float Hm(vec2 p){
  float hills=(fbm3(p*vec2(.0011,.00085))-.42)*15.;
  float roll=(fbm3(p*.0085)-.5)*9.5;
  vec2 w=p*.017+vec2(fbm3(p*.004),fbm3(p*.004+3.7))*4.2;
  float r=1.-abs(sin(w.x+sin(w.y*.5)*.8));
  float ripple=sin(p.x*.9+p.y*.5+fbm3(p*.08)*4.)*.06;
  return hills+roll+r*r*1.8+ripple;
}
vec3 sky(vec3 rd,float disk){
  float y=max(rd.y,0.);
  vec3 c=mix(vec3(.74,.30,.12),vec3(.14,.065,.11),smoothstep(0.,.12,y));
  c=mix(c,vec3(.012,.015,.034),smoothstep(.08,.48,y));
  float a=max(dot(rd,L1),0.), b=max(dot(rd,L2),0.);
  c+=vec3(1.,.56,.24)*pow(a,12.)*.68+vec3(1.,.26,.09)*pow(b,16.)*.52;
  c+=disk*(vec3(1.,.72,.38)*pow(a,420.)*1.55+vec3(1.,.30,.08)*pow(b,560.)*1.35);
  c+=disk*vec3(1.,.95,.82)*16.*smoothstep(.99925,.99948,a);
  c+=disk*vec3(1.,.46,.14)*11.*smoothstep(.99950,.99968,b);
  // 水平晚霞云带
  vec2 cp=rd.xz/(rd.y+.055)*1.15+vec2(T*.009,0.);
  float cl=smoothstep(.52,.84,fbm(cp*vec2(.48,2.8)))*smoothstep(.0,.05,rd.y)*smoothstep(.34,.06,rd.y);
  c=mix(c,vec3(.62,.22,.12)*(.38+1.8*pow(a,5.)),cl*.6);
  return c;
}
float rg(float fx){ return -.19+.052*exp(-pow((fx-.34)/.36,2.))+.007*sin(fx*6.5+1.); }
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
  float s1=.175-.028*(.5+.5*sin(T*.02)), s2=s1-.078;
  L1=normalize(vec3(sin(.01)*cos(s1),sin(s1),cos(.01)*cos(s1)));
  L2=normalize(vec3(sin(.12)*cos(s2),sin(s2),cos(.12)*cos(s2)));
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  vec3 fw=normalize(vec3(.11+M.x*.025,(asp<1.?.025:-.006)+M.y*.01,1.));
  float tt=T*.55;
  vec3 ro=vec3(.11*tt,0.,tt);
  ro.y=Hm(ro.xz)+3.1;
  vec3 rt=normalize(cross(vec3(0,1,0),fw)), up=cross(fw,rt);
  float fl=asp<1.?1.05:1.48;
  vec3 rd=normalize(p.x*rt+p.y*up+fl*fw);

  float t=1., hit=-1., lh=0., ly=0.;
  int maxSteps=Q>.5?145:95;
  for(int i=0;i<145;i++){
    if(i>=maxSteps || rd.y>.025) break;
    vec3 q=ro+rd*t; float h=Hm(q.xz); float d=q.y-h;
    if(d<0.){
      float a=lh, b=t;
      for(int j=0;j<3;j++){
        float mid=.5*(a+b);
        vec3 qm=ro+rd*mid;
        if(qm.y-Hm(qm.xz)<0.) b=mid; else a=mid;
      }
      hit=.5*(a+b);
      break;
    }
    lh=t; ly=d;
    t+=clamp(d*.38,.04,.032*t+.26);
    if(t>4800.) break;
  }
  vec3 hz=sky(normalize(vec3(rd.x,.003,rd.z)),0.);
  vec3 col;
  if(hit>0.){
    vec3 q=ro+rd*hit; float e=.15+hit*.003;
    vec3 n=normalize(vec3(Hm(q.xz-vec2(e,0))-Hm(q.xz+vec2(e,0)),2.*e,Hm(q.xz-vec2(0,e))-Hm(q.xz+vec2(0,e))));
    vec3 alb=vec3(.42,.20,.10)*(.8+.4*fbm3(q.xz*.04));
    float d1=max(dot(n,L1),0.), d2=max(dot(n,L2),0.);
    float rim=pow(1.-max(dot(n,-rd),0.),4.);
    vec3 lin=vec3(1.,.62,.34)*pow(d1,1.45)*3.4+vec3(1.,.28,.10)*pow(d2,1.5)*1.5+vec3(.14,.07,.12)*(.35+.65*n.y)*.55;
    vec3 rf=reflect(rd,n);
    float sh=pow(max(dot(rf,L1),0.),24.)*rim;
    float crest=smoothstep(0.,.25,dot(n,normalize(vec3(L1.x,0.,L1.z))));
    col=alb*lin+vec3(1.,.58,.28)*sh*.22+vec3(1.,.52,.25)*crest*.07;
    float fg=1.-exp(-hit*.0015);
    col=mix(col,hz*.82,fg*fg*.95);
  } else col=rd.y<0.?hz*.55:sky(rd,1.);

  // 远景层叠沙漠台地
  float az=atan(rd.x,rd.z);
  for(int k=0;k<3;k++){
    float fk=float(k);
    float rh=.003+.006*(2.-fk)+(fbm3(vec2(az*(4.+fk*5.)+fk*13.,fk*7.))-.38)*(.068-.018*fk);
    rh=max(rh,0.);
    float dist=2400.-fk*650.;
    if(rd.y<rh && (hit<0.||hit>dist)){
      float sl=clamp((rh-rd.y)*40.,0.,1.);
      vec3 hc=mix(hz*.92,vec3(.16,.06,.05),(.24+.22*fk)*(1.-sl*.3));
      hc+=vec3(1.,.48,.22)*pow(max(dot(normalize(vec3(rd.x,0.,rd.z)),normalize(vec3(L1.x,0.,L1.z))),0.),36.)*.14*(1.-fk*.3);
      col=hc;
    }
  }

  // 沙风金尘（点击可扬起热风）
  float sandWind=fbm(vec2(uv.x*2.4-T*(.05+U*.12),uv.y*14.))*smoothstep(.62,.28,uv.y);
  col+=vec3(.96,.48,.24)*sandWind*(.045+U*.09);

  // 克制的近景沙脊 + 湿气蒸发器 + 拉尔斯农庄穹顶（去除了简陋火柴人）
  float W=asp*.5, px=1.2/R.y, fx=p.x/W;
  float m=1.-smoothstep(-px,px,p.y-rg(fx));
  m=max(m,vap(p,.44,W,1.45,px));
  m=max(m,vap(p,.64,W,.98,px));
  m=max(m,vap(p,-.28,W,.72,px));
  vec2 dc=vec2(-.58*W,rg(-.58));
  m=max(m,(1.-smoothstep(-px,px,length((p-dc)*vec2(1.,1.28))-.036))*step(dc.y-.01,p.y));
  vec3 sc=vec3(.048,.021,.017)+vec3(1.,.46,.22)*.032*smoothstep(-.3,.25,p.y);
  col=mix(col,sc,m);

  // 水平落日微耀斑
  float flare=exp(-abs(p.y-.09)*18.)*exp(-abs(p.x+.04)*2.5)*(.12+U*.15);
  col+=vec3(1.,.64,.30)*flare;

  col=aces(col*1.08);
  return pow(col,vec3(.4545));
}
void main(){ gl_FragColor=vec4(sDune(gl_FragCoord.xy/R),1.); }
`
];

/* =========================================================================
   TRANS：控制·共振（海伦德 Hedron × 希斯 Hiss）异象化几何体转场
   ========================================================================= */
const TRANS = COMMON + `
uniform sampler2D ta; uniform sampler2D tb;
float inb(vec2 u){ vec2 q=step(vec2(0.),u)*step(u,vec2(1.)); return q.x*q.y; }
vec3 SA(vec2 u){ return texture2D(ta,clamp(u,.002,.998)).rgb; }
vec3 SB(vec2 u){ return texture2D(tb,clamp(u,.002,.998)).rgb; }
vec3 SAChrom(vec2 u,vec2 off){
  return vec3(SA(u+off).r, SA(u).g, SA(u-off).b);
}
vec3 SBChrom(vec2 u,vec2 off){
  return vec3(SB(u+off).r, SB(u).g, SB(u-off).b);
}

// 3D 海伦德正多面体 SDF（十二面体/八面体共振晶体）
float sdHedron(vec3 p, float rad){
  vec3 a=abs(p);
  float dOct=(a.x+a.y+a.z-rad*1.42)*.57735;
  float dDod=max(max(a.x*.8507+a.y*.5257, a.y*.8507+a.z*.5257), a.z*.8507+a.x*.5257)-rad;
  return mix(dDod,dOct,.35);
}
vec3 rot3(vec3 p,float ax,float ay){
  p.xz=rot(p.xz,ay); p.yz=rot(p.yz,ax); return p;
}
vec3 hedronNormal(vec3 p,float rad,float ax,float ay){
  vec2 e=vec2(.003,0.);
  vec3 q=rot3(p,ax,ay);
  return normalize(vec3(
    sdHedron(rot3(p+e.xyy,ax,ay),rad)-sdHedron(q,rad),
    sdHedron(rot3(p+e.yxy,ax,ay),rad)-sdHedron(q,rad),
    sdHedron(rot3(p+e.yyx,ax,ay),rad)-sdHedron(q,rad)
  ));
}

// K=1：海伦德共振（Control: Resonant — 3D 旋转多面体晶核 + 谐振声波环 + 棱镜折射展开）
vec3 trHedron(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  vec2 c0=(uv-.5)*vec2(asp,1.);
  float r2=length(c0);

  // 空间向新世界推进 + 谐振波纹扭曲
  float ripple=sin(r2*26.-p*14.)*exp(-r2*1.6)*s*.018;
  vec2 dir=c0/(r2+1e-4);
  vec2 ua=.5+(uv-.5)*(1.-.18*e)+dir*ripple;
  vec2 ub=.5+(uv-.5)*(1.+.16*(1.-e))-dir*ripple*.6;
  vec3 colA=SAChrom(ua,dir*s*.008);
  vec3 colB=SBChrom(ub,dir*s*.006);

  // 3D 光线步进海伦德异象几何体
  vec3 ro=vec3(0.,0.,2.55-e*.55);
  vec3 rd=normalize(vec3(c0,-1.55));
  float ax=.5+e*2.1, ay=.3+e*2.8;
  float rad=mix(.06,1.35,pow(e,1.35));
  float t=0., hit=-1.;
  for(int i=0;i<26;i++){
    vec3 q=ro+rd*t;
    float d=sdHedron(rot3(q,ax,ay),rad);
    if(d<.004){ hit=t; break; }
    t+=d*.9;
    if(t>5.5) break;
  }

  // 外围旋转多边形共振开窗（揭示 B）
  vec2 rp=rot(c0,(1.-e)*1.4);
  float poly=max(max(abs(rp.x)*.866+abs(rp.y)*.5, abs(rp.y)), abs(rp.x)*.5+abs(rp.y)*.866);
  float portalRad=mix(0.,1.55,pow(smoothstep(.12,.98,e),1.45));
  float inPortal=smoothstep(portalRad+.018,portalRad-.018,poly);
  vec3 col=mix(colA*(1.-.28*s), colB, inPortal);

  // 3D 海伦德晶面叠加：折射新世界 + 虹彩边缘高光
  if(hit>0. && p<.92){
    vec3 pos=ro+rd*hit;
    vec3 n=hedronNormal(pos,rad,ax,ay);
    float fres=pow(1.-max(dot(n,-rd),0.),2.6);
    vec2 refrUV=clamp(uv+n.xy*.065*(1.-e*.45),.01,.99);
    vec3 crystal=mix(SBChrom(refrUV,n.xy*.008), colB, .35);
    // 晶面棱线与冷金共振光
    vec3 spec=vec3(.96,.92,.82)*pow(max(dot(reflect(rd,n),normalize(vec3(.5,.7,1.))),0.),18.);
    vec3 irid=mix(vec3(.65,.92,1.),vec3(1.,.82,.52),fres);
    float alpha=smoothstep(0.,.14,p)*smoothstep(.92,.58,p);
    col=mix(col, crystal*.82 + irid*fres*.85 + spec*.9, alpha*.88);
  }

  // 海伦德同心多边形谐振光环（Control 共振标志）
  float ring1=smoothstep(.008,0.,abs(poly-portalRad));
  float ring2=smoothstep(.005,0.,abs(poly-portalRad-.09*s));
  float ring3=smoothstep(.004,0.,abs(poly-portalRad*.72))*s;
  col+=vec3(.98,.94,.86)*(ring1*1.35 + ring2*.65 + ring3*.4)*s;
  return col;
}

// K=2：希斯共振裂隙（Hiss Resonance — 猩红声波驻波 + 粗野主义几何棱面撕裂）
vec3 trHiss(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  vec2 c0=(uv-.5)*vec2(asp,1.);

  // 菱形/粗野主义几何分块坐标（模拟异象几何体碎裂错位）
  vec2 r45=rot(c0,.7854)*5.5;
  vec2 cell=floor(r45);
  vec2 f=fract(r45)-.5;
  float rnd=h1(cell+3.7);
  float distC=length(cell)/5.2;
  float localP=clamp((e*1.45 - distC*.28 - rnd*.26)/.45, 0., 1.);
  float flip=ease(localP);

  // 声波驻波错位 + 猩红色散
  float wave=sin(length(c0)*32.-p*18.)*s;
  vec2 shear=vec2(rnd-.5, h1(cell+9.1)-.5)*.08*sin(flip*3.14159) + vec2(wave*.012,0.);
  vec3 colA=SAChrom(uv+shear, vec2(.014*s,0.));
  vec3 colB=SBChrom(uv-shear*.7, vec2(.010*s,0.));

  // 几何体翻转中段呈现暗黑粗野石板材质 + 猩红希斯共振棱光
  float mid=sin(flip*3.14159);
  vec3 col=flip<.5 ? colA : colB;
  col=mix(col, vec3(.04,.012,.015), mid*.55);

  float edge=smoothstep(.42,.49,max(abs(f.x),abs(f.y)));
  float hissGlow=edge*mid*(1.35+.45*sin(T*12.+rnd*10.));
  col+=vec3(1.,.16,.10)*hissGlow;
  col+=vec3(.88,.08,.06)*smoothstep(.04,0.,abs(localP-.5))*s*.75;
  return col;
}

// K=4：黄金海伦德共振环（对马岛 → 艾尔登法环）
vec3 trGoldResonance(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  vec2 c0=(uv-vec2(.5,.52))*vec2(asp,1.);
  vec2 rp=rot(c0,e*.9);
  // 八边形共振几何环
  float oct=max(max(abs(rp.x),abs(rp.y)),(abs(rp.x)+abs(rp.y))*.7071);
  float rad=mix(0.,1.55,pow(e,1.25));
  float m=smoothstep(rad+.14,rad-.14,oct);

  vec2 ua=.5+(uv-.5)*(1.-.12*e);
  vec2 ub=.5+(uv-.5)*(1.+.12*(1.-e));
  vec3 col=mix(SAChrom(ua,c0*s*.01), SBChrom(ub,c0*s*.008), m);
  col+=vec3(1.,.84,.48)*exp(-abs(oct-rad)*26.)*s*1.15;
  col+=vec3(1.,.88,.62)*exp(-abs(oct-rad*.76)*34.)*s*.55;
  return col;
}

// K=6：星界魔方回廊（黑洞 → 塔图因 — 交替旋进的几何空间框）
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
  c=mix(c,c*.52,s*.48);
  c+=vec3(1.,.94,.84)*smoothstep(.003,0.,ln)*s*.95;
  return c;
}

// K=7：暗潮几何共振（太古屋 → 灯 — 巨釜湖暗水干涉波）
vec3 trTide(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  float waveY=mix(-.25,1.22,e);
  float n=fbm3(vec2(uv.x*asp*4.-T*.8,uv.y*8.))*.055 + sin(uv.x*asp*14.+T*4.)*.012;
  float line=waveY+n;
  float below=smoothstep(line+.04,line-.04,uv.y);
  vec3 old=SA(uv+vec2(0.,s*.02));
  vec3 nxt=SB(uv+vec2(n*.25*(1.-e),0.));
  vec3 crest=vec3(.62,.86,.98)*exp(-pow((uv.y-line)*34.,2.))*s*1.1;
  vec3 c=mix(old,nxt,below)+crest;
  return c;
}

// K=8：奇点引力共振（灯 → 黑洞 — 爱因斯坦透镜漩涡 + 多面体视界）
vec3 trSingularity(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  vec2 c0=(uv-.5)*vec2(asp,1.);
  float r=length(c0);
  float rad=mix(.01,1.45,pow(e,1.35));
  float pull=exp(-abs(r-rad)*6.)*s;
  vec2 swirl=rot(c0,pull*.85)/(vec2(asp,1.));
  vec3 old=SAChrom(.5+swirl*(1.-.38*e), c0*pull*.015);
  vec3 nxt=SB(.5+c0/(vec2(asp,1.))*(1.+.16*(1.-e)));
  float m=smoothstep(rad+.08,rad-.08,r);
  vec3 c=mix(old,nxt,m);
  c+=vec3(1.,.82,.48)*exp(-abs(r-rad)*24.)*s*1.35;
  return c;
}

// K=0：跨幕任意跳转 — 谐振晶面场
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
  c+=vec3(.98,.92,.84)*smoothstep(.05,0.,abs(n-th))*s*.42;
  return c;
}

vec3 trans(vec2 uv){
  if(K<.5) return trPrismField(uv,P);
  if(K<1.5) return trHedron(uv,P);
  if(K<2.5) return trHiss(uv,P);
  if(K<4.5) return trGoldResonance(uv,P);
  if(K<6.5) return trAstral(uv,P);
  if(K<7.5) return trTide(uv,P);
  return trSingularity(uv,P);
}

void main(){
  vec2 uv=gl_FragCoord.xy/R;
  vec3 c= P<=0. ? SB(uv) : trans(uv);
  vec2 v=(uv-.5)*vec2(1.,.86);
  c*=1.-.18*pow(length(v)*1.25,2.2);
  c+=(h1(uv*R+fract(T*7.)*91.)-.5)*.022;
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
  const u = {}; 'R T P K M Q L C H U AS tv ta tb'.split(' ').forEach(n => u[n] = gl.getUniformLocation(p, n));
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
  ok = false;
  progs = []; fbos = [null, null]; imgTex = []; trans = null;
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

/* ── 尺寸与自适应画质预算（保障全幅 60fps 流畅） ─── */
let heavyScale = coarse ? .58 : .86;
const heavy = i => i === HOLE || i === DUNE || i === HOUSE;
const capEl = $('.cap'), noteEl = $('#note'), hintEl = $('.hint');
function plateSize() { const r = plate.getBoundingClientRect(); return [Math.max(2, r.width), Math.max(2, r.height)]; }
function sceneSize(i, inTransition) {
  const [w, h] = plateSize(), dpr = Math.min(devicePixelRatio || 1, 2);
  let budget = heavy(i) ? 9.5e5 * heavyScale : 2.1e6;
  if (inTransition) budget *= heavy(i) ? .55 : .78;
  const sc = Math.min(dpr, Math.sqrt(budget / (w * h)));
  return [Math.max(2, Math.round(w * sc)), Math.max(2, Math.round(h * sc))];
}
function resize() {
  const [w, h] = plateSize(), dpr = Math.min(devicePixelRatio || 1, 2);
  const sc = Math.min(dpr, Math.sqrt(2.4e6 / (w * h)));
  cv.width = Math.max(2, Math.round(w * sc));
  cv.height = Math.max(2, Math.round(h * sc));
  requestRender();
}
function fboFor(slot, i, inTransition) {
  const [w, h] = sceneSize(i, inTransition), F = fbos[slot];
  if (!F || F.w !== w || F.h !== h) {
    if (F) { gl.deleteFramebuffer(F.f); gl.deleteTexture(F.t); }
    fbos[slot] = mkFbo(w, h);
  }
  return fbos[slot];
}
function renderScene(slot, i, now, inTransition) {
  const P = prog(i); if (!P) return;
  const F = fboFor(slot, i, inTransition);
  gl.bindFramebuffer(gl.FRAMEBUFFER, F.f); gl.viewport(0, 0, F.w, F.h);
  gl.useProgram(P.p);
  gl.uniform2f(P.u.R, F.w, F.h);
  gl.uniform1f(P.u.T, reduce ? 0 : now / 1000);
  gl.uniform2f(P.u.M, mouse.x, mouse.y);
  gl.uniform1f(P.u.Q, (!inTransition && heavyScale > .52) ? 1 : 0);
  gl.uniform1f(P.u.L, lampL);
  gl.uniform1f(P.u.C, cord);
  gl.uniform1f(P.u.H, houseAlert);
  gl.uniform1f(P.u.U, impulse);
  if (i < IMGS.length) {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, imgTex[i]);
    gl.uniform1i(P.u.tv, 0); gl.uniform1f(P.u.AS, aspects[i]);
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* ── 状态 ─────────────────────── */
let cur = INTRO, sA = 0, sB = 0, pr = 0, tStart = 0, dur = 1450, kind = 0, busy = false, lockUntil = 0;
let lampOn = true, lampL = 1, cord = 0, houseAlert = 0, impulse = 0;
let rafId = 0, dirty = false;
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', e => {
  mouse.tx = (e.clientX / innerWidth - .5) * 2;
  mouse.ty = -(e.clientY / innerHeight - .5) * 2;
});

const capT = $('.cap-t'), capN = $('.cap-n'), countB = $('.count b');
const railBtns = $$('.rail button');
const visited = new Set();
const bornAt = performance.now();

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

function setChrome(n) {
  body.classList.toggle('intro', n === INTRO);
  body.classList.toggle('cinema', n >= 0 && n < NS);
  for (let i = 0; i <= WORKS; i++) body.classList.toggle('s' + i, i === n);
  railBtns.forEach(b => b.setAttribute('aria-current', +b.dataset.go === n ? 'true' : 'false'));
  if (n >= 0 && n < NS) {
    visited.add(n);
    hintEl.textContent = n === 0 ? '向下滚动 · ' + CAPS[n][3] : CAPS[n][3];
  }
}
function caption(n, delay) {
  capEl.classList.add('off');
  if (n < 0 || n >= NS) return;
  setTimeout(() => {
    if (cur !== n) return;
    capT.textContent = CAPS[n][2];
    capN.textContent = CAPS[n][0] + ' · ' + CAPS[n][1];
    countB.textContent = '0' + (n + 1);
    capEl.classList.remove('off');
  }, delay);
}
let noteTimer = 0;
function note(msg, ms = 3200) {
  clearTimeout(noteTimer);
  noteEl.textContent = msg; noteEl.classList.add('on');
  noteTimer = setTimeout(() => noteEl.classList.remove('on'), ms);
}

function go(n) {
  n = Math.max(INTRO, Math.min(WORKS, n));
  if (n === cur || busy) return;
  const prev = cur; cur = n;
  if (prev === INTRO) clearTimeout(enterTimer);
  setChrome(n);
  if (n === INTRO) { caption(-1); resetChat(); lockUntil = performance.now() + 900; return; }
  if (n === WORKS) { tickObserver(); $('#works').focus({ preventScroll: true }); caption(-1); lockUntil = performance.now() + 950; return; }
  const target = n;
  if (prev === INTRO || (prev === WORKS && target === sB)) {
    if (prev === INTRO) { sA = sB = target; prog(target); resize(); }
    caption(n, prev === INTRO ? 650 : 380);
    lockUntil = performance.now() + 950;
    requestRender();
    prewarm(target + 1);
    prewarm(target - 1);
    return;
  }
  busy = true; body.classList.add('busy');
  sA = sB; sB = target;
  kind = Math.abs(sA - sB) > 1 ? 0 : KIND[Math.min(sA, sB)];
  tStart = performance.now(); pr = .0001; prog(sB);
  dur = reduce ? 10 : 1450;
  caption(n, dur * .55);
  lockUntil = performance.now() + dur + 120;
  requestRender();
  prewarm(target + 1);
  prewarm(target - 1);
}

function frame(now) {
  rafId = 0;
  if (busy) {
    pr = Math.min(1, (now - tStart) / dur);
    if (pr >= 1) { busy = false; body.classList.remove('busy'); sA = sB; pr = 0; }
  }
  mouse.x += (mouse.tx - mouse.x) * (reduce ? 1 : .055);
  mouse.y += (mouse.ty - mouse.y) * (reduce ? 1 : .055);
  lampL += ((lampOn ? 1 : 0) - lampL) * (reduce ? 1 : .09);
  cord = reduce ? 0 : cord * .93;
  houseAlert = reduce ? (houseAlert > .25 ? .4 : 0) : houseAlert * .955;
  impulse = reduce ? 0 : impulse * .94;
  body.classList.toggle('lamp-off', !lampOn && cur === LAMP);
  body.classList.toggle('alert', houseAlert > .22 && cur === HOUSE);
  if (ok && cur !== INTRO && (cur !== WORKS || busy)) {
    if (busy) renderScene(0, sA, now, true);
    renderScene(1, sB, now, busy);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
    gl.useProgram(trans.p); const u = trans.u;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, busy ? fbos[0].t : fbos[1].t); gl.uniform1i(u.ta, 0);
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

/* ── 开场：聊天框 ─────────────────────── */
const chat = $('.chat'), txt = $('.txt', chat);
const MSG = '我喜欢你';
const ASK = '你刚刚欲言又止想说什么？', SENT = '哈哈没事';
let typed = 0, typer = 0, sending = false, enterTimer = 0;
function typeOn() {
  clearTimeout(typer); typed = 0; txt.textContent = ''; chat.classList.remove('ready');
  const step = () => {
    txt.textContent = MSG.slice(0, ++typed);
    if (typed < MSG.length) typer = setTimeout(step, 260 + Math.random() * 260);
    else { chat.classList.add('ready'); prewarm(0); }
  };
  typer = setTimeout(step, reduce ? 0 : 1000);
}
function resetChat() {
  sending = false; clearTimeout(enterTimer);
  $$('.bubble').forEach(b => b.remove()); chat.classList.remove('sent');
  const q = document.createElement('div'); q.className = 'bubble in';
  const s = document.createElement('span'); s.textContent = ASK; q.appendChild(s);
  chat.appendChild(q); typeOn();
}
function send() {
  if (sending || cur !== INTRO) return; sending = true;
  clearTimeout(typer); txt.textContent = '';
  const b = document.createElement('div'); b.className = 'bubble';
  b.innerHTML = '<span></span><small>已读</small>'; b.firstChild.textContent = SENT;
  chat.appendChild(b); chat.classList.add('sent');
  prewarm(0);
  enterTimer = setTimeout(() => { if (cur === INTRO) go(0); }, reduce ? 0 : 1350);
}
chat.addEventListener('click', send);
chat.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); send(); } });

/* ── 打破第四面墙：每一幕都会回应你 ─────────────────────── */
function interact(nx, ny) {
  if (cur === LAMP) {
    const asp = innerWidth / Math.max(1, innerHeight);
    const cordX = Math.min(.56, asp * .36) + .045;
    const nearCord = Math.abs(nx - cordX) < .16 && ny > -.08 && ny < .46;
    if (nearCord || ny === null) {
      lampOn = !lampOn; cord = 1;
      note(lampOn ? '（你把灯拉亮了。玻璃窗映出暖光，湖水退回暗处。）' : '（你拉灭了台灯。巨釜湖与远岸灯塔在夜色中亮了起来。）');
      requestRender();
    } else {
      note('（拉绳在右侧黄铜灯罩下方。试着拉动它。）', 2600);
    }
    return;
  }
  if (cur === HOUSE) {
    houseAlert = 1;
    note('（共振波穿过太古屋。深处的人影朝你偏过了一寸。）');
    requestRender();
    return;
  }
  impulse = 1;
  requestRender();
  if (cur === 0) note('（一阵凌厉的剑风掠过风雪。）', 2200);
  else if (cur === 1) note('（指引之风穿草而过，金叶翻飞。）', 2200);
  else if (cur === 2) note('（赐福的光缕微微亮起，指向远方的黄金树。）', 2400);
  else if (cur === HOLE) note('（引力透镜在光子球边缘微微震颤。）', 2400);
  else if (cur === DUNE) note('（温热的塔图因沙风掠过双日之下。）', 2400);
}
plate.addEventListener('click', e => {
  const r = plate.getBoundingClientRect();
  const asp = r.width / r.height;
  const nx = ((e.clientX - r.left) / r.width - .5) * asp;
  const ny = -((e.clientY - r.top) / r.height - .5);
  interact(nx, ny);
});
plate.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); interact(0, null); }
});

/* ── 输入 ─────────────────────── */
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
  ty = e.touches[0].clientY;
  worksAtTop = cur === WORKS && works.scrollTop <= 0;
}, { passive: true });
addEventListener('touchend', e => {
  if (ty === null) return; const dy = ty - e.changedTouches[0].clientY; ty = null;
  if (Math.abs(dy) < 50 || performance.now() < lockUntil) return;
  if (cur === WORKS) { if (dy < 0 && worksAtTop && works.scrollTop <= 0) go(WORKS - 1); return; }
  step(Math.sign(dy));
}, { passive: true });
addEventListener('keydown', e => {
  if (cur === INTRO) return;
  if (e.target === plate) return;
  if (cur === WORKS && e.key !== 'Escape' && !(e.key === 'ArrowUp' && works.scrollTop <= 0)) return;
  const k = e.key;
  if (['ArrowDown', 'PageDown', ' '].includes(k)) { e.preventDefault(); step(1); }
  else if (['ArrowUp', 'PageUp'].includes(k)) { e.preventDefault(); step(-1); }
  else if (k === 'Home' || k === 'Escape') go(INTRO);
});
$$('[data-go]').forEach(b => b.addEventListener('click', () => {
  if (busy) return; lockUntil = 0;
  const n = +b.dataset.go;
  if (cur === INTRO && n === 0) return send();
  go(n);
}));
$('.skip').addEventListener('click', e => { e.preventDefault(); go(WORKS); });

/* ── 观察者：页面记得你来过 ─────────────────────── */
const observerEl = $('#observer');
const obsLead = document.createElement('span');
obsLead.textContent = '你已在这间白屋子里停留 ';
const obsTime = document.createElement('b');
const obsTail = document.createElement('span');
observerEl.append(obsLead, obsTime, obsTail);
function tickObserver() {
  const secs = Math.floor((performance.now() - bornAt) / 1000);
  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  obsTime.textContent = mm + ':' + ss;
  obsTail.textContent = '，看过 ' + visited.size + ' / ' + NS + ' 幕。' + (visited.size === NS ? '全部看完了。谢谢。' : '');
}
setInterval(() => { if (cur === WORKS && !document.hidden) tickObserver(); }, 1000);
tickObserver();

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    lastNow = performance.now();
    if (cur === WORKS) tickObserver();
    ensureLoop();
  }
});
addEventListener('resize', resize);
setChrome(INTRO); resize(); resetChat(); caption(-1);
ensureLoop();
})();
