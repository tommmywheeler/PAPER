// The look: flat brushed colour, pen patterns, purple shadows, and an ink line round everything. Same idea as Deserted.
import * as T from 'three';
T.ColorManagement.enabled = false;
export const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
export const SUN = new T.Vector3(.42, .86, .30).normalize();
export const U = { uSun: { value: SUN }, uTime: { value: 0 }, uPx: { value: 1 }, uS0: { value: null }, uS1: { value: null }, uM0: { value: new T.Matrix4() }, uM1: { value: new T.Matrix4() } };

// kinds of surface: 0 plain, 1 floorboards, 2 checked floor, 3 striped wallpaper, 4 patterned wallpaper, 5 books, 6 window sky, 7 rug, 8 wall tiles, 9 leaves, 10 lit lamp, 11 wood
const VS = `in vec3 aCol; in vec2 aK; out vec3 vC, vN, vW, vV; out vec2 vK, vUv; out float vZ;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vV=normalize(normalMatrix*normal); vC=aCol; vK=aK; vUv=uv; vec4 e=viewMatrix*w; vZ=-e.z; gl_Position=projectionMatrix*e; }`;
const FS = `precision highp float; precision highp sampler2D;
layout(location=0) out vec4 o; layout(location=1) out vec4 g;
in vec3 vC, vN, vW, vV; in vec2 vK, vUv; in float vZ;
uniform vec3 uSun; uniform float uPx, uTime; uniform sampler2D uS0, uS1; uniform mat4 uM0, uM1;
#ifdef PAINT
uniform sampler2D uMap;
#endif
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y); }
float ln(float x,float w){ float f=fwidth(x)*1.2; return (1.-smoothstep(w,w+f,abs(fract(x+.5)-.5)))*(1.-smoothstep(.25,.7,f)); }   // a pen line at every whole number
// soft-edged lookup, weighted by where the point falls between shadow pixels, so shadow edges glide and never crawl
float shade(sampler2D s,mat4 m,vec3 n){ vec3 q=(m*vec4(vW+n*.10,1.)).xyz*.5+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return 1.; vec2 t=q.xy*4096.-.5, b=floor(t), f=t-b; float r=0.; for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++){ vec2 d=vec2(x,y)-f; vec2 k=max(1.-abs(d)*.5,0.); r+=k.x*k.y*step(q.z-.0016,texture(s,(b+vec2(x,y)+.5)/4096.).r); } return smoothstep(.36,.64,r*.25); }
float up(float e,float x,float f){ return smoothstep(e-f,e+f,x); }   // a step that is always at least a pixel soft
float hatch(float m){ float l=log2(max(fwidth(m),1e-6)*8.5*uPx), a=exp2(floor(l)), k=l-floor(l); float x=1.-smoothstep(.12,.26,abs(fract(m/a+.5)-.5)), y=1.-smoothstep(.12,.26,abs(fract(m/a*.5+.5)-.5)); return mix(x,y,k); }   // pen strokes that stay stuck to the surface
void main(){
  vec3 n=normalize(vN), c=vC; float k=floor(vK.x+.5), lit=1., glow=0.;
  vec2 p=abs(n.y)>.6?vW.xz:abs(n.x)>.6?vW.zy:vW.xy; float br=n2(p*.55)*.6+n2(p*vec2(3.,.9))*.4;
#ifdef PAINT
  c=texture(uMap,vUv).rgb; if(!gl_FrontFacing) n=-n;
#endif
  float hy=vW.y-(vW.y>9.6?10.:0.);
  if(k==1.){ float a=p.y/.95, r=floor(a), b=(p.x+h1(vec2(r,3.))*9.)/6.; c*=.86+.24*h1(vec2(r,floor(b))); c=mix(c,c*.45,max(ln(a,.02),ln(b,.005)*.9)); c=mix(c,c*.78,ln(p.y*3.1+n2(p*vec2(.5,2.))*1.6,.05)*step(.5,br)); }
  else if(k==2.){ vec2 q=p/1.6, f=max(fwidth(q),1e-4)*1.2, i=2.*(abs(fract((q-.5*f)*.5)-.5)-abs(fract((q+.5*f)*.5)-.5))/f; c=mix(c,vec3(.98,.95,.88),.5-.5*i.x*i.y); c*=.99+(.08*h1(floor(q))-.04)*(1.-smoothstep(.1,.5,max(f.x,f.y))); }
  else if(k==3.||k==4.){
    float fw=length(fwidth(p))*.6; if(k==3.){ float x=p.x*.7, f=fwidth(x); c=mix(c,c*1.14+.03,mix(1.-up(.25,abs(fract(x-.25)-.5),f),.5,smoothstep(.2,.5,f))); }
    else { vec2 q=vec2(p.x*.55,p.y*.55); q.y+=.5*mod(floor(q.x),2.); vec2 f=fract(q)-.5; float d=abs(f.x)*1.5+abs(f.y), e=length(f*vec2(2.,1.)); c=mix(c,c*1.22+.05,(1.-up(.05,abs(d-.32),fw)+1.-up(.13,e,fw))*(1.-smoothstep(.06,.22,fw))); }
    { float f=fwidth(hy)*.8, lo=1.-up(2.1,hy,f); vec3 w=vec3(.97,.92,.84); w=mix(w,w*.8,max(ln(p.x/1.5,.02),(1.-up(.62,abs(hy-1.05),f))*ln((p.x+.2)/1.5,.012))); w=mix(w,w*.72,1.-up(.38,hy,f)); w=mix(w,vec3(.25,.15,.25),up(1.98,hy,f)*.85); c=mix(c,w,lo); }
  }
  else if(k==5.){ float a=p.x*3.4, r=floor(p.y/1.5), b=floor(a+h1(vec2(r,1.))*9.), h=h1(vec2(b,r)); vec3 A=h<.22?vec3(.80,.22,.24):h<.42?vec3(.16,.42,.52):h<.6?vec3(.93,.66,.22):h<.78?vec3(.28,.50,.30):vec3(.46,.26,.52); float t=fract(p.y/1.5), H=.62+.28*h1(vec2(b,r+7.)); c=t<.08?vec3(.42,.22,.14):t<H?A*(.9+.2*h1(vec2(b,9.))):vec3(.20,.10,.14); float l=ln(a+h1(vec2(r,1.))*9.,.05); if(t<H&&t>.08){ c=mix(c,c*.3,l); c=mix(c,vec3(.98,.86,.55),step(abs(t-H*.75),.03)); } c=mix(c,vec3(.47,.29,.30),smoothstep(.3,.95,fwidth(a))*.85); }
  else if(k==6.){ float t=clamp(hy/9.,0.,1.); float hill=.20+.07*sin(p.x*.21)+.05*sin(p.x*.53+2.); c=mix(vec3(1.,.80,.50),vec3(.98,.55,.52),smoothstep(.2,.62,t)); c=mix(c,vec3(.55,.42,.74),smoothstep(.6,1.,t)); float cl=n2(vec2(p.x*.16+uTime*.02,p.y*.7)); c=mix(c,vec3(1.,.90,.74),smoothstep(.60,.64,cl)*.8); if(abs(n.y)<.6){ float f=fwidth(t); c=mix(c,vec3(.45,.34,.58),1.-up(0.,t-hill,f)); c=mix(c,vec3(.28,.36,.40),1.-up(0.,t-hill*.62-.03*sin(p.x*1.7),f)); } glow=1.; }
  else if(k==7.){ float z=abs(fract(p.x*.45)-.5)*1.2+p.y*.45; float f=fwidth(z), k2=1.-smoothstep(.2,.6,f); c=mix(c,c*1.35+.06,mix(.28,1.-up(.14,abs(fract(z-.86+.5)-.5),f),k2)); c=mix(c,c*.5,mix(.08,1.-up(.04,abs(fract(z*.5+.2-.96+.5)-.5),f*.5),k2)); }
  else if(k==8.){ vec2 q=p/.9; q.x+=.5*mod(floor(q.y),2.); c*=.99+(.12*h1(floor(q))-.06)*(1.-smoothstep(.15,.6,length(fwidth(q)))); c=mix(c,c*.62,max(ln(q.x,.025),ln(q.y,.025))); }
  else if(k==9.){ float q=n2(p*2.3+vW.zy), f=fwidth(q); c*=.78+.5*mix(up(.5,q,f),.5,smoothstep(.2,.6,f)); }
  else if(k==10.){ glow=1.; }
  else if(k==11.){ c*=.93+.12*br; c=mix(c,c*.72,ln((p.x+p.y*.12)*1.6+n2(p*vec2(1.1,.7))*2.2,.035)); }
  if(glow<.5){
    float l=dot(n,uSun), t=smoothstep(.02,.07,l+(br-.5)*.10), hi=smoothstep(.62,.67,l+(br-.5)*.14);
    float s=vW.y>9.94?shade(uS1,uM1,n):shade(uS0,uM0,n); t*=s;
    // surfaces facing away still get room light: a second flat tone, scored with the pen
    float soft=abs(n.x)>.6?.62:.40; vec3 dk=c*mix(vec3(.50,.40,.66),vec3(.96,.88,.95),max(soft,step(.2,-n.y)*.8)); if(l>.05) dk=mix(c*vec3(.60,.48,.74),dk,s);
    if(s<.98&&l>.05) dk=mix(dk,dk*.74,hatch(p.x+p.y)*.6*(1.-smoothstep(7.,22.,vZ)));
    c=mix(dk,c*(1.+.07*hi)+.03*hi,t);
  }
  o=vec4(c,1.); g=vec4(vV.xy,8./max(vZ,.05),vK.y);
}`;
export function material(map) {
  const u = { ...U }; if (map) u.uMap = { value: map };
  return new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: u, defines: map ? { PAINT: 1 } : {}, side: map ? T.DoubleSide : T.FrontSide });
}
export const INK = material();

