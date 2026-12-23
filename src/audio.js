// All sound is synthesised: engines (voices.js), wind, tyres, blasts and a phonk loop. No audio files.
import { VOICES, renderEngine, spin } from './voices.js';
let tint, mood = {}, ac, out, comp, master, world, enW, enM, fxW, fxM, muM, trW, uiM, echo, skid, gravel, wind, jet, music, on = true, step = 0, next = 0, noise, timer;
const cl = (v, a, b) => Math.min(b, Math.max(a, v));
const G = (v, to = master) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
const O = (type, f, to) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };
const F = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
const N = to => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(); return s; };

const vol = { all: 1, engine: 1, effects: 1, music: 1, voice: 1, trans: 1, ui: 1 }, held = new Set();
/** Freeze all sound for a reason (paused, tab hidden); it goes on where it was once every reason is gone. */
export function hold(why, v) { held[v ? 'add' : 'delete'](why); if (v) globalThis.speechSynthesis?.cancel(); if (ac) held.size ? ac.suspend() : ac.resume(); }
/** Volumes 0..1 and mute, faded so nothing clicks. */
export function levels(v, mute, small = false) { Object.assign(vol, v); on = !mute; tight = small; squeeze(); if (!on) globalThis.speechSynthesis?.cancel(); if (!ac) return; for (const [g, x] of [[master, on ? .75 * vol.all : 0], [enW, vol.engine], [enM, vol.engine], [fxW, vol.effects], [fxM, vol.effects], [muM, vol.music], [trW, vol.trans], [uiM, vol.ui]]) g.gain.setTargetAtTime(x, ac.currentTime, .05); }
/** Reduced range: loud things come down to meet the quiet ones. */
let tight = false; const squeeze = () => { if (!comp) return; const t = ac.currentTime; comp.threshold.setTargetAtTime(tight ? -34 : -12, t, .1); comp.ratio.setTargetAtTime(tight ? 14 : 6, t, .1); };
/** Browsers only allow sound after a click or key press, so call this from one. */
export function unlock() {
  if (ac) { if (ac.state !== 'running' && !held.size) ac.resume(); /* Safari also has 'interrupted', after a call */ return; }
  ac = new AudioContext(); comp = ac.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 6; comp.attack.value = .003; comp.release.value = .16; 
  const soft = ac.createWaveShaper(), half = ac.createGain(); half.gain.value = .5; soft.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2) * .95); comp.connect(half); half.connect(soft); soft.connect(ac.destination); out = soft; // blasts round off instead of clipping
  master = G(on ? .75 * vol.all : 0, comp);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // Everything out on the road goes through `world`, so tunnels and city walls can echo it.
  world = G(1); const conv = ac.createConvolver(), ir = ac.createBuffer(2, ac.sampleRate * .9, ac.sampleRate); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3; } conv.buffer = ir; echo = G(0, conv); world.connect(echo); conv.connect(master);
  enW = G(vol.engine, world); enM = G(vol.engine); fxW = G(vol.effects, world); fxM = G(vol.effects); muM = G(vol.music); trW = G(vol.trans, world); uiM = G(vol.ui); squeeze();
  const loop = (...f) => { const g = G(0, fxW), fs = f.map(([t, hz, q]) => { const b = F(t, hz, q, g); N(b); return b; }); return { g, fs }; };
  skid = loop(['bandpass', 1150, 14], ['bandpass', 1720, 11], ['bandpass', 2600, 3]); gravel = loop(['lowpass', 260, 1], ['bandpass', 1400, .7]); wind = loop(['bandpass', 500, .7]); jet = loop(['lowpass', 420, 1.5], ['bandpass', 1500, .8]); jet.o = O('sawtooth', 55, F('lowpass', 160, 1, jet.g));
  tint = F('lowpass', 20000, .7, muM); music = G(.3, tint); timer = setInterval(sched, 60);
}

