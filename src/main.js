import { mountGrid } from './gridMenu.js';
import './gridMenu.css';
import { coarse, ios, lite } from './tier.js';
import { createDrama, calm, setCalm } from './drama.js';
import { createDirector } from './director.js';
import { applyHud, fine, fitHud, follow, moveParts } from './touch.js';
import { LOCK, profileOf, stageTime } from './riotProfiles.js';
import { LASTS, createAbilityHud } from './abilityHud.js';
import { brighten, makePilot, makeTuner, nextFrameDue, evenRate, screenRate, usual } from './fit.js'; import { icon } from './icons.js';
import { wheelArt } from './wheels.js';
import * as THREE from 'three';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-600-italic.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-700-italic.css';
import { createWorld, patch, tex } from './world.js'; import { createEventFx } from './eventFx.js'; import { EVENTS } from './trackEvents.js'; import { createRoom } from './room.js'; import { createStudio } from './studio.js'; import { createPhoto } from './photo.js';
import { buildCar, ready } from './garage.js';
import { makePost, makeFx } from './fx.js'; import { createEfk } from './efk.js';
import { init, Race, newCar, speed, MAX } from './race.js';
import { makeTrack, angDiff, N } from './track.js';
import { ARENAS, LEVELS } from './arenas.js';
import { buildDriver } from './drivers.js';
import { CARS, CATS, DRIVERS, SKILLS, COOLDOWN, abilityText } from './roster.js';
import { MEME0, WHEELS, TOPS, FINISHES, KITS, TRAILS, stock, botCfg, randomCfg, sanitize } from './cfg.js';
import { createNet } from './net.js';
import { CREDITS } from './credits.js';
import { VOICES } from './voices.js';
import * as au from './audio.js'; import { kit } from './audio.js';
import { createFlow } from './flow.js';
import { note, retry, trouble } from './load.js'; import { createPerf, gpuClock } from './perf.js';
import { makeStore, cleanSettings, PROFILES, keyName } from './settings.js';
import { createMenus } from './menus.js';
import { createCombat } from './combat.js';
import { createModeFx } from './modeFx.js';
import { createModeUi } from './modeUi.js';
import { createSkyFx } from './skyFx.js';
import { createHints, createLab } from './lab.js';
import { ends, hits, incoming, starts } from './abilityAudio.js';
import { createBeat, looted, modeCall } from './modeCall.js';
import { modeOf } from './modes/index.js'; import { standings } from './modes/grandPrix.js';
import { createOnline } from './online.js'; import { createFriends } from './friends.js'; import { act, ACTS, cup, finishCam, foe, plate, portraitCam } from './ceremony.js'; import { createSave, idb } from './save.js'; import { award, levelOf, renew, unlock, wearable } from './progress.js'; import { createLedger } from './ledger.js'; import { RIVALS, complete, eventOf, fits, goalsOf, locked, nextEvent } from './career.js'; import { bannerOf, createHub, drawGain, titleText } from './hub.js'; import { portrait } from './portraits.js'; import { MINDS } from './bots.js';
import { carsFor, cleanPlay, place, problem, raceOptions, suits as fitting, venues } from './modes/setup.js';
import { iceServers } from './ice.js'; import { relayLine } from './relay.js';
import { surface } from './tyreMarks.js';

const $ = s => document.querySelector(s), el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
const store = makeStore(), opts = cleanSettings(store.get('opts', null), store.get('gfx', null)); setCalm(opts.calm);
const pick = a => a[Math.floor(Math.random() * a.length)], V = (...a) => new THREE.Vector3(...a), cl = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), base = import.meta.env.BASE_URL;
document.body.classList.toggle('coarse', coarse); document.body.classList.toggle('ios', ios); for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault()); // Safari pinches the page even when told not to
let asking = false; const veil = (on, t) => { if (asking) return; if (t) $('#loadt').textContent = t; $('#load').classList.toggle('off', !on); }, breathe = () => new Promise(r => setTimeout(r, 40)), stop = (h, p) => { $('#load').replaceChildren(el('b', { textContent: h }), el('p', { textContent: p })); };

/** Say what is really happening now, and let it reach the screen before the heavy work starts. */
const stage = async t => { performance.mark('stage:' + t); veil(true, t); await breathe(); };
/** Something needed did not load. Resolves to true for another try, false to give up and go back. */
const ask = (what, back) => new Promise(done => {
  veil(true, `${what} ${navigator.onLine ? 'The connection may be slow or dropping.' : 'You are offline.'}`); asking = true; const end = v => { asking = false; $('#loadb').hidden = true; $('#load').classList.remove('bad'); if (v) veil(true, 'Trying again'); done(v); };
  $('#load').classList.add('bad'); $('#loadb').hidden = false; $('#retry').onclick = () => end(true); $('#giveup').hidden = !back; $('#giveup').onclick = () => end(false); $('#retry').focus();
});

/* ---------- boot ---------- */
const save = createSave({ store: idb(), local: (() => { try { return localStorage; } catch { return null; } })(), tell: s => { if (s === 'full') msg('No room left in this browser: your newest progress is not saved. See Profile, Save.'); } }); for (const n of ['pagehide', 'visibilitychange']) addEventListener(n, () => { if (n === 'pagehide' || document.hidden) save.flush(); }, true);
veil(true, 'Preparing garage');
await Promise.all([...['600', '700', 'italic 700'].map(f => document.fonts.load(`${f} 40px "Barlow Condensed"`).catch(e => note('font', e))), save.load({ skill: store.get('skill', 0) }), retry('physics', init, { limit: 60000 })]).catch(e => { stop('Could not load', 'The physics engine did not arrive. Check your internet and reload the page.'); throw e; });
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), powerPreference: 'high-performance' }); } catch { stop('No 3D here', 'Your browser has WebGL turned off. Try Chrome or Edge.'); throw new Error('no webgl'); }
const gpu = (() => { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; })();
const suits = PROFILES[['low', 'medium', 'high'][coarse && !lite ? 2 : coarse ? (navigator.deviceMemory || 8) < 4 ? 0 : 1 : /nvidia|geforce|rtx|radeon (rx|pro)|apple m|arc\(tm\) [ab]/i.test(gpu) ? 2 : 1]]; // what Automatic starts from: built-in graphics get medium
let prof = PROFILES[opts.gfx] || suits, quality = prof.q;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .3, 9000), world = createWorld(scene, renderer, quality), fx = makeFx(scene), efk = createEfk(renderer, scene, cam); let post = makePost(renderer, scene, cam, quality); world.detail(prof);
const beam = new THREE.SpotLight('#fff1d8', 0, 75, .5, .65, 1.1); const rim = new THREE.SpotLight('#a9c8ff', 0, 40, .7, .8, 1.4); scene.add(beam, beam.target, rim, rim.target); // the player's headlights; in the garage both light the car
const lucky = 1 + Math.floor(Math.random() * (DRIVERS.length - 1)); // until you choose a driver, you get one at random
let cfg = sanitize({ driver: lucky, ...store.get('car3', { ...stock(CARS.findIndex(c => c.name === 'Vento GT')), driver: lucky, name: pick(['Apex', 'Turbo', 'Slipstream', 'Rally Cat']) }) }), play = cleanPlay(store.get('play', null)), turns = 0, trial = null, last = { track: store.get('arena2', ''), field: store.get('field2', '') }, arena = fitting(play.mode, last[modeOf(play.mode).on]);
renew(save.p); unlock(save.p); save.p.newItems = save.p.newItems.filter(i => save.p.items.includes(i)); cfg = wearable(save.p, cfg); store.set('car3', cfg); // so a name picked at random stays yours
// Sharpness is a pixel budget, not a share of the screen: a small phone screen gets its full detail for the same work as a laptop window.
const budget = () => Math.min(devicePixelRatio, Math.max(lite ? Math.min(.7, prof.least) : prof.least, Math.sqrt((lite ? Math.min(.6e6, prof.px * .6) : prof.px) / (innerWidth * innerHeight))));
const saved = [store.get('fit5', null)].find(f => f && f.q === quality && 'reach' in f === lite && Date.now() - f.t < 864e5), low = lite ? .55 : .68, fit = { eco: lite ? 2 : saved ? cl(+saved.eco || 0, 0, 2) : 0, k: saved ? cl(+saved.k || 1, low, 1) : 1, ...(lite && { reach: saved ? cl(+saved.reach || 1, .5, 1) : 1 }) };
const auto = () => opts.gfx === 'auto', manual = () => { if (!auto()) Object.assign(fit, { eco: lite ? 2 : prof.eco, k: 1 }, lite && { reach: prof.far < .6 ? .5 : prof.far < 1 ? .75 : 1 }); }; manual();
let maxPr = budget(), pr = maxPr, refit = false, area = innerWidth * innerHeight, tune = makeTuner(fit, low);
/** The chip can be timed on most computers; phones and Safari use the older way, which only knows how long pictures take. */
let gpuMs = 0, gpuAvg = 0, hz = 60, gaps = [], called = 0, even = 0, pilot = null; const clocked = gpuClock(renderer.getContext(), (ms, at) => { gpuMs = ms; gpuAvg = gpuAvg ? gpuAvg + (ms - gpuAvg) * .05 : ms; perf.gpu(ms, at); }), fly = () => { const was = store.get('pilot', null); pilot = clocked.ok && !lite && auto() ? makePilot(fit, low, was?.q === quality && Date.now() - was.t < 6048e5 ? Math.max(0, was.s - 1) : quality < 2 ? 4 : 0) : null; }; fly();
const view = $('#gl'); // measured, not taken from the window: Safari reports the old window size for a moment after turning the phone
function resize() { const w = view.clientWidth || innerWidth, h = view.clientHeight || innerHeight; if (Math.abs(w * h / area - 1) > .1) { area = w * h; maxPr = budget(); } pr = Math.max(Math.min(lite ? .6 : .85, prof.least, maxPr), maxPr * fit.k); renderer.setPixelRatio(pr); renderer.setSize(w, h, false); post.resize(w, h, pr); cam.aspect = w / h; cam.updateProjectionMatrix(); fitHud(opts.hud); }
const refresh0 = () => { refit = true; if (scrollX || scrollY) scrollTo(0, 0); }; for (const n of ['resize', 'orientationchange', 'pageshow']) addEventListener(n, refresh0); globalThis.visualViewport?.addEventListener('resize', refresh0); new ResizeObserver(refresh0).observe(view); if (ios) addEventListener('focusout', () => setTimeout(refresh0, 80)); /* the keyboard leaves the page pushed up */ resize(); const suit = () => { const c = pilot && fit.cut || 0; post.eco = fit.eco; post.glow = prof.bloom && !(lite && fit.reach <= .5); /* the glow is eleven passes: the last thing a weak phone gives up */ if (lite) world.reach = fit.reach; world.trim(c); fx.share = prof.part * (c >= 4 ? .7 : 1); }; suit();
let rebuild = false;
/** Take over a new picture setting on the spot. The scenery itself is rebuilt only in the garage, never under a running race. */
function picture() {
  if (coarse && lite === (opts.gfx === 'high' || opts.gfx === 'ultra')) { if (state === 'menu' && !net.role) location.reload(); return; } // phones: these two need the other build of the whole game
  prof = PROFILES[opts.gfx] || suits; const q = quality; quality = prof.q; if (world.detail(prof)) rebuild = true; if (q !== quality) { post.dispose(); post = makePost(renderer, scene, cam, quality); }
  if (auto()) Object.assign(fit, { eco: lite ? 2 : 0, k: 1 }, lite && { reach: 1 }); manual(); tune = makeTuner(fit, low); fly(); frames = 0; acc = []; maxPr = budget(); suit(); refit = true; if (state === 'menu' && rebuild) setArena(arena);
}

/* ---------- state ---------- */
let prev = performance.now(); // first, because switching tabs while the game loads already sets it
let state = 'menu', busy = true, race = null, mine = null, views = new Map(), trails = new Map(), tags = new Map(), pre = 0, clock = 0, lastPos = 0, shownN = 0, sendT = 0, rush = 0, shake = 0, dragging = false, resultsAt = 0, waiting = false;
let room3 = null, show = null, man = null, lobbyViews = [], dirty = true, camYaw = 0, fov = 60; const camP = V(), camL = V(), DUST = { coast: '#a89c7c', canyon: '#c98a5c', frost: '#eef3fa', harbor: '#8a8c90', bay: '#98948c', pit: '#b08f6c', neon: '#7d8088' };

/** Load a car and build its shaders out of sight, so it appears finished and in one step. */
async function warm(v) {
  await v.done; let p; renderer.setRenderTarget(post.comp.renderTarget1); try { p = renderer.compileAsync(v.root, cam, scene); } finally { renderer.setRenderTarget(null); } await p;
}
/** Keep finished shaders for the whole visit. three.js throws one away with the last car that used it, and building it again is most of the wait before a race. */
const hold = () => { for (const p of renderer.info.programs) if (!p.held && !/^\d/.test(p.cacheKey)) { /* own shaders get a new number each time, so an old one would never be found again */ p.held = true; p.usedTimes++; } };
/** Draw everything that is still hidden once, eight dots wide: a graphics chip does its real work at the first use, and that must not be the first blast of a race. */
function rehearse(roots) {
  const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: lite ? 0 : 2 }), seen = []; for (const r of roots) scene.add(r); scene.traverse(o => { if (!o.visible || o.frustumCulled) { seen.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; } });
  try { renderer.setRenderTarget(rt); renderer.render(scene, cam); } finally { renderer.setRenderTarget(null); for (const [o, v, f] of seen) { o.visible = v; o.frustumCulled = f; } for (const r of roots) r.removeFromParent(); rt.dispose(); }
}
/** The next race made ready while you are still in the garage: its bots are drawn early and their cars and shaders built one at a time. */
let ahead = null, spare = null; const HOW = c => ({ lod: c !== cfg, scraps: combat.scraps, simple: c !== cfg && (lite || !quality) });
function prepare() {
  const n = carsFor(play, 1) - 1, key = [arena, n, quality].join(); if (net.role || building || world.id !== arena) return; if (ahead?.key !== key) { scrap(); ahead = { key, bots: fillBots([{ id: 0, cfg }], n + 1).slice(1), views: new Map() }; }
  const mine0 = ahead, next = async () => {
    if (ahead !== mine0 || state !== 'menu') return; const c = [cfg, ...mine0.bots.map(b => b.cfg)].find(c => !mine0.views.has(c)); if (!c) { if (mine0.all) return; mine0.all = true; const t = new fx.Trail(cfg.trail), s = tag('Rival', true); scene.add(s); s.visible = false; try { await warm({ root: scene }); hold(); if (ahead === mine0 && state === 'menu') rehearse([...mine0.views.values()].filter(Boolean).map(v => v.root)); } finally { spare?.dispose(); spare = t; s.material.map.dispose(); s.material.dispose(); s.removeFromParent(); } return; } for (const k of mine0.views.keys()) if (k !== cfg && !mine0.bots.some(b => b.cfg === k)) { mine0.views.get(k)?.dispose(); mine0.views.delete(k); }
    mine0.views.set(c, null); try { await ready(c, c !== cfg); if (ahead !== mine0 || state !== 'menu') return mine0.views.delete(c); const v = buildCar(c, HOW(c)); mine0.views.set(c, v); await warm(v); hold(); } catch { mine0.views.delete(c); return; } mine0.t = setTimeout(next, 120); };
  clearTimeout(mine0.t); mine0.t = setTimeout(next, 900);
}
function scrap() { if (!ahead) return; clearTimeout(ahead.t); for (const v of ahead.views.values()) v?.dispose(); ahead = null; }
/** The chosen driver stands beside the car. */
async function pose() {
  const of = cfg.driver; let m = null; if (of) { await breathe(); m = buildDriver(of); m.of = of; try { await warm({ root: m }); } catch { m.dispose(); return; } }
  if (state !== 'menu') return m?.dispose(); man?.dispose(); man = m; if (m) scene.add(m);
}
let swap = null, full = false; // full: the car in the garage is cut into panels, so that it can open and lose parts. Only once somebody asks for it.
/** Put the chosen car in the garage. The old one stays until the new one is ready; choices made meanwhile are taken up next. */
const refresh = () => swap ??= (async () => {
  while (dirty && state === 'menu') {
    dirty = false; const v = buildCar(trial ? sanitize({ ...cfg, ...trial }) : cfg, { env: room3?.env, scraps: full ? combat.scraps : null }); try { await warm(v); } catch { v.dispose(); msg('That car didn\'t load. Check your internet, then pick it again.'); continue; }
    if (state !== 'menu') { v.dispose(); break; } show?.dispose(); show = v; scene.add(v.root); v.lights(.7); v.headOn(true); studio.fresh();
    if ((man?.of || 0) !== cfg.driver) await pose();
  } hold(); prepare();
})().finally(() => swap = null);