// collects boxes, tubes and balls into one mesh
const BOXG = new T.BoxGeometry(1, 1, 1).toNonIndexed(), m4 = new T.Matrix4(), q4 = new T.Quaternion(), eu = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3(), nm = new T.Matrix3();
const cache = {}; let ids = 0;
export const newId = () => (++ids * .6180339) % 1;
export class Kit {
  constructor() { this.one = 0; this.p = []; this.n = []; this.c = []; this.k = []; }
  add(g, x, y, z, sx, sy, sz, col, kind = 0, rx = 0, ry = 0, rz = 0) {
    m4.compose(v3.set(x + Kit.ox, y, z + Kit.oz), q4.setFromEuler(eu.set(rx, ry, rz)), s3.set(sx, sy, sz)); nm.getNormalMatrix(m4);
    const c = hex(col), id = this.one || (++ids * .6180339) % 1, P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) { v3.fromBufferAttribute(P, i).applyMatrix4(m4); this.p.push(v3.x, v3.y, v3.z); v3.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v3.x, v3.y, v3.z); this.c.push(...c); this.k.push(kind, id); }
    return this;
  }
  box(x, y, z, w, h, d, col, kind, rx, ry, rz) { const e = this.one ? 0 : ((ids * .381966) % 1) * .009; return this.add(BOXG, x, y, z, w + e, h + e, d + e, col, kind, rx, ry, rz); }          // x, y, z is the middle
  tube(x, y, z, r0, r1, h, col, kind, seg = 14, rx, ry, rz) { const k = `t${(r1 / r0).toFixed(3)}_${seg}`; return this.add(cache[k] ||= new T.CylinderGeometry(r1 / r0, 1, 1, seg).toNonIndexed(), x, y, z, r0, h, r0, col, kind, rx, ry, rz); }   // r0 is the bottom
  ball(x, y, z, rx, ry, rz, col, kind, ax, ay, az) { return this.add(cache.b ||= new T.SphereGeometry(1, 16, 10).toNonIndexed(), x, y, z, rx, ry ?? rx, rz ?? rx, col, kind, ax, ay, az); }
  ring(x, y, z, r, t, col, kind, rx, ry, rz) { const k = `r${(t / r).toFixed(3)}`; return this.add(cache[k] ||= new T.TorusGeometry(1, t / r, 8, 36).toNonIndexed(), x, y, z, r, r, r, col, kind, rx, ry, rz); }
  mesh(mat = INK) { const g = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('aCol', f(this.c, 3)); g.setAttribute('aK', f(this.k, 2)); return new T.Mesh(g, mat); }
}

