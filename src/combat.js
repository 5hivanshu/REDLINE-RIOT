// Puts the fight on screen: listens to the rules (riot.js, race.js) and drives machinery, damage, effects, sound, feed and highlights. Changes nothing in the race.
import * as THREE from 'three';
import { LOCK, damageStage, stageTime } from './riotProfiles.js';
import { createScraps } from './damage.js';
import { createCombatAudio } from './combatAudio.js';
import { createCombatHud } from './combatHud.js';
import { ANGLES, createReplay } from './replay.js';
const { sin, cos, hypot, max, min, exp, random: rnd } = Math, R = a => (rnd() - .5) * 2 * a, W = new THREE.Vector3();
const LOOK = { boost: 'surge', brace: 'titan', phase: 'ghost', pulse: 'emp', fire: 'blaze', push: 'shock', puddle: 'oil' };
/** o = { scene, fx, film, cam, pop, kick(shake), punch(fov), calm(), low(), slowmo } */
export function createCombat(o) {
  const { fx, film, cam } = o, scraps = createScraps(o.scene), snd = createCombatAudio(), hud = createCombatHud(), jolt = { x: 0, z: 0, vx: 0, vz: 0 }; let race = null, me = null, views = null, tape = null, clock = 0, last = -9, done = false, rankT = 0, mood = {};
  const T = () => race.track, far = c => hypot(c.x - cam.position.x, c.z - cam.position.z), loud = (c, r = 90) => c === me ? 1 : max(0, 1 - far(c) / r) ** 1.3 * .8, C = c => c.live || c;
  scraps.ground = (x, z, x0) => { const q = race.track.locate(x, z, x0.i ?? -1); x0.i = q.i; return q.y; }; scraps.onLand = (p, v) => { fx.sparks(p.x, p.y, p.z, 5, '#ffc070', 5); if (race) snd.play('scrap', v * max(0, 1 - hypot(p.x - cam.position.x, p.z - cam.position.z) / 45)); };
  /** What an event looks like: used live and again in a highlight. */
  function visual(k, c, d) {
    const v = views.get(c.id); if (!v) return;
    if (k === 'crash') { const n = v.harm?.off || 0; v.harm?.hit(d.d, d.a, c); if ((v.harm?.off || 0) > n) snd.play('metal', loud(c)); if (d.a > 9 && c.arch?.n === 'Juggernaut' && c.riot > 0) snd.play('armor', loud(c)); }
    else if (k === 'wreck') v.harm?.wreck(c); else if (k === 'fixed') v.repair();
    else if (k === 'riot') { v.boom = false; const p = C(c).prof; snd.play('transform', loud(c, 130), p, stageTime(p), LOCK, v.rig?.cues || []); }
    else if (k === 'riotEnd') snd.play('over', loud(c)); else if (k === 'warn' && d.r) { fx.ring(c.x, c.y, c.z, C(c).prof.hue, d.r, d.warn || .5, true); snd.play('warn', loud(c)); }
    else if (k === 'beat' && far(c) < 160) film.skill({ ...c, loc: c.loc, vis: c.vis }, LOOK[d.do] || 'surge', C(c).arch.c, c === me, false);
  }
  const api = {
    scraps, jolt, hud, key: k => hud.key(k), get playing() { return !!tape?.playing; }, get tape() { return tape; },
    start(r, m, v) { race = r; me = m; views = v; done = false; clock = 0; last = -9; tape = createReplay(r, m, { low: o.low() }); hud.start(m); },
    clear() { tape?.stop(); scraps.clear(); snd.quiet(); hud.clear(); race = me = tape = null; Object.assign(jolt, { x: 0, z: 0, vx: 0, vz: 0 }); document.body.classList.remove('replay'); },
    /** From the rules. Returns true when the game itself has nothing left to say about it. */
    emit(k, c, d, info) {
      if (!race) return false; const mine = c === me, shown = !tape.playing;
      if (/^(crash|wreck|fixed|riot|riotEnd|beat|warn)$/.test(k)) { tape.note(k, c, k === 'crash' ? { a: d.a, d: d.d } : k === 'riot' ? null : d); if (shown) visual(k, c, d); }
      if (k === 'crash' && mine) { if (d.a > 6 && race.t - last > .35 && !o.calm()) { const s = sin(c.h), q = cos(c.h), a = min(1, d.a / 22) * 5; jolt.vx -= (d.d[0] * q + d.d[2] * s) * a; jolt.vz -= (-d.d[0] * s + d.d[2] * q) * a; } last = race.t; if (d.a > 24) tape.mark('Big crash', 40 + d.a, c); }
      if (!mine && k === 'crash' && d.a > 26 && far(c) < 60) tape.mark(`${c.cfg.name} crashes hard`, 25, c);
      if (k === 'stage') { if (mine && d.up && shown) d.s === 4 ? (snd.play('ready'), o.pop(`Riot ready: press ${o.key()}`, 'good')) : snd.play('stage', .8, d.s); }
      else if (k === 'energy') { if (mine && shown) snd.play('energy', min(1, .4 + d.n / 15)); }
      else if (k === 'riot') { hud.say([{ n: c.cfg.name }, ' entered Riot Mode'], mine ? 'me' : 'riot', 2); if (mine && shown) { o.riot(c, last); const e = o.pop(d.ult, 'sig'); e.style.setProperty('--c', d.hue); } }
      else if (k === 'riotEnd') { if (mine && d.why === 'over' && shown) o.pop('Riot Mode over', ''); }
      else if (k === 'down') {
        const m = info.shut ? 'Shutdown' : info.rev ? info.how === 'ram' ? 'Payback' : 'Revenge' : info.streak > 2 ? 'Triple takedown' : info.streak === 2 ? 'Double takedown' : info.last ? 'Last second takedown' : 'Takedown'; hud.say([{ n: c.cfg.name }, ' destroyed ', { n: d.cfg.name }], mine ? 'me' : d === me ? 'bad' : '', mine || d === me ? 4 : 2);
        if (mine) { if (m !== 'Takedown') hud.say([`${m} +${info.pts}`], 'me', 5); if (shown) { o.pop(`${m}! ${d.cfg.name} is out`, 'good'); snd.play(info.rev ? 'revenge' : 'takedown'); o.slowmo(.35, .6); } } else if (d === me && shown) o.pop(`${c.cfg.name} took you down`, 'bad');
        tape.mark(mine && info.rev ? `Revenge on ${d.cfg.name}` : `${c.cfg.name} takes out ${d.cfg.name}`, (mine ? 100 : d === me ? 70 : 45) + (info.rev ? 40 : 0) + (info.shut ? 30 : 0) + (info.streak > 1 ? 25 : 0) + (info.last ? 30 : 0) + (c.riot > 0 ? 20 : 0), c, d); return true;
      } else if (k === 'lost') { hud.say([{ n: c.cfg.name }, ' crashed out'], mine ? 'bad' : '', 1); tape.mark(`${c.cfg.name} crashes out`, mine ? 60 : 30, c); }
      else if (k === 'assist') { if (mine) hud.say([`Assist +${info.pts}`], 'me', 3); } else if (k === 'perfect') { if (mine && shown) o.pop('Perfect slam', 'good'); } else if (k === 'escaped') { if (mine && shown) o.pop('Escaped destruction', 'good'); }
      else if (k === 'finish') { if (mine) { done = true; const near = race.cars.filter(x => x !== c && x.finish && Math.abs(x.finish - c.finish) < .7)[0]; tape.mark(near ? 'Photo finish' : 'Across the line', near ? 130 : 35, c, near); } }
      return false;
    },
    /** Cars to draw: the real ones, or in a highlight their doubles. */
    get cars() { return tape?.playing ? tape.ghosts : race.cars; }, get items() { return tape?.playing ? tape.items : race; },
    draw(dt, t) {
      clock = t; for (const c of api.cars) {
        const v = views.get(c.id), a = C(c).arch; if (!v?.rig) continue; const was = v.step; v.combat(c, dt, t); const step = v.step, k = v.deployed, hue = C(c).prof.hue, d = far(c), on = c.riot > 0 && k >= 1, s = sin(c.h), q = cos(c.h), p = c.vis; if (d > 150) continue;
        if (step !== was && d < 110) { // every stage of the transformation says something, the last one loudest
          if (step === 'spark') fx.sparks(p.x, p.y + .5, p.z, c === me ? 16 : 7, hue, 6);
          else if (step === 'press') for (const x of [1, -1]) for (let i = 0; i < (c === me ? 7 : 3); i++) fx.spawn(p.x + q * x * .9 + s * R(1.3), p.y + .45, p.z - s * x * .9 + q * R(1.3), c.vx * .9 + q * x * (4 + rnd() * 3), .6 + rnd(), c.vz * .9 - s * x * (4 + rnd() * 3), { life: .3 + rnd() * .3, s: .2, grow: 1.8, c: '#e8ecf0', a: .3, k: .9, drag: 3 });
          else if (step === 'open') { if (c === me) o.kick(.16); }
          else if (step === 'lock') fx.sparks(p.x, p.y + .6, p.z, c === me ? 14 : 6, '#ffd9a0', 7);
        }
        if (step === 'free' && was !== 'free' && was !== 'on') { v.freed = true; snd.play('lock', loud(c, 130), C(c).prof.arch); if (c === me) snd.play('theme', .55, C(c).prof.arch); if (d < 60) film.ripple(p.x, p.y, p.z, c === me ? .02 : .008, .4); fx.ring(p.x, p.y, p.z, hue, 13, .45); fx.puff(p.x - s * 2, p.y, p.z - q * 2, '#9c958a', 16); for (let i = 0; i < 22; i++) fx.spawn(p.x - s * 2 + R(1), p.y + .4 + rnd(), p.z - q * 2 + R(1), c.vx * .5 - s * (9 + rnd() * 9) + R(4), rnd() * 4, c.vz * .5 - q * (9 + rnd() * 9) + R(4), { life: .3 + rnd() * .3, s: .16, c: hue, k: 7, drag: 1 }); if (c === me) { o.kick(.45); o.punch(9); } }
        if (on && d < 110) for (const j of v.rig.jets) if (rnd() < dt * 42) { j.o.getWorldPosition(W); fx.spawn(W.x - s * .4, W.y, W.z - q * .4, c.vx * .86 - s * 7 + R(.6), R(.5), c.vz * .86 - q * 7 + R(.6), { life: .12 + rnd() * .12, s: .5, grow: -.8, c: hue, k: 4 }); }
        if (on && rnd() < dt * 26) { const n = a.n, x = R(1.1), z = R(2.2), X = p.x + q * x + s * z, Z = p.z - s * x + q * z; if (n === 'Tempest') fx.spawn(X, p.y + .4 + rnd(), Z, c.vx + R(4), R(4), c.vz + R(4), { life: .12, s: .3, c: a.c, k: 7 }); else if (n === 'Phantom') fx.spawn(X, p.y + .3 + rnd() * .7, Z, c.vx * .7, .3, c.vz * .7, { life: .5, s: .7, grow: 1, c: a.c, a: .16, k: .9 }); else if (n === 'Gravity') fx.spawn(X * 1, p.y + .1, Z, c.vx, 3 + rnd() * 2, c.vz, { life: .6, s: .14, c: a.c, k: 5 }); else if (n === 'Chaos') fx.spawn(X, p.y + 1, Z, c.vx * .8 + R(3), 3 + rnd() * 2, c.vz * .8 + R(3), { life: .7, s: .15, c: ['#ff4d6d', '#ffd23f', '#3ddc97', '#4aa8ff'][rnd() * 4 | 0], k: 4, g: 9 }); else if (n === 'Inferno') fx.spawn(X, p.y + .4, Z, c.vx * .8, 2, c.vz * .8, { life: .35, s: .3, grow: .6, c: '#fff', n: 1 }); }
        else if (!on && !(c.out > 0) && c.stage >= 1 && c.stage < 5 && d < 70) { const e = c.stage, hot = e === 1 ? 7 : e === 2 ? (sin(t * 9) > .2 ? 26 : 0) : 22; if (rnd() < dt * hot) { const x = p.x - s * 2.35 + q * R(.45), z = p.z - q * 2.35 - s * R(.45); fx.spawn(x, p.y + .35, z, c.vx * .75, .5 + rnd(), c.vz * .75, { life: .35, s: .18 + e * .05, grow: .7, c: e < 2 ? '#a89a88' : a.c, ...(e < 2 ? { a: .1, k: .8 } : { k: 2 + e }) }); } if (e >= 3 && rnd() < dt * (e - 2) * 7) fx.sparks(p.x + R(.9), p.y + .7, p.z + R(1.6), 2, a.c, 4); }
        const h = c.out > 0 ? 0 : damageStage(c.hp); if (h >= 1 && d < 80) { if (rnd() < dt * [0, .5, 1.3, 3][h]) fx.sparks(p.x + R(.9), p.y + .5, p.z + R(1.8), 4 + h * 2, '#ffbe5a', 6); if (h >= 2 && c.hp >= 40 && rnd() < dt * 9) fx.spawn(p.x + s * 1.4 + R(.3), p.y + .8, p.z + q * 1.4 + R(.3), c.vx * .5, 1.4, c.vz * .5, { life: 1, s: .4, grow: 1.8, c: '#9a9a9a', a: .28, k: .7, drag: .8 }); }
        if (c.out > 0 && rnd() < dt * 9) fx.spawn(p.x + R(.8), p.y + .8, p.z + R(1.2), R(.4), 2.4, R(.4), { life: 1.5, s: .7, grow: 2.4, c: '#1d1b1b', a: .5, k: .7, drag: .6 });
      }
      scraps.tick(dt); tape.tick(); const e = exp(-9 * dt); jolt.vx = (jolt.vx - jolt.x * 90 * dt) * e; jolt.vz = (jolt.vz - jolt.z * 90 * dt) * e; jolt.x += jolt.vx * dt; jolt.z += jolt.vz * dt;
    },
    /** The sounds of this module, for the garage. */ get sound() { return snd; },
    /** Marker over the car that took you down. */
    hunted: id => me?.nemesis?.id === id && race.t < me.nemesis.t,
    frame(dt) {
      hud.draw(me, race.riot.ready(me)); const v = hypot(me.vx, me.vz); let foe = 0; for (const c of race.cars) if (c !== me && c.riot > 0) foe = max(foe, max(0, 1 - far(c) / 70));
      if ((rankT -= dt) < 0) { rankT = .25; const r = race.rank(), i = r.indexOf(me); r.forEach((c, j) => { if (race.t > 5 && !c.finish) c.worst = max(c.worst || 1, j + 1); }); mood = { close: [r[i - 1], r[i + 1]].some(c => c && Math.abs(c.prog - me.prog) < 14) && race.live, last: race.live && me.prog > (race.laps - 1) * T().L }; }
      snd.frame(dt, { ...mood, stage: me.out > 0 || me.finish ? 0 : me.stage % 5, riot: me.riot > 0, ready: me.stage === 4, crit: me.hp < 25 && !me.out && !me.finish, done: !!me.finish, foe, arch: me.prof.arch, v });
    },
    /** A moment a game mode wants to be remembered. */ mark(name, score, a, b) { if (tape && a) tape.mark(name, score, a, b); },
    results(chain) { hud.results(me, race, chain, tape.clip); },
    /** Play the best moment. end() is called when it is over or skipped. */
    play(end) { tape.angle = 0; if (!tape.start()) return; scraps.clear(); api.end = end; repaint(tape.before(tape.clip.from), tape.ghosts); document.body.classList.add('replay'); },
    /** From the start once more, while it plays. */ again() { tape.stop(); tape.start(); scraps.clear(); repaint(tape.before(tape.clip.from), tape.ghosts); },
    skip() { if (!tape?.playing) return; tape.stop(); scraps.clear(); repaint(tape.log, race.cars); document.body.classList.remove('replay'); api.end?.(); },
    /** The next angle for the highlight; its name. */ angle() { tape.angle = (tape.angle + 1) % ANGLES.length; return ANGLES[tape.angle]; },
    /** One frame of the highlight; gives back how much race time it shows. */
    step(dt) { const d = tape.step(dt, (e, g) => { if (e.k === 'wreck') { film.blast(g.x, g.y, g.z, .6, g); o.boom(); } if (e.k === 'crash') { views.get(g.id)?.dent(e.d.d, e.d.a); fx.debris(g, e.d.d, min(14, 3 + e.d.a * .5)); o.crash(e.d.a); } visual(e.k, { ...g, arch: g.live.arch, prof: g.live.prof }, e.k === 'riot' ? g.live.prof : e.d); }, o.calm()); if (d < 0) { api.skip(); return 0; } tape.camera(cam, o.calm()); return max(1e-4, d); },
  };
  /** Put every car's damage in the state these events left it in, without showing how it got there. */
  function repaint(events, cars) { for (const v of views.values()) v.repair(); for (const c of cars) { const v = views.get(c.id), l = events.filter(e => e.id === c.id), i = l.map(e => e.k).lastIndexOf('fixed'); for (const e of l.slice(i + 1)) if (e.k === 'crash') { v.dent(e.d.d, e.d.a); v.harm?.hit(e.d.d, e.d.a, c); } if (c.out > 0) v.harm?.wreck(c); } scraps.clear(); }
  return api;
}