let queue = Promise.resolve(), building = false, quality0 = quality; // the quality the present scenery was built for
/** Load an arena; calls queue up so two never build at once. */
function setArena(id, own = true) {
  arena = id; if (own) { last[place(id).open ? 'field' : 'track'] = id; store.set(place(id).open ? 'field2' : 'arena2', id); } drawArenas(); return queue = queue.then(async () => {
    if (rebuild) { rebuild = false; world.stale(); } if (world.id === arena) return; const a = place(arena), last = world.id; busy = building = true; quality0 = quality; await stage('Building environment'); room3?.enter(world, false);
    for (let go = a.id; ;) try { await world.load(go); break; } catch (e) {
      note(`arena ${go}`, e); if (!await ask(`${place(go).name} didn't load.`, !!last && go !== last)) { go = arena = last; if (!venues(play.mode).some(v => v.id === last)) { play.mode = place(last).open ? 'hotPotato' : 'classic'; ui.button(); } drawArenas(); await stage('Preparing garage'); }
    }
    fx.reset(); film.reset(); fx.night(world.night); drawMap(); dirty = true; if (state === 'menu') { try { room3 ??= await createRoom(scene, renderer, tex); } catch (e) { note('garage', e); } room3?.enter(world, true); await stage('Loading vehicles'); await refresh(); } building = false; if (state !== 'load') { busy = false; veil(false); prepare(); }
  });
}

/* ---------- multiplayer ---------- */
const msg = t => { $('#msg').textContent = t; };
const net = createNet({
  lobby(p) { if (state !== 'menu' && !$('#results').hidden) choices(); if (net.arena !== arena) setArena(net.arena); ui.button(); ui.refresh(); if (state === 'menu') drawLobby(p); },
  go(roster, a, m) { if (net.role === 'guest') start(roster, a, false, m); },
  start(late, snap) { waiting = false; go(late); if (snap && late > 9 && race?.restore(snap)) snapCam = true; },
  ping(ms, n) { const t = !n ? '' : ms === null ? 'Weak connection' : `${ms} ms`; $('#ping').textContent = t; $('#ping').classList.toggle('bad', !!n && (ms === null || ms > 180)); $('#lag').textContent = t && `Connection: ${t}`; },
  states(a) { if (race) for (const s of a.slice(0, MAX)) race.unpack(s); },
  event(e) { if (e?.k === 't') { if (net.role === 'guest') race?.sync(e.t); return; } if (e?.k === 'md') { race?.mode?.heard(e); return; } const c = e && race?.get(e.id); if (!c || c.local) return; if (e.k === 'horn') horn(c); else if (e.k === 'fin') { if (!c.finish && Number.isFinite(e.t) && e.t > 0) { c.finish = e.t; onEmit('finish', c); } } else race.event(e); },
  left(id, kept) { const c = race?.get(id); if (c && !c.local) { race.adopt(c); if (!c.gone) pop(kept ? `${c.cfg.name} lost the connection. A bot drives until they're back` : `${c.cfg.name} left, a bot takes over`, 'bad'); } },
  returned(id) { const c = race?.get(id); if (c?.cover) { race.release(c); pop(`${c.cfg.name} is back`, 'good'); } },
  snap(id, late) { return race && (late || race.get(id)?.cover) ? race.snapshot() : undefined; },
  placed(s) { if (race && state === 'race' && race.restore(s)) { snapCam = true; pop('Back in. A bot kept your place', 'good'); } },
  lost(on) { $('#relink').hidden = !on; $('#relink').textContent = 'Connection lost. Looking for the room'; if (on && state === 'menu') msg('Connection lost. Looking for the room.'); else if (!on && state === 'menu') msg(''); },
  promoted(old) { helm(old); if (state === 'race') pop('The host is gone. You run the room now', 'good'); if (!$('#results').hidden) choices(); },
  demoted() { if (!race) return; race.mode?.hand(false); for (const c of race.cars) if (c !== mine && c.local) race.release(c, c.bot && !c.cover); if (!$('#results').hidden) choices(); },
  quick(id, i) { const t = QUICK[i], p = net.players.find(p => p.id === id); if (!t || !p || opts.hush && id !== net.me) return; if (state === 'race' && $('#results').hidden) pop(`${p.cfg.name}: ${t}`); else { for (const e of [$('#talk'), $('#results .quick p')]) if (e) txt(e, `${p.cfg.name}: ${t}`); } },
  back() { if (state !== 'menu') toMenu(); },
  fail(t) { if (state !== 'menu') toMenu(); drawLobby([]); msg(t); },
}, undefined, () => iceServers(import.meta.env.VITE_RELAY_URL), Object.assign((w, side) => relayLine(`${location.origin.replace(/^http/, 'ws')}/api/relay`, w, side), { only: new URLSearchParams(location.search).has('relay') })); // ?relay = never try direct play, for testing
const QUICK = ['Good race!', 'Rematch?', 'Nice move!', 'Ready!', 'That was close!', 'Revenge incoming!'], here = () => net.players.filter(p => !p.away);
/** This machine runs the bots and the rules from now on. old = who did before; the others get a moment to find us. */
function helm(old) { if (!race || net.role !== 'host') return; race.mode?.hand(true); for (const c of race.cars) if (!c.local && (c.bot || c.id === old || old === undefined && !here().some(p => p.id === c.id))) race.adopt(c); }
const invite = () => `${location.origin}${location.pathname}?room=${net.code}`;
/** How many people the host wants in the room. Two = 1v1, without bots. */
const sizes = [2, 3, 4, 5, 6].map(n => Object.assign(el('button', { type: 'button', textContent: n, onclick: () => { au.sfx('click'); net.setPlay({ ...net.play, duo: n === 2, size: n }, arena); } }), { n })); $('#size .seg').append(...sizes);
function drawLobby(players) {
  const inRoom = !!net.role; $('#home').hidden = inRoom; $('#lobby').hidden = !inRoom; document.body.classList.toggle('inroom', inRoom); if (inRoom && $('#rc').textContent !== net.code) $('#menu').scrollTop = $('#play').scrollTop = 0; drawArenas(); const was = lobbyViews; lobbyViews = []; if (!inRoom) { ui.button(); return was.forEach(drop); } $('#lobby .hint').textContent = net.play.duo ? '1v1: only one friend can join, no bots.' : `Room for ${net.play.size}, you included${net.play.bots ? '' : ', no bots'}. Only people with this code or link can join.`;
  const host = net.role === 'host', ok = players.length > 0; $('#rc').textContent = ok ? net.code : host ? 'Opening' : 'Joining'; $('#lag').textContent = ok ? $('#lag').textContent.replace(/^(?!Connection).*/, '') : host ? 'Contacting the matchmaking server' : `Looking for room ${net.code}`; $('#copy').hidden = !ok; $('#start').hidden = !host || !ok; $('#rdy').hidden = host || !ok; { const l = players.filter(p => p.id !== net.host_ && !p.away), r = l.filter(p => p.ready).length, m = players.find(p => p.id === net.me), no = problem(net.play, here().length); $('#start').disabled = !!no; $('#start').textContent = l.length && r < l.length ? `Start (${r} of ${l.length} ready)` : 'Start'; $('#rdy').setAttribute('aria-pressed', !!m?.ready); $('#rdy').textContent = m?.ready ? 'Ready. Press to undo' : 'I am ready'; if (host && ok) msg(no); } $('#wait').hidden = host || !ok;
  $('#size').hidden = !host || !ok; for (const b of sizes) { b.setAttribute('aria-pressed', b.n === net.play.size); b.disabled = b.n < players.length; }
  $('#slots').replaceChildren(...Array.from({ length: Math.max(net.play.size, players.length) }, (_, i) => { const p = players[i]; return el('li', { className: (p ? 'on' : '') + (p && (p.ready || p.id === net.host_) ? ' rdy' : '') }, ...(p ? [avatar(el('i', { ariaHidden: 'true', className: p.cfg.photo ? 'person' : '' }), p.cfg, p.cfg.body)] : []), el('span', { textContent: p ? p.cfg.name + (p.id === net.me ? ' (you)' : p.id === net.host_ ? ' (host)' : '') : 'Open place' }), el('small', { textContent: !p ? '' : p.away ? 'Lost the connection, place kept' : [p.vote && `wants ${modeOf(p.vote).name}`, p.id !== net.host_ && (p.ready ? 'ready' : 'not ready'), p.id !== net.host_ && p.ms ? `${p.ms} ms` : ''].filter(Boolean).join(', ') })); }));
  lobbyViews = players.filter(p => p.id !== net.me).map((p, i) => { // only a friend who changed something gets a new car
    const key = JSON.stringify(p.cfg), old = was.find(v => v.id === p.id); if (old?.key === key) { old.i = i; return old; }
    const v = Object.assign(buildCar(p.cfg, { lod: true, env: room3?.env }), { i, id: p.id, key, last: old }); warm(v).catch(() => {}).then(() => { if (!lobbyViews.includes(v)) return; if (v.last) drop(v.last); v.last = null; scene.add(v.root); }); return v;
  });
  for (const v of was) if (!lobbyViews.some(n => n === v || n.last === v)) drop(v);
}
function drop(v) { if (v.last) drop(v.last); v.dispose(); }

/* ---------- race flow ---------- */
const fillBots = (list, n) => { const names = new Set(list.map(p => p.cfg.name)); for (let id = 0; list.length < n; id++) { if (list.some(p => p.id === id)) continue; let c; do c = botCfg(); while (names.has(c.name)); names.add(c.name); list.push({ id, cfg: c, bot: true }); } return list; };
const P = () => net.role ? net.play : play, anywhere = () => { const p = P(), l = venues(p.mode).filter(a => a.id !== arena || venues(p.mode).length < 2); return p.random ? pick(l).id : fitting(p.mode, arena); };
function solo() { if (net.role) return net.role === 'host' && hostStart(); const n = carsFor(play, 1); if (problem(play, 1)) return ui.open(); const r = ahead?.bots.length === n - 1 ? [{ id: 0, cfg }, ...ahead.bots.map(b => ({ ...b }))] : fillBots([{ id: 0, cfg }], n), me = r.shift(); r.splice(Math.min(3, r.length), 0, me); start(r, anywhere(), false, { play, match: 0, turn: turns++, series: series0() }); }
/** A career event: its own mode, arena, field and rules. Whoever has the wrong kind of car borrows one. */
function playEvent(id) {
  const e = eventOf(id); if (!e || net.role || locked(save.p, e)) return; const me = fits(e, cfg.body) ? cfg : { ...stock(e.loan, cfg.name), driver: cfg.driver, trail: cfg.trail, photo: cfg.photo }, R = RIVALS[e.rival], l = [{ id: 0, cfg: me }]; if (R) l.push({ id: 1, bot: true, mind: R.mind, cfg: { ...stock(R.car, R.call), ...R.cfg } }); fillBots(l, e.bots + 1); if (e.turn === undefined) l.splice(Math.min(3, l.length - 1), 0, l.shift());
  start(l, e.at, false, { play: cleanPlay({ mode: e.mode, bots: e.bots, level: e.level, riot: e.riot, rounds: e.rounds, events: false }), event: id, laps: e.laps, match: 0, turn: e.turn ?? turns++, series: modeOf(e.mode).series ? { round: 1, of: e.rounds, table: {} } : undefined });
}
let ledger = null, gain = null, story = null, settled = false;
/** The match is over for this player: count it, once. */
function settle() {
  const M = race?.mode, tb = M?.def.series && M.S.order && M.S.round >= M.S.of ? standings(M.S.table).map(o => o.id) : null; if (!ledger || settled || !mine) return; settled = true; const e = eventOf(round.event), r = ledger.report({ skill: Math.round(flow.total), ...(tb && { cup: tb[0] === mine.id, table: tb }) }); round.hurt = (round.hurt || 0) + r.deaths;
  gain = award(save.p, r); if (e && (!M?.def.series || tb)) story = complete(save.p, e, { ...r, deaths: round.hurt }); if (net.role) save.p.keep.met = [...new Set([...(save.p.keep.met || []), ...race.cars.filter(c => !c.bot && c !== mine).map(c => c.cfg.name)])].slice(-12); save.touch(); drawNav();
  if (online.on && online.me) { const t = race.track.def.id, lap = save.p.laps[t], bits = Object.values(save.p.career.ev).reduce((n, m) => n + (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), 0); online.sync(); online.record('level', levelOf(save.p.xp).level, cfg.body); if (bits) online.record('stars', bits, cfg.body); if (lap) online.record('lap:' + t, lap, cfg.body); }
}
const series0 = () => modeOf(P().mode).series ? { round: 1, of: P().rounds, table: {} } : undefined;
function hostStart(roster, a = anywhere(), series = series0()) { const r = Array.isArray(roster) ? roster : fillBots(here().map(p => ({ ...p })), carsFor(net.play, here().length)); if (problem(net.play, here().length)) return ui.open(); if (a !== net.arena) net.setArena(a); const m = { play: net.play, turn: turns++, series }; m.match = net.go(r, m); start(r, a, false, m); }
/** The next race of a cup: same drivers, points carried over, next arena. Whoever left is driven by a bot. */
function nextRound() { const S = race.mode.S, l = venues('grandPrix'), a = P().random ? anywhere() : l[(l.findIndex(x => x.id === world.id) + 1) % l.length].id, s = { round: S.round + 1, of: S.of, table: S.table }, r = grid.map(p => ({ ...p, bot: p.bot || !!net.role && !here().some(q => q.id === p.id) })); net.role ? hostStart(r, a, s) : start(r, a, false, { ...round, series: s }); }
function clearRace() { if (mine && (mine.finish || mine.gone || race.mode?.S.over)) settle(); ledger = gain = story = null; settled = false; delete results.g; combat.clear(); director.reset(); modeFx.clear(); ui.clear(); ui.tip(null); beat.reset(); focus = null; goneAt = wonBy = 0; $('#watch').hidden = $('#aim').hidden = true; document.body.classList.remove('watching'); for (const v of views.values()) v.dispose(); for (const t of trails.values()) t.dispose(); for (const t of tags.values()) { t.material.map.dispose(); t.material.dispose(); t.removeFromParent(); } views = new Map(); trails = new Map(); tags = new Map(); race?.free(); race = mine = null; lab.end(); skyFx.stop(); eventFx.clear(); world.climate(null); dusk = skyNow = null; au.quiet(); au.duck(.3); fx.reset(); efk.clear(); beam.intensity = 0; film.reset(); pace = 1; shake = rush = resultsAt = 0; abil.clear(); }
let grid = null, quick = false, round = null, focus = null, goneAt = 0, wonBy = 0;
async function start(roster, a, again = false, m = round) {
  if (state === 'load') return; state = 'load'; grid = roster; quick = again; round = m || { play }; menus.close(); ui.close(); clearInput(); waiting = true; studio.rest(); photo.close(); hub.close(); const token = start.n = (start.n || 0) + 1, gone = () => token !== start.n || state !== 'load'; await setArena(a, !round.event); if (gone()) return; if (world.id !== a) return quit();
  busy = true; await stage('Loading vehicles'); if (gone()) return; clearRace(); show?.dispose(); man?.dispose(); show = man = null; lobbyViews.forEach(drop); lobbyViews = []; $('#menu').hidden = $('#results').hidden = true; room3.enter(world, false); document.activeElement?.blur();
  const guest = net.role === 'guest', me = net.role ? net.me : 0, list = roster.map(p => ({ ...p, cfg: sanitize(p.cfg) })), T = world.track;
  for (;;) try { await Promise.all(list.map(p => ready(p.cfg, p.id !== me))); break; } catch { if (gone()) return; if (!await ask('A car didn\'t load.', true)) return quit(); if (gone()) return; } if (gone()) return;
  await stage('Preparing physics'); if (gone()) return;
  race = new Race(T, list.map((p, i) => newCar(p.id, p.cfg, i, guest ? p.id === me : p.id === me || p.bot, !!p.bot)), { emit: onEmit, send: e => net.role && net.event(e), props: T.props, ...raceOptions(round, !guest) }); mine = race.get(me); for (const p of list) if (p.mind) { const a = race.get(p.id).ai; a.mind = MINDS[p.mind]; a.adapt = p.mind === 'adaptive'; } ledger = createLedger(race, mine, { mode: round.play.mode, at: world.id, event: round.event }); if (round.lab && !net.role) { ledger = null; lab.begin(race, round.lab); } $('#tl .face')?.remove(); if (mine?.cfg.driver || mine?.cfg.photo.length > 9) $('#tl').prepend(face(mine.cfg)); tune = makeTuner(fit, low); if (auto() && (pilot ? (fly(), true) : brighten(fit))) { suit(); refit = true; } frames = 0; acc = []; if (guest && net.role === 'host') helm(); else if (!guest && net.role === 'guest') { race.mode?.hand(false); for (const c of race.cars) if (c !== mine && c.local) race.release(c, c.bot); } if (!mine) { busy = false; veil(false); return toMenu(); } wheel.firstElementChild.innerHTML = wheelArt(mine.cfg.body);
  await stage('Preparing opponents'); if (gone()) return;
  const built = ahead?.key.startsWith(world.id + ',') && !again ? new Map([...ahead.views].filter(e => e[1]).map(([c, v]) => [(c === cfg) + JSON.stringify(sanitize(c)), v])) : new Map();
  for (const c of race.cars) { const k = (c === mine) + JSON.stringify(c.cfg), v = built.get(k) || buildCar(c.cfg, { lod: c !== mine, scraps: combat.scraps, simple: c !== mine && (lite || !quality) }); if (built.delete(k)) for (const [q, w] of ahead.views) if (w === v) ahead.views.delete(q); scene.add(v.root); views.set(c.id, v); v.headOn(world.night); v.lights(world.night ? .75 : .15); trails.set(c.id, new fx.Trail(c.cfg.trail)); if (c !== mine) { const t = tag(c.cfg.name, c.bot); tags.set(c.id, t); scene.add(t); } }
  scrap(); await Promise.all([...views.values()].map(v => v.done)); if (gone()) return; combat.start(race, mine, views); modeFx.start(race, mine); await stage('Compiling shaders'); if (gone()) return; race.tick(1 / 60); draw(0); // settle on the wheels, then build every shader before the lights go out
  try { renderer.setRenderTarget(post.comp.renderTarget1); await renderer.compileAsync(scene, cam); } catch { /* shaders then compile on first use */ } renderer.setRenderTarget(null); hold(); if (gone()) return;
  if (net.role) { veil(true, 'Ready. Waiting for your friends to load'); net.ready(); } else { veil(true, 'Ready to race'); go(); }
}
function go(late = 0) {
  if (!race || state !== 'load') return; state = 'race'; document.body.classList.toggle('noriot', !race.rules.riot); document.body.classList.toggle('arena', !!world.track.open); busy = false; requestAnimationFrame(() => requestAnimationFrame(() => { veil(false); performance.mark('stage:shown'); })); /* the first frames are slow, keep them behind the loading screen */ pre = quick ? 3.4 : Math.max(.05, 9.2 - late); race.t = Math.max(0, late - 9.2); lastPos = lapWas = 0; gate = null; $('#lap').classList.remove('fin'); shownN = 9; resultsAt = 0; camYaw = mine.h; clearInput(); prev = performance.now(); $('#hud').hidden = false; fitHud(opts.hud); $('#keys').classList.remove('off'); $('#pops').replaceChildren(); flow.reset(); wonT = 0; archAt = null; jumped = front = 0; world.bay?.reset(); document.body.classList.add('racing'); if (!quick) { document.body.classList.add('cine'); if (!round.event) big(place(world.id).name, 2600); const d = modeOf(round.play.mode), seen = store.get('seen', []); if (round.event) intro(eventOf(round.event)); else if (d.id !== 'classic' && !seen.includes(d.id)) { ui.tip(d); store.set('seen', [...seen, d.id]); } } au.duck(.2); au.station(world.night); drawSkills();
}
/** Who and what this event is about, over the opening pictures. */
function intro(e) { const t = $('#tip'), R = RIVALS[e.rival]; t.className = 'ev'; t.replaceChildren(...[R && el('div', { className: 'say' }, el('i', { innerHTML: portrait(R) }), el('div', {}, el('b', { textContent: `${R.n}, "${R.call}"` }), el('q', { textContent: R.intro.join(' ') }))), el('h2', { textContent: e.name }), el('ul', { className: 'goals' }, ...goalsOf(e).map(g => el('li', {}, el('span', { textContent: g.say })))), e.teach && el('p', { textContent: e.teach }), el('small', { textContent: coarse ? 'Tap to start' : 'Enter to start' })].filter(Boolean)); t.hidden = false; }
/** The three goals while you drive, ticked as they stand. */
let goalT = 0; function drawGoals(dt) { const e = eventOf(round.event), u = $('#goals'); u.hidden = !e; if (!e || (goalT -= dt) > 0) return; goalT = .5; const r = ledger.report(), G = goalsOf(e); if (u.children.length !== G.length || u.dataset.e !== e.id) { u.dataset.e = e.id; u.replaceChildren(...G.map(g => el('li', { textContent: g.say }))); } G.forEach((g, i) => { u.children[i].className = race.live && g.ok(r, { rival: 1 }) ? 'on' : ''; }); }
/** Name, level and what is new, in the garage. */
function drawNav() { const p = save.p, L = levelOf(p.xp), b = $('#nav .me'), n = p.newItems.length, e = nextEvent(p); avatar(b.firstElementChild, cfg, p.avatar); b.classList.toggle('person', !!cfg.photo); b.style.background = bannerOf(p); b.querySelector('b').textContent = cfg.name; b.querySelector('small').textContent = titleText(p.title); b.querySelector('em').textContent = L.level; b.setAttribute('aria-label', `Profile: ${cfg.name}, level ${L.level}`); $('#nav [data-t=collection]').textContent = n ? `Collection (${n})` : 'Collection'; $('#nav [data-t=career]').replaceChildren('Career', el('small', { textContent: `${e.id} ${e.name}` })); }
function toMenu() { const ev = round?.event; menus.close(); world.bay?.reset(); start.n = (start.n || 0) + 1; clearRace(); round = round && { play: round.play }; state = 'menu'; waiting = false; dirty = true; busy = building; if (!building) { veil(false); if (rebuild) setArena(arena); } world.lights(0); room3?.enter(world, true); if (ev) { const a = fitting(play.mode, last[modeOf(play.mode).on]); if (a !== world.id) setArena(a); else arena = a; } drawNav(); drawGarage(); drawCard(); $('#menu').hidden = false; $('#hud').hidden = $('#results').hidden = true; document.body.classList.remove('racing', 'cine'); drawLobby(net.role ? net.players : []); $('#big').className = ''; if (ev) hub.open('career', gone1); gone1 = ''; } let gone1 = '';
function quit() { if (net.role) { net.leave(); $('#ping').textContent = ''; } toMenu(); msg(''); }

