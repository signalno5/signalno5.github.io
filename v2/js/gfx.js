// Renderer, storm sky, sun, environment light and the post chain.
import { THREE, G, SUN, MALL, clamp, damp, lerp } from './core.js';
import { Q } from './mats.js';
export const X = { r: null, scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(74, 1, .05, 420), vscene: new THREE.Scene(), vcam: new THREE.PerspectiveCamera(56, 1, .01, 6), sun: null, hemi: null, storm: 0, exposure: 1.16, hurt: 0, scope: 0, low: 0, fps: 60, scale: 1 };

const SKYF = /* glsl */`
precision highp float;
#undef texture2D
#define texture2D(a,b) textureLod(a,b,0.)
varying vec3 vD; uniform sampler2D uNoise; uniform float uTime,uStorm,uFlash; uniform vec3 uSunD;
void main(){ vec3 d=normalize(vD); float el=asin(clamp(d.y,-1.,1.)), az=atan(d.z,d.x); vec2 sh=normalize(uSunD.xz); float fs=clamp(dot(normalize(d.xz+1e-5),sh),-.9999,1.); float sa=max(dot(d,uSunD),0.);
 // we stand in the eye: a wall of cloud all round, torn open where the sun comes in
 float t=uTime*.003; vec2 q=vec2(az/6.2832*2.,el*.40);
 float n1=texture2D(uNoise,q+vec2(t,.1)).r, n2=texture2D(uNoise,q*vec2(3.,2.8)+vec2(t*1.7,-t*.4)).r, n3=texture2D(uNoise,q*vec2(9.,8.5)+vec2(t*3.,0.)).g; float n=n1*.50+n2*.32+n3*.18;
 float gap=smoothstep(.74,.985,fs)*(1.-uStorm); float top=.50+.30*(texture2D(uNoise,vec2(az/6.2832*2.+.3+t*.5,.21)).r-.35)-gap*.44+uStorm*2.4; float dens=smoothstep(-.035,.075,top-el+(n-.5)*.30);
 vec2 sd=vec2(clamp(dot(vec2(-d.z,d.x),sh)*5.,-1.,1.)*.010*(1.-abs(fs)*.5),.016); vec2 q2=q+sd; float m=texture2D(uNoise,q2+vec2(t,.1)).r*.50+texture2D(uNoise,q2*vec2(3.,2.8)+vec2(t*1.7,-t*.4)).r*.32+texture2D(uNoise,q2*vec2(9.,8.5)+vec2(t*3.,0.)).g*.18; float relief=smoothstep(-.07,.085,n-m);
 vec3 up=mix(vec3(.200,.300,.350),vec3(.040,.090,.145),smoothstep(.25,1.25,el)); up=mix(up,vec3(1.05,.56,.25),pow(sa,3.)*.75); up+=vec3(1.,.72,.42)*smoothstep(.7,.0,el)*.14*(fs*.5+.5);
 float r1=acos(clamp(d.y,-1.,1.)); float sp=az+r1*1.5+t*3.; float cr=texture2D(uNoise,vec2(sp/6.2832*2.,r1*.10-t*2.)).r*.62+texture2D(uNoise,vec2(sp/6.2832*6.,r1*.55)).g*.38; float cir=smoothstep(.40,1.0,cr)*smoothstep(.12,.75,r1); up=mix(up,mix(vec3(.46,.46,.48),vec3(1.30,.82,.50),pow(fs*.5+.5,1.6)),cir*.42);
 float front=.5-.5*fs; float hi=smoothstep(.0,.5,el); vec3 lit=mix(vec3(1.25,.66,.34),vec3(1.12,.74,.52),front)*(.30+.62*front+1.0*pow(max(fs,0.),6.)); vec3 shd=mix(vec3(.120,.150,.190),vec3(.205,.205,.235),front)*(.62+.5*hi); vec3 cl=mix(shd,lit,relief*(.12+.88*hi)); cl+=vec3(1.3,.72,.34)*pow(sa,8.)*dens*(1.-dens)*4.5;
 cl=mix(cl,vec3(.085,.105,.125)*(.45+n*1.3),uStorm); up=mix(up,vec3(.08,.10,.12),uStorm);
 vec3 c=mix(up,cl,dens); float disc=smoothstep(.9992,.9997,dot(d,uSunD)); c+=(vec3(9.,5.2,2.4)*disc+vec3(1.5,.78,.32)*pow(sa,220.)+vec3(.95,.46,.18)*pow(sa,18.)*.55)*(1.-dens*.85)*(1.-uStorm);
 float hz=smoothstep(.10,-.02,el); c=mix(c,mix(vec3(.20,.225,.25),vec3(1.0,.56,.28),pow(fs*.5+.5,5.))*(1.-uStorm*.65),hz*.8); c+=vec3(.6,.75,1.)*uFlash*(.35+n*1.4)*mix(.6,1.,uStorm); if(d.y<-.02) c*=.35;
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
let skyMat, sky;
export function initGfx(canvas, tier) {
  Q.tier = tier; const r = X.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: true, alpha: false });
  r.shadowMap.enabled = !!tier.shadow; r.shadowMap.type = tier.pcss ? THREE.BasicShadowMap : THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; X.direct = !tier.post && !r.extensions.has('EXT_color_buffer_float'); r.toneMapping = X.direct ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping; r.toneMappingExposure = 1; r.info.autoReset = false;
  G.uFogC.value.set('#46545c'); G.uFogS.value.setRGB(.62, .32, .13);
  X.cam.rotation.order = 'YXZ'; X.scene.add(X.cam);
  const s = X.sun = new THREE.DirectionalLight('#ffac68', 7.); if (tier.shadow) { s.castShadow = true; s.shadow.mapSize.set(tier.shadow, tier.shadow); const c = s.shadow.camera, b = tier.box; c.left = -b; c.right = b; c.top = b; c.bottom = -b; c.near = 1; c.far = 190; s.shadow.bias = -.0006; s.shadow.normalBias = .035 * (2048 / tier.shadow) + .02; s.shadow.radius = tier.pcss ? tier.shadow / 1500 : 1.6; } X.scene.add(s, s.target);
  X.hemi = new THREE.HemisphereLight('#8fb0c8', '#4a4034', 1.15); X.scene.add(X.hemi);
  X.vsun = new THREE.DirectionalLight('#ffb070', 3.2); X.vfill = new THREE.HemisphereLight('#9db4c6', '#4a3e30', .9); X.vscene.add(X.vsun, X.vsun.target, X.vfill); X.vsun.layers.enable(2); X.vfill.layers.enable(2);
  return r;
}
export function initSky() {
  skyMat = mkSky(); sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), skyMat); sky.frustumCulled = false; sky.renderOrder = .5; X.scene.add(sky); envUpdate();
}
const mkSky = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uNoise: G.uNoise, uTime: G.uTime, uStorm: { value: 0 }, uFlash: G.uFlash, uSunD: G.uSunD }, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: SKYF });
let pm; export function envUpdate() { pm ||= new THREE.PMREMGenerator(X.r); const s = new THREE.Scene(), m = new THREE.Mesh(sky.geometry, mkSky()); m.material.uniforms.uStorm.value = X.storm; m.material.uniforms.uTime = { value: 0 }; m.material.uniforms.uFlash = { value: 0 }; s.add(m); const tm = X.r.toneMapping; X.r.toneMapping = THREE.NoToneMapping; const t = pm.fromScene(s, 0, .1, 20); X.r.toneMapping = tm; X.env?.dispose(); X.env = t; X.scene.environment = t.texture; X.vscene.environment = t.texture; m.material.dispose(); }
export function setStorm(v, env) { X.storm = v; skyMat.uniforms.uStorm.value = v; X.sun.intensity = 7 * (1 - v * .94); X.sun.color.set(v > .5 ? '#a8b8c8' : '#ffb070'); X.hemi.intensity = lerp(1.15, .8, v); X.hemi.color.set('#7f9cb4').lerp(new THREE.Color('#5c6e7e'), v); G.uRain.value = v; G.uWet.value = lerp(.55, 1, v); G.uWind.value.set(lerp(.55, 2.3, v), lerp(.18, .8, v)); G.uFogD.value = lerp(.0095, .021, v); G.uFogC.value.set('#46545c').lerp(new THREE.Color('#161d23'), v); G.uFogS.value.setRGB(.62 * (1 - v), .32 * (1 - v), .13 * (1 - v)); if (env) envUpdate(); }

// ---- post --------------------------------------------------------------------
const FV = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const P = { cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc: new THREE.Scene() };
const pass = (fs, u, d = {}) => new THREE.ShaderMaterial({ vertexShader: FV, fragmentShader: fs, uniforms: u, defines: d, depthTest: false, depthWrite: false });
export function initPost() {
  const t = Q.tier; if (X.direct) return; const h = THREE.HalfFloatType, k11 = !t.ao && X.r.extensions.has('EXT_color_buffer_float') ? { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type } : { type: h }, o = { type: h, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  P.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); P.q.frustumCulled = false; P.sc.add(P.q);
  P.main = new THREE.WebGLRenderTarget(4, 4, { ...k11, samples: t.msaa, depthBuffer: true }); if (!t.msaa) { P.aa = new THREE.WebGLRenderTarget(4, 4, { ...o, ...k11 }); P.fxaa = pass(FXAA, { t: { value: P.main.texture }, px: { value: new THREE.Vector2() } }); } if (t.ao) { P.main.depthTexture = new THREE.DepthTexture(4, 4); P.main.depthTexture.type = THREE.UnsignedIntType; }
  P.b = Array.from({ length: t.post > 1 ? 5 : t.post ? 3 : 0 }, () => new THREE.WebGLRenderTarget(4, 4, { ...o, ...k11 })); if (t.ao) P.ao = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { ...o, type: THREE.UnsignedByteType })); if (t.rays) P.ray = new THREE.WebGLRenderTarget(4, 4, o);
  P.down = pass('varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(vec2 o){ vec3 c=texture2D(t,vUv+o*px).rgb; if(first>.5){ c=min(c,vec3(24.)); float l=max(c.r,max(c.g,c.b)); c*=max(l-1.05,0.)/max(l,.001); c/=1.+l*.06; } return c; } void main(){ vec3 c=s(vec2(0.))*.25+(s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)))*.125+(s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625; gl_FragColor=vec4(c,1.); }', { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
  P.up = pass('varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ float w=(x==0?2.:1.)*(y==0?2.:1.); c+=texture2D(t,vUv+vec2(x,y)*px).rgb*w; } gl_FragColor=vec4(c/16.*k,1.); }', { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }); P.up.blending = THREE.AdditiveBlending; P.up.transparent = true;
  P.aoM = pass(`varying vec2 vUv; uniform highp sampler2D d; uniform vec2 px; uniform mat4 ip; uniform vec2 pr; uniform float fr;
   vec3 pos(vec2 u){ float z=texture2D(d,u).r; vec4 p=ip*vec4(u*2.-1.,z*2.-1.,1.); return p.xyz/p.w; }
   void main(){ vec3 p=pos(vUv); if(p.z<-70.){gl_FragColor=vec4(1.);return;} vec3 a=pos(vUv+vec2(px.x,0.)),b=pos(vUv-vec2(px.x,0.)),c=pos(vUv+vec2(0.,px.y)),e=pos(vUv-vec2(0.,px.y)); vec3 dx=abs(a.z-p.z)<abs(p.z-b.z)?a-p:p-b, dy=abs(c.z-p.z)<abs(p.z-e.z)?c-p:p-e; vec3 n=normalize(cross(dx,dy));
    float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, o=0.; float R=.55; float rs=R*pr.y*.5/-p.z; rs=min(rs,.16); for(int i=0;i<10;i++){ float r=sqrt((float(i)+.5)/10.), t=float(i)*2.4+ph; vec2 u=vUv+vec2(cos(t)*pr.x/pr.y,sin(t))*r*rs; vec3 v=pos(u)-p; float dd=dot(v,v); float f=max(dot(v,n)-.02-(-p.z)*.0015,0.)/(dd+.02); o+=f*max(0.,1.-dd/(R*R)); } gl_FragColor=vec4(vec3(pow(clamp(1.-o*.34*R*2.,0.,1.),1.35)),1.); }`, { d: { value: null }, px: { value: new THREE.Vector2() }, ip: { value: new THREE.Matrix4() }, pr: { value: new THREE.Vector2() }, fr: { value: 0 } });
  P.aoB = pass('varying vec2 vUv; uniform sampler2D t; uniform highp sampler2D d; uniform vec2 px; float lz(float z){ return .1*420./(420.05-(z*2.-1.)*419.95)*.5; } void main(){ float z0=lz(texture2D(d,vUv).r),s=0.,w=0.; for(int i=-3;i<=3;i++){ vec2 u=vUv+px*float(i); float z=lz(texture2D(d,u).r); float k=exp(-float(i*i)*.12)*max(0.,1.-abs(z-z0)*(6./(1.+z0*.4))); s+=texture2D(t,u).r*k; w+=k; } gl_FragColor=vec4(vec3(s/max(w,.001)),1.); }', { t: { value: null }, d: { value: null }, px: { value: new THREE.Vector2() } });
  P.rayM = pass('varying vec2 vUv; uniform sampler2D t; uniform highp sampler2D d; uniform vec2 s; uniform float k; void main(){ vec2 dv=(s-vUv)/28.; vec2 u=vUv+dv*.9*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); vec3 c=vec3(0.); float w=1.; for(int i=0;i<28;i++){ if(texture2D(d,u).r>.99995) c+=min(texture2D(t,u).rgb,vec3(3.))*w; w*=.965; u+=dv; } gl_FragColor=vec4(c/28.*k,1.); }', { t: { value: null }, d: { value: null }, s: { value: new THREE.Vector2() }, k: { value: 0 } });
  P.fin = pass(`varying vec2 vUv; uniform sampler2D t,b,ao,ry; uniform vec2 px; uniform float uT,hurt,low,ex,rain,scope,flash,asp; uniform sampler2D uNoise;
   vec3 aces(vec3 v){ const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); v=A*v; vec3 a=v*(v+.0245786)-.000090537,c=v*(.983729*v+.4329510)+.238081; return clamp(B*(a/c),0.,1.); }
   float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+uT)*43758.5453); }
   uniform vec2 sz; uniform float shp; vec3 T(vec2 u){ vec3 c=texture2D(t,u).rgb; return c/(1.+max(c.r,max(c.g,c.b))); }
   // enlarge with a Catmull-Rom curve, then put the edge contrast back, held inside what the neighbours allow
   vec3 big(vec2 u){ vec2 p=u*sz,c=floor(p-.5)+.5,f=p-c,f2=f*f,f3=f2*f; vec2 w0=-.5*f3+f2-.5*f,w1=1.5*f3-2.5*f2+1.,w2=-1.5*f3+2.*f2+.5*f,w3=.5*f3-.5*f2,w12=w1+w2,a=(c+w2/w12)/sz,b0=(c-1.)/sz,b3=(c+2.)/sz;
    vec3 m=T(a),n=T(vec2(a.x,b0.y)),w=T(vec2(b0.x,a.y)),e=T(vec2(b3.x,a.y)),s=T(vec2(a.x,b3.y)); float kn=w12.x*w0.y,kw=w0.x*w12.y,ke=w3.x*w12.y,ks=w12.x*w3.y,km=w12.x*w12.y; vec3 r=(m*km+n*kn+w*kw+e*ke+s*ks)/(km+kn+kw+ke+ks);
    vec3 lo=min(m,min(min(n,s),min(e,w))),hi=max(m,max(max(n,s),max(e,w))); vec3 am=sqrt(clamp(min(lo,1.-hi)/max(hi,1e-3),0.,1.)); r+=(r-(n+s+e+w)*.25)*am*shp; r=clamp(r,lo*.90,min(hi*1.08,vec3(.985))); return r/(1.-max(r.r,max(r.g,r.b))); }
   void main(){ vec2 u=vUv; vec2 cc=u-.5;
    #if POST>1
    if(rain>.05){ vec2 g=vec2(u.x*asp,u.y)*7.; for(int i=0;i<2;i++){ vec2 id=floor(g),f=fract(g)-.5; float r=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5); float tt=fract(uT*.21+r); vec2 o=vec2(fract(r*17.)-.5,fract(r*31.)-.5)*.6; o.y+=-tt*tt*.4+.1; float dd=length((f-o)*vec2(1.,.8)); float m=smoothstep(.10*(1.-tt),.0,dd)*step(.86,r)*rain; u+=(f-o)*m*.05; g=g*1.7+3.; } }
    #endif
    vec3 c=big(u);
    #if 0
    vec3 n=(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*.25; c=max(c+(c-n)*.32,vec3(0.));
    #endif
    #ifdef AO
    c*=mix(vec3(texture2D(ao,u).r),vec3(1.),clamp(dot(c,vec3(.33))*.30,0.,.6));
    #endif
    #if POST>0
    c+=texture2D(b,u).rgb*.30;
    #endif
    #ifdef RAYS
    c+=texture2D(ry,u).rgb;
    #endif
    c*=ex; float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(c,c*vec3(.90,1.0,1.10),smoothstep(.35,.0,l)*.55); c=mix(c,c*vec3(1.05,1.0,.93),smoothstep(.3,1.6,l)*.5); c=aces(c*1.18); l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,mix(1.10,.25,low)); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.22);
    float v=dot(cc,cc); c*=1.-v*.62; c=mix(c,vec3(.42,.03,.01),clamp(hurt*(v*2.6+.03),0.,.75)); c+=flash; c+=(h(gl_FragCoord.xy)-.5)*.022; gl_FragColor=vec4(c,1.); }`, { t: { value: P.main.texture }, b: { value: P.b[0]?.texture }, sz: { value: new THREE.Vector2(1, 1) }, shp: { value: .5 }, ao: { value: P.ao?.[0].texture }, ry: { value: P.ray?.texture }, px: { value: new THREE.Vector2() }, uT: { value: 0 }, hurt: { value: 0 }, low: { value: 0 }, ex: { value: 1 }, rain: G.uRain, scope: { value: 0 }, flash: { value: 0 }, asp: { value: 1 }, uNoise: G.uNoise }, { POST: t.post, ...(t.ao ? { AO: 1 } : {}), ...(t.rays ? { RAYS: 1 } : {}) });
}
const FXAA = 'varying vec2 vUv; uniform sampler2D t; uniform vec2 px; float L(vec3 c){ c=c/(1.+max(c.r,max(c.g,c.b))); return sqrt(dot(c,vec3(.299,.587,.114))); } void main(){ vec3 m=texture2D(t,vUv).rgb; float a=L(texture2D(t,vUv+vec2(-.5,-.5)*px).rgb),b=L(texture2D(t,vUv+vec2(.5,-.5)*px).rgb),c=L(texture2D(t,vUv+vec2(-.5,.5)*px).rgb),d=L(texture2D(t,vUv+vec2(.5,.5)*px).rgb),l=L(m); float lo=min(l,min(min(a,b),min(c,d))),hi=max(l,max(max(a,b),max(c,d))); if(hi-lo<max(.045,hi*.14)){ gl_FragColor=vec4(m,1.); return; } vec2 g=vec2(-((a+b)-(c+d)),((a+c)-(b+d))); float r=max((a+b+c+d)*.03125,.0078); g=clamp(g/(min(abs(g.x),abs(g.y))+r),vec2(-6.),vec2(6.))*px; vec3 x=.5*(texture2D(t,vUv-g*.1667).rgb+texture2D(t,vUv+g*.1667).rgb),y=x*.5+.25*(texture2D(t,vUv-g*.5).rgb+texture2D(t,vUv+g*.5).rgb); float q=L(y); gl_FragColor=vec4(q<lo||q>hi?x:y,1.); }';
const go = (m, t, clear) => { P.q.material = m; X.r.setRenderTarget(t); X.r.autoClear = !!clear; X.r.render(P.sc, P.cam); };
export function resize(w, h, dpr) {
  // the scene is drawn inside a pixel budget, then enlarged and sharpened to the screen's own pixels
  const t = Q.tier, cap = Math.min(dpr, t.px), s = Math.min(cap, Math.min(cap, Math.sqrt(t.mp * 1e6 / (w * h))) * X.scale), o = X.direct ? s : Math.max(s, Math.min(dpr, t.out)); X.full = s > cap - .001; X.w = w; X.h = h; const W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s)), OW = Math.max(2, Math.round(w * o)), OH = Math.max(2, Math.round(h * o)); if (X.OW !== OW || X.OH !== OH) { X.OW = OW; X.OH = OH; X.r.setSize(OW, OH, false); } X.cam.aspect = X.vcam.aspect = w / h; X.cam.updateProjectionMatrix(); X.vcam.updateProjectionMatrix(); X.W = W; X.H = H;
  if (!X.direct) { P.main.setSize(W, H); if (P.aa) { P.aa.setSize(W, H); P.fxaa.uniforms.px.value.set(1 / W, 1 / H); } P.fin.uniforms.sz.value.set(W, H); P.fin.uniforms.shp.value = lerp(.95, .45, clamp(s / o, 0, 1)); let a = W, b = H; for (const q of P.b) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); q.setSize(a, b); } P.ao?.forEach(q => q.setSize(W >> 1, H >> 1)); P.ray?.setSize(W >> 2, H >> 2); P.fin.uniforms.px.value.set(1 / W, 1 / H); P.fin.uniforms.asp.value = w / h; }
}
const sv = new THREE.Vector3(), LM = new THREE.Matrix4(), lx = new THREE.Vector3(), ly = new THREE.Vector3(), O = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0); let sfr = 0;
export function render(dt, view = true) {
  const r = X.r, t = Q.tier, c = X.cam; r.info.reset(); c.updateMatrixWorld(); G.uPix.value = 2 * Math.tan(c.fov * .008727) / X.H;
  // keep the shadow box ahead of the player, snapped to whole texels so edges do not crawl
  if (t.shadow && (sfr++ % (t.shadow < 1500 ? 2 : 1) === 0)) { c.getWorldDirection(sv); const b = t.box; O.copy(c.position).addScaledVector(sv.setY(0).normalize(), b * .52); O.y = 2; LM.lookAt(SUN, sv.set(0, 0, 0), UP); LM.extractBasis(lx, ly, sv); const px = 2 * b / t.shadow, a = O.dot(lx), e = O.dot(ly); O.addScaledVector(lx, Math.round(a / px) * px - a).addScaledVector(ly, Math.round(e / px) * px - e); X.sun.target.position.copy(O); X.sun.position.copy(O).addScaledVector(SUN, 95); X.sun.target.updateMatrixWorld(); r.shadowMap.needsUpdate = true; }
  X.vsun.position.copy(SUN).applyQuaternion(sq.copy(c.quaternion).invert());
  if (X.direct) { r.toneMappingExposure = X.exposure * .74; r.setRenderTarget(null); r.autoClear = true; r.render(X.scene, c); if (view) { r.autoClear = false; r.clearDepth(); r.render(X.vscene, X.vcam); r.autoClear = true; } return; }
  r.setRenderTarget(P.main); const gf = view && !t.ao, gl = r.getContext();
  // the gun goes first, so the street hidden behind it is never shaded
  if (gf) { r.autoClear = true; gl.depthRange(0, .3); X.vcam.layers.set(0); r.render(X.vscene, X.vcam); gl.depthRange(0, 1); r.autoClear = false; r.render(X.scene, c); gl.depthRange(0, .3); X.vcam.layers.set(2); r.render(X.vscene, X.vcam); gl.depthRange(0, 1); X.vcam.layers.enable(0); } else { r.autoClear = true; r.render(X.scene, c); }
  if (t.ao) { const u = P.aoM.uniforms; u.d.value = P.main.depthTexture; u.px.value.set(2 / X.W, 2 / X.H); u.ip.value.copy(c.projectionMatrixInverse); u.pr.value.set(c.projectionMatrix.elements[0], c.projectionMatrix.elements[5]); go(P.aoM, P.ao[1]); const b = P.aoB.uniforms; b.d.value = P.main.depthTexture; b.t.value = P.ao[1].texture; b.px.value.set(2 / X.W, 0); go(P.aoB, P.ao[0]); b.t.value = P.ao[0].texture; b.px.value.set(0, 2 / X.H); go(P.aoB, P.ao[1]); P.fin.uniforms.ao.value = P.ao[1].texture; }
  if (t.rays) { sv.copy(SUN).multiplyScalar(100).add(c.position).project(c); const u = P.rayM.uniforms, on = sv.z < 1 && Math.abs(sv.x) < 1.6 && Math.abs(sv.y) < 1.6 ? 1 : 0; u.k.value = damp(u.k.value, on * (1 - X.storm) * .34 * clamp(1.7 - Math.max(Math.abs(sv.x), Math.abs(sv.y)), 0, 1), 8, dt); u.t.value = P.main.texture; u.d.value = P.main.depthTexture; u.s.value.set(sv.x * .5 + .5, sv.y * .5 + .5); go(P.rayM, P.ray); }
  if (view && !gf) { X.vcam.layers.enable(0); X.vcam.layers.enable(2); r.setRenderTarget(P.main); r.autoClear = false; r.clearDepth(); r.render(X.vscene, X.vcam); }
  let src = P.main.texture, w = X.W, h = X.H; P.b.forEach((q, i) => { const u = P.down.uniforms; u.t.value = src; u.px.value.set(1 / w, 1 / h); u.first.value = i === 0 ? 1 : 0; go(P.down, q, true); src = q.texture; w = q.width; h = q.height; });
  for (let i = P.b.length - 1; i > 0; i--) { const u = P.up.uniforms; u.t.value = P.b[i].texture; u.px.value.set(1 / P.b[i].width, 1 / P.b[i].height); u.k.value = .8; go(P.up, P.b[i - 1]); }
  if (P.aa) go(P.fxaa, P.aa); const u = P.fin.uniforms; u.t.value = (P.aa || P.main).texture; u.uT.value = G.uTime.value % 100; u.hurt.value = X.hurt; u.low.value = X.low; u.ex.value = X.exposure; u.flash.value = X.white || 0; go(P.fin, null, true); r.autoClear = true;
}
const sq = new THREE.Quaternion();
