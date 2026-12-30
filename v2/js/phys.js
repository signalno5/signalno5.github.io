// Collision world: axis-aligned boxes in a grid, ramps, and the park's rolling ground. Also path finding.
import { clamp, BOUNDS, MALL } from './core.js';
export const cols = [], ramps = []; const CS = 4; let cw, ch, grid, stamp, sid = 0;
export let terrain = () => 0; export const setTerrain = f => { terrain = f; };
export function addCol(x0, y0, z0, x1, y1, z1, k = 'stone', o = {}) { const c = { x0: Math.min(x0, x1), y0, z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1, z1: Math.max(z0, z1), k, see: o.see || false, bake: !!o.bake, live: true, nav: o.nav !== false }; cols.push(c); return c; }
export function buildGrid() {
  cw = Math.ceil((BOUNDS.x1 - BOUNDS.x0) / CS); ch = Math.ceil((BOUNDS.z1 - BOUNDS.z0) / CS); grid = Array.from({ length: cw * ch }, () => []); stamp = new Uint32Array(cols.length + 64);
  cols.forEach((c, i) => { c.i = i; for (let z = Math.max(0, Math.floor((c.z0 - .5 - BOUNDS.z0) / CS)); z <= Math.min(ch - 1, Math.floor((c.z1 + .5 - BOUNDS.z0) / CS)); z++) for (let x = Math.max(0, Math.floor((c.x0 - .5 - BOUNDS.x0) / CS)); x <= Math.min(cw - 1, Math.floor((c.x1 + .5 - BOUNDS.x0) / CS)); x++) grid[z * cw + x].push(i); });
}
const cellAt = (x, z) => { const cx = Math.floor((x - BOUNDS.x0) / CS), cz = Math.floor((z - BOUNDS.z0) / CS); return cx < 0 || cz < 0 || cx >= cw || cz >= ch ? null : grid[cz * cw + cx]; };
export function rampH(r, x, z) { const t = clamp((z - r.z0) / (r.z1 - r.z0), 0, 1); return r.ya + (r.yb - r.ya) * t; }
export function ground(x, z, y, rad = .25) { // highest thing to stand on at or just above the feet
  let g = terrain(x, z); if (g > y + .55) g = -9; const c = cellAt(x, z);
  if (c) for (const i of c) { const b = cols[i]; if (b.live && b.y1 <= y + .5 && b.y1 > g && x > b.x0 - rad && x < b.x1 + rad && z > b.z0 - rad && z < b.z1 + rad) g = b.y1; }
  for (const r of ramps) if (x > r.x0 && x < r.x1 && z > r.z0 - .3 && z < r.z1 + .3) { const h = rampH(r, x, z); if (h <= y + .6 && h > g) g = h; }
  return g;
}
export function push(p, rad, h, step = .5) { // slide a standing cylinder out of walls
  for (let it = 0; it < 3; it++) {
    const c = cellAt(p.x, p.z); if (!c) break; let hit = false;
    for (const i of c) {
      const b = cols[i]; if (!b.live || b.y1 <= p.y + step || b.y0 >= p.y + h) continue;
      const nx = clamp(p.x, b.x0, b.x1), nz = clamp(p.z, b.z0, b.z1), dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz;
      if (d2 >= rad * rad) continue; hit = true;
      if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (rad - d) / d; p.x += dx * k; p.z += dz * k; }
      else { const a = p.x - b.x0, e = b.x1 - p.x, f = p.z - b.z0, g = b.z1 - p.z, m = Math.min(a, e, f, g); if (m === a) p.x = b.x0 - rad; else if (m === e) p.x = b.x1 + rad; else if (m === f) p.z = b.z0 - rad; else p.z = b.z1 + rad; }
    }
    if (!hit) break;
  }
}
export function ceil(x, z, y, h) { const c = cellAt(x, z); if (!c) return false; for (const i of c) { const b = cols[i]; if (b.live && b.y0 >= y + h * .5 && b.y0 < y + h && x > b.x0 - .2 && x < b.x1 + .2 && z > b.z0 - .2 && z < b.z1 + .2) return true; } return false; }
const R = { t: 0, nx: 0, ny: 0, nz: 0, k: '', c: null };
export function ray(ox, oy, oz, dx, dy, dz, max, sight = false) { // returns shared result or null
  let best = max, n = 0, bk = null; sid++; const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
  let cx = Math.floor((ox - BOUNDS.x0) / CS), cz = Math.floor((oz - BOUNDS.z0) / CS); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  let tx = ((cx + (sx > 0 ? 1 : 0)) * CS + BOUNDS.x0 - ox) * ix, tz = ((cz + (sz > 0 ? 1 : 0)) * CS + BOUNDS.z0 - oz) * iz; const ddx = CS * Math.abs(ix), ddz = CS * Math.abs(iz);
  for (let g = 0; g < 90; g++) {
    if (cx < 0 || cz < 0 || cx >= cw || cz >= ch) break;
    for (const i of grid[cz * cw + cx]) {
      if (stamp[i] === sid) continue; stamp[i] = sid; const b = cols[i]; if (!b.live || (b.see && sight)) continue;
      const a0 = (b.x0 - ox) * ix, a1 = (b.x1 - ox) * ix, b0 = (b.y0 - oy) * iy, b1 = (b.y1 - oy) * iy, c0 = (b.z0 - oz) * iz, c1 = (b.z1 - oz) * iz;
      const x0 = Math.min(a0, a1), y0 = Math.min(b0, b1), z0 = Math.min(c0, c1), t0 = Math.max(x0, y0, z0), t1 = Math.min(Math.max(a0, a1), Math.max(b0, b1), Math.max(c0, c1));
      if (t1 < Math.max(t0, 0) || t0 >= best || t0 < 0) continue; best = t0; bk = b; n = t0 === x0 ? 0 : t0 === y0 ? 1 : 2;
    }
    const t = Math.min(tx, tz); if (t > best) break; if (tx < tz) { cx += sx; tx += ddx; } else { cz += sz; tz += ddz; }
  }
  let ny = 0, k = bk?.k;
  if (dy < 0) { // the ground: walk down onto the height field
    const lim = Math.min(best, (oy + .2) / -dy + .01); let t = 0;
    if (oy < 3.2 || dy < -.0) { let pt = 0; const st = Math.max(.5, lim / 60); const flat = (oy - .15) / -dy; t = Math.max(0, (oy - 1.6) / -dy); for (; t <= lim + st; t += st) { const x = ox + dx * t, z = oz + dz * t, h = terrain(x, z); if (oy + dy * t <= h) { let a = pt, b = t; for (let q = 0; q < 7; q++) { const m = (a + b) / 2; if (oy + dy * m <= terrain(ox + dx * m, oz + dz * m)) b = m; else a = m; } if (b < best) { best = b; bk = null; ny = 1; k = 'ground'; } break; } pt = t; } }
  }
  for (const r of ramps) { const s = (r.yb - r.ya) / (r.z1 - r.z0), den = dy - s * dz; if (Math.abs(den) < 1e-6) continue; const t = (r.ya + s * (oz - r.z0) - oy) / den; if (t > .05 && t < best) { const x = ox + dx * t, z = oz + dz * t; if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) { best = t; bk = null; ny = 1; k = 'metal'; } } }
  if (best >= max) return null;
  R.t = best; R.c = bk; R.k = k || 'stone'; R.nx = R.ny = R.nz = 0; if (bk) { if (n === 0) R.nx = -Math.sign(dx); else if (n === 1) R.ny = -Math.sign(dy); else R.nz = -Math.sign(dz); } else R.ny = ny; return R;
}
export function sees(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz); return d < .01 || !ray(ax, ay, az, dx / d, dy / d, dz / d, d - .05, true); }

