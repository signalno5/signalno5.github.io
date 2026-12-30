// Materials. Everything is a MeshStandardMaterial with the same extra chunk: baked lamp light, sky occlusion,
// soft shadows, wetness, puddles, storm fog.
import { THREE, G, MALL } from './core.js';
import { TILE } from './noise.js';
const C = THREE.ShaderChunk;
export const Q = { tier: null };
export const matTime = [];

const VDECL = /* glsl */`
varying vec3 vWP; varying vec3 vOP; uniform float uTime; uniform vec2 uWind; uniform sampler2D uNoise;
#ifdef S5_PROP
attribute vec4 acol; attribute vec4 aext; varying vec4 vAC; varying vec4 vAX;
#endif`;
const VEND = /* glsl */`
{ vec4 s5w=vec4(transformed,1.);
#ifdef USE_INSTANCING
 s5w=instanceMatrix*s5w;
#endif
 vWP=(modelMatrix*s5w).xyz; }
 vOP=position;
#ifdef S5_PROP
 vAC=acol; vAX=aext;
#endif
`;
const FDECL = /* glsl */`
varying vec3 vWP; varying vec3 vOP; uniform float uTime,uWet,uRain,uFogD,uFlash,uLampI; uniform sampler2D uNoise,uLM,uLM2; uniform vec4 uLMB; uniform vec3 uSunD,uFogC,uFogS;
#if S5_LAMPS>0
uniform vec4 uLamp[6]; uniform vec3 uLampC[6];
#endif
#ifdef S5_PROP
varying vec4 vAC; varying vec4 vAX; uniform vec3 uTint; uniform float uGlow; uniform float uDetail;
#endif
#ifdef S5_SLOPE
uniform sampler2D tMudA,tMudB,tPavA,tPavB; varying float vPath;
#endif
#ifdef S5_VIEW
uniform float uVA,uVS; uniform vec3 uVL;
#endif
float s5AO=1., s5Pud=0.; vec3 s5GN;
bool s5Mall(vec3 p){ return p.x>${MALL.x0.toFixed(1)}&&p.x<${MALL.x1.toFixed(1)}&&p.z>${MALL.z0.toFixed(1)}&&p.z<${MALL.z1.toFixed(1)}&&p.y<${(MALL.roof - .1).toFixed(1)}; }
float s5Ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
// how high the sun shadow reaches at this spot, baked from the building heights: the far shadow, and the only one on Low
float s5Far(vec3 p){ vec2 u=(p.xz-uLMB.xy)*uLMB.zw; float hs=texture2D(uLM2,u).r*32.; return smoothstep(hs-.45,hs+.45,p.y+.02); }
`;
const SHADOW = /* glsl */`
#ifdef USE_SHADOWMAP
 #if NUM_DIR_LIGHT_SHADOWS > 0
  #ifdef S5_PCSS
   uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
  #else
   uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
  #endif
  varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
  struct DirectionalLightShadow { float shadowIntensity; float shadowBias; float shadowNormalBias; float shadowRadius; vec2 shadowMapSize; };
  uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
 #endif
 #ifndef S5_PCSS
  #define S5_SMP sampler2DShadow
 #else
  #define S5_SMP sampler2D
 #endif
 vec2 s5Vog(int i,float n,float ph){ float r=sqrt((float(i)+.5)/n),t=float(i)*2.3999632+ph; return vec2(cos(t),sin(t))*r; }
 float getShadow( S5_SMP sm, vec2 size, float inten, float bias, float radius, vec4 sc ){
  sc.xyz/=sc.w; sc.z+=bias; vec2 e=abs(sc.xy-.5); float edge=smoothstep(.43,.495,max(e.x,e.y)); float far=s5Far(vWP+s5GN*.7);
  if(edge>=1.||sc.z>1.) return far;
  float ph=s5Ign(gl_FragCoord.xy)*6.28318, s=0.; vec2 tx=1./size;
  #ifdef S5_PCSS
   // percentage-closer soft shadows: find what blocks the sun, then blur by how far away it is
   float zb=0.,nb=0.; vec2 br=tx*radius*7.; for(int i=0;i<6;i++){ float d=textureLod(sm,sc.xy+s5Vog(i,6.,ph)*br,0.).r; if(d<sc.z-.0004){zb+=d;nb+=1.;} }
   if(nb<.5) s=1.; else { float pen=clamp((sc.z-zb/nb)*radius*150.,1.1,radius*8.); vec2 r=tx*pen; for(int i=0;i<S5_PCSS;i++) s+=step(sc.z-pen*.00002,textureLod(sm,sc.xy+s5Vog(i,float(S5_PCSS),ph)*r,0.).r); s/=float(S5_PCSS); }
  #else
   vec2 r=tx*radius; for(int i=0;i<4;i++) s+=texture(sm,vec3(sc.xy+s5Vog(i,4.,ph)*r,sc.z)); s*=.25;
  #endif
  return mix(s,far,edge);
 }
#endif`;
const LFB = C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight );
#ifndef USE_SHADOWMAP
 directLight.color*=s5Far(vWP+s5GN*.7);
