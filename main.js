(() => {
'use strict';
/* ============================================================
   单画布舞台
   0 灯（心灵杀手）  1 太古屋（控制）  2 异象（盗梦空间 / 奇异博士）
   3 风雪（影之刃零）  4 疾风（对马岛之魂）  5 王城（艾尔登法环）
   6 视界（星际穿越）  7 双星落（星球大战）  8 作品
   过渡：墨迹化开、海伦德棱体、镜像扭转、风、赐福之光、希斯干扰、星界回廊。
   ============================================================ */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const body = document.body;

const NODS = ['', '控制', '盗梦空间 · 奇异博士', '影之刃零', '对马岛之魂', '艾尔登法环', '星际穿越', '星球大战', ''];
const LAST = 8, NV = 6, HOLE = 6, DUNE = 7;

/* ── 着色器 ─────────────────────── */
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
`/* 0 灯：窗外的海 */
vec3 sRoom(vec2 uv){
  vec3 c=cover(tv,AS,uv,1.06,vec2(sin(T*.05)*.01,0.)+M*.006);
  return c*vec3(.86,.92,1.02)*.92;
}

void main(){ gl_FragColor=vec4(sRoom(gl_FragCoord.xy/R),1.); }
`,
`/* 1 太古屋：冷光、浮尘 */
vec3 sHouse(vec2 uv){
  vec3 c=cover(tv,AS,uv,1.03,M*.006);
  vec2 p=uv*vec2(R.x/R.y,1.)*9.; p.y+=T*.05; p.x+=sin(p.y*.7+T*.2)*.15;
  vec2 id=floor(p), f=fract(p)-.5; float h=h1(id+7.);
  c+=vec3(.85,.88,1.)*smoothstep(.06,0.,length(f-(h2(id)-.5)*.6))*step(.86,h)*.12;
  return c*vec3(.97,.97,1.03);
}
void main(){ gl_FragColor=vec4(sHouse(gl_FragCoord.xy/R),1.); }
`,
`/* 2 异象：折叠的城市 */
vec3 sCity(vec2 uv){
  vec3 c=cover(tv,AS,uv,1.03,M*.006);
  c=mix(vec3(luma(c)),c,.85)*vec3(.95,1.,1.05);
  return c;
}
void main(){ gl_FragColor=vec4(sCity(gl_FragCoord.xy/R),1.); }
`,
`/* 3 风雪 */
float flake(vec2 uv,float sc,float sp,float sz,float dr){
  vec2 p=uv*vec2(R.x/R.y,1.)*sc; p.y+=T*sp; p.x+=T*sp*dr+sin(T*.4+p.y*.35)*.25;
  vec2 id=floor(p), f=fract(p)-.5; float h=h1(id);
  vec2 o=(h2(id+3.1)-.5)*.7; float d=length(f-o);
  return smoothstep(sz,sz*.15,d)*step(.42,h);
}
vec3 sSnow(vec2 uv){
  vec3 c=cover(tv,AS,uv,1.04,M*.008);
  c=mix(vec3(luma(c)),c,.7)*vec3(.9,.97,1.08);
  float s=flake(uv,11.,.9,.05,.5)*.35+flake(uv,6.,.75,.06,.55)*.55+flake(uv,3.,.6,.05,.6)*.75;
  float gust=.5+.5*sin(T*.23);
  c+=vec3(.92,.96,1.)*s*(.75+.25*gust);
  c+=vec3(.75,.85,1.)*fbm(vec2(uv.x*2.-T*.08,uv.y*3.))*.06;
  return c;
}

void main(){ gl_FragColor=vec4(sSnow(gl_FragCoord.xy/R),1.); }
`,
`/* 4 疾风：风向前吹，汇向远方 */
vec3 sRide(vec2 uv){
  vec3 c=cover(tv,AS,uv,1.03,M*.006);
  vec2 vp=vec2(.52,.56); vec2 d=(uv-vp)*vec2(R.x/R.y,1.); float r=length(d), a=atan(d.y,d.x);
  float x=a/6.2831*70.; float ci=floor(x), fx=fract(x)-.5; float hh=h1(vec2(ci,9.));
  float lane=smoothstep(.07,0.,abs(fx-(hh-.5)*.5))*step(.5,hh);
  float run=fract(log(r+.001)*1.6+T*(.9+hh*.8)+hh*7.);
  float streak=lane*smoothstep(.78,1.,run)*smoothstep(.18,.7,r);
  c+=vec3(1.,.97,.9)*streak*.22;
  return c;
}

void main(){ gl_FragColor=vec4(sRide(gl_FragCoord.xy/R),1.); }
`,
`/* 5 王城：金色光尘 */
vec3 sGold(vec2 uv){
  vec3 c=cover(tv,AS,uv,1.04,M*.007);
  vec2 p=uv*vec2(R.x/R.y,1.)*7.; p.y-=T*.18; p.x+=sin(p.y*.6+T*.3)*.2;
  vec2 id=floor(p), f=fract(p)-.5; float h=h1(id+31.);
  float tw=.5+.5*sin(T*2.+h*40.);
  float m=smoothstep(.09,0.,length(f-(h2(id)-.5)*.6))*step(.8,h)*tw;
  c+=vec3(1.,.82,.5)*m*.55;
  return c*vec3(1.03,1.,.95);
}

void main(){ gl_FragColor=vec4(sGold(gl_FragCoord.xy/R),1.); }
`,
`/* 6 视界：史瓦西黑洞，光线在引力下弯折 */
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
`/* 7 双星落：塔图因的黄昏——两轮落日、沙脊上的人影、湿气蒸发器 */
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
const TRANS = `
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

uniform sampler2D ta; uniform sampler2D tb;
float inb(vec2 u){ vec2 q=step(vec2(0.),u)*step(u,vec2(1.)); return q.x*q.y; }
vec3 SA(vec2 u){ return texture2D(ta,clamp(u,.001,.999)).rgb*inb(u); }
vec3 SB(vec2 u){ return texture2D(tb,clamp(u,.001,.999)).rgb*inb(u); }
/* ── 过渡 ── */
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
  vec3 c;
  if(P<=0.) c=SB(uv); else c=trans(uv);
  vec2 v=(uv-.5)*vec2(1.,.85);
  c*=1.-.42*pow(length(v)*1.3,2.2);
  c+=(h1(uv*R+fract(T*7.)*91.)-.5)*.045;
  gl_FragColor=vec4(c,1.);
}`;

/* ── WebGL：每幕一个程序，画进各自的缓冲；过渡程序把两幕合成 ── */
const cv = $('#stage');
const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const POSTERS = ['film/coast.webp', 'film/house.jpg', 'film/city.jpg', 'film/snow.jpg', 'film/ride.jpg', 'film/gold.jpg'];
const VIDS = [null, 'film/house.mp4', 'film/city.mp4', 'film/snow.mp4', 'film/ride.mp4', 'film/gold.mp4'];
let ok = !!gl, progs = [], trans = null, fbos = [null, null], vids = [], imgTex = [];
const aspects = [1.6, 16 / 9, 1920 / 1010, 16 / 9, 1920 / 816, 16 / 9];

function compile(src) {
  const sh = (type, s) => { const o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, src)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; 'R T P A B K M Q AS tv ta tb'.split(' ').forEach(n => u[n] = gl.getUniformLocation(p, n));
  gl.bindAttribLocation(p, 0, 'p');
  return { p, u };
}
function mkTex() {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([6, 6, 6]));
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
    for (let i = 0; i < NV; i++) imgTex.push(mkTex());
  } catch (e) { console.error(e); ok = false; }
}
if (!ok) body.classList.add('nogl');
// 场景程序按需编译（首次进入前），避免一次性卡顿
function prog(i) {
  if (!progs[i]) { try { progs[i] = compile(COMMON + SCENES[i]); } catch (e) { console.error(e); progs[i] = progs[0] || null; } }
  return progs[i];
}

