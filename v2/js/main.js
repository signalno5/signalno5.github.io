// Boot, menu scene, frame loop and the frame-rate governor.
import { THREE, TIERS, G, W0, loadModels, clamp, damp, rand } from './boot.js';
import { makeTextures } from './noise.js';
import { Q } from './mats.js';
import { X, initGfx, initSky, initPost, resize, render, setStorm } from './gfx.js';
import { W, buildWorld, plazaLights, lodTick } from './world.js';
import { initFx, updateFx, ambient, FX } from './fx.js';
import * as V from './view.js';
import { Body } from './chars.js';
import { IN, initInput, initTouch, hit, lock, unlock } from './input.js';
import { initAudio, play, music, SND, volumes, suspend, ear } from './audio.js';
import * as Gm from './game.js';
import { UI, ACT, SAVE, save } from './ui.js';
import { HERO } from './data.js';
const cv = document.getElementById('c'), S = Gm.S, st = { state: 'load', hero: null, last: 0, ft: 16, t: 0, slow: 0, good: 0 }; void W0; void rand;
const q = new URLSearchParams(location.search); const test = q.has('test');
function guess() { // a first guess at what this device can carry
  if (q.has('t')) return +q.get('t'); if (SAVE.tier !== 'auto') return clamp(+SAVE.tier, 0, 3); const touch = matchMedia('(pointer:coarse)').matches, mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4; let g = ''; try { const c = document.createElement('canvas').getContext('webgl2'), e = c.getExtension('WEBGL_debug_renderer_info'); g = e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; c.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* fall through */ }
  const weak = /Mali-(T|G3|G5|G7[126])|PowerVR|Adreno[^0-9]*(5\d\d|6[0-3]\d)|Xclipse 5/i.test(g); let t = touch ? weak ? 0 : (cores >= 8 && mem >= 6 || /Apple (GPU|A1[5-9]|M\d)|Adreno.*(7[3-9]\d|8\d\d)/i.test(g) ? 1 : cores >= 6 && mem >= 4 ? 1 : 0) : /RTX|Radeon (RX|Pro)|Apple M|Arc/i.test(g) ? 2 : /GTX|Iris|Vega/i.test(g) ? 2 : 1; if (/swiftshader|llvmpipe|software/i.test(g)) t = 0; if (SAVE.learn !== undefined) t = Math.min(t, SAVE.learn); return t;
}
const wait = () => new Promise(r => setTimeout(r, 20));
async function boot() {
  UI.init(); if (!document.createElement('canvas').getContext('webgl2')) { UI.load(0, 'This browser cannot draw the game. Turn on hardware acceleration, or open the page in a current Chrome, Edge, Safari or Firefox.'); return; }
  const tier = TIERS[guess()]; st.tier = TIERS.indexOf(tier); initGfx(cv, tier); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (st.tier > 0) { SAVE.learn = st.tier - 1; save(); } UI.load(0, 'The graphics card let go. Reload the page to try again.'); document.getElementById('load').classList.remove('go', 'hide'); });
  await loadModels('models-#.json', p => UI.load(p * .6, 'Loading Kalibo')); try { await Promise.race([Promise.all([document.fonts.load('800 40px "Big Shoulders Display"'), document.fonts.load('500 16px Barlow')]), new Promise(r => setTimeout(r, 2500))]); } catch { /* system fonts will do */ }
  UI.load(.68, 'Mixing concrete, rust and mud'); await wait(); const T = makeTextures(X.r, st.tier > 0 && !matchMedia('(pointer:coarse)').matches ? 1024 : tier.tex, Math.min(tier.aniso, X.r.capabilities.getMaxAnisotropy())); G.uNoise.value = T.noise; UI.load(.78, 'Putting up the streets'); await wait(); buildWorld(T); X.scene.add(W.group); UI.load(.9, 'Bringing in the storm'); await wait(); initSky(); initPost(); initFx(); V.initView(); V.equip('carbine'); fit(); addEventListener('resize', fit); FX.onBrass = p => play('brass', { at: p, vol: .3 });
  const active = () => st.state === 'play'; initInput(cv, active); initTouch(document.getElementById('hud'), active); if (matchMedia('(pointer:coarse)').matches) { IN.touch = true; document.body.classList.add('touch'); } apply(); bind(); menu(); UI.load(.96, 'Almost there'); await wait(); warm(); UI.load(1); st.last = performance.now(); requestAnimationFrame(loop); setTimeout(() => document.getElementById('load').classList.add('go'), 150); window.S5 = { S, ME: Gm.ME, Gm, X, st, IN, UI, W, V, SAVE, Q, step }; window.ready = 1;
}
function warm() { const a = new Body('uwak', 'smg'); X.scene.add(a.g); a.g.position.set(0, 0, 30); a.update(.016, {}); try { X.r.compile(X.scene, X.cam); X.r.compile(X.vscene, X.vcam); } catch { /* compiled on first use instead */ } render(.016, true); a.dispose(); }
const fit = () => { if (X.r) resize(innerWidth, innerHeight, devicePixelRatio || 1); };
function apply(k) { IN.sens = SAVE.sens; IN.tsens = SAVE.tsens; IN.auto = SAVE.auto; IN.invert = SAVE.invert; SND.vol = SAVE.vol; SND.music = SAVE.music; volumes(); if (k === 'tier') { delete SAVE.learn; save(); setTimeout(() => location.reload(), 120); } }
// ---- menu scene: the chosen volunteer by the bandstand at dusk
function dress() { const h = SAVE.hero, g = SAVE.gun || HERO[h].gun; st.hero?.dispose(); st.hero = new Body(h, g, h === 'dulungan' ? 1.06 : 1); X.scene.add(st.hero.g); st.hero.g.position.set(-6.2, .15, 1.2); }
function menu() { Gm.stop(); st.state = 'menu'; unlock(); UI.show(false); UI.closeOv(); setStorm(0, true); plazaLights(true); dress(); UI.menu('main'); X.low = X.hurt = 0; X.exposure = 1.32; }
function play_(fn) { initAudio(); suspend(false); UI.closeOv(); UI.hideMenu(); st.hero?.dispose(); st.hero = null; UI.show(true); fn(); st.state = 'play'; st.last = performance.now(); if (!IN.touch) lock(cv); for (const k in IN.press) IN.press[k] = false; if (IN.touch && innerHeight > innerWidth && !st.hint) { st.hint = 1; setTimeout(() => UI.toast('Turn the phone sideways for a wider view'), 4500); } }
function bind() {
  const opt = () => ({ hero: SAVE.hero, gun: SAVE.gun, diff: SAVE.diff, storm: SAVE.storm }); Object.assign(ACT, { apply, dress, click: () => { initAudio(); play('swap', { vol: .25 }); },
    play: i => { st.again = () => ACT.play(i); play_(() => Gm.startStory(i, opt())); }, match: m => { st.again = () => ACT.match(m); play_(() => Gm.startMatch(m, opt())); }, next: () => { const i = S.ch + 1; UI.closeOv(); UI.brief(i, () => ACT.play(i)); }, again: () => st.again(), retry: () => play_(() => Gm.retry()), quit: () => menu(),
    pause: () => { if (st.state !== 'play' || S.over) return; st.state = 'pause'; unlock(); IN.release?.(); IN.fire = IN.ads = false; suspend(true); UI.pause(S.mode === 'story'); }, resume: () => { UI.closeOv(); suspend(false); st.state = 'play'; st.last = performance.now(); if (!IN.touch) lock(cv); for (const k in IN.press) IN.press[k] = false; } });
  const od = UI.dead, oe = UI.end; UI.dead = (...a) => { if (!S.on) return; st.state = 'over'; unlock(); od(...a); }; UI.end = (...a) => { if (!S.on) return; st.state = 'over'; unlock(); oe(...a); }; document.addEventListener('visibilitychange', () => { if (document.hidden) { if (st.state === 'play') ACT.pause(); else suspend(true); } else if (st.state !== 'pause') suspend(false); });
}
// ---- one frame
function step(dt, draw = true) {
  st.t += dt; S.time += dt; G.uTime.value += dt * 1; let hands = false;
  if (st.state === 'play') { if (hit('pause')) { ACT.pause(); } else { Gm.update(dt); hands = Gm.ME.alive; } }
  else if (st.state === 'over') { for (const a of S.A) { a.path = null; a.vis = false; a.tgt = null; a.tThink = 9; Gm.ME.team; } S.t += dt; }
  if (st.state === 'menu') { const a = st.t * .05, tall = X.cam.aspect < 1, r = tall ? 3.4 : 3.1, h = st.hero; const base = -.62 + Math.sin(a) * .16; X.cam.fov = tall ? 52 : 40; X.cam.updateProjectionMatrix(); const px = h.g.position.x, pz = h.g.position.z; X.cam.position.set(px + Math.cos(base) * r, 1.42 + Math.sin(a * 1.3) * .05, pz + Math.sin(base + Math.PI) * -r * -1); const lx = px, ly = tall ? .72 : 1.12, lz = pz; X.cam.lookAt(lx, ly, lz); if (!tall) X.cam.rotateY(.20); h.g.rotation.y = Math.atan2(X.cam.position.x - px, X.cam.position.z - pz) + .42; h.update(dt, { aim: .06, pitch: 0, look: Math.sin(st.t * .5) * .16 }); ear(X.cam.position, X.cam.rotation.y); }
  if (st.state !== 'pause') { Gm.lights(dt, X.cam.position); ambient(dt, X.cam.position, W.fires); updateFx(dt); if (W.parolMesh) W.parolMesh.rotation.y = .5 + Math.sin(st.t * .4) * .25; if (W.shaft) W.shaft.uniforms.uI.value = (1 - X.storm) * (Q.tier.post ? 1 : .4); music(dt, { heat: st.state === 'play' ? S.heat : 0, menu: st.state === 'menu', wind: .12 + X.storm * .9, rain: X.storm, inside: !!FX.inside }); }
  if (draw) { lodTick(X.cam); render(dt, hands); }
}
function loop(now) {
  requestAnimationFrame(loop); if (test) return; const raw = now - st.last; if (raw < 7.5) return; st.last = now; const dt = Math.min(.05, raw / 1000); if (st.state === 'pause') { if (raw < 200 && (st.pf = (st.pf || 0) + 1) % 6) return; } step(dt); govern(raw);
}
function govern(ms) { // sharpness first: give up resolution only when play would stutter, and always win it back
  const s = ms / 1000; if (st.state !== st.gs) { st.gs = st.state; st.skip = 3; } if (st.state === 'pause' || ms > 140) { st.skip = Math.max(st.skip || 0, .5); return; } if (st.skip > 0) { st.skip -= s; return; } st.ft = damp(st.ft, ms, 1.5, s); st.gt = (st.gt || 0) + s; if (st.gt < 1.8) return; const lim = IN.touch ? 34 : 27, min = Q.tier.min, set = v => { X.scale = +v.toFixed(2); st.gt = st.up = 0; fit(); };
  if (st.ft > lim && X.scale > min) { st.cap = X.scale - .05; st.capT = st.t + 15; set(Math.max(min, X.scale - .1)); } else if (st.ft > lim * 1.35 && X.scale <= min && st.tier > 0 && st.state === 'play') { st.slow += s; if (st.slow > 7 && SAVE.tier === 'auto' && SAVE.learn !== st.tier - 1) { SAVE.learn = st.tier - 1; save(); UI.toast('Graphics will be lighter the next time you open the game'); } } else if (st.ft < lim * .72 && !X.full && X.scale < 2 && (X.scale + .1 <= (st.cap || 9) || st.t > st.capT)) { st.up = (st.up || 0) + s; if (st.up > 2) set(X.scale + .1); } else st.up = 0;
}
boot().catch(e => { console.error(e); UI.load(0, 'Something failed to load. Check the connection and reload the page.'); });