#endif
#ifdef S5_VIEW
 directLight.color*=uVS;
#endif`).replace('#ifndef USE_SHADOWMAP\n directLight.color*=s5Far','#if !defined(USE_SHADOWMAP)&&!defined(S5_VIEW)\n directLight.color*=s5Far');
const AOVIEW = 'reflectedLight.indirectDiffuse*=s5AO*uVA; reflectedLight.indirectSpecular*=s5AO*uVA; reflectedLight.indirectDiffuse+=diffuseColor.rgb*uVL*s5AO; reflectedLight.indirectSpecular+=material.specularColor*uVL*.25*s5AO;';
const AOEND = /* glsl */`
{ vec3 wn=inverseTransformDirection(normal,viewMatrix); vec2 lu=(vWP.xz+s5GN.xz*.45-uLMB.xy)*uLMB.zw; vec4 lm=texture2D(uLM,lu); vec2 l2=texture2D(uLM2,lu).rg;
  bool inside=l2.g>.5; float sv=inside?lm.a:mix(lm.a,1.,smoothstep(0.,10.,vWP.y)*.8);
  if(s5Mall(vWP)) sv=lm.a*(vWP.y>4.?1.6:1.);
  float ao=s5AO*sv; reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=mix(ao,1.,.12)*mix(1.,.34,smoothstep(.18,.6,material.roughness)*(1.-metalnessFactor))*mix(1.,.62,s5Pud)*(s5Mall(vWP)?ao*1.4:1.);
  float hf=exp(-max(vWP.y-1.6,0.)*.42)*(1.-smoothstep(3.6,4.7,vWP.y)*(s5Mall(vWP)?1.:0.));
  vec3 lamp=lm.rgb*lm.rgb*6.*uLampI*hf; reflectedLight.indirectDiffuse+=diffuseColor.rgb*lamp*(.62+.38*abs(wn.y))*s5AO*.32;
  #if S5_LAMPS>0
  vec3 V=normalize(cameraPosition-vWP);
  for(int i=0;i<S5_LAMPS;i++){ vec3 L=uLamp[i].xyz-vWP; float d2=dot(L,L); float at=uLamp[i].w*uLampI/(d2*.6+1.); if(at<.004)continue; L*=inversesqrt(d2); vec3 H=normalize(L+V); float nh=max(dot(wn,H),0.),nl=max(dot(wn,L),0.); float a=max(material.roughness*material.roughness,.02),a2=a*a,dn=nh*nh*(a2-1.)+1.; vec3 sp=material.specularColor*a2/(12.57*dn*dn*max(a,.06)+1e-4); reflectedLight.directSpecular+=min(sp,vec3(28.))*uLampC[i]*at*nl; reflectedLight.directDiffuse+=diffuseColor.rgb*uLampC[i]*at*nl*.16*s5AO; }
  #endif
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.55,.68,.95)*uFlash*ao*1.4*(.4+.6*max(wn.y,0.));
}`;
const FOG = /* glsl */`
{ vec3 dv=vWP-cameraPosition; float dist=length(dv); vec3 dn=dv/max(dist,.001); bool im=s5Mall(cameraPosition); float dens=uFogD*(im?.35:1.); float hf=exp(-max(vWP.y+cameraPosition.y*.5-3.,0.)*.045);
  float f=1.-exp(-pow(dist*dens,1.35)*hf); float s=max(dot(dn,uSunD),0.); vec3 fc=uFogC+uFogS*(pow(s,5.)*.7+pow(s,40.)*.8); if(s5Mall(vWP)) fc*=.16; fc+=vec3(.35,.45,.6)*uFlash*.6; gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,clamp(f,0.,.97)); gl_FragColor.rgb=clamp(gl_FragColor.rgb,vec3(0.),vec3(48.)); if(!(gl_FragColor.r+gl_FragColor.g+gl_FragColor.b<999.)) gl_FragColor.rgb=vec3(.05); }`;