function upload(i, src) {
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, imgTex[i]);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
}
POSTERS.forEach((src, i) => {
  const im = new Image(); im.decoding = 'async';
  im.onload = () => { if (ok) { upload(i, im); aspects[i] = im.width / im.height; } };
  im.src = src;
});
VIDS.forEach((src, i) => {
  if (!src) return;
  const v = document.createElement('video');
  Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'metadata' });
  v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
  v.src = src; vids[i] = v;
});
function wantVideos(list) {
  vids.forEach((v, i) => { if (!v) return;
    if (list.includes(i)) { v.preload = 'auto'; if (v.paused) v.play().catch(() => {}); }
    else if (!v.paused) v.pause(); });
}

/* ── 尺寸：程序场景按帧时自适应分辨率 ─── */
let heavyScale = coarse ? .55 : .75;
const heavy = i => i === HOLE || i === DUNE;
function sceneSize(i) {
  const dpr = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
  const budget = heavy(i) ? 9e5 * heavyScale : 2.4e6;
  const sc = Math.min(dpr, Math.sqrt(budget / (w * h)));
  return [Math.max(2, Math.round(w * sc)), Math.max(2, Math.round(h * sc))];
}
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
  const sc = Math.min(dpr, Math.sqrt(2.4e6 / (w * h)));
  cv.width = Math.round(w * sc); cv.height = Math.round(h * sc);
}
function fboFor(slot, i) {
  const [w, h] = sceneSize(i);
  const F = fbos[slot];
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
  if (i < NV) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, imgTex[i]); gl.uniform1i(P.u.tv, 0); gl.uniform1f(P.u.AS, aspects[i]); }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* ── 状态 ─────────────────────── */
