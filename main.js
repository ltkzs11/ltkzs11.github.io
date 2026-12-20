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
`/* 3 太古屋（控制 Control）：无尽粗野主义巨柱圣殿 + 3D 委员会倒悬黑金字塔 + 悬浮异象巨石与希斯猩红共振 */
float sdBox(vec3 p,vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.); }
float sdInvPyr(vec3 p,float h,float w){
  // 倒悬四棱锥（The Board Inverted Black Pyramid）：尖端朝下
  float y=clamp((p.y+h)/(2.*h),0.,1.);
  float rad=y*w;
  vec2 d=abs(p.xz)-rad;
  float sides=(max(d.x,d.y))*.78;
  float caps=abs(p.y)-h;
  return max(sides,caps);
}
vec2 mapHouse(vec3 p){
  // 1. 无限纵深粗野主义巨柱阵列（左右两侧）
  vec3 qp=p;
  qp.x=abs(qp.x)-3.9;
  qp.z=mod(qp.z+2.2,4.4)-2.2;
  float pillar=sdBox(qp-vec3(0.,2.4,0.),vec3(.62,3.6,.62));
  // 粗野主义横梁与深邃天顶
  float beam=sdBox(vec3(p.x,p.y-5.3,qp.z),vec3(4.8,.45,.52));
  // 两侧远墙
  float walls=5.8-abs(p.x);
  // 地面与顶面
  float floorD=p.y;
  float ceilD=6.0-p.y;
  float arch=min(min(pillar,beam),min(walls,min(floorD,ceilD)));
  vec2 res=vec2(arch,1.);

  // 2. 中央悬浮 3D 委员会倒悬黑金字塔（随视线轻微偏转，点击产生共振脉动）
  vec3 pp=p-vec3(M.x*.35,3.25+.14*sin(T*.65),-5.8+H*.9);
  pp.xz=rot(pp.xz,.38+sin(T*.22)*.18+M.x*.22);
  float pyr=sdInvPyr(pp,1.55,1.25);
  if(pyr<res.x) res=vec2(pyr,2.);

  // 3. 悬浮的粗野主义异象混凝土立方碎块（缓慢自转浮沉）
  for(int i=0;i<4;i++){
    float fi=float(i);
    float side=mod(fi,2.)<1.?-1.:1.;
    vec3 bc=p-vec3(side*(2.15+.35*sin(fi*2.1)), 1.55+.55*fi+.16*sin(T*.8+fi*1.7), -1.8-fi*1.9);
    bc.xz=rot(bc.xz,T*.28*side+fi);
    bc.xy=rot(bc.xy,T*.19+fi*1.3);
    float blk=sdBox(bc,vec3(.24,.24,.24));
    if(blk<res.x) res=vec2(blk,3.);
  }
  return res;
}
vec3 calcHouseNormal(vec3 p){
  vec2 e=vec2(.006,0.);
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
  vec2 pw=p+vec2(sin(p.y*24.-T*10.),cos(p.x*18.+T*8.))*.0035*pulse;

  vec3 ro=vec3(M.x*.32,1.65+M.y*.12,5.6);
  vec3 ta=vec3(0.,2.25,-6.0);
  vec3 fw=normalize(ta-ro);
  vec3 rt=normalize(cross(vec3(0,1,0),fw)), up=cross(fw,rt);
  vec3 rd=normalize(pw.x*rt+pw.y*up+1.25*fw);

  float t=.1, mat=0., glow=0.;
  int steps=Q>.5?72:52;
  for(int i=0;i<72;i++){
    if(i>=steps) break;
    vec3 pos=ro+rd*t;
    vec2 h=mapHouse(pos);
    // 猩红深渊体积雾光累积
    float abyss=exp(-length(pos.xy-vec2(0.,2.6))*.48)*smoothstep(2.,-14.,pos.z);
    glow+=abyss*.032;
    if(h.x<.006){ mat=h.y; break; }
    t+=clamp(h.x*.85,.03,1.2);
    if(t>26.) break;
  }

  // 猩红深渊远景雾底色
  float bgMist=fbm3(pw*3.2+vec2(0.,-T*.14));
  vec3 fogCol=vec3(.32,.024,.022)*(.65+.55*bgMist)+vec3(.82,.10,.06)*exp(-length(pw-vec2(0.,.06))*2.8)*(.55+pulse*.45);
  vec3 col=fogCol;

  if(mat>.5 && t<26.){
    vec3 pos=ro+rd*t;
    vec3 n=calcHouseNormal(pos);
    vec3 lpRed=vec3(0.,2.8,-10.5);
    vec3 lpTop=vec3(0.,5.6,1.2);
    vec3 l1=normalize(lpRed-pos), l2=normalize(lpTop-pos);
    float d1=max(dot(n,l1),0.), d2=max(dot(n,l2),0.);
    float att1=1./(1.+.028*dot(lpRed-pos,lpRed-pos));
    float att2=1./(1.+.055*dot(lpTop-pos,lpTop-pos));
    float ao=clamp(mapHouse(pos+n*.35).x/.35,0.2,1.);

    if(mat<1.5){
      // 粗野主义清水混凝土模板纹理 vs 暗红反光中轴地毯
      float isFloor=step(.85,n.y);
      float inCarp=smoothstep(1.85,1.65,abs(pos.x))*isFloor;
      float board=.86+.14*smoothstep(.05,.16,abs(fract(pos.y*1.35)-.5));
      float grain=.85+.25*fbm3(pos.xz*.9+pos.xy*.7);
      vec3 concrete=vec3(.13,.14,.16)*board*grain;
      vec3 carpet=vec3(.22,.02,.024)*(.75+.4*fbm3(pos.xz*3.5));
      vec3 alb=mix(concrete,carpet,inCarp);
      col=alb*(vec3(1.55,.16,.11)*d1*1.9*att1 + vec3(.72,.82,.98)*d2*1.35*att2 + vec3(.045,.048,.062)*ao);
      // 抛光地面倒映倒悬金字塔与红光
      if(isFloor>.5){
        vec3 rf=reflect(rd,n);
        float sp=pow(max(dot(rf,l1),0.),14.)*att1;
        col+=vec3(1.,.18,.12)*sp*.85*(1.-inCarp*.4);
      }
      // 天顶冷白灯槽
      if(n.y<-.85 && abs(pos.x)<1.25 && fract(pos.z*.227)>.55 && pos.z>-4.){
        col+=vec3(.92,.94,1.)*1.2;
      }
    } else if(mat<2.5){
      // 委员会倒悬黑金字塔：漆黑曜石质感 + 锋利冷金/猩红菲涅尔轮廓
      float fres=pow(1.-max(dot(n,-rd),0.),2.4);
      vec3 sp=vec3(1.,.26,.16)*pow(max(dot(reflect(rd,n),l1),0.),22.);
      col=vec3(.012,.012,.016)+vec3(.12,.03,.035)*d1+vec3(.14,.16,.22)*d2*.5+vec3(1.,.24,.14)*fres*(1.15+pulse*.8)+sp*.8;
    } else {
      // 悬浮异象石块
      float fres=pow(1.-max(dot(n,-rd),0.),2.2);
      col=vec3(.08,.085,.10)*(vec3(1.3,.16,.12)*d1*att1+vec3(.7,.8,.95)*d2*att2+.12)+vec3(1.,.22,.14)*fres*.75;
    }
    float fog=1.-exp(-t*.085);
    col=mix(col,fogCol,fog*.86);
  }

  // 体积猩红光雾 + 希斯/海伦德同心几何共振声波
  col+=vec3(.95,.14,.09)*glow*(.85+pulse*.65);
  vec2 ringP=rot(p-vec2(0.,.06),T*.18);
  float hex=max(abs(ringP.x)*.866+abs(ringP.y)*.5,abs(ringP.y));
  float resWave=exp(-abs(hex-(.22+fract(T*.22)*.55))*46.)*(.12+pulse*.55)*smoothstep(.75,.15,hex);
  col+=vec3(1.,.32,.20)*resWave;

  col*=1.-.52*pow(length(p*vec2(.74,1.)),2.1);
  col=aces(col*1.06);
  return pow(col,vec3(.4545));
}
void main(){ gl_FragColor=vec4(sHouse(gl_FragCoord.xy/R),1.); }
`,
`/* 4 灯（心灵杀手 Alan Wake）：全幅巨釜湖冷雾夜色、松林火山脊、远岸灯塔扫光与悬垂黄铜拉绳台灯 */
vec3 cauldronLake(vec2 uv){
  float hz=.43;
  // 深邃压抑的太平洋西北子夜蓝灰天空
  vec3 sky=mix(vec3(.13,.18,.26),vec3(.025,.045,.085),smoothstep(hz,.88,uv.y));
  sky=mix(sky,vec3(.008,.014,.032),smoothstep(.58,1.,uv.y));
  float clouds=fbm(vec2(uv.x*2.4+T*.012,uv.y*4.8));
  sky=mix(sky,vec3(.16,.22,.32),smoothstep(.45,.86,clouds)*.55*smoothstep(hz,.62,uv.y));

  // 云层后的冷月晕光（关灯后暗界月色更清冷刺目）
  vec2 moonPos=vec2(.34,hz+.24);
  float moonGlow=exp(-length((uv-moonPos)*vec2(1.4,1.8))*4.2);
  float moonCore=smoothstep(.022,.010,length((uv-moonPos)*vec2(R.x/R.y,1.)));
  sky+=mix(vec3(.42,.56,.78),vec3(.68,.86,1.),1.-L)*moonGlow*(.42+.55*(1.-L));
  sky+=vec3(.92,.96,1.)*moonCore*(.5+.65*(1.-L));

  // 三重连绵松林火山剪影（潜行者之岛 Diver's Isle 与巨釜湖群峰）
  float pine1=sin(uv.x*140.)*.003+sin(uv.x*270.+1.4)*.002;
  float mFar=hz+.08+.13*fbm3(vec2(uv.x*2.6+1.1,2.2));
  float mMid=hz+.035+.085*fbm3(vec2(uv.x*4.4+3.8,4.7))+pine1;
  float isle=hz+.004+.038*exp(-pow((uv.x-.46)*8.5,2.))+pine1*1.4;

  vec3 c=sky;
  c=mix(c,vec3(.024,.042,.068),smoothstep(mFar+.006,mFar-.006,uv.y)*step(hz-.01,uv.y));
  c=mix(c,vec3(.013,.024,.040),smoothstep(mMid+.005,mMid-.005,uv.y)*step(hz-.01,uv.y));
  c=mix(c,vec3(.007,.012,.022),smoothstep(isle+.004,isle-.004,uv.y)*step(hz-.01,uv.y));

  // 湖面漂浮浓雾带
  float fogBand=fbm(vec2(uv.x*3.6-T*.022,uv.y*9.))*exp(-pow((uv.y-hz-.015)*16.,2.));
  c+=mix(vec3(.16,.24,.34),vec3(.24,.40,.54),1.-L)*fogBand*(.38+.38*(1.-L));

  // 潜行者之岛木屋孤灯 + 远岸灯塔穿透浓雾的扫光光束（心灵杀手核心意象）
  vec2 cabin=vec2(.46,hz+.014);
  c+=vec3(1.,.78,.42)*exp(-length((uv-cabin)*vec2(R.x/R.y,1.))*75.)*(.9+.5*(1.-L));
  vec2 lh=vec2(.20,hz+.068);
  float sweep=.3+.7*max(0.,sin(T*.68));
  float lhDot=exp(-length((uv-lh)*vec2(R.x/R.y,1.))*48.);
  float beamAng=(uv.y-lh.y)-(uv.x-lh.x)*.11;
  float lhBeam=exp(-abs(beamAng)*26.)*smoothstep(0.,.52,uv.x-lh.x)*exp(-(uv.x-lh.x)*2.4)*sweep;
  c+=vec3(1.,.93,.76)*(lhDot*1.4+lhBeam*.52)*(.65+.7*(1.-L));

  // 巨釜湖黑曜石水面（"It's not a lake. It's an ocean."）
  if(uv.y<hz+.006){
    float d=max(hz-uv.y,0.);
    float persp=1./(d+.045);
    float wv=fbm(vec2(uv.x*8.,persp*.45-T*.22))*.55+fbm3(vec2(uv.x*18.,persp*.9-T*.34))*.3+sin(uv.x*42.+T*.8+persp*2.5)*.15;
    vec3 w=mix(vec3(.028,.050,.084),vec3(.005,.011,.022),smoothstep(0.,.45,d));
    w+=vec3(.11,.19,.28)*wv*.15*(1.-d);
    // 月光、岛屋灯火与灯塔在水面拉长的破碎倒影
    w+=mix(vec3(.44,.58,.78),vec3(.62,.86,1.),1.-L)*exp(-pow((uv.x-.34)*5.5,2.))*smoothstep(0.,.38,d)*.30*(.3+.7*wv)*(1.+.65*(1.-L));
    w+=vec3(1.,.74,.38)*exp(-pow((uv.x-.46)*28.,2.))*smoothstep(0.,.22,d)*.35*(.4+.6*wv);
    w+=vec3(1.,.90,.66)*exp(-pow((uv.x-.20)*16.,2.))*smoothstep(0.,.28,d)*.36*(.45+.55*wv)*(.65+.6*(1.-L));
    // 暗界细微水波微光
    float darkRipple=fbm3(vec2(uv.x*5.5+T*.05,persp*.8-T*.32))*exp(-d*4.2);
    w+=vec3(.12,.28,.44)*darkRipple*(1.-L)*.26;
    c=mix(w,c,smoothstep(hz-.005,hz+.006,uv.y));
  }
  return c;
}
vec3 sLamp(vec2 uv){
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  // 全幅夜湖（告别方正小窗！关灯后暗界巨釜湖清晰冷冽，开灯时笼罩在温暖灯晕与薄雾之下）
  vec3 col=cauldronLake(uv+M*vec2(.012,.006));
  col=col*mix(1.48,.78,L)+vec3(.012,.034,.056)*(1.-L);

  // 右前景垂吊复古黄铜灯罩（The Clicker / Bright Falls 意象）
  float lx=min(.54,asp*.33);
  float apex=.40;
  float yy=apex-p.y;
  // 温暖柔和的体积光锥 + 空气浮尘
  float halfw=.07+.58*max(yy,0.);
  float cone=step(0.,yy)*smoothstep(halfw,halfw-.24,abs(p.x-lx))*smoothstep(1.05,.04,yy);
  float dust=fbm3(vec2(p.x*16.+T*.12,p.y*16.-T*.18));
  col+=vec3(1.,.72,.38)*cone*(.30+.14*dust)*L;

  // 吊杆与 3D 金属光泽灯罩
  float wire=step(abs(p.x-lx),.0028)*step(apex+.07,p.y);
  col=mix(col,vec3(.05,.045,.04),wire);
  float sy=smoothstep(.31,.33,p.y)*smoothstep(.45,.43,p.y);
  float sw=.048+.092*smoothstep(.45,.31,p.y);
  float dxShade=(p.x-lx)/max(sw,.001);
  float shade=sy*smoothstep(1.,0.92,abs(dxShade));
  vec3 brass=vec3(.09,.07,.045)+vec3(.42,.30,.15)*pow(max(0.,1.-abs(dxShade+.28)*1.6),3.)*(.35+.65*L);
  col=mix(col,brass,shade);
  // 炽热钨丝灯泡微光
  float bulb=exp(-length((p-vec2(lx,.31))*vec2(1.,1.45))*24.);
  col+=vec3(1.,.86,.54)*bulb*1.85*L;

  // 物理摆动黄铜串珠拉绳
  float sway=sin(T*9.)*C*.038;
  float beadY=.04-C*.085;
  float cordFrac=clamp((.31-p.y)/max(.31-beadY,.001),0.,1.);
  float cordX=lx+.048+sway*cordFrac;
  float cordMask=step(abs(p.x-cordX),.0030)*step(beadY,p.y)*step(p.y,.31);
  cordMask*=.45+.55*step(.45,fract(p.y*54.));
  col=mix(col,vec3(.68,.54,.36)*(.55+.45*L),cordMask*.92);
  float bead=smoothstep(.016,.007,length(p-vec2(lx+.048+sway,beadY)));
  col=mix(col,vec3(.92,.74,.44),bead);
  col+=vec3(1.,.84,.50)*bead*.5*(.4+.6*L);

  col*=1.-.36*pow(length(p*vec2(.72,1.)),2.);
  col=aces(col*1.12);
  return pow(col,vec3(.4545));
}
void main(){ gl_FragColor=vec4(sLamp(gl_FragCoord.xy/R),1.); }
`,
`/* 5 视界（星际穿越 Gargantua）：IMAX 级史瓦西测地线黑洞 + 解析平滑光子环 + 高不透明度前景吸积盘 + 相对论多普勒火环 */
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
  // 炽烈熔金→炽白核心→暗红余烬（比乳白更有 IMAX 电影对比张力）
  vec3 c=mix(vec3(.36,.05,.008),vec3(.96,.30,.04),smoothstep(0.,.36,t));
  c=mix(c,vec3(1.,.72,.28),smoothstep(.34,.74,t));
  c=mix(c,vec3(1.,.96,.88),smoothstep(.72,1.15,t));
  c=mix(c,vec3(.88,.94,1.08),smoothstep(1.12,1.45,t));
  return c;
}
vec3 sHole(vec2 uv){
  float asp=R.x/R.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  vec2 pr=rot(p,-.16);
  float yaw=.52+sin(T*.042)*.08+M.x*.10;
  float pit=.16+M.y*.055;
  float dist=(asp<1.?25.:19.0)-U*1.5;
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

    // 线段解析最近距离：彻底消灭光子环锯齿！
    vec3 seg=np-pos;
    float segLen2=dot(seg,seg);
    float uSeg=clamp(-dot(pos,seg)/max(segLen2,1e-7),0.,1.);
    float segMinR=length(pos+seg*uSeg);
    minR=min(minR,segMinR);

    // 贴合赤道面的柔和体积散射
    float hrNow=length(pos.xz);
    if(abs(pos.y)<.22 && hrNow>2.4 && hrNow<11.2){
      float vProf=exp(-pos.y*pos.y*72.)*smoothstep(2.4,3.1,hrNow)*smoothstep(11.2,5.0,hrNow);
      diskGlow+=vProf*dt*.042*tr;
    }

    // 精确检测穿过赤道吸积盘平面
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

        // 克尔黑洞贴近光子球的内缘 + 外缘柔和羽化（无硬月牙接缝）
        float radial=smoothstep(1.62,2.55,hr)*smoothstep(11.2,4.2,hr);
        float innerHot=exp(-(hr-1.85)*.62);

        // 相对论多普勒聚束（朝向镜头一侧炽热金白，背离一侧深熔橙红）
        vec3 tang=normalize(vec3(-hp.z,0.,hp.x));
        float beta=clamp(sqrt(.68/hr),0.,.62);
        float cs=dot(tang,-normalize(v));
        float doppler=pow(1./(1.-beta*cs*.82),2.5);

        float temp=clamp((.24+.90*innerHot+.32*fine)*pow(doppler,.50),0.,1.42);
        vec3 dc=blackbody(temp)*(.44+2.35*innerHot+1.05*fine)*doppler*(1.+U*.32);
        // 前景致密等离子盘高不透明度遮挡后方次级影像，彻底消除底部重影月牙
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

  // 解析平滑爱因斯坦光子环：紧贴黑洞阴影边缘并被前景吸积盘完全遮挡
  float photonRing=exp(-pow((minR-1.51)*28.,2.))*smoothstep(1.06,1.28,minR)*(1.-captured)*tr;
  col+=vec3(1.,.86,.58)*photonRing*(1.45+U*.65);

  // 吸积盘体积散射辉光
  col+=vec3(1.,.50,.18)*diskGlow*(1.1+U*.35);

  // 引力透镜弯曲后的深空星野
  col+=tr*starfield(normalize(v))*.95;

  // IMAX 变形宽银幕水平柔光耀斑
  float flare=exp(-abs(pr.y)*20.)*exp(-abs(pr.x+.18)*2.5)*(.12+U*.18);
  col+=vec3(1.,.70,.38)*flare;

  col=aces(col*.60);
  return pow(col,vec3(.4545));
}
void main(){ gl_FragColor=vec4(sHole(gl_FragCoord.xy/R),1.); }
`,
`/* 6 双星落（星球大战 · 塔图因）：无锯齿 3D 连绵沙海、双落日暮色苍穹与湿气蒸发器剪影 */
vec3 L1, L2;
float Hm(vec2 p){
  // 光滑宏大沙丘地形（细沙波纹仅用于法线扰动，彻底消灭地平线步进缺口！）
  float hills=(fbm3(p*vec2(.0011,.00085))-.42)*15.;
  float roll=(fbm3(p*.0075)-.5)*9.2;
  vec2 w=p*.015+vec2(fbm3(p*.0038),fbm3(p*.0038+3.7))*3.8;
  float r=1.-abs(sin(w.x+sin(w.y*.5)*.8));
  return hills+roll+r*r*1.7;
}
vec3 sky(vec3 rd,float disk){
  float y=max(rd.y,0.);
  vec3 c=mix(vec3(.78,.32,.13),vec3(.20,.085,.13),smoothstep(0.,.14,y));
  c=mix(c,vec3(.018,.020,.048),smoothstep(.09,.52,y));
  float a=max(dot(rd,L1),0.), b=max(dot(rd,L2),0.);
  c+=vec3(1.,.58,.24)*pow(a,10.)*.72+vec3(1.,.24,.07)*pow(b,14.)*.58;
  // Tatoo I（较大炽白金阳）与 Tatoo II（炽烈橙红双子星，确保双日清晰震撼）
  c+=disk*(vec3(1.,.74,.40)*pow(a,360.)*1.5+vec3(1.,.28,.06)*pow(b,260.)*1.9);
  float s1=smoothstep(.99918,.99944,a);
  float s2=smoothstep(.99928,.99952,b);
  c+=disk*vec3(1.,.95,.84)*14.*s1;
  c+=disk*vec3(1.,.46,.12)*12.*s2;
  // 苍茫晚霞云带
  vec2 cp=rd.xz/(rd.y+.055)*1.1+vec2(T*.008,0.);
  float cl=smoothstep(.50,.84,fbm(cp*vec2(.46,2.9)))*smoothstep(0.,.055,rd.y)*smoothstep(.36,.065,rd.y);
  c=mix(c,vec3(.66,.24,.13)*(.36+1.85*pow(a,5.)),cl*.62);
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
  float s1=.205-.022*(.5+.5*sin(T*.02)), s2=s1-.072;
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

  vec3 hz=sky(normalize(vec3(rd.x,.004,rd.z)),0.);
  vec3 col=rd.y<0.?hz*.72:sky(rd,1.);

  // 柔和抗锯齿远景沙漠台地（用 smoothstep 彻底消除像素锯齿缺口）
  float az=atan(rd.x,rd.z);
  for(int k=0;k<3;k++){
    float fk=float(k);
    float rh=.005+.007*(2.-fk)+(fbm3(vec2(az*(3.8+fk*4.5)+fk*13.,fk*7.))-.38)*(.062-.016*fk);
    rh=max(rh,0.);
    float ridgeMask=smoothstep(rh+.004,rh-.002,rd.y);
    float sl=clamp((rh-rd.y)*36.,0.,1.);
    vec3 hc=mix(hz*.94,vec3(.18,.07,.06),(.24+.22*fk)*(1.-sl*.32));
    hc+=vec3(1.,.48,.22)*pow(max(dot(normalize(vec3(rd.x,0.,rd.z)),normalize(vec3(L1.x,0.,L1.z))),0.),32.)*.16*(1.-fk*.3);
    col=mix(col,hc,ridgeMask);
  }

  if(hit>0.){
    vec3 q=ro+rd*hit; float e=.18+hit*.003;
    float rip=cos(q.x*.85+q.z*.45+fbm3(q.xz*.07)*3.)*.035;
    vec3 n=normalize(vec3(Hm(q.xz-vec2(e,0))-Hm(q.xz+vec2(e,0))+rip,2.*e,Hm(q.xz-vec2(0,e))-Hm(q.xz+vec2(0,e))+rip*.6));
    vec3 alb=vec3(.44,.21,.10)*(.8+.4*fbm3(q.xz*.04));
    float d1=max(dot(n,L1),0.), d2=max(dot(n,L2),0.);
    float rim=pow(1.-max(dot(n,-rd),0.),4.);
    vec3 lin=vec3(1.,.64,.34)*pow(d1,1.4)*3.4+vec3(1.,.28,.10)*pow(d2,1.5)*1.5+vec3(.15,.075,.13)*(.35+.65*n.y)*.6;
    vec3 rf=reflect(rd,n);
    float sh=pow(max(dot(rf,L1),0.),22.)*rim;
    vec3 duneCol=alb*lin+vec3(1.,.58,.28)*sh*.24;
    // 远距离丝滑融进沙尘雾，无硬接缝
    float fg=1.-exp(-hit*.0014);
    float farFade=smoothstep(3000.,1100.,hit);
    duneCol=mix(duneCol,hz*.88,clamp(fg*fg*.95,0.,1.));
    col=mix(col,duneCol,farFade);
  }

  // 流动的热带沙漠金尘
  float sandWind=fbm(vec2(uv.x*2.4-T*(.05+U*.12),uv.y*14.))*smoothstep(.60,.26,uv.y);
  col+=vec3(.96,.48,.24)*sandWind*(.048+U*.095);

  // 克制的近景沙脊 + 湿气蒸发器 + 拉尔斯农庄穹顶
  float W=asp*.5, px=1.3/R.y, fx=p.x/W;
  float m=1.-smoothstep(-px,px,p.y-rg(fx));
  m=max(m,vap(p,.44,W,1.42,px));
  m=max(m,vap(p,.64,W,.96,px));
  m=max(m,vap(p,-.28,W,.70,px));
  vec2 dc=vec2(-.58*W,rg(-.58));
  m=max(m,(1.-smoothstep(-px,px,length((p-dc)*vec2(1.,1.28))-.035))*step(dc.y-.01,p.y));
  vec3 sc=vec3(.048,.021,.017)+vec3(1.,.46,.22)*.032*smoothstep(-.3,.25,p.y);
  col=mix(col,sc,m);

  // 柔和双日水平微耀斑
  float flare=exp(-abs(p.y-.09)*18.)*exp(-abs(p.x+.04)*2.4)*(.11+U*.16);
  col+=vec3(1.,.62,.28)*flare;

  col=aces(col*1.06);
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

// 3D 海伦德正多面体与 3D 环轨 SDF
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
  // 希斯共振：3D 悬浮碎裂黑曜石棱柱与四面体矩阵
  float s=sin(e*3.14159);
  float d=1e5;
  for(int i=0;i<5;i++){
    float fi=float(i);
    float ang=fi*1.2566+e*2.4;
    float spread=(.22+.78*e)*(.75+.25*sin(fi*2.3));
    vec3 ctr=vec3(cos(ang)*spread, sin(ang*1.3+fi)*.45*spread, -0.35+.55*sin(fi*1.7+e*2.));
    vec3 q=p-ctr;
    q.xz=rot(q.xz,e*3.1+fi*1.2);
    q.xy=rot(q.xy,e*2.2-fi*.9);
    vec3 a=abs(q);
    float oct=(a.x+a.y+a.z-(.28+.24*s))*.57735;
    float slab=max(max(a.x-.12,a.y-(.36+.18*s)),a.z-.12);
    d=min(d, mod(fi,2.)<1. ? oct : slab);
  }
  return d;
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
vec3 hissNormal(vec3 p,float e){
  vec2 d=vec2(.004,0.);
  float c=sdHissCluster(p,e);
  return normalize(vec3(
    sdHissCluster(p+d.xyy,e)-c,
    sdHissCluster(p+d.yxy,e)-c,
    sdHissCluster(p+d.yyx,e)-c
  ));
}

// K=1：海伦德共振（3D 多面体晶核 + 3D 立体旋转轨道光环 + 虹彩折射展开）
vec3 trHedron(vec2 uv,float p,bool fromWhite){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  vec2 c0=(uv-.5)*vec2(asp,1.);
  float r2=length(c0);

  float ripple=sin(r2*26.-p*14.)*exp(-r2*1.6)*s*.015;
  vec2 dir=c0/(r2+1e-4);
  vec2 ua=.5+(uv-.5)*(1.-.16*e)+dir*ripple;
  vec2 ub=.5+(uv-.5)*(1.+.14*(1.-e))-dir*ripple*.5;
  vec3 colA=fromWhite ? vec3(1.) : SAChrom(ua,dir*s*.007);
  vec3 colB=SBChrom(ub,dir*s*.005);

  // 3D 光线步进：外层海伦德晶体 + 两个正交倾斜的 3D 谐振光环
  vec3 ro=vec3(0.,0.,2.55-e*.55);
  vec3 rd=normalize(vec3(c0,-1.55));
  float ax=.45+e*2.2, ay=.3+e*2.9;
  float rad=mix(.08,1.32,pow(e,1.3));
  float t=0., hit=-1., ringGlow=0.;
  for(int i=0;i<28;i++){
    vec3 q=ro+rd*t;
    vec3 qr=rot3(q,ax,ay);
    float dPoly=sdHedron(qr,rad);
    // 3D 正交陀螺共振环
    vec3 r1p=rot3(q,ax*1.3+.8,ay*.7);
    vec3 r2p=rot3(q,-ax*.9,ay*1.4+1.1);
    float dRing=min(sdTorusRing(r1p,rad*1.28,.012), sdTorusRing(r2p,rad*1.52,.009));
    ringGlow+=exp(-max(dRing,0.)*38.)*.11*s;
    if(dPoly<.004){ hit=t; break; }
    t+=min(dPoly,dRing+.05)*.88;
    if(t>5.2) break;
  }

  vec2 rp=rot(c0,(1.-e)*1.3);
  float poly=max(max(abs(rp.x)*.866+abs(rp.y)*.5, abs(rp.y)), abs(rp.x)*.5+abs(rp.y)*.866);
  float portalRad=mix(0.,1.62,pow(smoothstep(.10,.98,e),1.38));
  float inPortal=smoothstep(portalRad+.024,portalRad-.024,poly);
  vec3 col=mix(colA*(fromWhite?1.:1.-.26*s), colB, inPortal);

  if(hit>0. && p<.92){
    vec3 pos=ro+rd*hit;
    vec3 n=hedronNormal(pos,rad,ax,ay);
    float fres=pow(1.-max(dot(n,-rd),0.),2.5);
    vec2 refrUV=clamp(uv+n.xy*.06*(1.-e*.45),.01,.99);
    vec3 crystal=mix(SBChrom(refrUV,n.xy*.007), colB, .35);
    vec3 spec=vec3(1.,.96,.88)*pow(max(dot(reflect(rd,n),normalize(vec3(.5,.7,1.))),0.),20.);
    vec3 irid=mix(vec3(.62,.92,1.),vec3(1.,.82,.48),fres);
    float alpha=smoothstep(0.,.14,p)*smoothstep(.92,.58,p);
    col=mix(col, crystal*.82 + irid*fres*.88 + spec*.95, alpha*.88);
  }

  // 3D 轨道光环辉光（替代生硬 2D 六边形白线）
  col+=mix(vec3(.96,.90,.78),vec3(.72,.92,1.),.35)*min(ringGlow,1.35);
  col+=vec3(1.,.94,.84)*smoothstep(.009,0.,abs(poly-portalRad))*s*.85;
  return col;
}

// K=2：希斯共振（真正 3D 光线步进悬浮黑曜石四面体/棱柱阵列 + 猩红声波驻波撕裂空间）
vec3 trHiss(vec2 uv,float p){
  float asp=R.x/R.y;
  float e=ease(p);
  float s=sin(p*3.14159);
  vec2 c0=(uv-.5)*vec2(asp,1.);
  float r2=length(c0);

  // 猩红声波空间畸变 + 几何分块翻折底图
  float wave=sin(r2*30.-p*18.)*exp(-r2*1.4)*s;
  vec2 shear=vec2(wave*.016, sin(c0.x*16.+p*12.)*.008*s);
  vec3 colA=SAChrom(uv+shear, vec2(.012*s,0.));
  vec3 colB=SBChrom(uv-shear*.7, vec2(.009*s,0.));

  // 菱形门户撕开新世界
  vec2 rd45=rot(c0,.7854+e*.45);
  float diam=abs(rd45.x)+abs(rd45.y);
  float openR=mix(0.,2.2,pow(smoothstep(.08,.96,e),1.25));
  float inB=smoothstep(openR+.06,openR-.06,diam);
  vec3 col=mix(colA*(1.-.3*s), colB, inB);

  // 3D 光线步进希斯黑曜石异象几何群
  vec3 ro=vec3(0.,0.,2.45-e*.35);
  vec3 rd=normalize(vec3(c0,-1.5));
  float t=0., hit=-1., hissHalo=0.;
  for(int i=0;i<26;i++){
    vec3 q=ro+rd*t;
    float d=sdHissCluster(q,e);
    hissHalo+=exp(-max(d,0.)*22.)*.065*s;
    if(d<.005){ hit=t; break; }
    t+=d*.85;
    if(t>4.8) break;
  }
  if(hit>0. && p<.94){
    vec3 pos=ro+rd*hit;
    vec3 n=hissNormal(pos,e);
    float fres=pow(1.-max(dot(n,-rd),0.),2.2);
    vec3 ld=normalize(vec3(.2,.4,1.));
    float diff=max(dot(n,ld),0.);
    vec3 obsidian=vec3(.025,.012,.016)+vec3(.12,.025,.03)*diff+vec3(1.,.18,.10)*fres*1.45;
    vec3 refr=SBChrom(clamp(uv+n.xy*.05,.01,.99),vec2(.008,0.))*.28;
    float alpha=smoothstep(0.,.12,p)*smoothstep(.94,.62,p);
    col=mix(col, obsidian+refr, alpha*.92);
  }
  // 希斯猩红共振光晕与驻波棱线
  col+=vec3(1.,.16,.10)*min(hissHalo,1.25);
  col+=vec3(1.,.22,.12)*smoothstep(.014,0.,abs(diam-openR))*s*1.2;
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
  clearTimeout(noteTimer); noteEl.classList.remove('on');
  if (prev === INTRO) clearTimeout(enterTimer);
  setChrome(n);
  if (n === INTRO) { caption(-1); resetChat(); lockUntil = performance.now() + 900; return; }
  if (n === WORKS) { tickObserver(); $('#works').focus({ preventScroll: true }); caption(-1); lockUntil = performance.now() + 950; return; }
  const target = n;
  if (prev === INTRO) {
    sA = sB = target; prog(target); resize();
    busy = !reduce; body.classList.toggle('busy', busy);
    kind = 9; // 从纯白屋子以 3D 海伦德共振棱镜展开至全屏
    tStart = performance.now(); pr = busy ? .0001 : 0; dur = reduce ? 10 : 1450;
    caption(n, reduce ? 0 : 880);
    lockUntil = performance.now() + (reduce ? 200 : 1400);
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
    const cordX = Math.min(.54, asp * .33) + .048;
    const nearCord = Math.abs(nx - cordX) < .17 && ny > -.10 && ny < .46;
    if (nearCord || ny === null) {
      lampOn = !lampOn; cord = 1;
      note(lampOn ? '（你把灯拉亮了。暖光落下，巨釜湖退回迷雾之后。）' : '（你拉灭了台灯。这不是湖——暗界与月色涌成了无边之海。）');
      requestRender();
    } else {
      note('（黄铜拉绳在右侧灯罩下方。试着拉动它。）', 2600);
    }
    return;
  }
  if (cur === HOUSE) {
    houseAlert = 1;
    note('（共振波穿过太古屋巨柱，倒悬黑金字塔微微震颤。）');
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
