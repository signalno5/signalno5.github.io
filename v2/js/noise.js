// Fractal noise on the GPU. Every surface in Kalibo (asphalt, peeling paint, rusted roofing, mud, grass)
// is a height field built from tileable fbm; its normal map is the slope of that height field.
import { THREE } from './core.js';
export const KIND = { asphalt: 0, concrete: 1, plaster: 2, chb: 3, shutter: 4, gi: 5, tile: 6, paver: 7, grass: 8, mud: 9, wood: 10, metal: 11, curb: 12 };
export const TILE = { asphalt: 6, concrete: 4, plaster: 5, chb: 1.6, shutter: 2.4, gi: 2.2, tile: 2.4, paver: 1.6, grass: 3.2, mud: 4.5, wood: 2, metal: 2.5, curb: 3 }; // metres per repeat
const COMMON = /* glsl */`
precision highp float; varying vec2 vUv; uniform int K; uniform float NS, EPS; uniform int PASS;
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p,vec2 per){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); vec2 a=mod(i,per),b=mod(i+1.,per);
  return mix(mix(h21(a),h21(vec2(b.x,a.y)),f.x),mix(h21(vec2(a.x,b.y)),h21(b),f.x),f.y); }
float fbm(vec2 uv,float per,int oct){ float s=0.,a=.5,n=0.; vec2 q=vec2(per); for(int i=0;i<8;i++){ if(i>=oct)break; s+=a*vn(uv*q+float(i)*17.,q); n+=a; a*=.5; q*=2.; } return s/n; }
float ridge(vec2 uv,float per,int oct){ float s=0.,a=.5,n=0.; vec2 q=vec2(per); for(int i=0;i<8;i++){ if(i>=oct)break; s+=a*(1.-abs(2.*vn(uv*q+float(i)*9.,q)-1.)); n+=a; a*=.5; q*=2.; } return s/n; }
vec3 vor(vec2 uv,float per){ vec2 p=uv*per,i=floor(p),f=fract(p); float a=9.,b=9.; vec2 id=vec2(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h22(mod(i+g,vec2(per))); float d=length(g+o-f); if(d<a){b=a;a=d;id=mod(i+g,vec2(per));}else if(d<b)b=d; } return vec3(a,b,h21(id+3.)); }
float crack(vec2 uv,float per,float w){ vec2 q=uv+(vec2(fbm(uv,8.,4),fbm(uv+.37,8.,4))-.5)*.09; vec3 v=vor(q,per); return smoothstep(0.,w,v.y-v.x); }
void surf(vec2 uv,out vec3 c,out float h,out float r){
  c=vec3(.5);h=.5;r=.8;
  if(K==0){ // asphalt: aggregate, crazed cracks, a resurfaced patch
    float g=vn(uv*260.,vec2(260.))*.6+vn(uv*130.,vec2(130.))*.4, f=fbm(uv,6.,6), ck=crack(uv,3.,.022), ck2=crack(uv+.21,19.,.07), al=smoothstep(.60,.72,fbm(uv+.7,3.,4))*.8;
    float cr=min(ck,mix(1.,ck2,al)); h=.55+(.5-g)*.14+f*.16-(1.-cr)*.26; float pt=smoothstep(.60,.612,fbm(uv+.55,2.,3)); c=mix(vec3(.105,.107,.110),vec3(.215,.21,.20),f*.75+(.45-g)*.5); c*=mix(1.,.72,pt)*mix(.5,1.,cr); r=.93-.12*f;
  } else if(K==1||K==12){ // concrete
    float f=fbm(uv,4.,7), p=smoothstep(.72,.8,vn(uv*96.,vec2(96.))), ck=K==1?crack(uv+.1,3.,.02):1., st=fbm(uv*vec2(1.,.25)+.3,8.,5); vec2 q=abs(fract(uv*2.)-.5); float j=K==1?smoothstep(.5,.488,max(q.x,q.y)):1.;
    h=.6+f*.22-p*.1-(1.-ck)*.3-(1.-j)*.35; c=mix(vec3(.30,.295,.28),vec3(.55,.54,.51),f*.8+.1); c*=mix(.72,1.05,st)*mix(.55,1.,ck)*mix(.6,1.,j); r=.86;
  } else if(K==2){ // painted plaster, peeling off down to the hollow blocks. Paint is white: vertex colour tints it
    float f=fbm(uv,4.,6), e=fbm(uv+.43,5.,7), peel=smoothstep(.665,.69,e), edge=smoothstep(.65,.672,e)-peel; vec2 q=vec2(uv.x*12.5,uv.y*25.); q.x+=.5*mod(floor(q.y),2.); vec2 m=abs(fract(q)-.5); float mort=smoothstep(.5,.44,max(m.x*.98,m.y));
    float dirt=fbm(uv*vec2(1.,.2)+.11,16.,5); h=.72+f*.10-peel*(.16+.08*(1.-mort))+edge*.02; vec3 pa=mix(vec3(.72),vec3(.95),f)*mix(.72,1.,smoothstep(.3,.62,dirt)); vec3 bl=mix(vec3(.34,.33,.31),vec3(.46,.44,.41),f)*mix(.7,1.,mort); c=mix(pa,bl*.9,peel)*(1.-edge*.12); r=mix(.74,.94,peel); c=mix(c,c*vec3(.82,.86,.74),smoothstep(.55,.75,fbm(uv+.9,3.,5))*.6);
  } else if(K==3){ // bare hollow blocks
    vec2 q=vec2(uv.x*4.,uv.y*8.); q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(vec2(mod(q.x,4.),q.y)),m=abs(fract(q)-.5); float mo=smoothstep(.5,.455,m.x)*smoothstep(.5,.42,m.y), f=fbm(uv,8.,6), k=h21(id+2.); h=.35+mo*.4+f*.2; c=mix(vec3(.36,.355,.335),vec3(.50,.485,.45),k*.6+f*.4)*mix(.72,1.,mo); r=.93;
  } else if(K==4){ // roller shutter
    float y=uv.y*24., s=abs(fract(y)-.5)*2., f=fbm(uv,5.,6), ru=smoothstep(.58,.75,fbm(uv*vec2(1.,.22)+.2,10.,6)+(1.-s)*.05); h=.4+pow(1.-s,.6)*.5; c=mix(vec3(.74),vec3(.88),f); c*=mix(.62,1.,smoothstep(.02,.2,1.-s)); c=mix(c,mix(vec3(.24,.10,.045),vec3(.42,.2,.09),f),ru*.85); r=mix(.42,.9,ru);
  } else if(K==5){ // corrugated GI sheet
    float x=uv.x*28., s=.5+.5*cos(x*6.28318), f=fbm(uv,4.,7), ru=smoothstep(.42,.62,f+.10*(1.-s)+.12*(vn(uv*vec2(4.,2.),vec2(4.,2.))-.5)); float lap=smoothstep(0.,.012,abs(fract(uv.y*1.)-.5)); h=.2+s*.7*mix(.9,1.,lap); c=mix(vec3(.50,.52,.53),vec3(.68,.69,.69),fbm(uv+.5,9.,4)); c=mix(c,mix(vec3(.20,.085,.04),vec3(.46,.22,.10),fbm(uv+.2,20.,4)),ru); c*=mix(.6,1.,s)*mix(.7,1.,lap); r=mix(.45,.93,ru);
  } else if(K==6){ // mall floor tiles, a few broken
    vec2 q=uv*4.,id=mod(floor(q),4.),m=abs(fract(q)-.5); float gr=smoothstep(.5,.488,max(m.x,m.y)), k=h21(id+7.), f=fbm(uv,3.,7), br=step(.80,h21(id+31.)), ck=crack(uv+.4,9.,.035); float g=mix(1.,ck,br); h=.4+gr*.35-(1.-g)*.3+(k-.5)*.05; float chk=mod(id.x+id.y,2.); c=mix(vec3(.60,.565,.50),vec3(.40,.235,.18),chk*.75); c*=mix(.85,1.08,k)*mix(.30,1.,gr)*mix(.4,1.,g); float du=smoothstep(.35,.75,f); c=mix(c,vec3(.27,.245,.205),du*.72); r=mix(.22,.85,du*.9+.1*(1.-gr));
  } else if(K==7){ // plaza paving, running bond
    vec2 q=vec2(uv.x*4.,uv.y*8.); q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(vec2(mod(q.x,4.),q.y)),m=abs(fract(q)-.5); float mo=smoothstep(.5,.45,m.x)*smoothstep(.5,.40,m.y), k=h21(id+5.), f=fbm(uv,7.,6); h=.2+mo*(.5+.12*k)+f*.12; c=mix(vec3(.36,.19,.145),vec3(.50,.32,.24),k); c=mix(c,vec3(.33,.32,.29),step(.78,h21(id+9.))*.7); c*=mix(.36,1.,mo)*(.7+.5*f); c=mix(c,vec3(.10,.125,.06),(1.-mo)*smoothstep(.45,.6,f)*.8); r=.86;
  } else if(K==8){ // grass ground
    float f=fbm(uv,5.,7), b=ridge(uv*vec2(1.,1.)+.3,34.,3), s=vn(uv*vec2(140.,60.),vec2(140.,60.)); h=.3+b*.4+s*.25; c=mix(vec3(.055,.085,.022),vec3(.17,.20,.062),b*.6+s*.4); c=mix(c,vec3(.26,.215,.10),smoothstep(.52,.72,f)*.75); c*=.65+.6*s; r=.95;
  } else if(K==9){ // mud with stones, ruts and standing water in the low spots
    float f=fbm(uv,4.,7), rd=ridge(uv*vec2(1.,1.)+.6,6.,5); vec3 v=vor(uv+(f-.5)*.03,22.); float st=smoothstep(.34,.18,v.x)*step(.62,v.z); h=.25+f*.5+rd*.12+st*.3; c=mix(vec3(.085,.055,.032),vec3(.235,.165,.105),f); c=mix(c,vec3(.31,.29,.255)*(.7+.5*v.z),st); r=mix(.42,.95,smoothstep(.36,.6,f));
  } else if(K==10){ // planks
    float x=uv.x*6.,id=floor(mod(x,6.)),e=abs(fract(x)-.5); float gr=fbm(vec2(uv.x*3.+id*.31,uv.y*.35+id*.17),24.,4), j=smoothstep(.5,.47,e); h=.3+j*.4+gr*.25; c=mix(vec3(.17,.105,.06),vec3(.40,.27,.17),gr)*(.75+.5*h21(vec2(id,4.)))*mix(.3,1.,j); r=.82;
  } else if(K==11){ // painted sheet metal, chipped
    float f=fbm(uv,5.,7), ru=smoothstep(.6,.66,f), sc=smoothstep(.93,.97,ridge(uv*vec2(1.,3.)+.2,9.,3)); h=.6-ru*.22-sc*.05; c=mix(vec3(.80),vec3(.95),fbm(uv+.3,3.,4)); c=mix(c,mix(vec3(.20,.09,.045),vec3(.40,.20,.10),fbm(uv+.7,18.,4)),ru); c=mix(c,vec3(.5),sc*(1.-ru)); r=mix(.45,.92,ru);
  }
}
void main(){
  vec3 c;float h,r; surf(vUv,c,h,r);
  if(PASS==0){ gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),r); return; }
  vec3 t;float hx,hy,q; surf(vUv+vec2(EPS,0.),t,hx,q); surf(vUv+vec2(0.,EPS),t,hy,q);
  vec3 n=normalize(vec3((h-hx)*NS,(h-hy)*NS,1.)); gl_FragColor=vec4(n*.5+.5,h);
}`;
// one small RGBA fbm texture reused everywhere: macro variation, puddles, clouds, wind, dust. BA hold its gradient.
const FBM = /* glsl */`
void main2(){ float a=fbm(vUv,4.,8), b=fbm(vUv+.37,7.,7); float e=1./512.; float gx=fbm(vUv+vec2(e,0.),16.,5)-fbm(vUv-vec2(e,0.),16.,5), gy=fbm(vUv+vec2(0.,e),16.,5)-fbm(vUv-vec2(0.,e),16.,5); gl_FragColor=vec4(clamp((a-.5)*1.45+.5,0.,1.),clamp((b-.5)*1.45+.5,0.,1.),clamp(gx*9.+.5,0.,1.),clamp(gy*9.+.5,0.,1.)); }`;