let cur = 0, sA = 0, sB = 0, prog_ = 0, tStart = 0, dur = 1800, kind = 0, busy = false, lockUntil = 0;
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', e => { mouse.tx = (e.clientX / innerWidth - .5) * 2; mouse.ty = -(e.clientY / innerHeight - .5) * 2; });

const caps = $$('.cap'), nod = $('.nod'), navBtns = $$('.index button');
function setChrome(n) {
  for (let i = 0; i <= LAST; i++) body.classList.toggle('s' + i, i === n);
  navBtns.forEach(b => b.classList.toggle('on', +b.dataset.go === n));
}
function showCaption(n) {
  caps.forEach(c => c.classList.toggle('on', +c.dataset.i === n));
  nod.textContent = NODS[n] || ''; nod.classList.remove('out');
}

function go(n, opts = {}) {
  n = Math.max(0, Math.min(LAST, n));
  if (n === cur || busy) return;
  const prev = cur; cur = n;
  const target = Math.min(n, DUNE), canvasNow = sB;
  setChrome(n);
  caps.forEach(c => c.classList.remove('on')); nod.classList.add('out');
  if (n === LAST) { $('#works').focus({ preventScroll: true }); }
  if (prev === 0 && n > 0) flicker();
  if (target !== canvasNow) {
    busy = true; body.classList.add('busy');
    sA = canvasNow; sB = target; kind = Math.abs(sA - sB) > 1 ? 0 : Math.min(Math.min(sA, sB), 6);
    tStart = performance.now(); prog_ = 0.0001; prog(sB);
    dur = reduce ? 10 : 2100;
    wantVideos([sA, sB]);
    setTimeout(() => showCaption(n), dur * .62);
  } else {
    setTimeout(() => showCaption(n), 500);
  }
  lockUntil = performance.now() + (target !== canvasNow ? dur + 250 : 900);
}

function frame(now) {
  if (busy) {
    prog_ = Math.min(1, (now - tStart) / dur);
    if (prog_ >= 1) { busy = false; body.classList.remove('busy'); sA = sB; prog_ = 0; wantVideos([sB]); }
  }
  mouse.x += (mouse.tx - mouse.x) * .04; mouse.y += (mouse.ty - mouse.y) * .04;
  if (ok) {
    [sA, sB].forEach(i => { const v = vids[i]; if (v && v.readyState >= 2 && !v.paused) { upload(i, v); aspects[i] = v.videoWidth / v.videoHeight || aspects[i]; } });
    if (busy) renderScene(0, sA, now);
    renderScene(1, sB, now);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
    gl.useProgram(trans.p); const u = trans.u;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, busy ? fbos[0].t : fbos[1].t); gl.uniform1i(u.ta, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fbos[1].t); gl.uniform1i(u.tb, 1);
    gl.uniform2f(u.R, cv.width, cv.height); gl.uniform1f(u.T, now / 1000);
    gl.uniform1f(u.P, busy ? Math.max(.0001, Math.min(.9999, ease(prog_))) : 0); gl.uniform1f(u.K, kind);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    perf(now);
  }
  requestAnimationFrame(frame);
}
const ease = x => x;
// 帧时间自适应：程序场景太慢就降分辨率
let pf = [], lastNow = 0;
function perf(now) {
  const dt = now - lastNow; lastNow = now;
  if (!(heavy(sA) || heavy(sB)) || dt > 200) { pf = []; return; }
  pf.push(dt); if (pf.length < 30) return;
  const avg = pf.reduce((a, b) => a + b) / pf.length; pf = [];
  if (avg > 22 && heavyScale > .3) heavyScale *= .82;
}

