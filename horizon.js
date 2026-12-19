'use strict';
// A thin emitting disk. Direct light and the two lensed images share one rotating gas field.
function makeHorizon(canvas) {
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'});
  if(!gl) return null;
  const program=gl.createProgram();
  function stage(type,source) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
  }
  stage(gl.VERTEX_SHADER,'attribute vec2 position;void main(){gl_Position=vec4(position,0.,1.);}');
  stage(gl.FRAGMENT_SHADER,`
precision highp float;
uniform vec2 size, aim;
uniform float t, plunge;
uniform sampler2D sky,gas;
float noise(vec2 p){return texture2D(gas,p).r;}
float disk(float r, float u, float feather){
  float speed=t*.082*pow(max(1.,r),-1.45);
  vec2 coord=vec2(u*.62-speed+log(r)*.31,r*.73);
  float eddy=noise(coord*vec2(2.,.4));
  coord.y+=eddy*.022;
  float f=noise(coord*vec2(.64,1.21))*.68+noise(coord*vec2(1.61,3.9))*.32;
  float band=smoothstep(1.08,1.15+feather,r)*exp(-.7*max(0.,r-1.32));
  return (.10+pow(max(.0,f*1.74),3.4))*band;
}
void main(){
  vec2 p=(gl_FragCoord.xy-size*.5)/min(size.y*.226,size.x*.153);
  p/=1.+plunge*.34;
  p-=aim*.065;
  float a=.09+aim.x*.038;
  p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
  float r=max(length(p),.0001);
  float side=p.x/r;
  float ang=atan(p.y,p.x)/6.283185;
  float edge=r-1.;
  float lens=r-.74/r+.17*log(max(.004,edge));
  vec2 stars=(p/r*lens)*vec2(.084,.13)+.5+aim*.009+vec2(t*.00025,0.);
  stars=abs(mod(stars,2.)-1.);
  vec3 col=texture2D(sky,stars).rgb;
  col=pow(col,vec3(1.26))*1.5+.009;
  float hot=.9-.37*side;
  float bulge=max(0.,1.-side*side);
  float warp=p.y>0.? .48 : .143;
  float impact=1.+(.038+warp*bulge);
  float bend=(r-1.006)/(impact-1.);
  float ring=0.;
  if(bend>0. && bend<8.){
    float radial=1.038+1.48*bend;
    ring=disk(radial,ang,.09)*smoothstep(.01,.4,bend);
    ring*=(1.-smoothstep(5.8,8.,bend));
    ring+=.13*exp(-abs(bend-.55)*2.);
    ring*=p.y>0.?1.45:.75;
  }
  float photon=.78*exp(-abs(edge-.011)*260.)+.2*exp(-abs(edge-.018)*38.);
  float visible=smoothstep(.991,1.003,r);
  col*=visible;
  vec3 gold=vec3(1.,.69,.39);
  col+=gold*(ring*hot+photon)*visible;
  col+=vec3(.21,.135,.067)*exp(-abs(edge)*2.4)*visible;
  float height=.083+aim.y*.048;
  float z=-p.y/height;
  float rad=max(.01,length(vec2(p.x,z)));
  float direct=0.;
  if(rad<11.){
    direct=disk(rad,atan(z,p.x)/6.283185,.04);
    direct*=max(smoothstep(-.04,.04,z),smoothstep(1.,1.19,abs(p.x)));
    direct*=1.-smoothstep(8.,11.,rad);
  }
  float beam=exp(-abs(p.y+.12)*4.2-abs(p.x)*.38);
  float glare=exp(-abs(p.y+.05)*16.-abs(p.x)*.54);
  float clear=max(visible,smoothstep(-.01,.105,-p.y));
  col+=gold*(direct*hot*3.95+(.47*beam+.19*glare)*clear);
  col+=vec3(1.,.88,.67)*(.026/(.024+abs(p.y+.113)))*exp(-abs(p.x)*.9)*.29;
  col+=vec3(1.,.74,.5)*plunge*beam*.44;
  col=1.-exp(-col*1.25);
  float grain=fract(sin(dot(gl_FragCoord.xy,vec2(41.13,78.719)))*4341.);
  gl_FragColor=vec4(pow(col,vec3(.91))+(grain-.5)*.019,1.);
}`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const attr=gl.getAttribLocation(program,'position');
  gl.enableVertexAttribArray(attr);
  gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
  const u=name=>gl.getUniformLocation(program,name);
  const dims=u('size'),aim=u('aim'),time=u('t'),plunge=u('plunge');
  let ready=false;
  const loading=Promise.all(['stars','gas'].map(async (name,i)=>{
    const img=new Image();
    img.src='film/'+name+'.webp';
    await img.decode();
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D,axis,i?gl.REPEAT:gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
    if(i)gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(u(i?'gas':'sky'),i);
  })).then(()=>{ready=true});
  return {loading,draw(w,h,dpi,t,x,y,zoom){
    if(!ready||gl.isContextLost())return false;
    const scale=Math.min(dpi,Math.sqrt(1900000/(w*h)));
    const ww=Math.round(w*scale),hh=Math.round(h*scale);
    if(canvas.width!==ww||canvas.height!==hh){canvas.width=ww;canvas.height=hh}
    gl.viewport(0,0,ww,hh);
    gl.uniform2f(dims,ww,hh);
    gl.uniform2f(aim,x,y);
    gl.uniform1f(time,t);
    gl.uniform1f(plunge,zoom);
    gl.drawArrays(gl.TRIANGLES,0,3);
    return true;
  }};
}