export function makeTextures(renderer, size, aniso) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const vs = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const mat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: COMMON, uniforms: { K: { value: 0 }, PASS: { value: 0 }, NS: { value: 1 }, EPS: { value: 1 / size } }, depthTest: false, depthWrite: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; scene.add(quad);
  const rt = s => { const t = new THREE.WebGLRenderTarget(s, s, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, anisotropy: aniso }); return t; };
  const NS = { asphalt: 14, concrete: 9, plaster: 15, chb: 26, shutter: 34, gi: 40, tile: 9, paver: 24, grass: 26, mud: 34, wood: 15, metal: 6, curb: 8 };
  const out = {}, big = ['asphalt', 'plaster', 'tile', 'mud', 'concrete'];
  for (const k in KIND) {
    const s = big.includes(k) ? size : Math.min(size, 512); mat.uniforms.K.value = KIND[k]; mat.uniforms.EPS.value = 1 / s; mat.uniforms.NS.value = NS[k] * (s / 512) * .5;
    const a = rt(s), b = rt(s);
    mat.uniforms.PASS.value = 0; renderer.setRenderTarget(a); renderer.render(scene, cam); mat.uniforms.PASS.value = 1; renderer.setRenderTarget(b); renderer.render(scene, cam);
    out[k] = { a: a.texture, b: b.texture };
  }
  const fm = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: COMMON.slice(0, COMMON.lastIndexOf('void surf(')) + FBM.replace('main2', 'main'), uniforms: mat.uniforms, depthTest: false, depthWrite: false });
  quad.material = fm; const n = rt(512); renderer.setRenderTarget(n); renderer.render(scene, cam); renderer.setRenderTarget(null); out.noise = n.texture; mat.dispose(); fm.dispose(); quad.geometry.dispose();
  return out;
}