/* ---------- engines ---------- */
const bufs = new Map(), live = new Map();
/** Two loops per engine, cruising and screaming; the game fades between them so the exhaust note stays natural across the revs. */
function loops(i) {
  if (!bufs.has(i)) { const V = VOICES[i], lo = Math.max(V.idle * 1.4, V.red * .3), hi = V.red * .8; bufs.set(i, [lo, hi].map(rpm => { const x = renderEngine(V, rpm, ac.sampleRate, i + 1), b = ac.createBuffer(1, x.length, ac.sampleRate); b.copyToChannel(x, 0); return { b, rpm }; })); }
  return bufs.get(i);
}
function voice(i, near) {
  const V = VOICES[i], pan = ac.createStereoPanner(), g = G(0, pan), lp = F('lowpass', 900, .8, g), L = loops(i); pan.connect(near ? enW : enM);
  const src = L.map(({ b, rpm }) => { const k = G(0, lp), s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.connect(k); s.start(0, Math.random() * b.duration); return { s, k, rpm }; });
  const o = { V, i, g, lp, pan, src, s: {}, v: 0, cut: 0, boost: 0 };
  // Turbo or blower whistle and a chest-level hum, only for the car you sit in
  if (near) { o.tg = G(0, pan); o.t = O('sine', 900, o.tg); o.sg = G(0, pan); o.sub = O('sine', 50, o.sg); } return o;
}
function setRev(o, rev, load, dopp = 1) {
  const t = ac.currentTime, rpm = rev * o.V.red, [a, b] = o.src, m = cl((rpm - a.rpm) / (b.rpm - a.rpm), 0, 1); for (const s of o.src) s.s.playbackRate.setTargetAtTime(cl(rpm / s.rpm, .1, 4) * dopp, t, .025);
  a.k.gain.setTargetAtTime(Math.cos(m * 1.57), t, .04); b.k.gain.setTargetAtTime(Math.sin(m * 1.57), t, .04); o.lp.frequency.setTargetAtTime((700 + rev * rev * 5200) * (load ? 1.35 : .5) + 300, t, .05);
}
const kill = o => { for (const s of [...o.src.map(x => x.s), o.t, o.sub]) s?.stop(); o.pan.disconnect(); };
export function quiet() { for (const o of live.values()) kill(o); live.clear(); if (ac) for (const x of [skid, gravel, wind, jet]) x.g.gain.setTargetAtTime(0, ac.currentTime, .05); }
/** One frame of racing. w = { cars, me, cam, dir, gas, free, vol, tunnel, city, bang(car, strength) } */
/** What rolling sounds like on each surface: the low rumble, the grain on top, how loud. */
const ROLL = { road: [260, 1400, .1], gravel: [260, 1400, .8], sand: [190, 800, .62], snow: [150, 560, .7], ice: [420, 3200, .2], water: [520, 3600, .8], metal: [620, 2500, .26] };
export function engines(dt, w) {
  if (!ac) return; const t = ac.currentTime, T = (p, v, k = .06) => p.setTargetAtTime(v, t, k), me = w.me; for (const [id, o] of live) { const c = w.cars.find(c => c.id === id); if (!c || o.own !== (c === me)) { kill(o); live.delete(id); } } /* out of the match, or watched instead of driven: that needs another voice */ for (const c of w.cars) {
    const mine = c === me; let o = live.get(c.id); if (!o) { o = voice(c.cfg.body in VOICES ? c.cfg.body : 0, mine); o.own = mine; live.set(c.id, o); }
    const v = Math.hypot(c.vx, c.vy, c.vz), gas = mine ? !!w.gas : w.free || v > o.v - dt * 1.5; o.v = v; const own = c.local && !w.free && c.eng.rev !== undefined; if (own) o.s = c.eng; /* hear the gearbox that really drives the wheels */ const ev = own ? c.shift : spin(o.s, o.V, v, c.top * 1.02, gas, dt, w.free && (mine || Math.sin(t * 1.7 + o.i) > .3) ? 1 : 0);
    if (own) c.shift = null; const dx = c.vis.x - w.cam.x, dz = c.vis.z - w.cam.z, d = Math.max(1, Math.hypot(dx, dz)), vol = c.out > 0 ? 0 : mine ? 1 : cl(9 / (d + 5), 0, .8) * cl((170 - d) / 60, 0, 1), closing = mine ? 0 : ((c.vx - me.vx) * dx + (c.vz - me.vz) * dz) / d;
    if (mine || vol > .02) setRev(o, o.s.rev * (c.boosting ? 1.05 : 1) + (c.slip > 3 ? .05 : 0), gas, cl(1 - closing / 200, .75, 1.35)); o.cut = Math.max(0, o.cut - dt); T(o.g.gain, vol * w.vol * (o.cut ? .25 : 1) * (gas ? .62 : .34) * (.6 + o.s.rev * .5) * (c.boosting ? 1.15 : 1), .03); if (!mine) T(o.pan.pan, cl((dx * w.dir.z - dz * w.dir.x) / d * -1, -.85, .85));
    // Shifts cut the power for a moment and bang; lifting off dumps the turbo and crackles.
    const heard = vol * w.vol, pops = n => { for (let i = 0; i < n; i++) { const at = i * .07 + Math.random() * .05; crack(heard * (.25 + Math.random() * .3), t + at, o.V.res[0]); } if (n) w.bang(c, n / 6); };
    if (heard > .12) { if (ev === 'up' && gas) { o.cut = .075; if (mine) { hiss('lowpass', 500, .09, .3, t, fxW); tone('triangle', 150, 60, .09, .3, t, fxW); } pops(Math.random() < o.V.pop ? 1 : 0); if (o.V.turbo > .5) blow(heard * .1 * o.V.turbo, .12); } else if (ev === 'lift' && w.live) { if (o.V.turbo) blow(heard * .24 * o.V.turbo, .32); pops(Math.round(o.V.pop * (2 + Math.random() * 4))); } }
    if (heard > .12 && w.live && gas && c.hp < 45 && Math.random() < dt * (45 - c.hp) / 8) { o.cut = .05 + Math.random() * .09; crack(heard * .3, t + .03, o.V.res[0] * .8); if (Math.random() < .4) tone('square', 210 + Math.random() * 130, 90, .045, heard * .07, t, fxW); } // a beaten-up engine misses beats and rattles
    if (c.boosting && !o.boost && w.live && heard > .08) { sfx('nitro', heard); w.bang(c, 1); } o.boost = c.boosting;
    if (mine) {
      const press = o.V.turbo * o.s.rev * (gas ? 1 : 0); o.press = (o.press || 0) + (press - (o.press || 0)) * Math.min(1, dt * (gas ? 2.2 : 9)); T(o.t.frequency, 700 + o.press * 5200 + o.V.whine * o.s.rev * 2600); T(o.tg.gain, w.vol * (o.press * .035 + o.V.whine * o.s.rev * .022)); T(o.sub.frequency, cl(o.s.rev * o.V.red / 120 * Math.max(1, o.V.cyl / 2), 28, 110)); T(o.sg.gain, w.vol * (gas ? .26 : .1) * (o.V.kind === 'ev' ? .4 : 1));
    } else if (w.live && d < 9 && o.d >= 9 && Math.abs(closing) > 7) { const g = G(0, o.pan), f = F('bandpass', 1400, .8, g), s = ac.createBufferSource(); s.buffer = noise; s.connect(f); f.frequency.exponentialRampToValueAtTime(260, t + .5); env(g, t, .12, .42, .5); s.start(t, Math.random()); s.stop(t + .7); } o.d = d;
  }
  const v = Math.hypot(me.vx, me.vz), ground = !me.air && !me.out, k = w.vol * (me.out > 0 ? 0 : 1), sl = ground && !me.off ? cl((me.slip - 2) / 7, 0, 1) * cl(v / 12, 0, 1) : 0, s = cl(v / 80, 0, 1.2), hum = Math.sin(t * 23) * 40;
  T(skid.g.gain, k * sl * .85, .04); skid.fs[0].frequency.value = 980 + sl * 260 + hum; skid.fs[1].frequency.value = 1520 + sl * 380 - hum; const on = me === w.own || !w.ground ? w.ground || 'road' : 'road', [lo, hi, loud] = ROLL[on], hiss1 = on === 'road' ? (w.tunnel ? 0 : w.wet || 0) : 0; T(gravel.g.gain, k * (ground ? on === 'road' || on === 'metal' ? s * loud + cl(v / 40, 0, 1) * hiss1 * .42 : cl(v / 25, 0, 1) * loud : 0), .05); T(gravel.fs[0].frequency, lo + hiss1 * 260, .08); T(gravel.fs[1].frequency, hi + hiss1 * 2200, .08);
  T(wind.g.gain, k * s ** 1.9 * .62); wind.fs[0].frequency.value = 350 + s * 1100 + Math.sin(t * 2.3) * 90; T(jet.g.gain, k * (me.boosting ? .5 : 0), me.boosting ? .05 : .18); jet.fs[1].frequency.value = 1100 + v * 14; jet.o.frequency.value = 44 + v * .3 + Math.random() * 6; T(echo.gain, w.tunnel ? .55 : w.city ? .13 : .04, .15);
}
/** Blip the throttle: what you hear when you pick a car in the garage. */
let blip; export function rev(i) {
  if (!ac || !VOICES[i]) return; if (blip) { clearInterval(blip.id); kill(blip); } const o = blip = voice(i, true), t0 = ac.currentTime, idle = o.V.idle / o.V.red; o.id = setInterval(() => {
    const t = ac.currentTime - t0, gas = t < .5 || t > .85 && t < 1.45, want = gas ? .95 : idle; o.r = (o.r ?? idle) + (want - (o.r ?? idle)) * (gas ? .13 : .06); setRev(o, o.r, gas); o.g.gain.setTargetAtTime(t > 2.1 ? 0 : gas ? .85 : .5, ac.currentTime, t > 2.1 ? .15 : .04); o.tg.gain.value = o.r * .02 * Math.max(o.V.whine, o.V.turbo); o.t.frequency.value = 700 + o.r * 4200;
    if (!gas && o.was) for (let n = Math.round(o.V.pop * 3); n--;) crack(.25, ac.currentTime + Math.random() * .3, o.V.res[0]); o.was = gas; if (t > 2.8) { clearInterval(o.id); kill(o); if (blip === o) blip = null; }
  }, 25);
}
const env = (g, t, a, d, v) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
let going = 0; const once = (s, end) => { going++; s.onended = () => { going--; }; s.stop(end); };
function tone(type, f0, f1, d, v, t = ac.currentTime, to = fxM) { const g = G(0, to), o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, .004, d, v); o.connect(g); o.start(t); once(o, t + d + .1); }
function hiss(type, f, d, v, t = ac.currentTime, to = fxM) { const g = G(0, to), s = ac.createBufferSource(); s.buffer = noise; env(g, t, .002, d, v); s.connect(F(type, f, 1, g)); s.start(t, Math.random()); once(s, t + d + .1); }
function sweep(type, f0, f1, q, a, d, v, t = ac.currentTime, to = fxW) { const g = G(0, to), f = F(type, f0, q, g), s = ac.createBufferSource(); s.buffer = noise; s.loop = true; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, d, Math.max(.0002, v)); s.connect(f); s.start(t, Math.random()); once(s, t + a + d + .1); }
/** Exhaust backfire: a dry crack with some pipe behind it. */
/** Building blocks for combatAudio.js; null until sound is allowed or while it is off. */
export const kit = () => ac && on ? { ac, G, O, F, N, tone, hiss, sweep, fxW, fxM } : null;
/** The same tools, but everything goes to the volume for transformations. */
export const kitT = () => { const k = kit(); return k && { ...k, fxW: trW, fxM: trW, tone: (a, b, c, d, v, t, to = trW) => tone(a, b, c, d, v, t, to), hiss: (a, b, c, d, t, to = trW) => hiss(a, b, c, d, t, to), sweep: (a, b, c, d, e, f, g, t, to = trW) => sweep(a, b, c, d, e, f, g, t, to) }; };
const crack = (v, t, hz) => { if (v < .01) return; sweep('highpass', 2400, 900, .7, .001, .035, v, t); sweep('bandpass', hz * 5, hz * 1.5, 1.2, .001, .1, v * 1.5, t); tone('triangle', hz * 1.6, hz * .5, .07, v * .7, t, fxW); };
const blow = (v, d) => { sweep('bandpass', 5200, 1500, 2.5, .008, d, v * 2); sweep('highpass', 6000, 3000, .7, .01, d * .6, v); };
export const sfx = (k, v = 1) => {
  if (!ac || v < .02) return; const S = {
    beep: () => tone('square', 440, 440, .18, .16), go: () => { tone('square', 880, 880, .5, .2); tone('sawtooth', 220, 440, .5, .12); }, hit: () => { hiss('lowpass', 900, .22, .5 * v); tone('sine', 130, 40, .2, .5 * v); }, pad: () => { tone('sawtooth', 180, 1300, .45, .14); hiss('highpass', 1500, .5, .15); },
    box: () => [660, 880, 1175, 1568].forEach((f, i) => tone('triangle', f, f, .14, .2, ac.currentTime + i * .05)), spin: () => { tone('sawtooth', 900, 90, .9, .2); tone('sine', 1200, 200, .8, .15); }, drain: () => { tone('sawtooth', 300, 38, 1.1, .35); tone('square', 303, 40, 1.1, .2); }, big: () => { tone('sine', 65, 32, 1.4, .8); hiss('lowpass', 300, .9, .5); },
    crate: () => { sweep('bandpass', 1100, 320, 1.1, .001, .12, 1.1 * v); for (let i = 0; i < 4; i++) tone('triangle', 300 + Math.random() * 420, 170, .06, .2 * v, ac.currentTime + .02 + i * .035 + Math.random() * .03); },
    land: () => { tone('sine', 100, 34, .28, .6); hiss('lowpass', 600, .15, .3); }, crash: () => { sweep('bandpass', 3200, 420, 1.4, .002, .16 + .3 * v, 1.1 * v); for (let i = 0; i < 3 + v * 5; i++) sweep('bandpass', 1200 + Math.random() * 3500, 700, 6, .001, .06, .5 * v, ac.currentTime + .05 + Math.random() * .35); hiss('bandpass', 2600, .12 + .25 * v, .7 * v); hiss('lowpass', 700, .35, .9 * v); tone('sine', 120, 34, .3, .8 * v); for (const f of [1870, 2430, 3110]) tone('triangle', f, f * .96, .1 + .3 * v, .05 * v); },
    quake: () => { sweep('lowpass', 90, 240, 1, .5, 3.2, 1.5 * v); sweep('lowpass', 60, 40, 2, .2, 4, 1.6 * v); tone('sine', 38, 24, 3.2, .7 * v, undefined, fxW); for (let i = 0; i < 12; i++) sweep('bandpass', 260 + Math.random() * 700, 120, 1.5, .004, .18, .45 * v * Math.random(), ac.currentTime + Math.random() * 2.6); },
    glass: () => { for (let i = 0; i < 9; i++) tone('sine', 2500 + Math.random() * 4500, 2400, .12, .06, ac.currentTime + Math.random() * .25); hiss('highpass', 5000, .3, .3); }, boom: () => { // crack, body, sub drop, rolling echo, falling bits
      const t = ac.currentTime, n = v * v; if (v > .35) { sweep('highpass', 3000, 700, .7, .001, .07, 1.1 * n); tone('sine', 150, 22, 1.7, 1.2 * v); } sweep('lowpass', 500 + 3600 * n, 70, .8, .004, 1.5, 1.5 * v); sweep('bandpass', 900, 160, .7, .01, .5, .9 * v); for (const [d, g] of [[.22, .4], [.48, .24], [.85, .13]]) sweep('lowpass', 380, 60, .7, .05, 1.2, g * v, t + d);
      if (v > .5) for (let i = 0; i < 9; i++) tone('triangle', 900 + Math.random() * 2600, 700, .05 + Math.random() * .1, .05, t + .45 + Math.random() * .9, fxW); if (music) { const m = music.gain; m.cancelScheduledValues(t); m.setTargetAtTime(.04, t, .02); m.setTargetAtTime(level, t + .7, .5); } },
    nitro: () => { sweep('lowpass', 300, 5200, 1, .16, .5, .8 * v); sweep('highpass', 1500, 5000, .7, .02, .3, .35 * v); tone('sine', 120, 34, .5, .9 * v, undefined, fxW); tone('sawtooth', 70, 210, .4, .16 * v, undefined, fxW); },
    slow: () => { sweep('lowpass', 1800, 90, 1.2, .02, 1.1, .9); tone('sine', 88, 26, 1.3, .8, undefined, fxW); }, power: () => { tone('sine', 150, 34, .7, .75, undefined, fxW); sweep('bandpass', 500, 4200, 1.4, .12, .35, .55); },
    missile: () => { hiss('bandpass', 1200, .9, .5); tone('sawtooth', 160, 900, .5, .1); },
    shock: () => { tone('sine', 70, 28, .9, .9); hiss('lowpass', 500, .6, .6); }, emp: () => { tone('square', 1800, 60, .5, .12); hiss('highpass', 4000, .3, .25); }, shield: () => { for (const f of [330, 495, 660]) tone('sine', f, f * 1.02, .5, .12); }, warp: () => { tone('sine', 200, 2400, .35, .2); hiss('highpass', 2500, .5, .3); }, surge: () => { tone('sawtooth', 120, 700, .5, .14); hiss('lowpass', 1800, .7, .45); }, heal: () => [523, 784, 1047].forEach((f, i) => tone('sine', f, f, .25, .14, ac.currentTime + i * .07)),
    bank: () => [784, 1175, 1568].forEach((f, i) => tone('triangle', f, f, .22, .1 + v * .06, ac.currentTime + i * .07)), cheer: () => { sweep('bandpass', 700, 1500, .7, .25, 1.6, .28); sweep('bandpass', 1900, 1300, .9, .35, 1.4, .12); },
    // game modes
    tick: () => { tone('square', 1320, 1240, .045, .13 * v); tone('sine', 190, 90, .07, .5 * v, undefined, fxW); }, alarm: () => [0, .16, .32].forEach(d => tone('sawtooth', 620, 470, .13, .13 * v, ac.currentTime + d)), pass: () => { sweep('bandpass', 700, 3600, 1.4, .01, .16, .7 * v); tone('triangle', 990, 520, .18, .2 * v); hiss('lowpass', 800, .12, .5 * v); },
    infect: () => { tone('sawtooth', 190, 62, .7, .16 * v, undefined, fxW); tone('sawtooth', 201, 58, .7, .14 * v, undefined, fxW); sweep('bandpass', 300, 1500, 5, .1, .6, .7 * v); }, sting: () => { [220, 261.6, 311.1].forEach(f => tone('sawtooth', f, f * .995, .8, .075 * v, undefined, fxW)); tone('sine', 82, 38, .9, .7 * v, undefined, fxW); }, warn: () => [0, .22].forEach(d => tone('square', 330, 300, .16, .12 * v, ac.currentTime + d)),
    roll: () => { for (let i = 0; i < 9; i++) tone('triangle', 520 + i * 70, 500 + i * 70, .06, .13 * v, ac.currentTime + i * i * .035); }, siren: () => { tone('triangle', 640, 1180, .55, .11 * v); tone('triangle', 1180, 640, .6, .11 * v, ac.currentTime + .55); }, stomp: () => { tone('sine', 62, 28, .34, .8 * v, undefined, fxW); hiss('lowpass', 260, .12, .35 * v); },
    core: () => { const t = ac.currentTime; tone('triangle', 420, 1500, .09, .22); sweep('bandpass', 1200, 4200, 3, .02, .16, .7, t + .05); for (const [i, f] of [784, 1175, 1760].entries()) tone('sine', f, f, .2, .11, t + .09 + i * .045); tone('sine', 90, 48, .18, .5, t, fxW); },
    cards: () => { const t = ac.currentTime; for (let i = 0; i < 3; i++) { sweep('highpass', 3600 + i * 700, 2600, 1, .002, .035, .4, t + .2 + i * .05); tone('triangle', 620 + i * 160, 700 + i * 160, .06, .09, t + .2 + i * .05); } }, equip: () => { const t = ac.currentTime; sweep('bandpass', 2600, 900, 5, .001, .05, .8); tone('square', 210, 120, .06, .14, t + .05, fxW); tone('triangle', 990, 1480, .14, .16, t + .07); },
    block: () => { const t = ac.currentTime; tone('triangle', 1480, 1100, .4, .2 * v); tone('sine', 740, 555, .5, .22 * v); sweep('bandpass', 4200, 1600, 6, .001, .12, .9 * v, t); tone('sine', 160, 70, .2, .6 * v, t, fxW); },
    drop: () => tone('sine', 700, 220, .25, .2), click: () => tone('triangle', 900, 1300, .05, .08, undefined, uiM), lap: () => { for (const d of [0, .16, .32]) tone('triangle', 1568, 1560, .5, .13, ac.currentTime + d); tone('sawtooth', 196, 392, .6, .1); }, win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone('sawtooth', f, f, .3, .12, ac.currentTime + i * .1)),
  }; S[k]?.();
};
// Phonk: 140bpm, minor cowbell riff over a gliding 808.
const BELL = [0, , , 0, , , 3, , 0, , , -2, , , -5, , 0, , , 0, , , 3, , 7, , 5, , 3, , -2, ,], BASS = [0, , , , , , 0, , , , , , 3, , , , -4, , , , , , -4, , , , -5, , , , , ,], KICK = [1, , , , , , 1, , , , 1, , , , , , 1, , , 1, , , , , , , 1, , , , 1, ,];
// Festival radio for the daylight arenas: bright 124 bpm house over four warm chords. Neon Harbor keeps the phonk.
const ROOT = [5, 0, 7, 9], TRIAD = [[0, 4, 7, 11], [0, 4, 7, 14], [0, 4, 7, 9], [0, 3, 7, 10]], STAB = [1, , , 1, , , 1, , , , 1, , , 1, , ,], TUNE = [7, , 4, , 2, , 4, 7, , , 9, , 7, , 4, ,]; let phonk = true; export const station = night => { phonk = !!night; };
function house(t, i, bar) {
  const r = ROOT[bar], hz = n => 130.81 * 2 ** (n / 12), k = i % 16, up = Math.floor(step / 128) % 2;
  if (k % 4 === 0) tone('sine', 150, 46, .2, .8, t, music); if (k % 8 === 4) hiss('bandpass', 1500, .14, .5, t, music); if (k % 4 === 2) hiss('highpass', 9000, .06, .3, t, music); else if (k % 2) hiss('highpass', 10000, .025, .1, t, music);
  if (k % 4 === 2) tone('triangle', hz(r - 12), hz(r - 12), .2, .5, t, music); if (STAB[k]) for (const n of TRIAD[bar]) { tone('triangle', hz(r + n + 12), hz(r + n + 12), .24, .16, t, music); tone('sawtooth', hz(r + n + 12) * 1.004, hz(r + n + 12) * 1.004, .12, .03, t, music); }
  if (up && TUNE[k] !== undefined) tone('triangle', hz(TUNE[k] + 36), hz(TUNE[k] + 36), .3, .13, t, music);
}
/** What the race feels like now: { riot, ready, crit, close, last, done }. The music adds layers for it and closes down when your car is nearly gone. */
/** Music steps back to k for t seconds, then comes up again on its own. */
export function dip(k, t) { if (!ac) return; const g = music.gain, n = ac.currentTime; g.cancelScheduledValues(n); g.setTargetAtTime(level * k, n, .06); g.setTargetAtTime(level, n + t, .35); }
export function setMood(m) { mood = m; if (ac) tint.frequency.setTargetAtTime(m.crit && !m.done ? 1100 : 20000, ac.currentTime, .35); }
/** Extra parts over the running tune, on its own beat and in its key. */
function layers(t, i, root, bright) {
  const k = i % 16; if (mood.done) return; if (mood.close && k % 2) hiss('highpass', 9500, .03, .13, t, music); if (mood.ready && k % 4 === 0) tone('triangle', root * 8, root * 8, .1, .12, t, music);
  if (mood.riot) { tone('sawtooth', root * (k % 8 === 6 ? 1.19 : k % 8 === 3 ? 1.5 : 1), root, .13, .34, t, music); if (k % 4 === 0) tone('sine', 160, 40, .16, .6, t, music); if (k % 8 === 4) hiss('bandpass', 2100, .13, .5, t, music); if (k === 0) for (const r of [2, 2.4, 3]) tone('sawtooth', root * r, root * r, .5, .07, t, music); }
  if (mood.last && k >= 12 && Math.floor(step / 16) % 2) hiss('bandpass', 1900 + k * 60, .05, .16 + (k - 12) * .06, t, music); if (mood.last && k % 4 === 2) tone('square', root * 4, root * 4, .07, bright ? .05 : .07, t, music);
}
function sched() {
  if (!on || document.hidden) { next = 0; return; } if (!next || next < ac.currentTime) next = ac.currentTime + .05;
  while (next < ac.currentTime + .2) {
    const i = step % 32, bar = Math.floor(step / (phonk ? 32 : 16)) % 4, t = next, hz = n => 370 * 2 ** (n / 12);
    if (!phonk) { house(t, i, bar); layers(t, i, 65.4 * 2 ** (ROOT[bar] / 12), true); next += 60 / (mood.last && !mood.done ? 130 : 124) / 4; step++; continue; }
    if (BELL[i] !== undefined && bar !== 3) for (const r of [1, 1.48]) tone('square', hz(BELL[i]) * r, hz(BELL[i]) * r * .995, .16, .16, t, music);
    if (BASS[i] !== undefined) { tone('sine', 46 * 2 ** (BASS[i] / 12) * 1.6, 46 * 2 ** (BASS[i] / 12), .5, .75, t, music); tone('triangle', 92 * 2 ** (BASS[i] / 12), 92 * 2 ** (BASS[i] / 12), .3, .22, t, music); }
    if (KICK[i]) tone('sine', 170, 42, .17, .9, t, music); if (i % 16 === 8) { hiss('bandpass', 1700, .16, .7, t, music); tone('triangle', 240, 140, .1, .3, t, music); } if (i % 2 === 0) hiss('highpass', 8000, .035, i % 4 ? .16 : .26, t, music);
    layers(t, i, 46); next += 60 / (mood.last && !mood.done ? 146 : 140) / 4; step++;
  }
}
/** Announcer, using the browser's own voice. */
export function say(text) { if (!on || held.size || !(vol.all * vol.voice) || !ac || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.pitch = .7; u.rate = 1.1; u.volume = .9 * vol.all * vol.voice; u.lang = 'en-US'; speechSynthesis.speak(u); }
let level = .3; export const duck = v => { level = v; music?.gain.setTargetAtTime(v, ac.currentTime, .3); };
/** Each car has its own horn: another chord, another key. */
export function horn(i) { if (!ac) return; const f = 220 * 2 ** ((i * 7 % 17) / 12), c = [[1, 1.26, 1.5], [1, 1.5], [1, 1.19, 1.41], [1, 1.335, 2]][i % 4]; for (const k of c) for (const at of i % 3 ? [0] : [0, .2]) tone(i % 5 === 4 ? 'square' : 'sawtooth', f * k, f * k, i % 3 ? .4 : .13, .1, ac.currentTime + at, fxW); }
/** Sounds that are playing now, engines included. */
export const count = () => live.size + going;
export const debug = () => ({ ac, out, live });