const flow = createFlow(), nf = n => Math.round(n).toLocaleString('en-US'); let won = 0, wonT = 0, lapWas = 0, gate = null;
/** The running skill chain, or the points just banked. */
function drawFlow(dt) {
  const got = flow.tick(dt, mine, race.cars, world.track.wrap, race.live && !mine.finish); if (got) { won = got; wonT = 1.5; race.riot.chain(mine, got); au.sfx('bank', Math.min(1, got / 4000)); } wonT -= dt; const e = $('#flow'), on = flow.pts > 25; e.hidden = !on && wonT <= 0; e.classList.toggle('won', !on); if (e.hidden) return;
  txt(e.children[0], on ? flow.name : 'Banked'); txt(e.children[1], on ? nf(flow.pts) : `+${nf(won)}`); txt(e.children[2], on ? `×${flow.mult}` : ''); e.children[3].style.transform = `scaleX(${on ? cl(flow.t / 2.6, 0, 1) : 0})`;
}
const ORD = ['st', 'nd', 'rd', 'th', 'th', 'th'];
function pop(t, k = '') { const p = el('div', { className: k, textContent: t }); $('#pops').append(p); setTimeout(() => p.remove(), 1700); while ($('#pops').children.length > 3) $('#pops').firstChild.remove(); return p; }
/** Slow motion only when nobody else is waiting for you. */
let jumped = 0, front = 0, hitAt = -9; const quakeHook = { sfx: (k, v) => au.sfx(k, v), say: (t, k) => pop(t, k), kick: v => { shake = Math.max(shake, v); }, boom: (x, y, z) => { const d = Math.hypot(x - cam.position.x, z - cam.position.z); au.sfx('boom', cl(1.1 - d / 330, .15, 1)); } };
const slowmo = (k, t) => { if (!net.role && state === 'race') { film.slow(k, t); if (!calm) au.sfx('slow'); } };
function big(t, ms = 900) { const b = $('#big'); b.textContent = t; b.className = ''; void b.offsetWidth; b.className = `on${t.length > 12 ? ' long' : ''}${race?.live && race.t > 2 && !race.mode?.S.over ? ' mid' : ''}`; /* while you drive it stays clear of the road */ b.style.animationDuration = ms + 'ms'; }
function horn(c) { if (mine && Math.hypot(c.x - mine.x, c.z - mine.z) < 60) au.horn(c.cfg.body); }
const EFK = { shock: ['blow', 1.1, .3], emp: ['thunder', .13, 1.2, 1], repair: ['cure', .8, .2, 1], warp: ['light', .8, 0] }; // effect, size, height, follows the car
const near = id => { const c = race.get(id), f = focus || mine; return c ? cl(1 - Math.hypot(c.x - f.x, c.z - f.z) / 110, 0, 1) : 0; }, beat = createBeat();
/** The mode has decided something. */
function onMode(d) {
  const M = race.mode, a = race.get(d.id), b = race.get(d.by); if (d.k === 'end') { resultsAt = clock + 3.4; wonBy = clock; focus = d.win.includes(mine.id) && !mine.gone ? mine : race.get(d.win.find(id => !race.get(id)?.gone)) || focus || mine; ui.tip(null); $('#offer').hidden = true; if (d.win.length) { const boss = d.team === 'hunt' && M.def.id === 'juggernaut' ? race.get(M.S.boss) : null, sole = d.win.length === 1; combat.mark(sole ? `${race.get(d.win[0]).cfg.name} wins it` : d.why, boss ? 135 : sole && M.def.id === 'lastEngine' ? 120 : 65, boss || race.get(d.win[0])); } slowmo(.4, .8); }
  else if (d.k === 'bang') combat.mark(`The bomb gets ${a.cfg.name}`, 90 + (a === mine ? 15 : 0), a, race.get(M.S.from) || a); else if (d.k === 'pass' && M.S.boom - M.S.t < 3) combat.mark(`${b.cfg.name} hands it over in time`, 110 + (b === mine ? 30 : 0), b, a); else if (d.k === 'dead' && a && M.def.id === 'elimination' && M.alive.length === 1) combat.mark('The last cut', 80, a); else if (d.k === 'dead' && d.out) combat.mark(`${a.cfg.name} gets away`, 85, a); else if (d.k === 'slam') combat.mark('The Juggernaut strikes', 50, race.get(M.S.boss)); else if (d.k === 'inf' && b) combat.mark(`${b.cfg.name} infects ${a.cfg.name}`, 60 + (b === mine ? 25 : 0), b, a);
  if (combat.playing) return; modeCall(M, d, { pop, big, sfx: au.sfx, say: au.say, kick: v => { shake = Math.max(shake, v); }, me: mine, near, name: id => race.get(id)?.cfg.name || 'Someone', blast: id => { const c = race.get(id); if (c) onEmit('wreck', c); }, quake: () => { const c = race.get(M.S.boss); fx.ring(c.x, c.y, c.z, '#ff5a30', 15, .5); fx.puff(c.x, c.y, c.z, DUST[world.base], 40); efk.play('blow', c.x, c.y + .3, c.z, { s: 1.4 }); } });
}
/** Something is happening to the track: say what, and which side stays free, while there is time to react. */
function onEvent({ e, p, late }) {
  const E = EVENTS[e.k], d = world.track.wrap(e.s - mine.s), close = d > -30 && d < 420; if (p === 'warn') { pop(`${E.n}! ${E.say}`, 'bad'); if (close) { big(e.side > 0 ? 'Keep left' : 'Keep right', 1600); au.say(e.side > 0 ? 'Keep left' : 'Keep right'); } au.sfx('zap', .4); rumble(1.2, .25 + (close ? .35 : 0)); }
  else if (p === 'on' && !late) { rumble(2.6, close ? 1 : .35); if (Math.abs(d) < 90) shake = Math.max(shake, .5 * (1 - Math.abs(d) / 90)); }
}
/** A low roll through the ground. */
function rumble(s, a) { const k = kit(); if (!k || paused) return; const t = k.ac.currentTime; k.sweep('lowpass', 420, 50, .8, .15, s, a, t); k.tone('sine', 48, 30, s * .8, a * .6, t); }
function onEmit(k, c, d, info) {
  if (!mine) return; if (k === 'event') return onEvent(d); if (k === 'smash') { const m = Math.hypot(d.x - mine.x, d.z - mine.z); if (m < 140) fx.splinters(d, c); if (m < 70) au.sfx('crate', Math.min(1, 14 / (m + 8))); return; } if (k === 'route') { drawMap(); if (race.t > 1) pop(d ? `${world.track.route.n} is open` : `${world.track.route.n} is shut`, d ? 'good' : 'bad'); return; } if (!combat.playing) ledger?.note(k, c, d, info); if (k === 'mode') return onMode(d); if (k === 'drop') { if (c === mine && !combat.playing) { au.sfx('box'); pop(looted(d), 'good'); } fx.ring(d.x, d.y + .8, d.z, '#7fe08a', 3, .4); return; } const told = combat.emit(k, c, d, info); if (told && c === mine) flow.add('Takedown', 600); if (told || combat.playing && !/^(crash|fixed)$/.test(k)) return; const me = c === mine, dist = Math.hypot(c.x - mine.x, c.z - mine.z), near = dist < 75, loud = cl(1 - dist / 75, 0, 1), far = cl(1 - dist / 260, 0, 1) ** 1.5, v = views.get(c.id), kick = a => { shake = Math.max(shake, a); };
  if (k === 'crash') { if (me && d.a > 12 && flow.drop() > 60) pop('Chain lost', 'bad'); if (me && d.a > 17 && !c.out) film.ripple(c.x, c.y, c.z, .02, .35); v?.dent(d.d, d.a); if (near && !combat.playing) { fx.debris(c, d.d, Math.min(16, 3 + d.a * .5)); au.sfx('crash', Math.min(1, d.a / 24) * loud); if (d.a > 17) au.sfx('glass'); } if (me && clock - hitAt > .3) { kick(Math.min(.8, d.a / 28)); hitAt = clock; } }
  else if (k === 'wreck') { if (me) flow.drop(); film.blast(c.x, c.y, c.z, me ? 1 : near ? loud : 0, c); if (me) slowmo(.3, .9); if (far) au.sfx('boom', far); if (!me) kick(far * .55); if (me) { kick(1); pop('Wrecked. Rebuilding', 'bad'); } } else if (k === 'boom') { film.blast(c.x, c.y, c.z, me ? 1 : near ? loud : 0, c); if (far) au.sfx('boom', far); if (!me) kick(far * .55); if (me) kick(.8); if (d === mine.id && !me) abil.say(c.shield > 0 || c.ghost > 0 ? 'Missile stopped' : 'Direct hit', c.cfg.name, 'missile', c.shield > 0 || c.ghost > 0 ? 'bad' : 'good'); }
  else if (k === 'reset') { fx.ring(c.x, c.y, c.z, '#cfe6ff', 4, .4); }
  else if (k === 'land') { v?.land(d.t); if (near && d.t > .5) { fx.puff(c.x, c.y, c.z, DUST[world.base]); au.sfx('land'); } if (me) { kick(Math.min(.5, d.t * .4)); if (d.t > .6 && race.live && !mine.finish) flow.add('Big air', d.t * 320); } }
  else if (k === 'pad' && me) { au.sfx('pad'); kick(.12); } else if (k === 'orb') { fx.take(d, c, me); if (me) au.sfx('core'); }
  else if (k === 'pick' && me) { const s = SKILLS[c.item]; au.sfx('equip'); drawSkills(); abil.say(picking() === 'auto' ? `${s.n} · Auto` : coarse ? `${s.n} · Tap to use` : `${s.n} equipped`, s.d, c.item); }
  else if (k === 'spare') { if (me) { const n = Math.round(d * 100); abil.say('Ability slot full', n > 0 ? `Nitro +${n}%` : 'Nitro is full too', 'nitro'); } }
  else if (k === 'healed') { if (me && d >= 1) abil.say('Repair', `+${Math.round(d)} HP`, 'repair', 'good'); }
  else if (k === 'blocked') { const o = race.get(d), a = o && o !== c ? Math.atan2(o.x - c.x, o.z - c.z) - c.h : 0; v?.struck(Math.sin(a), Math.cos(a)); fx.ring(c.x, c.y + .4, c.z, '#3fa9ff', 5, .4); if (me) { au.sfx('block'); abil.flash('Blocked it'); abil.say('Hit blocked', d >= 0 && race.get(d) && d !== c.id ? `${race.get(d).cfg.name} got nothing` : 'The shield took it', 'shield', 'good'); } else if (d === mine.id) { au.sfx('block', .6); abil.say('Blocked', `${c.cfg.name} has a shield`, 'shield', 'bad'); } }
  else if (k === 'slam') { if (near) au.sfx('surge'); } else if (k === 'slammed') { efk.play('hit', (c.x + d.x) / 2, c.y + .8, (c.z + d.z) / 2, { s: .5 }); fx.sparks((c.x + d.x) / 2, c.y + .7, (c.z + d.z) / 2, 40, '#ffc060', 13); if (d === mine) { flow.add('Slam', 250); kick(.45); pop(`Slammed ${c.cfg.name}`, 'good'); } if (me) { kick(.8); pop(`${d.cfg.name} slammed you`, 'bad'); } }
  else if (k === 'can') { fx.ring(d.x, d.y + .6, d.z, '#ff4a2a', 2.6, .35); if (me) { au.sfx('box'); pop('Petrol: nitro refilled', 'good'); } }
  else if (k === 'zone') { if (me) { au.sfx('spin'); pop({ ice: 'Black ice!', snow: 'Loose snow!', mud: 'Mud!', water: 'Aquaplaning!', sand: 'Deep sand!' }[d], 'bad'); } } else if (k === 'gust') pop('Crosswind!', 'bad'); else if (k === 'zapped') { if (near) film.bolt(c.x, c.loc.y, c.z, '#7fe4ff'); if (me) { hits('emp'); pop(`Engine cut by ${d.cfg.name}`, 'bad'); } else if (d === mine) abil.say('Engine cut', c.cfg.name, 'emp', 'good'); } else if (k === 'slip') { if (me) { hits('oil'); pop('Oil!', 'bad'); } else if (d === mine.id) abil.say('Slipped on your oil', c.cfg.name, 'oil', 'good'); } else if (k === 'warp') fx.sparks(c.x, c.y + 1, c.z, 30, '#b98cff', 12);
  else if (k === 'skill') { const s = SKILLS[d.k]; if (near) starts(d.k, me ? 1 : loud * .7); if (d.k === 'leap') v?.land(1); if (dist < 160) film.skill(c, d.k, s.c, me, d.sig); if (me) { au.sfx('power'); kick(d.k === 'titan' ? .7 : d.sig ? .4 : .22); fov += d.sig ? 9 : 5; } fx.ring(c.x, c.y, c.z, s.c, d.k === 'shock' ? 26 : 5, d.k === 'shock' ? .7 : .45); if (d.k === 'shock') { fx.puff(c.x, c.y, c.z, DUST[world.base], 30); if (dist < 30) kick(.5); } if (d.k === 'repair') onEmit('fixed', c); const e = EFK[d.k]; if (e && dist < 120) efk.play(e[0], c.x, c.y + e[2], c.z, { s: e[1], car: e[3] && c, y: e[2] }); if (me) { drawSkills(); abil.began(d.k, d.sig); if (d.sig) pop(c.st.abn, 'sig').style.setProperty('--c', s.c); if (d.k !== 'repair') { const l = LASTS[d.k], o = d.to >= 0 && race.get(d.to), n = d.k === 'shock' || d.k === 'emp' ? race.reach(c, d.k).length : -1; abil.say(l && d.k !== 'grapple' ? `${s.n} active` : s.n, o ? `Going for ${o.cfg.name}` : 'to' in d ? 'Nobody to aim at' : n >= 0 ? n ? `Reaches ${n} rival${n > 1 ? 's' : ''}` : 'Nobody in range' : l ? `${c[l[0]].toFixed(1)} seconds` : s.d, d.k); } else if (d.up < 1) abil.say('Repair', 'The car was already whole', 'repair'); } }
  else if (k === 'finish') { if (me && flow.pts) flow.bank(); if (me) { const T = world.track; gate = T.open ? null : T.at(c.s + 24, (c.loc.lat > 0 ? -1 : 1) * T.half * .92); slowmo(.38, .8); const was = race; fx.victory(+save.p.victory.split(':')[1] || 0, c.x, c.y + 3, c.z, lite ? 110 : 260, (s, f) => s ? setTimeout(() => { if (race === was) f(); }, s * 1000) : f()); if (save.p.victory === 'victory:4') au.sfx('boom', .5); } else fx.confetti(c.x, c.y + 3, c.z, 60); if (me) { const r = race.rank().indexOf(c); big(r ? `${r + 1}${ORD[r]} place` : 'Winner', 2600); au.sfx('win'); au.say(r === 0 ? 'You win!' : r < 3 ? 'On the podium' : 'Race finished'); resultsAt = clock + 4.2; ui.tip(null); $('#offer').hidden = true; } }
}
function tag(name, bot) { const c = document.createElement('canvas'); c.width = 512; c.height = 80; const x = c.getContext('2d'); x.font = '600 50px "Barlow Condensed"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#000'; x.shadowBlur = 9; x.fillStyle = bot ? '#f0eee8' : '#ffcf5a'; for (let i = 0; i < 2; i++) x.fillText(name, 256, 42, 480); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: m, transparent: true, depthWrite: false, fog: false, color: new THREE.Color('#fff').multiplyScalar(world.night ? 1 : 1.6) })); s.renderOrder = 7; return s; }