Kit.ox = Kit.oz = 0;                            // everything added is shifted by this
// furniture shadows never move, so each storey is drawn once
export function bakeShadows(r, scene) {
  const flat = new T.MeshBasicMaterial({ side: T.DoubleSide });
  [[1, 'uS0', 'uM0', 4], [2, 'uS1', 'uM1', 13]].forEach(([layer, s, m, y]) => {
    const rt = new T.WebGLRenderTarget(4096, 4096, { depthTexture: new T.DepthTexture(4096, 4096, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    const c = new T.OrthographicCamera(-52, 52, 42, -42, 1, 120), mid = new T.Vector3(0, y, -12); c.position.copy(mid).addScaledVector(SUN, 60); c.up.set(0, 0, -1); c.lookAt(mid); c.updateMatrixWorld(); c.layers.set(layer);
    scene.overrideMaterial = flat; r.setRenderTarget(rt); r.clear(); r.render(scene, c); scene.overrideMaterial = null; r.setRenderTarget(null);
    U[s].value = rt.depthTexture; U[m].value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  });
}

export class Ink {
  constructor(r) {
    this.r = r; this.rt = new T.WebGLRenderTarget(4, 4, { count: 2, samples: 4, type: T.HalfFloatType, minFilter: T.LinearFilter }); this.rt.textures[0].type = T.UnsignedByteType;
    this.m = new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: { a: { value: this.rt.textures[0] }, g: { value: this.rt.textures[1] }, res: { value: new T.Vector2() }, uPx: U.uPx, uRush: { value: 0 }, uTime: U.uTime },
      vertexShader: 'out vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `precision highp float; in vec2 vU; out vec4 o; uniform sampler2D a,g; uniform vec2 res; uniform float uPx,uRush,uTime;
      float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y); }
      float edge(vec2 u,vec2 d,vec4 c){ vec4 p=texture(g,u+d),q=texture(g,u-d); float z=max(abs(p.z+q.z-2.*c.z),abs(p.z-q.z)*.35)/max(max(c.z,max(p.z,q.z)),1e-5), n=length(p.xy-q.xy), i=smoothstep(.006,.03,abs(p.w-q.w));
        return max(smoothstep(.06,.16,z),max(smoothstep(.55,1.1,n)*.85,min(i,1.)*.9)*mix(.2,1.,smoothstep(.13,.6,c.z))); }
      void main(){ vec2 px=1./res, s=vU*res/uPx; vec2 u=vU+(vec2(n2(s*.09),n2(s*.09+40.))-.5)*.8*uPx*px; vec4 c=texture(g,u); vec3 k=texture(a,vU).rgb;
        float w=max(mix(.5,1.08,smoothstep(.12,1.3,c.z))*uPx*(.8+.4*n2(s*.03)),.8);
        float e=max(max(edge(u,vec2(w,0.)*px,c),edge(u,vec2(0.,w)*px,c)),max(edge(u,vec2(w,w)*.7*px,c),edge(u,vec2(w,-w)*.7*px,c)));
        k=mix(k,mix(vec3(.10,.055,.15),k*.3,.25),e*.9);
        vec2 v=vU-.5; if(uRush>.01){ vec2 r=v*vec2(res.x/res.y,1.); float an=atan(r.y,r.x)*21., d=length(r), i=floor(an), h=h1(vec2(i,3.)), f=mix(.42,1.35,fract(uTime*(.9+h)+h1(vec2(i,8.)))); float l=step(.45,h)*(1.-smoothstep(.08,.42,abs(fract(an)-.5)))*smoothstep(f-.3,f-.06,d)*(1.-smoothstep(f-.06,f,d))*smoothstep(.45,.75,d); k=mix(k,vec3(1.,.98,.92),l*min(uRush,1.)*.6); }      // zoom lines stream outwards, they never flash
        k+=(h1(floor(s))*.6+n2(s*.45)*.4-.5)*.026; k=mix(k,k*k*(3.-2.*k),.12); k*=1.-dot(v,v)*.22; o=vec4(k,1.); }` });
    const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.q = new T.Scene(); const me = new T.Mesh(tri, this.m); me.frustumCulled = false; this.q.add(me); this.cam = new T.Camera();
  }
  size(w, h) { this.rt.setSize(w, h); this.m.uniforms.res.value.set(w, h); U.uPx.value = Math.max(.7, h / 860); }
  render(scene, cam) { this.r.setRenderTarget(this.rt); this.r.clear(); this.r.render(scene, cam); this.r.setRenderTarget(null); this.r.render(this.q, this.cam); }
}
