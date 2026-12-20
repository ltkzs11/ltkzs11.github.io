(() => {
'use strict';
/* ============================================================
   聊天框战神 —— 一个聊天框，发送之后才进门。
   0 风雪（影之刃零）  1 疾风（对马岛之魂，印象派笔触）
   2 赐福（艾尔登法环）  3 视界（星际穿越）  4 双星落（星球大战）
   5 作品
   画面都是静态图或程序绘制，靠着色器让它动起来。
   ============================================================ */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const body = document.body;

const CAPS = [['风雪夜归人', '影之刃零'], ['千里快哉风', '对马岛之魂'], ['赐 福', '艾尔登法环'], ['视 界', '星际穿越'], ['双星落', '星球大战']];
const NS = 5, WORKS = 5, HOLE = 3, DUNE = 4, INTRO = -1;
const KIND = [3, 4, 2, 6];   // 相邻两幕之间的过渡：风、赐福之光、海伦德、星界回廊；跨幕一律墨晕

const COMMON = `
precision highp float;
uniform vec2 R; uniform float T; uniform float P; uniform float A; uniform float B; uniform float K;
uniform vec2 M; uniform float Q;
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
`/* 0 风雪：静帧缓推，三层雪随风斜落 */
float flake(vec2 uv,float sc,float sp,float sz,float dr){
  vec2 p=uv*vec2(R.x/R.y,1.)*sc; p.y+=T*sp; p.x+=T*sp*dr+sin(T*.4+p.y*.35)*.25;
  vec2 id=floor(p), f=fract(p)-.5; float h=h1(id);
  vec2 o=(h2(id+3.1)-.5)*.7; float d=length(f-o);
  return smoothstep(sz,sz*.15,d)*step(.42,h);
}
vec3 sSnow(vec2 uv){
  float z=1.05+.035*(.5+.5*sin(T*.045));
  vec3 c=cover(tv,AS,uv,z,vec2(.012*sin(T*.03),0.)+M*.006);
  c=mix(vec3(luma(c)),c,.75)*vec3(.94,.99,1.06);
  float s=flake(uv,12.,.8,.05,.55)*.3+flake(uv,6.5,.65,.06,.6)*.55+flake(uv,3.2,.5,.05,.65)*.8;
  c+=vec3(.93,.96,1.)*s*(.8+.2*sin(T*.23));
  c+=vec3(.75,.85,1.)*fbm(vec2(uv.x*2.-T*.07,uv.y*3.))*.07;
  return c;
}
void main(){ gl_FragColor=vec4(sSnow(gl_FragCoord.xy/R),1.); }
`,
`/* 1 疾风：印象派——画面拆成笔触，草浪顺风向前翻涌 */
vec3 img(vec2 u){ return cover(tv,AS,u,1.04,M*.004); }
float wang(vec2 u){ return .1+(fbm3(u*1.6+vec2(-T*.04,T*.02))-.5)*.7; }
vec3 strokes(vec2 uv,vec3 base,float sz,float seed,float detail){
  float asp=R.x/R.y;
  vec2 q=uv*vec2(asp,1.)/sz; vec2 g=floor(q);
  float p1=-1., p2=-1., m1=0., m2=0.; vec3 c1=base, c2=base;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 id=g+vec2(float(i),float(j));
    vec2 h=h2(id+seed);
    vec2 cq=id+.5+(h-.5)*.9;
    vec2 cu=cq*sz/vec2(asp,1.);
    float grass=smoothstep(.56,.4,cu.y);
    float wave=sin(cu.x*8.-T*1.9+cu.y*5.+h.x*.8);
    float a=wang(cu)*(1.-grass*.5)+grass*(.25+wave*.32);
    vec2 d=rot(q-cq,a);
    float L=1.05+h.y*.7, W=.3+h.x*.14;
    vec2 e=d/vec2(L,W);
    float m=smoothstep(1.,.55,dot(e,e));
    if(m<=.001) continue;
    vec3 sc=img(cu);
    sc*=.92+.16*h.y;
    sc*=1.+grass*.2*smoothstep(.55,1.,wave);
    sc*=.95+.05*sin(e.y*9.+h.x*30.);
    float pr=h1(id+seed+7.3);
    if(pr>p1){ p2=p1; m2=m1; c2=c1; p1=pr; m1=m; c1=sc; }
    else if(pr>p2){ p2=pr; m2=m; c2=sc; }
  }
  vec3 r=mix(base,c2,m2*detail); return mix(r,c1,m1*detail);
}
float leaf(vec2 uv,float sc,float sp,float seed){
  vec2 p=uv*vec2(R.x/R.y,1.)*sc; p.x-=T*sp; p.y+=sin(T*.9+p.x*.6+seed)*.35;
  vec2 id=floor(p), f=fract(p)-.5; float h=h1(id+seed);
  vec2 o=(h2(id+seed+2.)-.5)*.6; vec2 d=rot(f-o,T*2.+h*6.); d.x*=.45;
  return smoothstep(.07,.02,length(d))*step(.9,h);
}
vec3 sWind(vec2 uv){
  vec3 c=img(uv);
  vec2 dx=vec2(.006,0.), dy=vec2(0.,.008);
  float k=length(img(uv+dx)-img(uv-dx))+length(img(uv+dy)-img(uv-dy));
  c=strokes(uv,c,.034,1.,1.);
  c=strokes(uv,c,.019,9.,1.);
  c=strokes(uv,c,.0095,23.,smoothstep(.04,.18,k));
  float l=leaf(uv,7.,1.4,3.)+leaf(uv,4.,1.,11.)*.8;
  c=mix(c,vec3(.98,.78,.4),l*.85);
  c=mix(vec3(luma(c)),c,1.18);
  c=c*.94+.05;
  c*=.97+.03*vn(gl_FragCoord.xy*.35);
  return c;
}
void main(){ gl_FragColor=vec4(sWind(gl_FragCoord.xy/R),1.); }
`,
`/* 2 赐福：黄金树的光柱缓缓流转，金尘上升 */
vec3 sGold(vec2 uv){
  float z=1.03+.03*(.5+.5*sin(T*.035));
  vec3 c=cover(tv,AS,uv,z,M*.006);
  vec2 d=(uv-vec2(.36,1.08))*vec2(R.x/R.y,1.); float ang=atan(d.x,-d.y), r=length(d);
  float rays=fbm3(vec2(ang*7.,T*.1))*fbm3(vec2(ang*19.+3.,-T*.15));
  c+=vec3(1.,.8,.45)*pow(rays,1.8)*.55*smoothstep(1.3,.15,r)*(.5+.5*luma(c));
  vec2 p=uv*vec2(R.x/R.y,1.)*8.; p.y-=T*.16; p.x+=sin(p.y*.6+T*.3)*.2;
  vec2 id=floor(p), f=fract(p)-.5; float h=h1(id+31.);
  float m=smoothstep(.08,0.,length(f-(h2(id)-.5)*.6))*step(.82,h)*(.5+.5*sin(T*2.+h*40.));
  c+=vec3(1.,.82,.5)*m*.5;
  return c*(1.+.03*sin(T*.6));
}
void main(){ gl_FragColor=vec4(sGold(gl_FragCoord.xy/R),1.); }
`,
`/* 3 视界：史瓦西黑洞，光线在引力下弯折 */
vec3 stars(vec3 d){
  vec3 c=vec3(0.);
  for(int k=0;k<2;k++){
    float sc=k==0?90.:220.;
    vec3 q=d*sc; vec3 id=floor(q); vec3 f=fract(q)-.5;
    float h=h3(id);
    if(h>.985-float(k)*.01){
      float s=smoothstep(.22,0.,length(f-(vec3(h3(id+1.),h3(id+2.),h3(id+3.))-.5)*.5));
      c+=s*mix(vec3(.7,.8,1.),vec3(1.,.85,.7),h3(id+5.))*(k==0?1.6:.9);
    }
  }
  float band=pow(1.-abs(dot(d,normalize(vec3(.25,1.,.35)))),6.);
  c+=vec3(.35,.32,.45)*band*fbm(d.xz*3.+d.y*2.)*.18;
  return c;
}
vec3 sHole(vec2 uv){
  vec2 p=(uv-.5)*vec2(R.x/R.y,1.);
  float yaw=.3+sin(T*.03)*.08+M.x*.06, pit=.075+M.y*.02;
  float asp=R.x/R.y; float dist=asp<1.?44.:30.;
  vec3 ro=vec3(sin(yaw)*cos(pit),sin(pit),-cos(yaw)*cos(pit))*dist;
  vec3 fw=normalize(-ro), rt=normalize(cross(vec3(0,1,0),fw)), up=cross(fw,rt);
  vec3 v=normalize(p.x*rt+p.y*up+1.7*fw);
  vec3 pos=ro, col=vec3(0.); float tr=1.;
  vec3 cr=cross(pos,v); float hh=dot(cr,cr);
  for(int i=0;i<200;i++){
    if(float(i)>120.+Q*80.) break;
    float r=length(pos);
    float dt=clamp(.07*r,.03,.9);
    vec3 acc=-1.5*hh*pos/pow(r,5.);
    v+=acc*dt; vec3 np=pos+v*dt;
    if(pos.y*np.y<0.){
      vec3 hp=mix(pos,np,pos.y/(pos.y-np.y)); float hr=length(hp.xz);
      if(hr>2.6&&hr<9.){
        float ang=atan(hp.z,hp.x)-T*.9/pow(hr,1.5);
        vec2 q=vec2(cos(ang),sin(ang))*hr;
        float n=fbm(q*1.1)*.45+fbm(vec2(hr*5.,ang*1.5))*.55; n=pow(n,1.6)*1.6;
        float prof=smoothstep(2.6,3.,hr)*smoothstep(9.,4.5,hr);
        float temp=pow(3./hr,1.1);
        vec3 tang=normalize(vec3(-hp.z,0.,hp.x));
        float beta=sqrt(.5/hr), cs=dot(tang,-normalize(v));
        float g=1./(1.-beta*cs*.75); g=pow(g,2.4);
        vec3 dc=mix(vec3(.9,.32,.08),vec3(1.,.86,.66),clamp(temp*g*.8,0.,1.))*(.5+2.6*temp*temp)*g;
        float da=clamp(prof*(.2+.8*n),0.,1.);
        col+=tr*dc*da; tr*=1.-da*.85;
      }
    }
    pos=np;
    if(r<1.){ tr=0.; break; }
    if(r>dist*1.6) break;
  }
  col+=tr*stars(normalize(v))*.8;
  col=aces(col*.62);
  return pow(col,vec3(.4545));
}

void main(){ gl_FragColor=vec4(sHole(gl_FragCoord.xy/R),1.); }
`,
`/* 4 双星落：塔图因的黄昏——两轮落日、沙脊上的人影、湿气蒸发器 */
vec3 L1, L2; vec2 CAM;
float rg(float fx){ return -.17+.06*exp(-pow((fx-.36)/.34,2.))+.006*sin(fx*7.+1.); }
float box(vec2 p,vec2 c,vec2 h,float px){ vec2 d=abs(p-c)-h; return 1.-smoothstep(-px,px,max(d.x,d.y)); }
float vap(vec2 p,float fx,float W,float sc,float px){
  float x=fx*W, y=rg(fx), hv=.075*sc; float m=0.;
  m=max(m,box(p,vec2(x,y+hv*.5),vec2(.0016*sc,hv*.5),px));
  m=max(m,box(p,vec2(x,y+hv*.56),vec2(.0095*sc,.0011*sc+px*.3),px));
  m=max(m,box(p,vec2(x,y+hv*.8),vec2(.0065*sc,.0011*sc+px*.3),px));
  m=max(m,box(p,vec2(x,y+hv*1.02),vec2(.0035*sc,.004*sc),px));
  m=max(m,box(p,vec2(x,y+hv*.08),vec2(.006*sc,.012*sc),px));
  return m;
}
float Hm(vec2 p){
  float far=0.;
  float hills=(fbm3(p*vec2(.0011,.0008))-.4)*14.;
  float roll=(fbm3(p*.009)-.5)*9.;
  vec2 w=p*.018+vec2(fbm3(p*.004),fbm3(p*.004+3.7))*4.;
  float r=1.-abs(sin(w.x+sin(w.y*.5)*.8));
  return hills+roll+r*r*1.6;
}
vec3 sky(vec3 rd,float disk){
  float y=max(rd.y,0.);
  vec3 c=mix(vec3(.62,.24,.1),vec3(.1,.04,.075),smoothstep(0.,.1,y));
  c=mix(c,vec3(.006,.006,.018),smoothstep(.07,.42,y));
  float a=max(dot(rd,L1),0.), b=max(dot(rd,L2),0.);
  c+=vec3(1.,.5,.22)*pow(a,24.)*.35+vec3(1.,.24,.08)*pow(b,30.)*.22;
  c+=disk*(vec3(1.,.6,.3)*pow(a,600.)*1.2+vec3(1.,.28,.1)*pow(b,800.)*1.);
  c+=disk*vec3(1.,.95,.85)*16.*smoothstep(.99962,.99967,a);
  c+=disk*vec3(1.,.5,.22)*11.*smoothstep(.99974,.99978,b);
  vec2 cp=rd.xz/(rd.y+.05)*1.2+vec2(T*.008,0.);
  float cl=smoothstep(.56,.86,fbm(cp*vec2(.5,2.6)))*smoothstep(.0,.05,rd.y)*smoothstep(.3,.06,rd.y);
  c=mix(c,vec3(.5,.17,.11)*(.35+1.6*pow(a,6.)),cl*.55);
  return c;
}
vec3 sDune(vec2 uv){
  float s1=.125-.025*(.5+.5*sin(T*.02)), s2=s1-.05;
  L1=normalize(vec3(sin(.03)*cos(s1),sin(s1),cos(.03)*cos(s1)));
  L2=normalize(vec3(sin(.13)*cos(s2),sin(s2),cos(.13)*cos(s2)));
  vec2 p=(uv-.5)*vec2(R.x/R.y,1.);
  float asp=R.x/R.y;
  vec3 fw=normalize(vec3(.12+M.x*.02,(asp<1.?.03:-.005)+M.y*.008,1.));
  float tt=T*.6;
  vec3 ro=vec3(.12*tt,0.,tt); CAM=ro.xz;
  ro.y=Hm(ro.xz)+4.;
  vec3 rt=normalize(cross(vec3(0,1,0),fw)), up=cross(fw,rt);
  float fl=asp<1.?1.15:1.8;
  vec3 rd=normalize(p.x*rt+p.y*up+fl*fw);
  float t=1., hit=-1., lh=0., ly=0.;
  for(int i=0;i<120;i++){
    if(float(i)>70.+Q*50.) break;
    if(rd.y>.02) break;
    vec3 q=ro+rd*t; float h=Hm(q.xz); float d=q.y-h;
    if(d<0.){ hit=t-(t-lh)*(-d)/(ly-d+1e-4); break; }
    lh=t; ly=d;
    t+=clamp(d*.55,.06,.06*t+.5);
    if(t>5000.) break;
  }
  vec3 hz=sky(normalize(vec3(rd.x,.003,rd.z)),0.);
  vec3 col;
  if(hit>0.){
    vec3 q=ro+rd*hit; float e=.15+hit*.003;
    vec3 n=normalize(vec3(Hm(q.xz-vec2(e,0))-Hm(q.xz+vec2(e,0)),2.*e,Hm(q.xz-vec2(0,e))-Hm(q.xz+vec2(0,e))));
    vec3 alb=vec3(.38,.19,.1)*(.8+.4*fbm3(q.xz*.04));
    float d1=max(dot(n,L1),0.), d2=max(dot(n,L2),0.);
    float rim=pow(1.-max(dot(n,-rd),0.),4.);
    float g1=pow(d1,1.5), g2=pow(d2,1.5);
    vec3 lin=vec3(1.,.6,.32)*g1*3.2+vec3(1.,.26,.1)*g2*1.4+vec3(.12,.06,.11)*(.35+.65*n.y)*.5;
    vec3 rf=reflect(rd,n);
    float sh=pow(max(dot(rf,L1),0.),24.)*rim;
    float crest=smoothstep(.0,.25,dot(n,normalize(vec3(L1.x,0.,L1.z))));
    col=alb*lin+vec3(1.,.55,.28)*sh*.18+vec3(1.,.5,.25)*crest*.05;
    float fg=1.-exp(-hit*.0016);
    col=mix(col,hz*.82,fg*fg*.9);
  } else col=rd.y<0.?hz*.55:sky(rd,1.);
  // 远丘：三层剪影，按方位角起伏，越远越淡
  float az=atan(rd.x,rd.z);
  for(int k=0;k<3;k++){
    float fk=float(k);
    float rh=.003+.006*(2.-fk)+ (fbm3(vec2(az*(4.+fk*5.)+fk*13.,fk*7.))-.38)*(.07-.018*fk);
    rh=max(rh,.0);
    float dist=2400.-fk*650.;
    if(rd.y<rh && (hit<0.||hit>dist)){
      float sl=clamp((rh-rd.y)*40.,0.,1.);
      vec3 hc=mix(hz*.92,vec3(.16,.06,.05),(.25+.22*fk)*(1.-sl*.3));
      hc+=vec3(1.,.45,.2)*pow(max(dot(normalize(vec3(rd.x,0.,rd.z)),normalize(vec3(L1.x,0.,L1.z))),0.),40.)*.12*(1.-fk*.3);
      col=hc;
    }
  }
  col+=vec3(.9,.42,.2)*fbm(vec2(uv.x*2.5-T*.04,uv.y*16.))*.025*smoothstep(.6,.35,uv.y);
  // 前景剪影
  float W=asp*.5, px=1.2/R.y, fx=p.x/W;
  float m=1.-smoothstep(-px,px,p.y-rg(fx));
  float xf=.3*W, yf=rg(.3)-.004, hf=.105, k=hf/.062;
  m=max(m,box(p,vec2(xf,yf+hf*.5),vec2(.0062*k,hf*.27),px));
  m=max(m,box(p,vec2(xf-.0013*k,yf+hf*.2),vec2(.0072*k,hf*.2),px)*(1.-box(p,vec2(xf-.0013*k,yf+hf*.13),vec2(.0011*k,hf*.13),px)));
  m=max(m,1.-smoothstep(-px,px,length(p-vec2(xf,yf+hf*.86))-.0068*k));
  m=max(m,box(p,vec2(xf,yf+hf*.74),vec2(.0035*k,.006*k),px));
  m=max(m,box(p,vec2(xf+.0075*k,yf+hf*.42),vec2(.0016*k,hf*.17),px));
  m=max(m,vap(p,.5,W,1.5,px)); m=max(m,vap(p,.68,W,1.05,px)); m=max(m,vap(p,-.24,W,.7,px));
  vec2 dc=vec2(-.62*W,rg(-.62)); m=max(m,(1.-smoothstep(-px,px,length((p-dc)*vec2(1.,1.25))-.034))*step(dc.y-.01,p.y));
    vec3 sc=vec3(.045,.02,.016)+vec3(1.,.45,.2)*.025*smoothstep(-.3,.3,p.y);
  col=mix(col,sc,m);
  col=aces(col*1.1);
  return pow(col,vec3(.4545));
}
void main(){ gl_FragColor=vec4(sDune(gl_FragCoord.xy/R),1.); }
`
];

const TRANS = COMMON + `
uniform sampler2D ta; uniform sampler2D tb;
float inb(vec2 u){ vec2 q=step(vec2(0.),u)*step(u,vec2(1.)); return q.x*q.y; }
vec3 SA(vec2 u){ return texture2D(ta,clamp(u,.001,.999)).rgb*inb(u); }
vec3 SB(vec2 u){ return texture2D(tb,clamp(u,.001,.999)).rgb*inb(u); }
vec3 zb(vec2 uv,float amt,bool a){ /* 径向推镜模糊 */
  vec3 c=vec3(0.); vec2 d=uv-.5;
  for(int i=0;i<8;i++){ float k=1.-amt*float(i)/8.; vec2 u=.5+d*k; c+=a?SA(u):SB(u); }
  return c/8.;
}
vec3 trans(vec2 uv){
  float p=P; float asp=R.x/R.y; float s=sin(p*3.14159);
  if(K<.5){ /* 墨晕：明暗处先行化开，缓慢沉入下一幕 */
    vec2 ua=.5+(uv-.5)*(1.-.04*p), ub=.5+(uv-.5)*(1.+.04*(1.-p));
    vec3 a=SA(ua), b=SB(ub);
    float n=fbm(uv*vec2(asp,1.)*2.2+vec2(T*.03,0.))*.75+luma(b)*.25;
    float th=mix(-.15,1.05,p);
    float m=smoothstep(th-.18,th+.18,1.-n);
    vec3 c=mix(a,b,m);
    return c*(1.-.35*s);
  }
  if(K<1.5){ /* 折叠：旧世界像纸一样向上翻折，露出颠倒的城市 */
    float e=smoothstep(0.,1.,p);
    float edge=e*1.08-.04;
    vec3 c;
    if(uv.y>edge){
      float span=max(1.-edge,.001); float w=(uv.y-edge)/span;
      vec2 u=vec2(.5+(uv.x-.5)*(1.-.22*e*(1.-w)),w);
      c=SA(u)*(1.-.55*e*(1.-w));
    } else {
      float w=uv.y/max(edge,.001);
      c=SB(.5+(uv-.5)*(1.+.1*(1.-e)))*(.55+.45*smoothstep(0.,.6,1.-w+.4*e));
    }
    c+=vec3(.92,.95,1.)*smoothstep(.005,0.,abs(uv.y-edge))*s*.5;
    return c;
  }
  if(K<2.5){ /* 海伦德：黑色棱体自中心升起、旋转、张开，吞下旧世界 */
    vec2 c0=(uv-.5)*vec2(asp,1.);
    float open=pow(smoothstep(.05,.95,p),1.6);
    vec2 r=rot(c0,(1.-p)*1.2+p*.3);
    float dm=max(abs(r.x)*.82+abs(r.y)*.58, abs(r.y)*1.05);
    float rad=mix(.0,1.4,open);
    vec2 za=.5+(uv-.5)*(1.-.18*p);
    vec3 a=SA(za)*(1.-.55*smoothstep(.2,.8,p));
    float core=smoothstep(.0,.25,p)*(1.-smoothstep(.55,.9,p));
    float body=smoothstep(rad+.25*core,rad+.25*core-.004,dm)-smoothstep(rad+.004,rad-.004,dm);
    vec3 c=a;
    c=mix(c,vec3(.012),clamp(body,0.,1.));
    float ins=smoothstep(rad+.004,rad-.004,dm);
    vec3 bb=SB(.5+(uv-.5)*(1.+(1.-open)*.25));
    c=mix(c,bb,ins);
    float facet=step(0.,r.x*r.y);
    c=mix(c,c*(.85+.15*facet),clamp(body,0.,1.));
    c+=vec3(1.,.97,.92)*smoothstep(.006,0.,abs(dm-rad))*(1.-p*.5)*1.4;
    c+=vec3(1.,.97,.92)*smoothstep(.004,0.,abs(dm-rad-.25*core))*core*.8;
    return c;
  }
  if(K<3.5){ /* 风：沿风向横扫，雪化为风 */
    vec2 q=uv*vec2(asp,1.);
    float n=fbm(vec2(q.x*.8,q.y*6.)+vec2(0.,T*.05))*.6+fbm(q*3.)*.4;
    float x=uv.x*.75+n*.35;
    float th=mix(-.2,1.15,p);
    float m=smoothstep(th+.12,th-.12,x);
    float sm=smoothstep(.25,0.,abs(x-th))*s;
    vec3 a=SA(uv-vec2(sm*.05,0.)), b=SB(uv+vec2((1.-m)*.03*s,0.));
    vec3 c=mix(a,b,m);
    c+=vec3(1.,.98,.94)*sm*.12;
    return c;
  }
  if(K<4.5){ /* 赐福：远方一点金光漫开 */
    vec2 c0=(uv-vec2(.5,.56))*vec2(asp,1.);
    float r=length(c0);
    float rad=mix(0.,1.3,smoothstep(.1,.9,p));
    float m=smoothstep(rad,rad-.35,r);
    vec3 a=zb(uv,.06*s,true), b=zb(uv,.08*(1.-p),false);
    vec3 c=mix(a,b,m);
    c+=vec3(1.,.82,.5)*exp(-abs(r-rad)*9.)*s*.35;
    c+=vec3(1.,.85,.6)*exp(-r*5.)*s*.25;
    return c;
  }
  if(K<5.5){ /* 希斯干扰：红色扫描撕裂，被吸入中心 */
    vec2 u=uv; u.x+=(h1(vec2(floor(uv.y*90.),floor(T*24.)))-.5)*.04*s*s;
    vec2 ua=.5+(u-.5)*(1.-.55*p*p);
    vec2 ub=.5+(u-.5)*(1.+(1.-p)*(1.-p)*1.4);
    float n=fbm(uv*3.+vec2(0.,T*.2));
    float th=p*1.3-.15;
    vec3 c=n<th?SB(ub):SA(ua);
    float rim=smoothstep(.012,0.,abs(n-th));
    float halo=smoothstep(.05,0.,abs(n-th));
    c=mix(c,vec3(luma(c))*vec3(1.4,.25,.22),s*.3);
    c+=vec3(1.,.1,.06)*(rim*1.4+halo*.15)*s;
    return c;
  }
  /* 星界：方形回廊层层翻转 */
  vec2 c0=(uv-.5)*vec2(asp,1.); float k=max(abs(c0.x),abs(c0.y)); float rg=floor(k*9.);
  float e=ease((p-rg*.055)/.42); float dir=mod(rg,2.)<1.?1.:-1.;
  vec2 ra=rot(c0,dir*e*1.5708), rb=rot(c0,dir*(e-1.)*1.5708);
  vec3 c=e<.5?SA(ra/vec2(asp,1.)+.5):SB(rb/vec2(asp,1.)+.5);
  float ln=abs(fract(k*9.+.5)-.5)/9.;
  c=mix(c,c*.55,s*.5);
  c+=vec3(.96,.95,.92)*smoothstep(.0025,0.,ln)*s*.75;
  return c;
}

void main(){
  vec2 uv=gl_FragCoord.xy/R;
  vec3 c= P<=0. ? SB(uv) : trans(uv);
  vec2 v=(uv-.5)*vec2(1.,.85);
  c*=1.-.22*pow(length(v)*1.3,2.4);
  c+=(h1(uv*R+fract(T*7.)*91.)-.5)*.035;
  gl_FragColor=vec4(c,1.);
}`;

/* ── WebGL ─────────────────────── */
const cv = $('#stage'), plate = $('.plate');
const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const IMGS = ['film/snow.webp', 'film/wind.webp', 'film/gold.webp'];
const aspects = [16 / 9, 1600 / 680, 16 / 9];
let ok = !!gl, progs = [], trans = null, fbos = [null, null], imgTex = [];

function compile(src) {
  const sh = (type, s) => { const o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, src));
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; 'R T P K M Q AS tv ta tb'.split(' ').forEach(n => u[n] = gl.getUniformLocation(p, n));
  return { p, u };
}
function mkTex() {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([230, 228, 222]));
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
if (ok) {
  try {
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    trans = compile(TRANS);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    IMGS.forEach(() => imgTex.push(mkTex()));
  } catch (e) { console.error(e); ok = false; }
}
if (!ok) body.classList.add('nogl');
function prog(i) {
  if (!progs[i]) { try { progs[i] = compile(COMMON + SCENES[i]); } catch (e) { console.error(e); progs[i] = null; } }
  return progs[i];
}
IMGS.forEach((src, i) => {
  const im = new Image(); im.decoding = 'async';
  im.onload = () => { if (!ok) return; gl.bindTexture(gl.TEXTURE_2D, imgTex[i]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); aspects[i] = im.width / im.height; };
  im.src = src + '?v=6';
});

/* ── 尺寸：以画框为准；程序场景按帧时自适应 ─── */
let heavyScale = coarse ? .6 : .85;
const heavy = i => i === HOLE || i === DUNE;
const capEl = $('.cap');
function plateSize() { const r = plate.getBoundingClientRect(); return [Math.max(2, r.width), Math.max(2, r.height), r]; }
function sceneSize(i) {
  const [w, h] = plateSize(), dpr = Math.min(devicePixelRatio || 1, 2);
  const budget = heavy(i) ? 8e5 * heavyScale : 2.2e6;
  const sc = Math.min(dpr, Math.sqrt(budget / (w * h)));
  return [Math.round(w * sc), Math.round(h * sc)];
}
function resize() {
  const [w, h, r] = plateSize(), dpr = Math.min(devicePixelRatio || 1, 2);
  const sc = Math.min(dpr, Math.sqrt(2.2e6 / (w * h)));
  cv.width = Math.round(w * sc); cv.height = Math.round(h * sc);
  capEl.style.top = Math.round(r.bottom + Math.min(40, innerHeight * .04)) + 'px';
}
function fboFor(slot, i) {
  const [w, h] = sceneSize(i), F = fbos[slot];
  if (!F || F.w !== w || F.h !== h) { if (F) { gl.deleteFramebuffer(F.f); gl.deleteTexture(F.t); } fbos[slot] = mkFbo(w, h); }
  return fbos[slot];
}
function renderScene(slot, i, now) {
  const P = prog(i); if (!P) return;
  const F = fboFor(slot, i);
  gl.bindFramebuffer(gl.FRAMEBUFFER, F.f); gl.viewport(0, 0, F.w, F.h);
  gl.useProgram(P.p);
  gl.uniform2f(P.u.R, F.w, F.h); gl.uniform1f(P.u.T, now / 1000);
  gl.uniform2f(P.u.M, mouse.x, mouse.y); gl.uniform1f(P.u.Q, heavyScale > .5 ? 1 : 0);
  if (i < IMGS.length) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, imgTex[i]); gl.uniform1i(P.u.tv, 0); gl.uniform1f(P.u.AS, aspects[i]); }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* ── 状态 ─────────────────────── */
let cur = INTRO, sA = 0, sB = 0, pr = 0, tStart = 0, dur = 2000, kind = 0, busy = false, lockUntil = 0;
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', e => { mouse.tx = (e.clientX / innerWidth - .5) * 2; mouse.ty = -(e.clientY / innerHeight - .5) * 2; });

const capT = $('.cap-t'), capN = $('.cap-n'), countB = $('.count b');
function setChrome(n) {
  body.classList.toggle('intro', n === INTRO);
  for (let i = 0; i <= WORKS; i++) body.classList.toggle('s' + i, i === n);
}
function caption(n, delay) {
  capEl.classList.add('off');
  if (n < 0 || n >= NS) return;
  setTimeout(() => { if (cur !== n) return; capT.textContent = CAPS[n][0]; capN.textContent = CAPS[n][1];
    countB.textContent = '0' + (n + 1); capEl.classList.remove('off'); }, delay);
}

function go(n) {
  n = Math.max(INTRO, Math.min(WORKS, n));
  if (n === cur || busy) return;
  const prev = cur; cur = n;
  setChrome(n);
  if (n === INTRO) { caption(-1); resetChat(); lockUntil = performance.now() + 1200; return; }
  if (n === WORKS) { $('#works').focus({ preventScroll: true }); caption(-1); lockUntil = performance.now() + 1300; return; }
  const target = n;
  if (prev === INTRO || prev === WORKS && target === sB) {
    if (prev === INTRO) { sA = sB = target; resize(); }
    caption(n, prev === INTRO ? 900 : 500);
    lockUntil = performance.now() + 1200; return;
  }
  busy = true; body.classList.add('busy');
  sA = sB; sB = target;
  kind = Math.abs(sA - sB) > 1 ? 0 : KIND[Math.min(sA, sB)];
  tStart = performance.now(); pr = .0001; prog(sB);
  dur = reduce ? 10 : 2100;
  caption(n, dur * .6);
  lockUntil = performance.now() + dur + 250;
}

function frame(now) {
  if (busy) {
    pr = Math.min(1, (now - tStart) / dur);
    if (pr >= 1) { busy = false; body.classList.remove('busy'); sA = sB; pr = 0; }
  }
  mouse.x += (mouse.tx - mouse.x) * .04; mouse.y += (mouse.ty - mouse.y) * .04;
  if (ok && cur !== INTRO && (cur !== WORKS || busy)) {
    if (busy) renderScene(0, sA, now);
    renderScene(1, sB, now);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
    gl.useProgram(trans.p); const u = trans.u;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, busy ? fbos[0].t : fbos[1].t); gl.uniform1i(u.ta, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fbos[1].t); gl.uniform1i(u.tb, 1);
    gl.uniform2f(u.R, cv.width, cv.height); gl.uniform1f(u.T, now / 1000);
    gl.uniform1f(u.P, busy ? Math.max(.0001, Math.min(.9999, pr)) : 0); gl.uniform1f(u.K, kind);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    perf(now);
  }
  requestAnimationFrame(frame);
}
let pf = [], lastNow = 0;
function perf(now) {
  const dt = now - lastNow; lastNow = now;
  if (!(heavy(sA) || heavy(sB)) || dt > 200) { pf = []; return; }
  pf.push(dt); if (pf.length < 30) return;
  const avg = pf.reduce((a, b) => a + b) / pf.length; pf = [];
  if (avg > 22 && heavyScale > .3) heavyScale *= .82;
}

/* ── 开场：聊天框 ─────────────────────── */
const chat = $('.chat'), txt = $('.txt', chat);
const MSG = '我喜欢你';
let typed = 0, typer = 0, sending = false;
function typeOn() {
  clearTimeout(typer); typed = 0; txt.textContent = ''; chat.classList.remove('ready');
  const step = () => { txt.textContent = MSG.slice(0, ++typed);
    if (typed < MSG.length) typer = setTimeout(step, 260 + Math.random() * 260); else chat.classList.add('ready'); };
  typer = setTimeout(step, reduce ? 0 : 1100);
}
function resetChat() { sending = false; $$('.bubble').forEach(b => b.remove()); chat.classList.remove('sent'); typeOn(); }
function send() {
  if (sending || cur !== INTRO) return; sending = true;
  clearTimeout(typer); txt.textContent = '';
  const b = document.createElement('div'); b.className = 'bubble';
  b.innerHTML = '<span></span><small>已读</small>'; b.firstChild.textContent = MSG;
  chat.appendChild(b); chat.classList.add('sent');
  setTimeout(() => go(0), reduce ? 0 : 1500);
}
chat.addEventListener('click', send);
chat.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); send(); } });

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
  if (now - accT > 220) acc = 0; accT = now;
  acc += e.deltaY;
  if (Math.abs(acc) > 60) { step(Math.sign(acc)); acc = 0; }
}, { passive: false });
works.addEventListener('wheel', e => {
  if (cur !== WORKS) return;
  if (e.deltaY < -20 && works.scrollTop <= 0 && performance.now() > lockUntil) { e.preventDefault(); go(WORKS - 1); }
}, { passive: false });
let ty = null;
addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
addEventListener('touchend', e => {
  if (ty === null) return; const dy = ty - e.changedTouches[0].clientY; ty = null;
  if (Math.abs(dy) < 50 || performance.now() < lockUntil) return;
  if (cur === WORKS) { if (dy < 0 && works.scrollTop <= 0) go(WORKS - 1); return; }
  step(Math.sign(dy));
}, { passive: true });
addEventListener('keydown', e => {
  if (cur === INTRO) return;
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
  go(n === 0 && cur === WORKS ? INTRO : n);
}));
$('.skip').addEventListener('click', e => { e.preventDefault(); go(WORKS); });

addEventListener('resize', resize);
setChrome(INTRO); resize(); typeOn(); caption(-1);
if (ok) [0, 1, 2, 3, 4].forEach((i, k) => setTimeout(() => prog(i), 300 + k * 500));
requestAnimationFrame(frame);
})();