/* ---------- garage UI ---------- */
const SHEET = { cars: [6, 6], finish: [5, 5], parts: [5, 5], arenas: [4, 2], fields: [2, 1], drivers: [4, 2] }; // baked preview sheets: columns, rows
const pic = (e, sheet, i) => { const [c, r] = SHEET[sheet]; Object.assign(e.style, { backgroundImage: `url(${base}thumbs/${sheet}.webp)`, backgroundSize: `${c * 100}% ${r * 100}%`, backgroundPosition: `${c > 1 ? i % c / (c - 1) * 100 : 0}% ${r > 1 ? Math.floor(i / c) / (r - 1) * 100 : 0}%` }); return e; };
function drawArenas() { const list = venues(P().mode); $('#arenas').classList.toggle('two', list.length === 2); $('#arenas').replaceChildren(...list.map((a, i) => { const b = pic(el('button', { title: `${LEVELS[a.level]}: ${a.line}`, disabled: net.role === 'guest', onclick: () => { au.unlock(); au.sfx('click'); if (net.role) net.setArena(a.id); setArena(a.id); } }, el('span', { textContent: a.name }), el('i', { className: 'l' + a.level, textContent: LEVELS[a.level] })), a.open ? 'fields' : 'arenas', i); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', a.id === arena); return b; })); $('#risk').textContent = place(arena).line; }
const skyFx = createSkyFx(scene), eventFx = createEventFx(scene, { spawn: (...a) => fx.spawn(...a), patch }), modeFx = createModeFx(scene, fx, () => calm), ui = createModeUi({ at: () => arena, play: P, set: p => { play = { ...p, duo: false, size: 6, bots: net.role ? play.bots : p.bots }; /* size and bots of a room belong to that room only */ store.set('play', play); const a = fitting(p.mode, last[modeOf(p.mode).on] || arena); if (net.role === 'host') net.setPlay(p, a); ui.button(); state === 'menu' ? setArena(a) : arena = a; if (net.role && state === 'menu') drawLobby(net.players); }, role: () => net.role, people: () => net.role ? here().length : 1, click: () => { au.unlock(); au.sfx('click'); }, votes: () => net.players?.map(p => p.vote).filter(Boolean) || [], myVote: () => net.players?.find(p => p.id === net.me)?.vote || '', vote: v => net.say({ vote: v }), playing: () => state === 'race', go: () => { sideways(); solo(); } });
/** The player's photo or driver, else the given car. */ const avatar = (e, c, car) => !c.photo ? pic(e, 'cars', car) : c.photo === 'driver' ? pic(e, 'drivers', c.driver) : Object.assign(e.style, { backgroundImage: `url(${c.photo})`, backgroundSize: 'cover', backgroundPosition: 'center' }) && e;
const face = c => avatar(el('i', { className: 'face' }), { ...c, photo: c.photo || 'driver' });
const TABS = ['Cars', 'Driver', 'Paint', 'Parts', 'Shape'], SW = ['#b3121d', '#ff5a1a', '#e9b400', '#7aa82a', '#0f8a6a', '#0f5fae', '#5b2fc4', '#d9486e', '#f1efe8', '#6d7680', '#14161a']; let tab = 0;
function change(o) { cfg = wearable(save.p, sanitize({ ...cfg, ...o })); store.set('car3', cfg); drawNav(); dirty = true; drawCard(); if (net.role) { clearTimeout(change.t); change.t = setTimeout(() => net.setCfg(cfg), 250); } }
function drawCard() { const c = CARS[cfg.body], s = SKILLS[c.ab]; $('#card').replaceChildren(el('h2', { innerHTML: `<svg viewBox="0 0 200 200" role="img" aria-label="Its steering wheel">${wheelArt(cfg.body)}</svg>` }, c.name), el('p', { textContent: `${c.line}. ${VOICES[cfg.body].note}.` }), el('dl', {}, ...[['Top speed', c.sp], ['Acceleration', c.ac], ['Grip', c.gr], ['Toughness', c.ma]].map(([n, v]) => { const i = el('i'); i.style.width = v + '%'; return el('div', {}, el('dt', { textContent: n }), el('dd', { ariaLabel: `${v} of 100` }, i)); })), el('p', { className: 'abl' }, el('i', { innerHTML: icon(c.ab), style: `color:${s.c}` }), el('b', { textContent: c.abn }), `: ${abilityText(c).charAt(0).toLowerCase() + abilityText(c).slice(1)}`)); }
function drawGarage() {
  $('#tabs').replaceChildren(...TABS.map((t, i) => { const b = el('button', { textContent: t, onclick: () => { tab = i; drawGarage(); $('#panel').scrollTop = 0; $('#tabs').children[i].focus(); } }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === tab); return b; }));
  const tile = (name, on, act, sheet, i) => { const b = el('button', { onclick: () => { au.unlock(); au.sfx('click'); act(); const y = $('#panel').scrollTop, n = [...$('#panel').querySelectorAll('.grid button')].indexOf(b); drawGarage(); $('#panel').scrollTop = y; $('#panel').querySelectorAll('.grid button')[n]?.focus({ preventScroll: true }); } }, ...(sheet ? [pic(el('i'), sheet, i)] : []), el('span', { textContent: name })); b.setAttribute('aria-pressed', on); return b; };
  const block = (h, ...k) => el('div', {}, el('h3', { textContent: h }), ...k), grid = (cols, ...k) => el('div', { className: 'grid ' + (cols > 2 ? 'c3' : '') }, ...k), opts = (key, names, off, sheet = 'parts') => grid(3, ...names.map((n, i) => tile(n, cfg[key] === i, () => change({ [key]: i }), sheet, off + i)));
  const color = (key, label) => { const inp = el('input', { type: 'color', value: cfg[key], ariaLabel: label, oninput: e => change({ [key]: e.target.value }) }); return el('fieldset', {}, el('legend', { textContent: label }), el('div', { className: 'sw' }, ...SW.map(c => { const b = el('button', { title: c, onclick: () => { change({ [key]: c }); inp.value = c; } }); b.style.background = c; b.setAttribute('aria-label', `${label} ${c}`); return b; }), inp)); };
  const slide = (key, label, a, b) => el('label', { className: 'sl' }, label, el('input', { type: 'range', min: a, max: b, step: .01, value: cfg[key], oninput: e => change({ [key]: +e.target.value }) }));
  const anything = (key, what) => {
    const t = el('input', { placeholder: 'Emoji or word', maxLength: 12, value: cfg[key].startsWith('data:') ? '' : cfg[key], oninput: e => e.target.value.trim() && change({ [key]: e.target.value.trim() }) }); t.setAttribute('aria-label', `${what}: emoji or word`);
    const f = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async e => { const u = await shrink(e.target.files[0]); if (u) change({ [key]: u }); else msg('That picture didn\'t load. Try a PNG or JPG.'); } });
    return el('div', { className: 'any' }, el('p', { textContent: `Type an emoji or a word, or use any picture. It becomes your ${what}.` }), el('div', { className: 'row' }, t, el('button', { textContent: 'Use a picture', onclick: () => f.click() }), f), el('div', { className: 'emo' }, ...['🗿', '🐸', '👟', '🍔', '🐙', '🛸', '🪿', '👑'].map(q => el('button', { textContent: q, onclick: () => { t.value = q; change({ [key]: q }); } }))));
  };
  $('#panel').replaceChildren(...[
    () => CATS.map((n, k) => block(n, grid(2, ...CARS.map((c, i) => c.cat === k ? tile(c.name, cfg.body === i, () => { change({ ...stock(i, cfg.name), driver: cfg.driver, any: cfg.any, hat: cfg.hat, trail: cfg.trail }); au.rev(i); }, 'cars', i) : null).filter(Boolean)), ...(k === 4 && cfg.body === MEME0 ? [anything('any', 'car')] : []))),
    () => [block('Driver', el('p', { textContent: `${DRIVERS[cfg.driver].d}.` }), grid(3, ...DRIVERS.map((d, i) => { const t = tile(d.n, cfg.driver === i, () => change({ driver: i }), 'drivers', i); t.firstChild.style.aspectRatio = 1; return t; })))],
    () => [block('Finish', opts('finish', FINISHES, 0, 'finish')), color('paint', 'Main colour'), color('accent', 'Second colour'), color('rim', 'Wheels'), color('glow', 'Underglow'), el('button', { textContent: 'Surprise me', onclick: () => { const r = randomCfg(cfg.name); change({ ...r, body: cfg.body, driver: cfg.driver, any: cfg.any, hat: cfg.hat }); drawGarage(); } })],
    () => [block('Body kit', opts('kit', KITS, 0)), block('Wheels', opts('wheels', WHEELS, 14)), block('Roof', opts('top', TOPS, 6), ...(cfg.top === 1 ? [anything('hat', 'roof piece')] : [])), block('Nitro trail', grid(3, ...TRAILS.map((n, i) => tile(n, cfg.trail === i, () => change({ trail: i })))))],
    () => [slide('l', 'Length', .85, 1.25), slide('w', 'Width', .85, 1.25), slide('h', 'Height', .75, 1.5), el('button', { textContent: 'Reset shape', onclick: () => { change({ l: 1, w: 1, h: 1 }); drawGarage(); } })],
  ][tab]());
}
async function shrink(file) { try { const b = await createImageBitmap(file), s = Math.min(1, 200 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.max(1, b.width * s); c.height = Math.max(1, b.height * s); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return ['image/webp', 'image/png'].map(t => c.toDataURL(t, .8)).find(u => u.length < 60000) || c.toDataURL('image/jpeg', .6); } catch { return null; } }
/** A photo as a small square, the middle of it. Small, because it travels to everyone in the room. */
async function ownPhoto(file) { try { const b = await createImageBitmap(file), n = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#20242b'; x.fillRect(0, 0, 128, 128); x.imageSmoothingQuality = 'high'; x.drawImage(b, (b.width - n) / 2, (b.height - n) / 2, n, n, 0, 0, 128, 128); return [['image/webp', .8], ['image/jpeg', .8], ['image/jpeg', .5]].map(a => c.toDataURL(...a)).find(u => u.length < 16000) || null; } catch { return null; } }

/* ---------- input ---------- */
const keys = new Set(), HOLD = new Set(['gas', 'brake', 'left', 'right', 'drift', 'nitro']); let MAP = {};
/** Which key does what, and the hints on screen that name them. */
function mapKeys() {
  MAP = {}; for (const a in opts.keys) for (const c of opts.keys[a]) MAP[c] = a; const k = opts.keys, n = a => keyName(k[a][0]), h = (t, ...ks) => [...ks.map(x => el('kbd', { textContent: x })), ` ${t} `];
  for (const [id, a] of [['item', 'use'], ['sig', 'ability'], ['slam', 'slam'], ['riot', 'riot']]) $(`#${id} kbd`).textContent = n(a); $('#keys').replaceChildren(...h('drive', ['gas', 'left', 'brake', 'right'].map(n).join(' ')), ...h('drift, fills nitro', n('drift')), ...h('nitro', n('nitro')), ...h('choose a skill', '1 2 3'), ...h('use it', n('use')), ...h('car ability', n('ability')), ...h('slam a rival', n('slam')), ...h('Riot Mode when full', n('riot')), ...h('reset', n('reset')), ...h('pause', 'Esc'));
}
/** Let go of everything: used whenever the browser may have missed a key or finger going up. */
const clearInput = () => { keys.clear(); for (const b of document.querySelectorAll('#touch .on')) b.classList.remove('on'); letGo(); };
addEventListener('keydown', e => {
  if (e.code === 'Escape' && e.repeat) return e.preventDefault(); if (document.querySelector('dialog[open]')) return; if (e.code === 'Escape' && state === 'load' && !asking) return quit(); if (combat.playing) { if (['Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); combat.skip(); } return; }
  if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'checkbox' || !race || state !== 'race') return; au.unlock();
  if (e.ctrlKey && MAP[e.code] !== 'nitro' && !MAP.ControlLeft || e.metaKey) return; const a = MAP[e.code]; if (watching() && !e.repeat && ['left', 'right', 'use', 'nitro'].includes(a)) { e.preventDefault(); return look(a === 'left' ? -1 : a === 'right' ? 1 : 0); } if (a) { if (HOLD.has(a)) keys.add(a); if ($('#results').hidden) e.preventDefault(); }
  if (e.repeat) return; if (a === 'use') race.use(mine); if (a === 'ability') race.ability(mine); if (a === 'slam') slam(); if (a === 'riot') riot(); const n = /^(?:Digit|Numpad)([123])$/.exec(e.code); if (n) race.pick(mine, n[1] - 1); if (a === 'horn') { horn(mine); if (net.role) net.event({ k: 'horn', id: mine.id }); } if (e.code === 'Escape') { e.preventDefault(); return pause(); }
  if (a === 'reset' && race.live && !mine.out && speed(mine) < 12) race.reset(mine); if (!net.role && pre > 3.4 && ['Enter', 'Space'].includes(e.code)) pre = 3.4;
});
addEventListener('keyup', e => { const a = MAP[e.code]; if (a) keys.delete(a); });
for (const n of ['blur', 'pagehide', 'orientationchange']) addEventListener(n, () => clearInput());
document.addEventListener('visibilitychange', () => { clearInput(); au.hold('hidden', document.hidden); prev = performance.now(); if (document.hidden && !net.role) pause(); });
let paused = false;
// The browser stops drawing a hidden tab. Friends are still racing, so the physics of this tab goes on at a slow beat.
setInterval(() => { if (!document.hidden || !net.role || state !== 'race' || busy) return; const now = performance.now(), dt = Math.min(1.5, (now - prev) / 1000); prev = now; clock += dt; simulate(dt); }, 250);
/** Alone, everything stands still. Online the race goes on, so this is only a menu over it. */
function pause() { if (state !== 'race' || menus.open || !$('#results').hidden || mine.finish || race.mode?.S.over) return; clearInput(); if (!net.role) { paused = true; au.hold('pause', true); } menus.pause(); }
function resume() { paused = false; clearInput(); prev = performance.now(); au.hold('pause', false); }
const restart = () => { if (!net.role && grid) start(grid, world.id, true); };
for (const b of document.querySelectorAll('#touch button')) { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); au.unlock(); try { b.setPointerCapture(e.pointerId); } catch {} keys.add(k); b.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { keys.delete(k); b.classList.remove('on'); }); b.addEventListener('contextmenu', e => e.preventDefault()); }
// Steering wheel: slide the thumb left or right from wherever it came down, and the wheel turns with it, up to TURN degrees each way. It springs back when let go.
const TURN = 62, wheel = $('#wheel'); let turn = 0, grab = null;
const setTurn = d => { turn = cl(d, -TURN, TURN); wheel.firstElementChild.style.transform = `rotate(${turn}deg)`; }, letGo = () => { grab = null; wheel.classList.remove('on'); setTurn(0); };
const around = e => { const r = wheel.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return Math.hypot(x, y) < r.width * .1 ? null : Math.atan2(y, x) * 180 / Math.PI; };
wheel.addEventListener('pointerdown', e => { e.preventDefault(); if (grab) return; au.unlock(); try { wheel.setPointerCapture(e.pointerId); } catch {} grab = { id: e.pointerId, x: e.clientX }; wheel.classList.add('on'); });
wheel.addEventListener('pointermove', e => { if (e.pointerId !== grab?.id) return; const reach = Math.max(62, wheel.offsetWidth * .42) / opts.hud.sens; /* the wheel shrinks on a low screen, a thumb does not */ grab.x = follow(grab.x, e.clientX, reach); setTurn((e.clientX - grab.x) / reach * TURN); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) wheel.addEventListener(n, e => { if (e.pointerId === grab?.id) letGo(); }); wheel.addEventListener('contextmenu', e => e.preventDefault());
$('#item').addEventListener('pointerdown', e => { e.preventDefault(); if (race) race.use(mine); }); $('#sig').addEventListener('pointerdown', e => { e.preventDefault(); if (race) race.ability(mine); }); $('#slam').addEventListener('pointerdown', e => { e.preventDefault(); if (race) slam(); });
const riot = () => { if (race && !race.riot.activate(mine) && race.live && !mine.out && !(mine.riot > 0)) pop(mine.riotCd > 0 ? 'Riot Mode is cooling' : 'Riot meter not full yet'); }; $('#riot').addEventListener('pointerdown', e => { e.preventDefault(); riot(); });
const slam = () => { if (!race.slam(mine) && race.live && !mine.slamCd) pop(mine.tank < .2 ? 'Not enough nitro to slam' : 'Nobody close enough to slam'); };
/** Out of the match: watch the others. */
const watching = () => !!mine?.gone && !!race && !race.mode?.S.over && !combat.playing && $('#results').hidden && clock - goneAt > 2.4; let film2 = false;
function look(d) { if (!d) { film2 = !film2; snapCam = true; return; } const l = race.cars.filter(c => !c.gone); if (!l.length) return; const i = l.indexOf(focus); focus = l[(i + d + l.length) % l.length]; snapCam = true; } let snapCam = false;
for (const b of document.querySelectorAll('#watch button')) b.addEventListener('click', () => { if (watching()) { au.sfx('click'); look(+b.dataset.w); } });
const input = () => mine?.gone || race?.mode?.S.over ? { steer: 0, gas: 0, brake: 1, drift: false, nitro: false } : ({ steer: cl(keys.has('right') - keys.has('left') + fine(turn / TURN), -1, 1), gas: keys.has('gas') || coarse && !keys.has('brake') && (keys.has('nitro') || keys.has('drift')) ? 1 : 0 /* one thumb works the pedals, so Nitro and Drift keep the gas down */, brake: keys.has('brake') ? 1 : 0, drift: keys.has('drift'), nitro: keys.has('nitro') || easy.nitro });
/** Simple controls on a phone: nitro on the straights when the tank is full, skills when somebody is near. */
const easy = { nitro: false, t: 0, on: () => coarse && opts.hud.easy }; function assist(dt) { if (!easy.on() || !race.live || mine.out || mine.finish || mine.gone) { easy.nitro = false; return; } easy.nitro = keys.has('gas') && Math.abs(turn / TURN) < .35 && mine.tank > (easy.nitro ? .06 : .7); if ((easy.t -= dt) > 0) return; easy.t = .7; if (!mine.offer && !mine.item && race.prey(mine, 24) && !(mine.cool > 0)) race.ability(mine); }
/** Who chooses and uses skills. Not set: phones with simple controls let the game do it, everyone else does it themselves. */
const picking = () => opts.skills || (easy.on() ? 'auto' : 'manual'), abil = createAbilityHud({ ends, incoming, mode: picking, touch: coarse, sfx: k => au.sfx(k), pick: i => race?.pick(mine, i) }), keyOf = a => keyName(opts.keys[a][0]), hints = createHints({ seen: store.get('hints', []), save: l => store.set('hints', l), say: (...a) => abil.say(...a, 'hint'), busy: () => abil.busy, keys: keyOf, touch: coarse, manual: () => picking() === 'manual' });
const lab = createLab({ start: practise, keys: keyOf, touch: coarse, click: () => { au.unlock(); au.sfx('click'); } }); 
/** A practice run with one skill: a plain race on this map that is never written down. */
function practise(k) { sideways(); const at = place(arena).open ? 'coast' : arena; start(fillBots([{ id: 0, cfg }], 6), at, true, { play: { ...play, mode: 'classic' }, lab: k }); }
$('#gl').addEventListener('pointerdown', e => { if (photo.on || studio.skip()) return; dragging = true; $('#gl').setPointerCapture(e.pointerId); if (!net.role && pre > 3.4) pre = 3.4; }); $('#gl').addEventListener('pointermove', e => { if (dragging && state === 'menu') studio.drag(e.movementX, e.movementY); }); for (const n of ['pointerup', 'pointercancel']) $('#gl').addEventListener(n, () => dragging = false);
$('#gl').addEventListener('wheel', e => { if (state === 'menu' && !photo.on) studio.zoom(1 + e.deltaY * .001); }, { passive: true }); addEventListener('pointerdown', () => au.unlock());

const click = (s, f) => $(s).addEventListener('click', () => { au.unlock(); au.sfx('click'); f(); });
// Phones play sideways: go full screen and turn the picture where the browser allows it (iPhones don't, so there the reminder does the job).
const upright = matchMedia('(orientation:portrait) and (max-width:600px)'), sideways = async () => { if (!coarse) return; try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch {} };
click('#flip', sideways); if (!document.documentElement.requestFullscreen) { $('#flip').hidden = true; $('#home').append(el('p', { id: 'a2hs', hidden: !ios || navigator.standalone, textContent: 'Full screen on iPhone: tap Share, then Add to Home Screen.' })); }
click('#solo', () => { sideways(); solo(); }); const hostRoom = p => { sideways(); msg(''); net.host(cfg, arena); net.setPlay(p, arena); drawLobby([]); }; click('#host', () => hostRoom({ ...play, bots: 0 })); click('#duo', () => hostRoom({ ...play, duo: true, mode: modeOf(play.mode).min > 2 ? 'classic' : play.mode })); click('#start', () => hostStart()); click('#modebtn', () => ui.open()); click('#rdy', () => net.say({ ready: !net.players.find(p => p.id === net.me)?.ready })); click('#other', () => { if (!round?.event) return ui.open(); if (round.onward) return playEvent(round.event); gone1 = nextEvent(save.p).id; const id = gone1; gone1 = ''; playEvent(id); }); click('#room', () => { net.back(); toMenu(); }); click('#leave', () => { net.leave(); $('#lag').textContent = $('#ping').textContent = ''; drawLobby([]); msg(''); }); click('#quit', quit);
click('#clip', () => { $('#results').hidden = true; $('#angle').textContent = 'Angle: Film'; combat.play(() => { if (recorder?.state === 'recording') recorder.stop(); $('#results').hidden = false; results(); }); }); click('#skip', () => combat.skip()); click('#snap', () => { const g = combat.cars.find(c => c.id === mine.id); shoot(g, null); paused = false; }); click('#angle', () => { $('#angle').textContent = 'Angle: ' + combat.angle(); });
// The highlight as a video file. It is made here from the picture on screen, only when asked for, and goes nowhere but the player's own downloads.
const film3 = ['video/mp4', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported(t)); $('#rec').hidden = !film3 || !$('#gl').captureStream; let recorder = null;
click('#rec', () => { if (recorder) return; const parts = []; $('#rec').textContent = 'Recording'; combat.again(); recorder = new MediaRecorder($('#gl').captureStream(30), { mimeType: film3, videoBitsPerSecond: 8e6 }); recorder.ondataavailable = e => parts.push(e.data);
  recorder.onstop = () => { recorder.stream.getTracks().forEach(t => t.stop()); recorder = null; $('#rec').textContent = 'Save as video'; if (!parts.length) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(parts, { type: film3 })); a.download = 'redline-riot.' + film3.slice(6); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); }; recorder.start(); });
click('#again', () => { const M = race?.mode; if (net.role === 'guest') return net.say({ vote: net.players.find(p => p.id === net.me)?.vote ? '' : net.play.mode }); if (M?.def.series && M.S.order && M.S.round < M.S.of) return nextRound(); if (round.event) return playEvent(round.onward ? nextEvent(save.p).id : round.event); net.role ? hostStart() : solo(); });
click('#copy', async () => { try { await navigator.clipboard.writeText(invite()); $('#copy').textContent = 'Copied'; setTimeout(() => $('#copy').textContent = 'Copy invite link', 1500); } catch { msg(invite()); } });
$('#joinf').addEventListener('submit', e => { e.preventDefault(); sideways(); au.unlock(); const c = $('#code').value.trim().toUpperCase(); if (c.length !== 5) return msg('Room codes have 5 characters.'); msg(''); net.join(c, cfg); drawLobby([]); });
/* ---------- the garage as a studio, and photo mode ---------- */
let lit = [1, 0]; const floor0 = () => room3?.on ? room3.at : world.track.at(8);
const studio = createStudio({ cam, fx, get scraps() { return combat.scraps; }, body: () => (trial ? sanitize({ ...cfg, ...trial }) : cfg).body, show: () => show, spot: () => spot3(0, 0, 0), at: floor0, calm: () => calm, busy: () => !!net.role && net.players.length > 1 || building, click: () => { au.unlock(); au.sfx('click'); }, snd: (...a) => combat.sound.play(...a), light: (k, g) => { lit = [k, g]; },
  full: async () => { if (!full) { full = true; dirty = true; } await refresh(); }, photo: async () => { await studio0(); photo.open({ ...floor0(), h: 0 }, k => { studio.stage = k; }); } }), studio0 = async () => { if (!full) { full = true; dirty = true; } await refresh(); };
const photo = createPhoto({ cam, canvas: $('#gl'), click: () => au.sfx('click'), inside: (x, y, z) => state === 'menu' ? Math.abs(x) < room3.half[0] - .4 && Math.abs(z) < room3.half[1] - .4 && y < room3.at.y + 4.8 : world.track.open ? !world.track.inside(x, y, z, .3) : (() => { const q = world.track.locate(x, z, -1, y); return Math.abs(q.lat) < world.track.wallAt(q.i, q.lat) + 7 && y > q.y + .1; })(),
  shot(w) { const p = Math.min(3, Math.max(pr, w / innerWidth)); renderer.setPixelRatio(p); renderer.setSize(view.clientWidth, view.clientHeight, false); post.resize(view.clientWidth, view.clientHeight, p); still(); refit = true; return $('#gl'); }, ended() { studio.stage = null; refit = true; prev = performance.now(); if (state === 'race') combat.playing ? au.hold('pause', false) : pause(); } });
/** One picture of the moment, seen by the photographer. */
function still() { const f = photo.aim(), base = state === 'menu' && room3?.on ? room3.look : world.look, was = renderer.toneMappingExposure; renderer.toneMappingExposure = (base.exp || 1) * f.exposure; if (state !== 'menu') world.update(clock, cam, cam.position); cam.updateProjectionMatrix(); fx.update(0, renderer.domElement.height, cam); post.render(0, 0, { ...f.look(base), blur: f.blur }, f.focus, null, film); renderer.toneMappingExposure = was; }
/** Photo mode in a race that stands still. Your own car can also show its machine. */
function shoot(c, v) { au.hold('pause', true); paused = !combat.playing; photo.open({ x: c.vis.x, y: c.vis.y, z: c.vis.z, h: c.h }, v?.rig && !(c.out > 0) ? k => { const all = stageTime(profileOf(c.cfg.body)); v.combat(k ? { ...c, riot: 5, since: k >= 1 ? all * 1.1 : (.14 + k * (LOCK - .14)) * all } : c, k ? 0 : c.riot > 0 ? 0 : 1, clock); } : null); }
const hub = createHub({ p: () => save.p, cfg: () => cfg, save, change, trial: o => { if (!o && !trial) return; trial = o; dirty = true; }, race: id => { sideways(); playEvent(id); }, pic, avatar, ownPhoto, click: () => { au.unlock(); au.sfx('click'); }, body: i => { change({ ...stock(i, cfg.name), driver: cfg.driver, any: cfg.any, hat: cfg.hat, trail: cfg.trail }); drawGarage(); }, dirty: () => { save.touch(); drawNav(); }, closed: () => { drawNav(); drawGarage(); }, friends: () => friends() });
for (const b of document.querySelectorAll('#nav button')) b.addEventListener('click', () => { au.unlock(); au.sfx('click'); hub.open(b.dataset.t); });
/** Accounts are optional: without the two lines of .env.example this is switched off and nothing is sent anywhere. */
const online = createOnline({ url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_ANON_KEY, google: import.meta.env.VITE_SUPABASE_GOOGLE === '1' }, { save, local: localStorage, tell: () => { pals.draw(); if (state === 'menu') { drawNav(); } } });
const pals = createFriends({ online, p: () => ({ name: cfg.name, avatar: save.p.avatar, title: save.p.title, level: levelOf(save.p.xp).level }), met: () => [...(save.p.keep.met || [])].reverse(), host: () => { hub.close(); $('#host').click(); }, code: () => { hub.close(); $('#code').focus(); }, join: c => { hub.close(); if (net.role) quit(); $('#code').value = c; $('#joinf').requestSubmit(); }, room: () => net.role && net.phase === 'lobby' ? net.code : null, pic: (e, i) => pic(e, 'cars', i), click: () => { au.unlock(); au.sfx('click'); }, ask: t => confirm(t),
  boards: () => [['level', 'Level', v => `Level ${v}`], ['stars', 'Career stars', v => `${v} stars`], ...ARENAS.map(a => ['lap:' + a.id, a.name, v => fmt(v)])] });
const friends = () => pals.show(), whereabouts = force => online.here(state === 'menu' ? net.role ? 'room' : 'garage' : 'race', state === 'menu' && net.role && net.code || null, force);
if (online.on) { const c = new URLSearchParams(location.search).get('code'); if (c) { history.replaceState(null, '', location.pathname); online.returned(c).catch(e => msg(e.message)); } else online.start(); setInterval(() => { if (!document.hidden || net.role) whereabouts(true); online.sync(true); }, 6e4); }
$('#menu').addEventListener('scroll', e => $('#opts').style.translate = `0 ${-e.target.scrollTop}px`, { passive: true }); // phones: the menu scrolls, and these go with it
const sounds = () => { au.levels(opts.vol, opts.mute, opts.tight); $('#snd').innerHTML = icon(opts.mute ? 'off' : 'on') + (opts.mute ? 'Sound off' : 'Sound on'); $('#snd').setAttribute('aria-pressed', !opts.mute); };
const keep = () => store.set('opts', opts), menus = createMenus({ skills: picking, hints,
  opts, touch: coarse, move: () => { clearInput(); if (state === 'race' && !net.role) { paused = true; au.hold('pause', true); } moveParts(opts.hud, () => { keep(); if (state === 'race') menus.pause(); }); }, click: () => { au.unlock(); au.sfx('click'); }, online: () => !!net.role, resume, restart, garage: quit, photo: () => shoot(mine, views.get(mine.id)), calm: () => calm,
  hint: () => (auto() ? `Picks the best picture this device runs smoothly. It starts from ${suits.n}.` : 'Stays as you set it, also when the game gets slow.') + (state === 'race' && prof.q !== quality0 ? ' The scenery follows when you are back in the garage.' : '') + (coarse && lite === (opts.gfx === 'high' || opts.gfx === 'ultra') ? ' This one starts the next time you open the game.' : ''),
  changed(part) { keep(); if (part === 'gfx') picture(); if (part === 'sound') sounds(); if (part === 'hud') applyHud(opts.hud); if (part === 'keys') mapKeys(); if (part === 'cam') setCalm(opts.calm); },
}); sounds(); mapKeys(); if (coarse) $('#hud').append($('#riot')); /* a place of its own, so it can be moved apart from the skills */ applyHud(opts.hud); click('#snd', () => { opts.mute = !opts.mute; keep(); sounds(); }); click('#pz', pause); click('#gfx', () => menus.settings());
$('#crb').innerHTML = icon('info') + 'Credits'; $('#host').innerHTML = icon('friends') + 'Group room'; $('#duo').innerHTML = icon('slam') + '1v1 room'; $('#slam i').innerHTML = icon('slam'); $('#gfx').innerHTML = icon('gfx') + 'Settings';
$('#credits div').replaceChildren(...CREDITS.map(([t, u]) => el('p', {}, t + ' ', ...(u ? [el('a', { href: u, target: '_blank', rel: 'noopener', textContent: 'Source' })] : [])))); $('#labb').innerHTML = icon('orb') + 'Ability Lab'; click('#labb', () => lab.open()); click('#crb', () => $('#credits').showModal());

/* ---------- HUD ---------- */
const mctx = $('#map').getContext('2d'), mapBg = document.createElement('canvas'); mapBg.width = mapBg.height = 360; let mp;
function drawMap() {
  if (world.track.open) return drawFloor();
  const { X, Z } = world.track, b = [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)], k = 310 / Math.max(b[1] - b[0], b[3] - b[2]); mp = (x, z) => [180 - (x - (b[0] + b[1]) / 2) * k, 180 - (z - (b[2] + b[3]) / 2) * k];
  const x = mapBg.getContext('2d'); x.clearRect(0, 0, 360, 360); x.lineJoin = 'round'; for (const [w, c] of [[20, 'rgba(10,11,14,.75)'], [9, '#f3f1ea']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); for (let i = 0; i < N; i += 4) x.lineTo(...mp(X[i], Z[i])); x.closePath(); x.stroke(); } const R = world.track.route; if (R) { x.lineWidth = 6; x.strokeStyle = !race || race.stage.open ? '#ffb53a' : '#5b5f66'; x.beginPath(); for (let i = R.from; i <= R.to; i += 3) { const q = world.track.at(i * world.track.DS, R.side * (world.track.wallAt(i, R.side) - 3 + 9)); x.lineTo(...mp(q.x, q.z)); } x.stroke(); } x.fillStyle = '#e0161c'; const s = mp(X[0], Z[0]); x.fillRect(s[0] - 11, s[1] - 3, 22, 6);
}
/** Map of an open arena: its walls and blocks, seen from above. */
function drawFloor() {
  const T = world.track, k = 330 / (2 * Math.hypot(T.HX, T.HZ)), x = mapBg.getContext('2d'); mp = (X, Z) => [180 - X * k, 180 - Z * k]; x.clearRect(0, 0, 360, 360); x.fillStyle = 'rgba(10,11,14,.75)'; x.strokeStyle = '#f3f1ea'; x.lineWidth = 5; x.beginPath(); x.rect(180 - T.HX * k, 180 - T.HZ * k, T.HX * 2 * k, T.HZ * 2 * k); x.fill(); x.stroke();
  for (const b of [...T.solids].sort((a, b) => a.y1 - b.y1)) { x.save(); x.translate(...mp(b.x, b.z)); x.rotate(-(b.ry || 0)); x.fillStyle = b.k === 'ramp' ? '#8a7a52' : /deck|yard/.test(b.k) ? '#4a5058' : '#a3a8ae'; x.fillRect(-b.w / 2 * k, -b.l / 2 * k, Math.max(2, b.w * k), Math.max(2, b.l * k)); x.restore(); }
}
const txt = (e, v) => { v = String(v); if (e.textContent !== v) e.textContent = v; }, rows = new Map(); let order = '';
const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`; let hudT = 0;
const drawSkills = () => { if (mine) abil.slots(mine); };
function hud(dt) {
  const rank = race.rank(), p = rank.indexOf(mine), v = speed(mine) * 3.6;
  const M = race.mode, own = M && !M.def.plain; ui.hud(M, mine); if (own) lastPos = 0;
  if (race.live && !mine.finish && !own && race.laps > 1) { const n = Math.floor(mine.prog / world.track.L) + 1; if (n > lapWas && lapWas && n === race.laps) { big('Final lap', 1500); au.say('Final lap'); au.sfx('lap'); if (!calm) fov += 7; } lapWas = n; $('#lap').classList.toggle('fin', n >= race.laps); }
  if (race.live && !mine.finish) { if (lastPos && race.t > 3 && p + 1 < lastPos) pop(`Passed ${rank[p + 1].cfg.name}`, 'good'); else if (lastPos && race.t > 3 && p + 1 > lastPos) pop(`${rank[p - 1].cfg.name} got past`, 'bad'); lastPos = p + 1; }
  txt($('#kmh'), Math.round(v)); const g = mine.eng.gear || 0, r = mine.eng.rev || 0, rp = $('#rpm'); txt($('#gear'), mine.vx * mine.loc.tx + mine.vz * mine.loc.tz < -2 && keys.has('brake') ? 'R' : g + 1); rp.style.strokeDasharray = `${cl(r * 95, 0, 100)} 200`; rp.classList.toggle('hi', r > .9 || mine.boosting);
  $('.nit u').style.transform = `scaleX(${mine.tank})`; $('.nit').classList.toggle('full', mine.tank > .98); $('[data-k=nitro]').style.setProperty('--t', mine.tank); $('.hp u').style.transform = `scaleX(${Math.max(0, mine.hp) / 100})`; $('.hp').classList.toggle('low', mine.hp < 35); $('#sig u').style.transform = `scaleX(${1 - mine.cool / COOLDOWN[mine.st.ab]})`; $('#sig').classList.toggle('on', !mine.cool); const prey = !mine.slamCd && mine.tank >= .2 && race.live && !mine.out && race.prey(mine); $('#slam u').style.transform = `scaleX(${1 - mine.slamCd / 4})`; $('#slam').classList.toggle('on', !!prey); txt($('#slam span'), prey ? `Slam ${prey.cfg.name}` : 'Slam');
  combat.frame(dt); $('#wrong').hidden = !(race.live && !world.track.open && !mine.out && speed(mine) > 6 && mine.vx * mine.loc.tx + mine.vz * mine.loc.tz < -4); if (race.t > 14) $('#keys').classList.add('off');
  if (round.event) drawGoals(dt); else $('#goals').hidden = true; if ((hudT -= dt) > 0) return; hudT = .12; const L = world.track.L;
  txt($('#pos b'), p + 1); txt($('#pos i'), `/${rank.length}`); txt($('#lap b'), lab.on ? 'Practice' : own ? M.def.name : `Lap ${cl(Math.floor(mine.prog / L) + 1, 1, race.laps)} of ${race.laps}`); txt($('#lap span'), fmt(mine.finish || race.t));
  if (!rows.has(mine)) rows.clear(); const now = rank.map(c => c.id).join(), list = rank.map(c => { const gap = own ? ui.did(M, c) : c === rank[0] ? 'Leader' : c.finish && rank[0].finish ? `+${(c.finish - rank[0].finish).toFixed(1)}` : `+${(Math.max(0, rank[0].prog - c.prog) / Math.max(20, speed(c))).toFixed(1)}`, cls = (c === mine ? 'me' : '') + (c.out > 0 || c.gone ? ' out' : ''); let li = rows.get(c); if (!li) { li = el('li', {}, face(c.cfg), el('span', { textContent: c.cfg.name }), el('em')); li.style.setProperty('--c', c.cfg.paint); rows.set(c, li); order = ''; } if (li.className !== cls) li.className = cls; txt(li.lastChild, gap); return li; }); if (now !== order) { order = now; $('#board').replaceChildren(...list); }
  mctx.clearRect(0, 0, 360, 360); mctx.drawImage(mapBg, 0, 0); const h = M && !M.S.over && M.hud(mine); if (h) { const ring = (x, z, r, c, w) => { mctx.beginPath(); mctx.arc(...mp(x, z), r * mp.k, 0, 7); mctx.strokeStyle = c; mctx.lineWidth = w; mctx.stroke(); }; mp.k = Math.abs(mp(1, 0)[0] - mp(0, 0)[0]); if (h.ring) ring(h.ring.x, h.ring.z, h.ring.r, '#ff7a3a', 6); for (const z of h.zones || []) ring(z.x, z.z, z.r, '#ff3a20', 5); if (h.exit) ring(h.exit.x, h.exit.z, 12, '#5fe08a', 9); }
  for (const e of race.stage.live) if (Math.floor(clock * 4) % 2) { const q = world.track.at(e.s), [a, b] = mp(q.x, q.z); mctx.fillStyle = '#ffb81c'; mctx.strokeStyle = '#0f1012'; mctx.lineWidth = 4; mctx.beginPath(); mctx.moveTo(a, b - 19); mctx.lineTo(a + 18, b + 13); mctx.lineTo(a - 18, b + 13); mctx.closePath(); mctx.stroke(); mctx.fill(); }
  for (const c of [...rank].reverse()) { if (c.gone) continue; mctx.beginPath(); mctx.arc(...mp(c.x, c.z), c === mine ? 13 : c.id === M?.S.hold || c.team === 'boss' ? 14 : 9, 0, 7); mctx.fillStyle = c.id === M?.S.hold ? '#ff7a2a' : TEAM[c.team] || (c === mine ? '#e0161c' : '#8d949c'); mctx.fill(); mctx.lineWidth = 3; mctx.strokeStyle = '#0f1012'; mctx.stroke(); }
}
const TEAM = { inf: '#9be03a', boss: '#ff4a35', cop: '#5ab0ff', run: '#ffd15a', ok: '#f3f1ea' };
/** What the buttons under the results do, alone and in a room. */
function choices() {
  if (!race.mode?.def.series || race.mode.S.order) settle(); if (settled && results.g !== ledger) { results.g = ledger; $('#results').classList.add('two'); drawGain($('#gain'), save.p, gain, story, story || !race.mode?.def.series || race.mode.S.round >= race.mode.S.of ? eventOf(round.event) : null); }
  const M = race.mode, more = M?.def.series && (!M.S.order || M.S.round < M.S.of), wait = more && !M.S.order, guest = net.role === 'guest', want = (net.players || []).filter(p => p.vote), mineV = want.some(p => p.id === net.me), b = $('#again'); b.hidden = guest && more; b.disabled = wait; b.classList.toggle('on', guest && mineV);
  txt(b, guest ? mineV ? 'You voted' : 'Vote for a rematch' : wait ? 'Waiting for the others' : more ? 'Next race' : M?.def.series ? 'New cup' : net.role ? 'Rematch' : M ? 'Play again' : 'Race again'); $('#other').hidden = more; txt($('#other'), guest ? 'Vote for a mode' : 'Other mode'); $('#room').hidden = net.role !== 'host'; txt($('#quit'), net.role ? 'Leave room' : 'Back to garage');
  if (round.event) { const e = eventOf(round.event), n = nextEvent(save.p); if (!more) txt(b, 'Try again'); $('#other').hidden = more || !(save.p.career.ev[e.id] & 1) || n === e; txt($('#other'), `Next: ${n.name}`); txt($('#quit'), 'Back to career'); const done3 = !$('#other').hidden && save.p.career.ev[e.id] === 7; if (done3) { txt(b, $('#other').textContent); txt($('#other'), 'Try again'); } round.onward = done3; }
  $('#results .quick').hidden = !net.role; const say = {}; for (const p of want) say[p.vote] = (say[p.vote] || 0) + 1; const v = Object.entries(say).map(([k, n]) => `${n} for ${modeOf(k).name}`).join(', '); $('#votes').hidden = !v; txt($('#votes'), v && `Votes: ${v}`);
}
function results() {
  if ($('#results').hidden) { const l = race.mode?.S.over?.win, p = mine.gone || race.mode && !race.mode.def.plain ? l?.includes(mine.id) ? 0 : -1 : race.rank().indexOf(mine); $('#cup').innerHTML = cup(p); $('#cup').hidden = !$('#cup').innerHTML; }
  if (race.mode && !race.mode.def.plain || race.mode?.S.order) { const r = ui.results(race.mode, mine, id => race.get(id)?.cfg.name || 'Someone'), l = r?.order ? r.order.map(id => race.get(id)).filter(Boolean) : race.rank(); if (r) { $('#results').hidden = false; combat.results(flow.best); txt($('#results h2'), r.title); txt($('#skillsum'), r.sub); const k = l.map(c => c.id + r.col(c.id)).join(); if (results.k !== k || !$('#results ol').children.length) { results.k = k; $('#results ol').replaceChildren(...l.map(c => el('li', { className: c === mine ? 'me' : '' }, face(c.cfg), el('b', { textContent: c.cfg.name }), el('span', { textContent: r.col(c.id) })))); } return choices(); } } results.k = '';
  const r = race.rank(), p = r.indexOf(mine); $('#results').hidden = false; combat.results(flow.best); $('#results h2').textContent = p === 0 ? 'You won' : `You finished ${p + 1}${ORD[p]}`;
  const top = store.get('skill', 0); if (flow.total > top) store.set('skill', flow.total); $('#skillsum').textContent = `Skill score ${nf(flow.total)}` + (flow.total > top && flow.total ? '. New record!' : `. Your record ${nf(Math.max(top, flow.total))}`); $('#results ol').replaceChildren(...r.map(c => el('li', { className: c === mine ? 'me' : '' }, face(c.cfg), el('b', { textContent: c.cfg.name }), el('span', { textContent: c.finish ? fmt(c.finish) : 'Still racing' })))); choices();
}

/* ---------- cameras ---------- */
let camV = 0, camA = 0, camR = 0, pace = 1, wasHot = false, wasOut = false; const film = createDrama(scene, fx, rim); fx.lay = world.lay;
const director = createDirector(), combat = createCombat({ riot: (c, hit) => director.start(c, race, calm ? 'still' : opts.riotCam, stageTime(c.prof), hit), scene, fx, film, cam, pop, slowmo, kick: a => { shake = Math.max(shake, a); }, punch: a => { if (!calm) fov += a; }, calm: () => calm, low: () => lite || !quality, key: () => coarse ? 'the Riot button' : keyName(opts.keys.riot[0]), boom: () => au.sfx('boom', .9), crash: a => au.sfx('crash', Math.min(1, a / 24)) });
const eye = { side: 0, up: 0, air: 0, turn: 0, foe: 0, hill: 0 };
/** Open arenas have walls everywhere: slide the camera in along the line to the car until it stands free, quickly in, slowly out again. */
let free = 1; function clear(p, x, y, z, dt = 1, snap = true) { const T = world.track; let k = 0; for (let i = 1; i <= 14; i++) { const q = i / 14; if (T.inside(p.x + (x - p.x) * q, y, p.z + (z - p.z) * q, .5)) break; k = q; } free = snap ? k : k < free ? Math.max(k, free - dt * 9) : Math.min(k, free + dt * 1.6); free = Math.max(.12, free); return [p.x + (x - p.x) * free, p.z + (z - p.z) * free]; }
/** Slowly round one car: the winner, or a watched one with the film camera. */
function around2(c, dt) { const p = c.vis, a = clock * .22 + c.id; let x = p.x + Math.sin(a) * 7.6, z = p.z + Math.cos(a) * 7.6, y = p.y + 1.9; if (world.track.open) { [x, z] = clear(p, x, y, z, dt, false); y = Math.min(y, world.track.roof(p.x, p.z, p.y + 1) - .4); } else { const q = world.track.locate(x, z, c.loc.i); y = Math.max(y, q.y + .8); } cam.fov = 50; cam.position.set(x, y, z); cam.lookAt(p.x, p.y + .8, p.z); }
/** The driving camera. Every move of the car has its own framing, and each one eases into the next. */
function chase(dt, snap) {
  const c = focus || mine, p = c.vis, T = world.track, v = speed(c), hot = c.boosting, sz = c.titan > 0 ? 1.3 : 1, fast = cl((v - 25) / 55, 0, 1), E = r => snap ? 1 : 1 - Math.exp(-r * dt), to = (k, x, r) => { eye[k] += (x - eye[k]) * E(r); return eye[k]; };
  const dir = v > 6 && !c.out ? Math.atan2(c.vx, c.vz) : c.h, slide = angDiff(dir, c.h), want = c.h + slide * (Math.abs(slide) < 1.6 ? c.drifting ? .8 : .55 : 0), yaw0 = camYaw; camYaw += angDiff(want, camYaw) * E(6);
  const pull = snap ? 0 : cl((v - camV) / Math.max(dt, .001), -20, 14); camV = v; camA = snap ? 0 : camA + (pull - camA) * E(5); // the car pulls away under power, comes back under braking
  // Look into the coming corner; swing out in a slide to show the car's flank; drop back in the air; make room for a rival alongside.
  const bend = to('turn', T.open ? cl(-(c.steer || 0) * .35, -.35, .35) * cl(v / 20, 0, 1) : cl(angDiff(T.at(c.s + 14 + v * .45).h, c.loc.h), -.6, .6) * cl(v / 20, 0, 1), 3), drift = to('side', c.drifting ? cl(slide * 2.4, -1.4, 1.4) : 0, 3.5), fly = to('air', c.air > .15 ? 1 : 0, 3), o = race.prey(c, 9), shot = director.frame(dt, c), R = Math.sin(camYaw + shot.yaw), F = Math.cos(camYaw + shot.yaw), by = o ? (o.vis.x - p.x) * F - (o.vis.z - p.z) * R : 0, foe = to('foe', o && Math.abs(by) > 1.5 ? cl(by, -5, 5) * .2 : 0, 2.5);
  const back = opts.dist * (4.9 + camA * .035 + v * .011 + (hot ? .5 : 0) + fly * 1.4 + Math.abs(foe) * .9 + Math.abs(drift) * .35 + shot.back) * sz, high = (shot.high + 2.3 - fast * .55 - (hot ? .12 : 0) - Math.abs(drift) * .3 - fly * .5) * sz, off = drift * 1.1 + foe * .6 - bend * 1.1;
  let x = p.x - R * back + F * off, z = p.z - F * back - R * off, at; if (T.open) { [x, z] = clear(p, x, p.y + high, z, dt, snap); at = T.locate(x, z, -1, p.y + 1); } else at = T.locate(x, z, c.loc.i); const edge = T.wallAt(at.i, at.lat) - .7; if (Math.abs(at.lat) > edge) { at = T.at(at.s, cl(at.lat, -edge, edge)); x = at.x; z = at.z; } // never outside the barrier
  const lift = T.open ? (1 - free) * 1.7 : 0, roof = T.open ? Math.min(T.roof(x, z, p.y + 1), T.roof(p.x, p.z, p.y + 1)) - .45 : T.inTunnel(at.i) ? at.y + 5.4 : 1e9, y = Math.min(roof, Math.max(p.y + high + lift, at.y + 1)); camP.x = x; camP.z = z; camP.y = snap ? y : camP.y + (y - camP.y) * E(fly > .3 ? 5 : 12);
  const la = camYaw + bend * .3 + shot.yaw * .3; camL.set(p.x + Math.sin(la) * 6 + F * foe, p.y + 1.02 + to('hill', c.loc.slope * 4.5, 5) - fly * .35, p.z + Math.cos(la) * 6 - R * foe);
  fov += ((cam.aspect < 1 ? 76 : 57) + (v / 75) ** 1.3 * 25 + (hot ? 12 : 0) + Math.abs(foe) * 4 + Math.abs(drift) * 3 - fov) * E(4); shake *= Math.exp(-6 * dt);
  const s = calm ? 0 : opts.shake * (shake * .42 + (world.bay?.shake || 0) * .045 + (c.off ? .02 : 0)), j = f => (Math.sin(clock * f) + Math.sin(clock * f * 1.73 + f)) * .5 * s; /* a camera on a rig, not static */ camR += ((snap || calm ? 0 : cl(angDiff(camYaw, yaw0) / Math.max(dt, .001) * v * .0016, -.055, .055)) - camR) * E(4);
  let tilt = camR; cam.position.set(camP.x + j(23), camP.y + j(31), camP.z + j(27)); const wide = cam.fov = cl(fov + opts.fov + shot.fov, 35, 118);
  if (pre > 0) { // countdown: sweep from the nose, low past the flank, to the driving position
    const q = ease(cl(1 - pre / 2.95, 0, 1)), a = c.h + Math.PI + (1 - q) * 2.55 * (c.slot % 2 ? 1 : -1), r = mix(4.6, back, q); cam.position.set(p.x + Math.sin(a) * r, p.y + mix(.75, high, q), p.z + Math.cos(a) * r); cam.fov = mix(44, wide, q); camL.lerp(look3.set(p.x, p.y + .62, p.z), (1 - q) ** .6); tilt = 0;
  }
  cam.position.x += combat.jolt.x * opts.shake; cam.position.z += combat.jolt.z * opts.shake; cam.lookAt(camL); cam.rotateZ(tilt + j(19) * .12); // leans into corners
}
/** Your own wreck, filmed from low by the roadside while the car is rebuilt. */
function wreckCam() {
  const T = world.track, p = mine.vis; if (T.open) { const a = mine.id * 2 + 2.5, y = Math.min(p.y + 2.6, T.roof(p.x, p.z, p.y + 1) - .4), [x, z] = clear(p, p.x + Math.sin(a) * 12, y, p.z + Math.cos(a) * 12); cam.fov = 46; cam.position.set(x, y, z); cam.lookAt(p.x, p.y + .9, p.z); return; } const k = 2.6 - mine.out, a = mine.id * 2 + mine.loc.h + 2.5 + k * .34, r = 7.5 - k * .5, q = T.locate(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, mine.loc.i), s = T.at(q.s, cl(q.lat, 1.5 - T.wall, T.wall - 1.5)), n = f => calm ? 0 : Math.sin(clock * f) * shake * .12; cam.fov = 46; cam.position.set(s.x + n(41), s.y + 1.1 + k * .35 + n(57), s.z + n(49)); cam.lookAt(p.x, p.y + .9, p.z);
}
/** Over the broken bridge the picture cuts to the front of the car, with the city falling behind it, and back before the wheels touch. */
function leapCam(dt) {
  const T = world.track, g = T.gap; if (!g || calm || !race.live || mine.finish) return false; const c = mine, d = T.wrap(c.s - g.s), lap = Math.floor(Math.max(0, c.prog) / T.L);
  if (!front) { if (d < 0 || d > 9 || c.air < .02 || jumped > lap || speed(c) < 26) return false; jumped = 99; front = 1; slowmo(.26, 2.1); }
  const left = g.len + 5 - d; if (left < 0 || c.air < .02 || c.out) { front = 0; return false; }
  const p = c.vis, v = speed(c), hx = c.vx / v, hz = c.vz / v, k = cl(d / g.len, 0, 1), off = mix(-1.5, -3.1, k), r = mix(6.6, 7.6, k); cam.fov = 58; cam.position.set(p.x + hx * r - hz * off, p.y + mix(.55, .95, k), p.z + hz * r + hx * off); cam.lookAt(p.x - hx * 9 - hz * .4, p.y + 1.75, p.z - hz * 9 + hx * .4); camV = v; return true;
}
function orbitCam(x, y, z, a, r, h, look = .7) { cam.position.set(x + Math.sin(a) * r, y + h, z + Math.cos(a) * r); cam.lookAt(x, y + look, z); }
/** The opening pictures of an open arena: over it, past its middle, to the grid. */
function tour(t) { const T = world.track, tall = world.id === 'neon' ? 12.5 : 30, k = ease(cl(t / 3.4, 0, 1)); if (t < 3.4) { const a = mix(.5, 1.35, k), r = mix(.86, .6, k); cam.fov = 58; cam.position.set(Math.sin(a) * T.HX * r, mix(tall, tall * .5, k), Math.cos(a) * T.HZ * r); cam.lookAt(0, 2, 0); } else { const q = ease(cl((t - 3.4) / 2.8, 0, 1)), p = mine.vis, a = mine.h + mix(1.15, .55, q), r = mix(15, 8, q), y = p.y + mix(4, 1.3, q), [x, z] = clear(p, p.x + Math.sin(a) * r, y, p.z + Math.cos(a) * r); cam.fov = 46; cam.position.set(x, y, z); cam.lookAt(p.x, p.y + .8, p.z); } }
function cine(t) { // 0..6.2 s before the countdown: the place, you, the one to beat, the grid
  const n = act(t), rival = RIVALS[eventOf(round.event)?.rival]?.n, o = n === 2 && foe(race.cars, mine, rival), who = n === 1 ? mine : o; plate($('#plate'), who && { me: n === 1, who: n === 1 ? titleText(save.p.title) : who.cfg.name === rival ? 'Your rival' : 'The one to beat', name: who.cfg.name, car: CARS[who.cfg.body].name });
  const T = world.track, L = T.L; if (who) { const s = portraitCam(who, (t - ACTS[n - 1]) / (ACTS[n] - ACTS[n - 1]), who === mine ? 1 : -1); cam.fov = s.fov; cam.position.set(s.x, s.y, s.z); cam.lookAt(s.lx, s.ly, s.lz); return; } if (T.open) return tour(n ? 3.4 + (t - ACTS[2]) * 2.55 : t * 1.7); if (!n) { const k = ease(t / ACTS[0]), a = T.at(0); cam.fov = 44; cam.position.set(a.x - mix(150, 62, k), a.y + mix(76, 34, k), a.z + mix(-190, -96, k)); cam.lookAt(a.x + 6, a.y + 6, a.z + mix(60, 10, k)); }
  else { const k = ease(Math.min(1, (t - ACTS[2]) / 1.1)), q = T.at(L - mix(2, 44, k), T.half * .92), l = T.at(L - mix(12, 40, k), 0); cam.fov = 46; cam.position.set(q.x, q.y + .85, q.z); cam.lookAt(l.x, l.y + .7, l.z); }
}

/* ---------- main loop ---------- */
const spot3 = (x, z, a) => { const o = room3?.on ? room3.at : world.track.at(8); return { vis: { x: o.x + x, y: o.y, z: o.z + z, q: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } }, vx: 0, vz: 0, h: a, steer: 0, wheel: 0, slot: 0, susp: [0, 0, 0, 0], air: 0, hp: 100 }; }; let odd = false, frames = 0, acc = [];
function simulate(dt) {
  assist(dt); abil.update(race, mine, dt);
  const was = pre; pre = Math.max(0, pre - dt); const n = Math.ceil(pre); if (pre <= 3 && n !== shownN) { shownN = n; if (n > 0) { big(String(n), 950); world.lights(4 - n); au.sfx('beep'); au.duck(.17); } }
  if (was > 0 && pre === 0) { race.live = true; big('Go', 1000); fitHud(opts.hud); /* the mode has its title by now */ if (!calm) if (!world.track.open) for (let i = 0; i < (lite ? 2 : 5); i++) { const q = world.track.at(130 + i * 26, (i % 2 ? 1 : -1) * (world.track.wall + 24)); setTimeout(() => state === 'race' && fx.firework(q.x, q.y + 46 + i * 5, q.z), i * 170); } if (coarse) pop('Hold Gas to drive', 'good'); world.lights(4); au.sfx('go'); } const i = input(); race.probe = perf.on ? perf.add : null; perf.run('sim', () => race.tick(dt, { [mine.id]: i })); ledger?.tick(dt); if (lab.on) lab.tick(race, mine, dt); else hints.tick(race, mine, dt);
  for (const c of race.cars) { const v = speed(c); c.braking = c === mine && !mine.finish ? race.live && i.brake > 0 : v < (c.pv ?? v) - 5 * dt; c.pv = v; }
  if (net.role === 'host' && race.live && (clockT -= dt) <= 0) { clockT = 4; net.event({ k: 't', t: Math.round(race.t * 100) / 100 }); } /* weather and track events run on this clock */
  if (net.role && (sendT -= dt) <= 0) { sendT = .05; perf.run('net', () => net.states(net.role === 'host' ? race.cars.map(c => race.pack(c)) : [race.pack(mine)])); }
}
const look3 = new THREE.Vector3(); let archAt = null;
/** Engines, tyres, wind and nitro for one frame. */
function sound(dt, cinema) {
  const i = mine.loc.i, T = world.track; au.engines(dt, { cars: race.cars.filter(c => !c.gone), me: watching() || race.mode?.S.over ? focus || mine : mine, cam: cam.position, dir: cam.getWorldDirection(look3), gas: input().gas && !cinema, free: pre > 0, live: race.live, vol: cinema || mine.finish ? .45 : 1, tunnel: T.inTunnel(i), city: world.base === 'harbor' || world.id === 'bay', own: mine, ground: surface(world.base, mine), wet: Math.max(world.look.wet > .5 ? .5 : 0, skyNow?.wet || 0),
    bang(c, k) { c.bang = clock + .1 + k * .12; if (c === mine && k >= 1) { shake = Math.max(shake, .32); fov += 5; } if (k >= 1) fx.ring(c.x, c.y + .2, c.z, '#8fd0ff', 4, .3); const h = c.vis, b = 2.3; fx.sparks(h.x - Math.sin(c.h) * b, h.y + .4, h.z - Math.cos(c.h) * b, 3 + k * 9 | 0, '#ff9a3a', 5); } });
}
/** Who the skill in hand would go for, and a warning when a missile comes for you. */
function sight() { const k = mine.item, aims = k === 'missile' || k === 'grapple', to = aims && !mine.out ? race.aim(mine, k) : null; return { me: mine, aim: to, color: SKILLS[k]?.c, views }; }
/** The sky of this race: light, wet road, what falls, and lamps that come on when it gets dark. */
let dusk = null, skyNow = null;
function climate(dt) {
  const k = race.sky, t = race.t, w = k.at(t), h = k.light(t), b = calm ? 0 : k.bolt(t); skyNow = w; if (!k.plain || dusk !== null) { world.climate(k.plain ? null : w, h, b); const d = world.night || w.dark > .7; if (dusk !== d) { dusk = d; for (const v of views.values()) { v.headOn(d); v.lights(d ? .75 : .15); } fx.night(world.night); } }
  eventFx.draw(race, dt); skyFx.draw(w, t, dt, { bright: (1 - .6 * w.dark) * Math.min(1, h.amb) * (world.look.night ? .3 : 1), bolt: b, share: (pilot?.step || 0) >= 2 ? .5 : 1, inside: world.track.inTunnel(mine.loc.i), sound: !paused });
}
/** Everything visual for one frame of a race. */
function draw(dt) {
  for (const s of world.arches) { const g = world.track.wrap(mine.s - s), a = world.track.at(s); if (archAt?.get(s) < 0 && g >= 0 && g < 10) { fx.confetti(a.x, a.y + 7, a.z, lite ? 40 : 110); if (!mine.finish) au.sfx('cheer'); } (archAt ??= new Map()).set(s, g); }
  const reel = combat.playing, cinema = pre > 3 || reel, wet = world.look.wet > .5 || skyNow?.wet > .3; for (const c of combat.cars) {
    const v = views.get(c.id); v.sync(c, dt, clock); if (c !== mine || reel) v.root.visible = !(c.gone && !reel) && (cinema || c === focus || Math.hypot(c.vis.x - cam.position.x, c.vis.z - cam.position.z) > 3); if (c.gone && !reel) { trails.get(c.id).update(c, dt, clock); const t = tags.get(c.id); if (t) t.visible = false; continue; } // never block the camera
    trails.get(c.id).update(c, dt, clock); fx.skid(c, world.base); fx.car(c, dt, DUST[world.base], wet); const t = tags.get(c.id), p = c.vis; if (t) { t.position.set(p.x, p.y + 2.2 * (c.titan > 0 ? 1.35 : 1), p.z); const d = t.position.distanceTo(cam.position); t.visible = !cinema && d < 70 && d > 5; t.scale.set(3.4, .53, 1).multiplyScalar(cl(d / 18, .7, 3)); t.material.opacity = cl((70 - d) / 25, 0, 1); if (combat.hunted(c.id)) t.material.color.set('#ff3a30').multiplyScalar(2); else t.material.color.set(TEAM[c.team] || '#fff').multiplyScalar(world.night ? 1 : 1.6); }
  }
  combat.draw(dt, clock); modeFx.draw(dt, clock, cam, views, !reel && !cinema); fx.flush(); fx.items(combat.items, clock, dt, cam.position, reel || cinema || !race.live || mine.finish ? null : sight()); world.props(race.props); world.bay?.tick(dt, race, mine, fx, quakeHook, cam.position); const p = mine.vis, fx_ = Math.sin(mine.h), fz = Math.cos(mine.h), dark = world.night || world.track.inTunnel(mine.loc.i); beam.position.set(p.x + fx_ * 1.9, p.y + .85, p.z + fz * 1.9); beam.target.position.set(p.x + fx_ * 20, p.y - .4 + mine.loc.slope * 18, p.z + fz * 20); beam.intensity = mix(beam.intensity, dark ? 95 : 0, Math.min(1, dt * 6)); views.get(mine.id).headOn(dark);
}
/** An arrow at the edge of the screen towards what matters in this mode, when it is out of sight. */
function aim() { const t = race.live && !mine.gone && !combat.playing && modeFx.target, e = $('#aim'); if (!t) { e.hidden = true; return; } look3.set(t.x, t.y, t.z).project(cam); const back = look3.z > 1, off = back || Math.abs(look3.x) > .94 || Math.abs(look3.y) > .9; e.hidden = !off; if (!off) return; let x = back ? -look3.x : look3.x, y = back ? -Math.abs(look3.y) - .3 : look3.y; const k = 1 / Math.max(Math.abs(x) / .86, Math.abs(y) / .62, 1e-3); x *= k; y *= k; e.style.transform = `translate(${(x * 50 + 50) * innerWidth / 100}px,${(50 - y * 50) * innerHeight / 100}px)`; e.firstElementChild.style.transform = `rotate(${Math.atan2(x * innerWidth, y * innerHeight)}rad)`; e.style.color = t.c; txt(e.lastElementChild, `${Math.round(t.d)} m`); }
/** Where the time goes: F8 shows it, Shift+F8 saves it as a file (perf.js). */
const perf = createPerf(renderer, () => ({ map: world.id, mode: race ? race.mode?.def.name || 'Race' : 'garage', picture: opts.gfx, size: `${renderer.domElement.width}x${renderer.domElement.height}`, screen: hz + ' Hz', cap: opts.fps || pilot?.cap || even || 'none', step: pilot ? `${pilot.step}/${pilot.last}` : '-', eco: fit.eco, sharp: Math.round(fit.k * 100) + '%', cars: race?.cars.length || 0, riot: race?.cars.filter(c => c.riot > 0).length || 0, missiles: race?.missiles.length || 0, wrecks: race?.cars.filter(c => c.out > 0).length || 0, bodies: race?.world.bodies.len() || 0, ...fx.count, sounds: au.count(), loading: building || busy }));
addEventListener('keydown', e => { if (e.code !== 'F8') return; e.preventDefault(); if (e.shiftKey) { if (perf.on) perf.save(); } else perf.on = !perf.on; }); if (new URLSearchParams(location.search).has('perf')) perf.on = true;
let due = 0, previousCap = 0;
function frame(now) {
  requestAnimationFrame(frame); gaps.push(now - called); called = now; if (gaps.length > 90) { hz = screenRate(gaps); gaps = []; even = evenRate(hz, gpuAvg * (even ? 1.35 : 1)); /* back to every picture only with room to spare */ }
  const cap = opts.fps || state === 'race' && auto() && (pilot?.cap || even) || 0;
  if (cap !== previousCap) { previousCap = cap; due = now; }
  if (cap && now < due - 1) return;
  due = nextFrameDue(now, due, cap); // a cap on pictures, never on the physics
  if (photo.on && state !== 'menu') { prev = now; if (refit) { refit = false; resize(); } still(); return; } if (paused) { prev = now; if (refit) { refit = false; resize(); post.render(0, 0, world.look, 0, null, film); } return; }
  const raw = (now - prev) / 1000; prev = now; if (busy || coarse && upright.matches && !net.role) return; const dt = Math.min(.1, Math.max(.001, raw)); clock += dt; step(dt, raw); }
let hudDt = 0, tick = 0, cpu0 = 0, clockT = 0;
function step(dt, raw) {
  cpu0 = performance.now();
  if (refit) { refit = false; resize(); } // sizing empties the canvas, so do it right before drawing
  let rushT = 0; cam.clearViewOffset(); const start0 = room3?.on ? room3.at : world.track.at(8);
  if (state === 'menu') {
    if (dirty) refresh();
    if (man) { const p = spot3(cfg.w + .75, -.5, 0).vis; man.position.set(p.x, p.y, p.z); man.visible = !studio.close && (!gridPhone.matches || (tab === 1 && $('#menu').dataset.page === 'garage')); man.rotation.y = studio.P.a; /* by the door, looking at you */ man.anim[0](clock); } for (const v of lobbyViews) v.sync(spot3([-3.6, 3.6, -6.8, 6.8, 0][v.i], [-3.4, -3.4, -5.6, -5.6, -7.4][v.i], [.25, -.25, .45, -.45, 0][v.i]), dt, clock); if (!dragging && lobbyViews.length) { const P = studio.P; P.a += (.5 + Math.sin(clock * .12) * .55 - Math.atan2(Math.sin(P.a), Math.cos(P.a))) * Math.min(1, dt); }
    const wide = innerWidth > 900 && !gridPhone.matches && !(coarse && innerHeight <= 500), lamp = (l, a, r, h, k) => { l.position.set(start0.x + Math.sin(a) * r, start0.y + h, start0.z + Math.cos(a) * r); l.target.position.set(start0.x, start0.y + .5, start0.z); l.intensity = k; };
    studio.frame(dt, clock, { held: dragging, wide, side: document.body.classList.contains('hubside'), big: Math.max(1, cfg.l, cfg.h * .9) }); const Q = studio.P.a; lamp(beam, Q + .9, 8, 5, 52 * lit[0]); lamp(rim, Q - 1.9, 7, 4, 40 * lit[0] + 90 * lit[1]); rim.color.set(lit[1] ? profileOf(cfg.body).hue : '#a9c8ff'); if (room3?.on) renderer.toneMappingExposure = room3.look.exp * (.35 + .65 * lit[0]); world.update(clock, cam, start0); if (photo.on) { fx.update(dt, renderer.domElement.height, cam); return still(); }
  } else {
    if (!race) return; pace = film.pace(raw < .2 ? raw : dt, pace); dt *= pace; simulate(dt); if (!race) return; const reel = combat.playing; perf.run('draw', () => draw(reel ? combat.step(dt) : dt)); const cinema = pre > 3; document.body.classList.toggle('cine', cinema || !!mine.finish || mine.out > 0 && !mine.gone || !!race.mode?.S.over); if (mine.gone && !goneAt) goneAt = clock; const seeing = watching(); if (seeing && (!focus || focus.gone || focus === mine)) { focus = mine.nemesis && race.get(mine.nemesis.id) && !race.get(mine.nemesis.id).gone ? race.get(mine.nemesis.id) : race.rank().find(c => !c.gone) || mine; snapCam = true; } document.body.classList.toggle('watching', seeing); $('#watch').hidden = !seeing; if (seeing) txt($('#watch span'), `Watching ${focus.cfg.name}`); if (race.mode && race.live && !reel) beat.tick(race.mode, mine, clock, au.sfx, near); if (!cinema) plate($('#plate'), null); if (pre < 3.2 && !$('#tip').hidden) ui.tip(null); aim(); const hotNow = mine.boosting && !mine.out; if (hotNow && !wasHot && race.live) { film.ignite(mine); fov += 6; } wasHot = hotNow;
    if (combat.playing) { /* its own cameras */ } else if (cinema) cine(9.2 - pre); else if (race.mode?.S.over && !race.mode.def.plain) around2(focus || mine, dt); else if (seeing) { film2 ? around2(focus, dt) : chase(dt, snapCam); snapCam = false; } else if (mine.finish) { const s = finishCam(mine, race.t - mine.finish, gate, calm); cam.fov = s.fov; cam.position.set(s.x, s.y, s.z); cam.lookAt(s.lx, s.ly, s.lz); if (Math.random() < dt * 1.6) fx.firework(mine.x + (Math.random() - .5) * 160, mine.y + 55 + Math.random() * 40, mine.z + 40 + Math.random() * 110); }
    else if (mine.out > 0) { wreckCam(); shake *= Math.exp(-4 * dt); wasOut = true; }
    else if (leapCam(dt)) { wasOut = true; shake *= Math.exp(-4 * dt); }
    else { chase(dt, pre > 2.95 || wasOut); wasOut = false; rushT = mine.boosting ? 1 : cl((speed(mine) - 22) / 62, 0, 1) ** 1.3 * .7; }
    climate(dt); world.update(clock, cam, cinema || reel ? cam.position : mine.vis); hudDt += dt; if (!lite || hudDt > .045) { perf.run('hud', () => hud(hudDt)); hudDt = 0; } /* phones: numbers 20 times a second; every rewrite makes the browser lay the page out again */ if (resultsAt && clock > resultsAt && !combat.playing) { resultsAt = clock + .5; results(); } drawFlow(dt); sound(dt, cinema);
  }
  if (lite) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = fit.reach === 1 || (odd = !odd) && fit.reach >= .7; } // a struggling phone gets them every other frame
  for (const o of scene.children) if (o.isInstancedMesh || o.geometry?.isInstancedBufferGeometry) o.layers.mask = (o.isInstancedMesh ? o.count : o.geometry.instanceCount) ? 1 : 0; // an empty set draws nothing but costs as much as a full one
  cam.updateProjectionMatrix(); rush += (rushT - rush) * Math.min(1, dt * 6); fx.update(dt, renderer.domElement.height, cam); if (state === 'race' && mine) film.update(dt, cam, pre > 0 || mine.out ? null : mine, speed(mine), mine.boosting, '#ffb070'); efk.update(dt); clocked.poll(); if (perf.on || pilot && state === 'race' && ++tick % 3 === 0) clocked.start(perf.on ? perf.n : -1); cpu0 = performance.now() - cpu0; perf.run('submit', () => post.render(dt, rush * opts.blur, state === 'menu' && room3?.on ? room3.look : world.look, 0, state !== 'menu' && mine ? views.get(mine.id)?.root : null, film)); clocked.end(); perf.frame(raw);
  // Trade resolution for smoothness when the machine can't keep up.
  // The look (effects) is settled while the start camera flies round and remembered; once racing, sharpness drops in small steps, and effects go once if that is not enough.
  if (pilot) { if (auto() && state === 'race' && raw < .2) { const did = pilot.frame(gpuMs, cpu0, 1000 / Math.min(60, opts.fps || 60)); gpuMs = 0; if (did) { perf.decided(`${did}: step ${pilot.step} of ${pilot.last}, sharpness ${Math.round(fit.k * 100)}%`); suit(); if (Math.abs(maxPr * fit.k - pr) > .01) refit = true; store.set('pilot', { q: quality, s: pilot.step, t: Date.now() }); } } }
  else if (auto() && state === 'race' && raw < .2 && ++frames > 6) { acc.push(raw * 1000); if (frames === (lite ? 30 : 40)) { const ms = usual(acc); frames = 0; acc = []; if (tune(opts.fps ? Math.min(ms, ms * opts.fps / 60) : ms, pre > 0)) { perf.decided(`effects saved ${fit.eco}, sharpness ${Math.round(fit.k * 100)}%${lite ? `, scenery ${fit.reach}` : ''}`); suit(); refit = true; store.set('fit5', { q: quality, ...fit, t: Date.now() }); } } } // the first frames after a change are uneven
}

drawNav(); drawGarage(); drawCard(); ui.button(); drawArenas(); await setArena(arena); $('#menu').hidden = false; requestAnimationFrame(frame); setTimeout(efk.load, 1500); performance.mark('garage');
for (const q of document.querySelectorAll('.quick')) q.append(...QUICK.map((t, i) => el('button', { type: 'button', textContent: t, onclick: () => { au.unlock(); au.sfx('click'); net.quick(i); } })), ...(q.closest('#results') ? [el('p', { role: 'log' })] : []));
// A reload in a room is not a goodbye: the seat is kept for a moment, and this tab goes back to it.
{ let seat = null; try { seat = JSON.parse(sessionStorage.getItem('seat')); sessionStorage.removeItem('seat'); } catch { /* nothing kept */ } if (seat && Date.now() - seat.at < 28e3) net.resume(seat, cfg); }
const room = new URLSearchParams(location.search).get('room'); if (room && /^[A-Z0-9]{5}$/i.test(room)) { $('#code').value = room.toUpperCase(); msg('You\'re invited. Pick a car, then press Join.'); }
const gridPhone = mountGrid();
if (import.meta.env.DEV) window.__rr = { perf, save, hub, playEvent, get ledger() { return ledger; }, get gain() { return gain; }, get story() { return story; }, combat, film, trouble, onEmit, studio, photo, shoot, set orbit(v) { studio.P.a = v; }, get race() { return race; }, get mine() { return mine; }, get state() { return state; }, get pre() { return pre; }, set pre(v) { pre = v; }, step: (dt, n = 1) => { for (let i = 0; i < n; i++) { clock += dt; step(dt, 1); } }, sim: (dt, n) => { for (let i = 0; i < n; i++) simulate(dt); }, busy: v => { busy = v; }, world, net, cam, get post() { return post; }, scene, renderer, keys, fx, efk, quit, restart, get busySwap() { return dirty || !!swap; }, opts, pause, get paused() { return paused; }, get fit() { return fit; }, solo, setArena, change, au, ui, modeFx, get play() { return play; }, set play(p) { play = cleanPlay(p); ui.button(); }, get focus() { return focus; }, cine, tour, get pr() { return pr; } };
if (import.meta.env.DEV && new URLSearchParams(location.search).has('bench')) import('../tools/bench.js').then(b => b.all());
