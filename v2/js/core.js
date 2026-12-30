// Shared helpers, model loader and the one block of uniforms every material reads.
import * as THREE from 'three';
export { THREE };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Low, middle, high and ultra. Phones start low and climb only if the frame rate allows it.
export const TIERS = [
  { name: 'Low', px: 1.5, mp: .6, min: .7, out: 2, lk: 1.7, tex: 512, shadow: 0, grass: 5000, lamps: 0, post: 0, msaa: 0, ao: 0, rays: 0, bots: .75, lod: 9, leaves: .6, aniso: 4 },
  { name: 'Medium', px: 2, mp: 1.05, min: .78, out: 2, lk: 1.15, tex: 512, shadow: 1024, box: 30, grass: 13000, lamps: 2, post: 1, msaa: 0, ao: 0, rays: 0, bots: .9, lod: 14, leaves: .8, aniso: 8 },
  { name: 'High', px: 2, mp: 2.1, min: .6, out: 2, lk: .8, tex: 1024, shadow: 2048, box: 38, grass: 34000, lamps: 4, post: 2, msaa: 4, ao: 1, rays: 1, bots: 1, lod: 26, leaves: 1, aniso: 8, pcss: 14 },
  { name: 'Ultra', px: 2, mp: 4.2, min: .5, out: 2, lk: .5, tex: 1024, shadow: 4096, box: 46, grass: 60000, lamps: 6, post: 2, msaa: 4, ao: 1, rays: 1, bots: 1, lod: 40, leaves: 1, aniso: 16, pcss: 22 },
];

const SUN_AZ = Math.PI + .2, SUN_EL = .44; // low, from the west and a little south, straight down XIX Martyrs Street
export const SUN = new THREE.Vector3(Math.cos(SUN_AZ) * Math.cos(SUN_EL), Math.sin(SUN_EL), -Math.sin(SUN_AZ) * Math.cos(SUN_EL)).normalize();
export const BOUNDS = { x0: -72, z0: -66, x1: 72, z1: 92 };
export const MALL = { x0: 6, x1: 58, z0: 40, z1: 84, ax0: 21, ax1: 43, az0: 52, az1: 72, y1: 4.8, roof: 10.2 };

export const G = {
  uTime: { value: 0 }, uWet: { value: .55 }, uRain: { value: 0 }, uWind: { value: new THREE.Vector2(1, .3) }, uFlash: { value: 0 },
  uNoise: { value: null }, uLM: { value: null }, uLM2: { value: null }, uLMB: { value: new THREE.Vector4(BOUNDS.x0, BOUNDS.z0, 1 / (BOUNDS.x1 - BOUNDS.x0), 1 / (BOUNDS.z1 - BOUNDS.z0)) },
  uSunD: { value: SUN.clone() }, uFogC: { value: new THREE.Color() }, uFogS: { value: new THREE.Color() }, uFogD: { value: .011 }, uLampI: { value: 1 },
  uLamp: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -99, 0, 0)) }, uLampC: { value: Array.from({ length: 6 }, () => new THREE.Color(1, .7, .4)) },
  uCull: { value: 60 }, uPix: { value: .002 },
};

// ---- models ---------------------------------------------------------------
export const M = {}; export let RIG = null;
export async function loadModels(url, onProgress) {
  const total = 3389944; let got = 0; // six parts side by side: kinder to slow connections
  const part = async i => {
    for (let tries = 0; ; tries++) {
      let mine = 0;
      try {
        const res = await fetch(url.replace('#', i)); if (!res.ok) throw new Error('models ' + res.status); const rd = res.body.getReader(), chunks = [];
        for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); mine += value.length; got += value.length; onProgress?.(Math.min(1, got / total)); }
        return JSON.parse(await new Blob(chunks).text()).gz;
      } catch (e) { got -= mine; if (tries > 2) throw e; await new Promise(r => setTimeout(r, 800 * (tries + 1))); }
    }
  };
  const b64 = (await Promise.all([1, 2, 3, 4, 5, 6].map(part))).join(''), bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const blob = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).blob();
  const buf = new Uint8Array(await blob.arrayBuffer()), hl = new DataView(buf.buffer).getUint32(0, true);
  const H = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + hl))), D = buf.subarray(4 + hl); RIG = H.rig;
  const p8 = (off, n, k) => { const o = new Uint8Array(n * k); for (let c = 0; c < k; c++) { let a = 0, b = off + c * n; for (let i = 0; i < n; i++) { a = a + D[b + i] & 255; o[i * k + c] = a; } } return o; };
  const p16 = (off, n, k) => { const o = new Uint16Array(n * k); for (let c = 0; c < k; c++) { let a = 0, b = off + c * n * 2; for (let i = 0; i < n; i++) { a = a + (D[b + i] | D[b + n + i] << 8) & 65535; o[i * k + c] = a; } } return o; };
  for (const name in H.m) {
    const m = H.m[name], parts = {};
    for (const pn in m.p) {
      const q = m.p[pn], g = new THREE.BufferGeometry(), raw = p16(q.P, q.n, 3), pos = new Float32Array(q.n * 3);
      for (let i = 0; i < raw.length; i++) pos[i] = raw[i] / 65535 * q.sc[i % 3] + q.lo[i % 3];
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(p8(q.N, q.n, 3).buffer), 3, true));
      g.setAttribute('acol', new THREE.BufferAttribute(p8(q.C, q.n, 4), 4, true));
      g.setAttribute('aext', new THREE.BufferAttribute(p8(q.X, q.n, 4), 4, false));
      if (q.W !== undefined) { g.setAttribute('skinWeight', new THREE.BufferAttribute(p8(q.W, q.n, 4), 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(p8(q.J, q.n, 4), 4, false)); }
      g.setIndex(new THREE.BufferAttribute(p16(q.I, q.t, 3), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); parts[pn] = g;
    }
    M[name] = { parts, a: m.a, geo: parts.body };
  }
}