// ---- navigation: a 1 m grid with a second layer for the mall's upper floor ----
const N = { w: 0, h: 0, n: 0 }; let H, OK, LK, cost;
export const NAV = { N, get ok() { return OK; }, get hh() { return H; } };
export const node = (x, z, y = 0) => { const cx = Math.floor(x - BOUNDS.x0), cz = Math.floor(z - BOUNDS.z0); if (cx < 0 || cz < 0 || cx >= N.w || cz >= N.h) return -1; const a = cz * N.w + cx; return y > 2.6 && OK[a + N.n] ? a + N.n : a; };
export const npos = (i, o) => { const a = i % N.n; o.x = a % N.w + .5 + BOUNDS.x0; o.z = Math.floor(a / N.w) + .5 + BOUNDS.z0; o.y = H[i]; return o; };
export function buildNav(blocked) {
  N.w = Math.ceil(BOUNDS.x1 - BOUNDS.x0); N.h = Math.ceil(BOUNDS.z1 - BOUNDS.z0); N.n = N.w * N.h; H = new Float32Array(N.n * 2); OK = new Uint8Array(N.n * 2); cost = new Uint8Array(N.n * 2);
  const free = (x, z, y) => { const c = cellAt(x, z); if (!c) return false; for (const i of c) { const b = cols[i]; if (b.nav && b.y1 > y + .5 && b.y0 < y + 1.7 && x > b.x0 - .38 && x < b.x1 + .38 && z > b.z0 - .38 && z < b.z1 + .38) return false; } return true; };
  for (let i = 0; i < N.n; i++) {
    const x = i % N.w + .5 + BOUNDS.x0, z = Math.floor(i / N.w) + .5 + BOUNDS.z0; if (blocked(x, z)) continue;
    const g = ground(x, z, .9, .1); if (g > -5 && free(x, z, g)) { H[i] = g; OK[i] = 1; }
    if (x > MALL.x0 && x < MALL.x1 && z > MALL.z0 && z < MALL.z1) { const u = ground(x, z, MALL.y1 + .2, .1); if (u > 2.6 && free(x, z, u)) { H[i + N.n] = u; OK[i + N.n] = 1; } for (const r of ramps) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) { const h = rampH(r, x, z); if (h < 2.6) { H[i] = h; OK[i] = 1; } else { H[i + N.n] = h; OK[i + N.n] = 1; if (h < 3.4) OK[i] = 0; } } }
  }
  for (let i = 0; i < N.n * 2; i++) if (OK[i]) { const a = i % N.n, x = a % N.w, z = Math.floor(a / N.w); let c = 0; for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) { const X = x + w, Z = z + q; if (X < 0 || Z < 0 || X >= N.w || Z >= N.h || !OK[i - a + Z * N.w + X]) c++; } cost[i] = c; }
  G_ = new Float32Array(N.n * 2); P_ = new Int32Array(N.n * 2); V_ = new Uint32Array(N.n * 2);
  // keep only what can be reached from the street
  const seen = new Uint8Array(N.n * 2), st = [node(-20, 30)]; seen[st[0]] = 1; while (st.length) { const c = st.pop(); eachN(c, k => { if (!seen[k]) { seen[k] = 1; st.push(k); } }); } for (let i = 0; i < seen.length; i++) if (!seen[i]) OK[i] = 0;
}
let G_, P_, V_, vid = 0; const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
function eachN(c, f) { const a = c % N.n, L = c - a, x = a % N.w, z = Math.floor(a / N.w), h = H[c]; for (let d = 0; d < 8; d++) { const X = x + DX[d], Z = z + DZ[d]; if (X < 0 || Z < 0 || X >= N.w || Z >= N.h) continue; const b = Z * N.w + X; for (let l = 0; l < 2; l++) { const k = b + l * N.n; if (!OK[k] || Math.abs(H[k] - h) > .75) continue; if (d > 3 && !(OK[L + z * N.w + X] && OK[L + Z * N.w + x])) continue; f(k, d > 3 ? 1.414 : 1); } } }
export function nearest(x, z, y = 0, R_ = 5) { let i = node(x, z, y); if (i >= 0 && OK[i] && Math.abs(H[i] - y) < 1.6) return i; let b = -1, bd = 1e9; for (let q = -R_; q <= R_; q++) for (let w = -R_; w <= R_; w++) { const k = node(x + w, z + q, y); if (k >= 0 && OK[k]) { const d = w * w + q * q + Math.abs(H[k] - y) * 9; if (d < bd) { bd = d; b = k; } } } return b; }
const hp = []; const hpush = (i, f) => { hp.push([f, i]); let c = hp.length - 1; while (c) { const p = c - 1 >> 1; if (hp[p][0] <= hp[c][0]) break; [hp[p], hp[c]] = [hp[c], hp[p]]; c = p; } }, hpop = () => { const r = hp[0], l = hp.pop(); if (hp.length) { hp[0] = l; let c = 0; for (;;) { let a = 2 * c + 1; if (a >= hp.length) break; if (a + 1 < hp.length && hp[a + 1][0] < hp[a][0]) a++; if (hp[c][0] <= hp[a][0]) break; [hp[a], hp[c]] = [hp[c], hp[a]]; c = a; } } return r; };
export function path(from, to, limit = 5200) {
  const s = nearest(from.x, from.z, from.y), e = nearest(to.x, to.z, to.y); if (s < 0 || e < 0) return null; if (s === e) return [{ x: to.x, y: to.y, z: to.z }];
  vid++; hp.length = 0; const ea = e % N.n, ex = ea % N.w, ez = Math.floor(ea / N.w), eh = H[e]; const hu = i => { const a = i % N.n; return Math.hypot(a % N.w - ex, Math.floor(a / N.w) - ez) + Math.abs(H[i] - eh) * 1.5; };
  G_[s] = 0; P_[s] = -1; V_[s] = vid; hpush(s, hu(s)); let n = 0, best = s, bh = hu(s); const done = new Set();
  while (hp.length && n++ < limit) { const [, c] = hpop(); if (c === e) { best = e; break; } if (done.has(c)) continue; done.add(c); const h0 = hu(c); if (h0 < bh) { bh = h0; best = c; } eachN(c, (k, w) => { const g = G_[c] + w * (1 + cost[k] * .16); if (V_[k] !== vid || g < G_[k] - 1e-4) { V_[k] = vid; G_[k] = g; P_[k] = c; hpush(k, g + hu(k)); } }); }
  const out = []; for (let c = best; c >= 0; c = P_[c]) out.push(npos(c, {})); out.reverse();
  // string pulling
  const res = [out[0]]; let i = 0; while (i < out.length - 1) { let j = Math.min(out.length - 1, i + 14); while (j > i + 1 && !clear(out[i], out[j])) j--; res.push(out[j]); i = j; } return res;
}
function clear(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .5); let py = a.y; for (let i = 1; i <= n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, k = node(x, z, a.y + (b.y - a.y) * t); if (k < 0 || !OK[k] || cost[k] > 3 || Math.abs(H[k] - py) > .75) return false; py = H[k]; } return true; }
export function randomNear(x, z, y, r0, r1) { for (let i = 0; i < 24; i++) { const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), k = node(x + Math.cos(a) * r, z + Math.sin(a) * r, y); if (k >= 0 && OK[k] && Math.abs(H[k] - y) < 3) return npos(k, {}); } return null; }
