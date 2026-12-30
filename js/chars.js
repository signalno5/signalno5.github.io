// People: a 17-bone skeleton posed by code. Feet follow a gait curve, arms are solved onto the gun.
import { THREE, M, RIG, clamp, lerp, damp, sstep } from './core.js';
import { propMat } from './mats.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), QQ = () => new THREE.Quaternion();
let J, D0, L, IDX, B0; const X1 = V(1, 0, 0), Y1 = V(0, 1, 0), Z1 = V(0, 0, 1);
const basis = (d, p, o) => { const x = d.clone().normalize(), z = x.clone().cross(p).normalize(), y = z.clone().cross(x); return o.makeBasis(x, y, z); };
function init() {
  IDX = {}; J = RIG.j.map(a => V(...a)); RIG.names.forEach((n, i) => { IDX[n] = i; }); D0 = RIG.j.map((a, i) => V(...RIG.e[i]).sub(V(...a)));
  L = { ua: J[IDX.uaL].distanceTo(J[IDX.faL]), fa: J[IDX.faL].distanceTo(J[IDX.haL]), th: J[IDX.thL].distanceTo(J[IDX.shL]), sh: J[IDX.shL].distanceTo(J[IDX.ftL]) };
  const pole = i => /^(ua|fa)/.test(RIG.names[i]) ? V(0, -.2, -1) : /^(th|sh)/.test(RIG.names[i]) ? V(0, 0, 1) : /^ft/.test(RIG.names[i]) ? V(0, 1, 0) : V(0, 0, 1);
  B0 = RIG.names.map((n, i) => new THREE.Matrix4().copy(basis(D0[i], pole(i), new THREE.Matrix4())).transpose());
}
const mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), q1 = QQ(), q2 = QQ(), eul = new THREE.Euler();
const merged = {};
export function gunGeo(name) { // one geometry per gun for hands seen from outside
  if (merged[name]) return merged[name]; const ps = Object.entries(M[name].parts).filter(([k]) => !(name === 'shotgun' && k === 'mag')).map(e => e[1]), g = new THREE.BufferGeometry(); let nv = 0, ni = 0; ps.forEach(p => { nv += p.attributes.position.count; ni += p.index.count; });
  const P = new Float32Array(nv * 3), N = new Int8Array(nv * 3), C = new Uint8Array(nv * 4), E = new Uint8Array(nv * 4), I = new Uint16Array(ni); let a = 0, b = 0; for (const p of ps) { P.set(p.attributes.position.array, a * 3); N.set(p.attributes.normal.array, a * 3); C.set(p.attributes.acol.array, a * 4); E.set(p.attributes.aext.array, a * 4); for (let i = 0; i < p.index.count; i++) I[b + i] = p.index.array[i] + a; a += p.attributes.position.count; b += p.index.count; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('acol', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aext', new THREE.BufferAttribute(E, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return merged[name] = g;
}
export class Body {
  constructor(kind, gun, scale = 1) {
    if (!J) init(); this.kind = kind; this.g = new THREE.Group(); this.g.scale.setScalar(scale); this.scale = scale; const mat = propMat({ detail: 5 });
    this.bones = J.map((p, i) => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; this.g.add(b); return b; }); const inv = J.map(p => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)); const sk = this.sk = new THREE.Skeleton(this.bones, inv);
    this.hi = new THREE.SkinnedMesh(M[kind].geo, mat); this.lo = new THREE.SkinnedMesh(M[kind + '_lo'].geo, mat); for (const m of [this.hi, this.lo]) { m.bind(sk, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.g.add(m); } this.lo.visible = false;
    this.gun = new THREE.Mesh(gunGeo(gun), mat); this.gun.castShadow = true; this.gun.frustumCulled = false; this.g.add(this.gun); this.gunName = gun; this.P = J.map(p => p.clone()); this.Q = J.map(() => QQ());
    this.ph = Math.random() * 6; this.c = 0; this.run = 0; this.aim = 1; this.pitch = 0; this.fall = 0; this.fd = 1; this.kick = 0; this.flin = 0; this.mv = V(); this.rl = 0; this.muzzle = V(); this.head = V(); this.twist = 0; this.breath = Math.random() * 6;
  }
  setGun(n) { if (n !== this.gunName) { this.gunName = n; this.gun.geometry = gunGeo(n); } }
  bone(i, p, d, pole) { this.P[i].copy(p); if (d) { mA.copy(basis(d, pole, mB)).multiply(B0[i]); this.Q[i].setFromRotationMatrix(mA); } }
  limb(a, b, S, T, la, lb, pole, out) { // two-bone reach from S to T
    t1.subVectors(T, S); let d = t1.length(); const mx = la + lb - .004; if (d > mx) { t1.multiplyScalar(mx / d); d = mx; } const dir = t1.clone().normalize(), ca = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), h = la * Math.sqrt(1 - ca * ca); const pp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(); const E = S.clone().addScaledVector(dir, la * ca).addScaledVector(pp, h), W = S.clone().add(t1);
    this.bone(a, S, t2.subVectors(E, S), pp); this.bone(b, E, t3.subVectors(W, E), pp); return out.copy(W);
  }
  // s: {vx,vz} speed in the body's own axes, crouch, aim 0..1, pitch, reload 0..1
  update(dt, s) {
    this.c = damp(this.c, s.crouch || 0, 9, dt); this.aim = damp(this.aim, s.aim ?? 1, 8, dt); this.pitch = damp(this.pitch, s.pitch || 0, 14, dt); this.kick = damp(this.kick, 0, 14, dt); this.flin = damp(this.flin, 0, 8, dt); this.breath += dt * 1.7; this.mv.x = damp(this.mv.x, s.vx || 0, 9, dt); this.mv.z = damp(this.mv.z, s.vz || 0, 9, dt); this.rl = s.reload || 0;
    const v = Math.hypot(this.mv.x, this.mv.z), mvn = v > .05 ? V(this.mv.x / v, 0, this.mv.z / v) : V(0, 0, 1), A = clamp(.16 + v * .098, 0, .60) * sstep(0, .5, v), run = sstep(3.2, 5, v), c = this.c; if (v > .05) this.ph += dt * v * Math.PI / (2 * Math.max(A, .16)) * .92; const ph = this.ph; const fl = this.fall;
    const P = this.P, Q = this.Q, bob = Math.abs(Math.sin(ph)) * .035 * sstep(.2, 3, v), breath = Math.sin(this.breath) * .004;
    // hips and spine
    const hy = .955 - c * .36 - bob - (fl ? sstep(0, .5, fl) * .32 : 0); const hp = P[0].set(-mvn.x * 0 + Math.sin(ph) * .018 * sstep(.2, 3, v), hy, -c * .06 - this.aim * .015); const lean = .05 + c * .30 + run * .17 * mvn.z + this.aim * .05; const tw = this.aim * -.42 + Math.sin(ph) * .10 * run;
    Q[0].setFromEuler(eul.set(lean * .35, tw * .35 + clamp(this.mv.x * .10, -.35, .35), Math.sin(ph) * .03 * run)); const pt = -this.pitch; const qS = Q[1].setFromEuler(eul.set(lean * .8 + pt * .25, tw * .7, -this.flin * .12)), qC = Q[2].setFromEuler(eul.set(lean + pt * .55 - this.flin * .22 - this.kick * .035, tw, this.flin * .10));
    P[1].copy(J[1]).sub(J[0]).applyQuaternion(Q[0]).add(hp); P[2].copy(J[2]).sub(J[1]).applyQuaternion(qS).add(P[1]); P[2].y += breath; P[3].copy(J[3]).sub(J[2]).applyQuaternion(qC).add(P[2]); Q[3].setFromEuler(eul.set(lean * .4 + pt * .7 + .06, tw * .4, 0)); P[4].copy(J[4]).sub(J[3]).applyQuaternion(Q[3]).add(P[3]); Q[4].setFromEuler(eul.set(pt * .9 + this.aim * .10 + this.flin * .25, this.aim * -.05 + (s.look || 0), this.aim * .10));
    // legs
    for (const [sd, th, sh, ft, off] of [[1, 11, 12, 13, 0], [-1, 14, 15, 16, Math.PI]]) {
      const hip = t4.copy(J[th]).sub(J[0]).applyQuaternion(Q[0]).add(hp).clone(), f = ph + off, sw = Math.max(0, -Math.sin(f)), st = Math.cos(f) * A; const fx = sd * (.105 + this.aim * .035 + c * .05) + mvn.x * st, fz = (sd > 0 ? 1 : -1) * (.10 * this.aim * (1 - sstep(.3, 1.6, v)) + c * .16) * 1 - .015 + mvn.z * st, fy = .09 + sw * (.10 + .16 * run) * sstep(.1, 1.2, v); const T = V(fx, fy, fz); if (fl) { T.x += sd * .06 * fl; }
      const an = this.limb(th, sh, hip, T, L.th, L.sh, V(sd * .16 + mvn.x * .1, .1, 1), t5); const pitch = sw * .75 - clamp(Math.cos(f) * .25, 0, 1) * sstep(.5, 2, v) * (sw > 0 ? 0 : 1); this.P[ft].copy(an); this.Q[ft].setFromEuler(eul.set(pitch * .9 + (c > .6 && sd < 0 ? .5 * c : 0), sd * .10 + clamp(this.mv.x * .05, -.2, .2), 0));
    }
    // gun in front of the shoulder, or lowered across the body
    const a = this.aim, hold = this.gunName === 'pistol', gp = V(lerp(-.02, hold ? -.03 : -.085, a), lerp(-.30, hold ? -.055 : -.105, a), lerp(.24, hold ? .47 : .275, a) - this.kick * .035), ga = QQ().setFromEuler(eul.set(lerp(.75, pt, a) - this.kick * .05, lerp(.75, 0, a), lerp(-.25, 0, a), 'YXZ')); eul.order = 'XYZ';
    const base = P[3].clone(); const G = gp.applyQuaternion(q1.setFromEuler(eul.set(pt * .8 * a, 0, 0))).add(base); if (this.rl > 0) { G.y -= Math.sin(this.rl * Math.PI) * .07; ga.multiply(q2.setFromEuler(eul.set(-.35 * Math.sin(this.rl * Math.PI), .0, .35 * Math.sin(this.rl * Math.PI)))); }
    this.gun.position.copy(G); this.gun.quaternion.copy(ga).multiply(q2.setFromAxisAngle(Y1, Math.PI)); const an = M[this.gunName].a, tip = o => V(o[0], o[1], o[2]).applyQuaternion(this.gun.quaternion).add(G);
    const fwd = Z1.clone().applyQuaternion(ga), upv = Y1.clone().applyQuaternion(ga), rt = X1.clone().applyQuaternion(ga); const hR = tip(an.gripR), hL = tip(an.gripL); if (this.rl > 0) { const k = Math.sin(clamp(this.rl * 1.5, 0, 1) * Math.PI); hL.lerp(P[0].clone().add(V(.14, .12, .16)), k); }
    const dR = fwd.clone().multiplyScalar(.75).addScaledVector(upv, .45).addScaledVector(rt, .15).normalize(), dL = fwd.clone().multiplyScalar(.6).addScaledVector(upv, .5).addScaledVector(rt, -.62).normalize();
    const sR = J[8].clone().sub(J[2]).applyQuaternion(qC).add(P[2]), sL = J[5].clone().sub(J[2]).applyQuaternion(qC).add(P[2]); const wR = this.limb(8, 9, sR, hR.clone().addScaledVector(dR, -.075).addScaledVector(rt, -.012), L.ua, L.fa, V(-.75, -.9, -.25), V()), wL = this.limb(5, 6, sL, hL.clone().addScaledVector(dL, -.085).addScaledVector(upv, -.02), L.ua, L.fa, V(.55, -1, .05), V());
    this.bone(10, wR, dR, rt.clone().multiplyScalar(1).addScaledVector(upv, .2)); this.bone(7, wL, dL, rt.clone().multiplyScalar(-.4).addScaledVector(upv, -1));
    if (fl) { // go down: knees fold, then the whole body tips over
      const k = sstep(.12, 1, fl), an_ = k * 1.5 * this.fd, qF = q1.setFromAxisAngle(X1, an_), pv = V(0, .1, this.fd * .1); for (let i = 0; i < 17; i++) { P[i].sub(pv).applyQuaternion(qF).add(pv); P[i].y = Math.max(P[i].y + (.03 * k), .10); Q[i].premultiply(qF); } const gk = sstep(.1, .55, fl); this.gun.position.sub(pv).applyQuaternion(qF).add(pv); this.gun.position.x -= gk * .35; this.gun.position.y = lerp(this.gun.position.y, .05, gk); this.gun.quaternion.premultiply(qF); if (gk > .9) this.gun.quaternion.setFromEuler(eul.set(0, 2.2 + this.ph, 1.45)); }
    for (let i = 0; i < 17; i++) this.bones[i].matrix.compose(P[i], Q[i], t1.set(1, 1, 1)); this.muz = tip(an.muzzle);
  }
  muzzleWorld(o) { return o.copy(this.muz).multiplyScalar(this.scale).applyQuaternion(this.g.quaternion).add(this.g.position); }
  lod(d, lim) { const lo = d > lim; this.hi.visible = !lo; this.lo.visible = lo; }
  dispose() { this.g.removeFromParent(); this.sk.dispose(); }
}