export function patch(mat, o = {}) {
  const t = Q.tier; mat.defines = mat.defines || {}; mat.defines.S5_LAMPS = t.lamps; if (t.pcss) mat.defines.S5_PCSS = t.pcss;
  if (o.prop) mat.defines.S5_PROP = 1; if (o.view) mat.defines.S5_VIEW = 1; if (o.ground) mat.defines.S5_GROUND = 1; if (o.slope) mat.defines.S5_SLOPE = 1; if (o.tex) mat.defines.S5_TEX = 1;
  mat.userData.u = Object.assign(mat.userData.u || {}, { uTint: { value: new THREE.Color('#d2571e') }, uGlow: { value: o.glow ?? 1 }, uDetail: { value: o.detail ?? 6 } }, o.uniforms || {});
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, G, mat.userData.u);
    let v = sh.vertexShader, f = sh.fragmentShader;
    v = v.replace('#include <common>', '#include <common>\n' + VDECL + '\n' + (o.vdecl || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vbegin || '')).replace('#include <project_vertex>', '#include <project_vertex>\n' + VEND + '\n' + (o.vend || ''));
    if (o.vnormal) v = v.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vnormal);
    f = f.replace('#include <common>', '#include <common>\n' + FDECL + '\n' + (o.fdecl || '')).replace('#include <shadowmap_pars_fragment>', SHADOW).replace('#include <lights_fragment_begin>', LFB).replace('#include <aomap_fragment>', o.view ? AOVIEW : AOEND).replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + (o.view ? '' : FOG));
    f = f.replace('#include <map_fragment>', o.tex ? `
      float s5Dk=1.-smoothstep(1.5,12.,length(vWP-cameraPosition)); vec4 s5Dt=texture2D(uNoise,vMapUv*${(o.dt||8).toFixed(1)}+.37); vec4 s5T=texture2D(map,vMapUv,-.7); vec3 s5C=s5T.rgb*s5T.rgb*(1.+(s5Dt.r+s5Dt.g-1.)*.55*s5Dk); vec4 mac=texture2D(uNoise,vWP.xz*.021+vWP.y*.013); vec4 mac2=texture2D(uNoise,(abs(normalize(cross(dFdx(vWP),dFdy(vWP))).y)>.5?vWP.xz:vec2(vWP.x+vWP.z,vWP.y))*.11); float s5R=s5T.a; float s5H=texture2D(normalMap,vMapUv).a;
      #ifdef S5_SLOPE
      { // slope blending: grass on the flat, mud where the ground tips, paving on the paths. The seam follows both height maps
        vec2 mu=vWP.xz/${TILE.mud.toFixed(2)}, pu=vWP.xz/${TILE.paver.toFixed(2)}; vec4 mA=texture2D(tMudA,mu),mB=texture2D(tMudB,mu),pA=texture2D(tPavA,pu),pB=texture2D(tPavB,pu);
        float sl=1.-normalize(vNormal2).y; float w=smoothstep(.012,.085,sl+(mac2.r-.5)*.07+(mac.r-.5)*.11); w=clamp((w-.5)*2.2+.5+(mB.a-s5H)*1.1,0.,1.); s5C=mix(s5C,mA.rgb*mA.rgb,w); s5R=mix(s5R,mA.a,w); s5H=mix(s5H,mB.a,w); s5Mud=w; float pw=clamp((vPath-.5)*5.+.5+(pB.a-s5H)*.9+(mac2.g-.5)*.9,0.,1.); s5C=mix(s5C,pA.rgb*pA.rgb,pw); s5R=mix(s5R,pA.a,pw); s5H=mix(s5H,pB.a,pw); s5Pav=pw; }
      #endif
      diffuseColor.rgb*=s5C*mix(.72,1.24,mac.r)*mix(.86,1.12,mac2.g);` : (o.fmap || '#include <map_fragment>'));
    f = f.replace('#include <color_fragment>', (o.prop ? `
      vec3 pc=pow(vAC.rgb,vec3(2.2)); float cls=vAX.w; s5AO=vAC.a*vAC.a*.35+vAC.a*.65; vec4 pn=texture2D(uNoise,vOP.xy*uDetail*.35+vOP.z*uDetail*.27); float pw=vAX.x/255., pr=vAX.y/255., we=vAX.z/255.;
      if(cls>.5&&cls<1.5) pc=uTint*(pc/vec3(.68,.12,.02)*.0+1.)*mix(.7,1.1,pn.r);
      we=clamp(we*1.5-pn.g*1.3+.25,0.,1.)*step(.3,pw)+we*.12; pc=mix(pc*mix(.72,1.2,pn.r),vec3(.42,.42,.43),we*.75); pr=clamp(pr+(pn.r-.5)*.3-we*.12,.04,1.); pw=mix(pw,1.,we*.5);
      diffuseColor.rgb*=pc;` : `#include <color_fragment>
      #if defined(USE_COLOR)||defined(USE_COLOR_ALPHA)
      s5AO=vColor.a;
      #endif`));
    f = f.replace('#include <roughnessmap_fragment>', o.prop ? 'float roughnessFactor=pr;' : o.tex ? 'float roughnessFactor=clamp(s5R*roughness,.04,1.);' : '#include <roughnessmap_fragment>');
    f = f.replace('#include <metalnessmap_fragment>', o.prop ? 'float metalnessFactor=pw;' : '#include <metalnessmap_fragment>');
    f = f.replace('#include <normal_fragment_maps>', `s5GN=inverseTransformDirection(normal,viewMatrix);
      ${o.tex ? `{ vec3 mapN=texture2D(normalMap,vMapUv,-.7).xyz*2.-1.; mapN.xy+=(s5Dt.ba-.5)*.5*s5Dk;
        #ifdef S5_SLOPE
        mapN=mix(mapN,texture2D(tMudB,vWP.xz/${TILE.mud.toFixed(2)}).xyz*2.-1.,s5Mud); mapN=mix(mapN,texture2D(tPavB,vWP.xz/${TILE.paver.toFixed(2)}).xyz*2.-1.,s5Pav);
        #endif
        mapN.xy*=normalScale; normal=normalize(tbn*mapN); }` : ''}
      ${o.prop ? `{ vec2 gd=(texture2D(uNoise,vOP.zy*uDetail).ba-.5)*abs(s5GN.x)+(texture2D(uNoise,vOP.xy*uDetail).ba-.5)*abs(s5GN.z)+(texture2D(uNoise,vOP.xz*uDetail).ba-.5)*abs(s5GN.y); if(!(dot(normal,normal)>.2)) normal=vec3(0.,0.,1.); normal=normalize(normal+vec3(gd,0.)*(pr>.62?1.1:.28)); }` : ''}
      { vec3 wn0=inverseTransformDirection(normal,viewMatrix); float up=clamp(s5GN.y,0.,1.); float cover=s5Mall(vWP)?0.:1.; vec2 lq=texture2D(uLM2,(vWP.xz-uLMB.xy)*uLMB.zw).rg; if(lq.g>.5)cover=0.; float wet=uWet*cover;
        #ifdef S5_VIEW
        wet=0.;
        #endif
        #ifdef S5_GROUND
        float pn2=texture2D(uNoise,vWP.xz*.034+.13).r*.75+texture2D(uNoise,vWP.xz*.12).g*.25; float low=.5; 
        #ifdef S5_TEX
        low=s5H;
        #endif
        s5Pud=smoothstep(.60,.665,pn2+(.5-low)*.14+(wet-.55)*.24)*smoothstep(.1,.5,wet)*smoothstep(.93,.99,s5GN.y);
        #ifdef S5_SLOPE
        s5Pud*=max(s5Mud,s5Pav);
        #endif
        #endif
        float damp=wet*(.35+.65*up)*(roughnessFactor>.3?1.:.4); diffuseColor.rgb*=mix(1.,.56,damp*.8); roughnessFactor=mix(roughnessFactor,roughnessFactor*.62,damp*.85);
        if(s5Pud>0.){ vec2 rp=vec2(0.); 
          rp=(texture2D(uNoise,vWP.xz*.35+uTime*vec2(.03,.021)).ba-.5)*.05; 
          if(uRain>.01){ for(int k=0;k<2;k++){ vec2 g=vWP.xz*(1.7+float(k)*1.3)+float(k)*7.; vec2 id=floor(g),q=fract(g)-.5; float h=fract(sin(dot(id,vec2(41.3,289.1)))*43758.5); float t=fract(uTime*1.3+h); vec2 c=q-(vec2(h,fract(h*7.))-.5)*.5; float d=length(c); rp+=c/max(d,.01)*sin((d-t*.6)*46.)*smoothstep(.09,.0,abs(d-t*.6))*(1.-t)*uRain*.55; } }
          vec3 wnp=normalize(vec3(rp.x,1.,rp.y)); wn0=normalize(mix(wn0,wnp,s5Pud)); diffuseColor.rgb*=mix(1.,.3,s5Pud); roughnessFactor=mix(roughnessFactor,.045,s5Pud); normal=normalize((viewMatrix*vec4(wn0,0.)).xyz); } }`);
    if (o.tex) f = f.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + (o.slope ? '' : ''));
    if (o.slope) { f = f.replace('float s5AO=1.', 'float s5Mud=0.,s5Pav=0.; varying vec3 vNormal2; float s5AO=1.'); }
    f = f.replace('#include <emissivemap_fragment>', (o.prop ? 'if(cls>1.5) totalEmissiveRadiance+=pow(vAC.rgb,vec3(2.2))*uGlow;' : '#include <emissivemap_fragment>') + '\n' + (o.femis || ''));
    if (o.fend) f = f.replace('#include <tonemapping_fragment>', o.fend + '\n#include <tonemapping_fragment>');
    sh.vertexShader = v; sh.fragmentShader = f; mat.userData.shader = sh;
  };
  const key = JSON.stringify([Object.keys(o).filter(k => typeof o[k] !== 'object').map(k => k + o[k]), t.lamps, t.pcss, o.id]); mat.customProgramCacheKey = () => key;
  return mat;
}
export const VU = { uVA: { value: 1 }, uVS: { value: 1 }, uVL: { value: new THREE.Vector3() } };
let _prop = {};
export function propMat(o = {}) {
  const k = JSON.stringify(o); if (_prop[k]) return _prop[k];
  const m = new THREE.MeshStandardMaterial({ side: o.double ? THREE.DoubleSide : THREE.FrontSide }); patch(m, { prop: true, glow: o.glow ?? 2.2, detail: o.detail ?? 2.2, ground: false, view: !!o.view, uniforms: o.view ? VU : undefined }); if (!o.solo) _prop[k] = m; return m;
}
export function texMat(T, kind, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: T[kind].a, normalMap: T[kind].b, vertexColors: true, side: o.double ? THREE.DoubleSide : THREE.FrontSide, metalness: o.metal || 0, roughness: 1 }); m.normalScale.set(o.ns ?? 1, o.ns ?? 1); patch(m, { tex: true, ground: !!o.ground, dt: TILE[kind] / .5 }); return m;
}
export function clearMats() { _prop = {}; }