/* ── 序 · 灯 ─────────────────────── */
const room = $('.room'), cord = $('#cord'), flick = $('.flicker', room), typedSpan = $('.typed span', room);
function flicker() {
  const seq = reduce ? [[0, 0, 1]] : [[0, .9, 0], [70, 0, 1], [150, .95, 0], [240, .3, .6], [300, .95, 0]];
  seq.forEach(([at, op, warm]) => setTimeout(() => { flick.style.opacity = op; room.style.setProperty('--warm', warm); }, at));
  setTimeout(() => { flick.style.opacity = 0; room.style.setProperty('--warm', 1); }, 1400);
}
(function type() {
  const text = "It's not a lake. It's an ocean.";
  if (reduce) { typedSpan.textContent = text; return; }
  let k = 0; setTimeout(function step() { typedSpan.textContent = text.slice(0, ++k); if (k < text.length) setTimeout(step, 50 + Math.random() * 70); }, 1400);
})();
let drag = null;
cord.addEventListener('pointerdown', e => { drag = { y: e.clientY, x: e.clientX, d: 0, t: performance.now() }; cord.setPointerCapture(e.pointerId); });
cord.addEventListener('pointermove', e => {
  if (!drag) return;
  drag.d = Math.max(0, Math.min(70, e.clientY - drag.y));
  cord.style.transform = `translateY(${drag.d}px) rotate(${Math.max(-12, Math.min(12, (e.clientX - drag.x) * -.15))}deg)`;
});
const release = e => {
  if (!drag) return; const { d, t } = drag; drag = null;
  cord.style.transition = 'transform .55s cubic-bezier(.3,1.6,.5,1)'; cord.style.transform = '';
  setTimeout(() => cord.style.transition = '', 550);
  if (e.type === 'pointerup' && (d > 26 || (d < 6 && performance.now() - t < 300))) go(1);
};
cord.addEventListener('pointerup', release); cord.addEventListener('pointercancel', release);
cord.addEventListener('click', e => { if (e.detail === 0) go(1); });

/* ── 翻幕输入：滚轮、触摸、键盘 ─────────────────────── */
const works = $('#works');
let acc = 0, accT = 0;
addEventListener('wheel', e => {
  if (cur === LAST && works.contains(e.target)) return;
  e.preventDefault();
  const now = performance.now();
  if (now < lockUntil) { acc = 0; return; }
  if (now - accT > 220) acc = 0; accT = now;
  acc += e.deltaY;
  if (Math.abs(acc) > 60) { go(cur + Math.sign(acc)); acc = 0; }
}, { passive: false });
works.addEventListener('wheel', e => {
  if (cur !== LAST) return;
  if (e.deltaY < -20 && works.scrollTop <= 0 && performance.now() > lockUntil) { e.preventDefault(); go(LAST - 1); }
}, { passive: false });
let ty = null;
addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
addEventListener('touchend', e => {
  if (ty === null) return; const dy = ty - e.changedTouches[0].clientY; ty = null;
  if (Math.abs(dy) < 50 || performance.now() < lockUntil) return;
  if (cur === LAST) { if (dy < 0 && works.scrollTop <= 0) go(LAST - 1); return; }
  go(cur + Math.sign(dy));
}, { passive: true });
addEventListener('keydown', e => {
  if (cur === LAST && !['Escape'].includes(e.key) && !(e.key === 'ArrowUp' && works.scrollTop <= 0)) return;
  const k = e.key;
  if (['ArrowDown', 'PageDown', ' '].includes(k)) { e.preventDefault(); go(cur + 1); }
  else if (['ArrowUp', 'PageUp'].includes(k)) { e.preventDefault(); go(cur - 1); }
  else if (k === 'Home' || k === 'Escape') go(0);
});
$$('[data-go]').forEach(b => b.addEventListener('click', () => { lockUntil = 0; busy ? null : go(+b.dataset.go); }));
$('.skip').addEventListener('click', e => { e.preventDefault(); go(LAST); });

addEventListener('resize', () => resize());
setChrome(cur); showCaption(cur); resize(); wantVideos([]);
setTimeout(() => wantVideos([0]), 0);
// 预热后面的视频
setTimeout(() => vids.forEach(v => v && (v.preload = 'auto')), 2500);
// 空闲时预编译其余场景
if (ok) [1, 2, 3, 4, 5, 6, 7].forEach((i, k) => setTimeout(() => prog(i), 1500 + k * 700));
requestAnimationFrame(frame);
})();
