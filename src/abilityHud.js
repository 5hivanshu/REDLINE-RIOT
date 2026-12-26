// What the player is told about skills: the three cards, what is in the slot and whether it would work now, what is running and for how long, and what came of it.
import { icon } from './icons.js';
import { COOLDOWN, SKILLS } from './roster.js';
const $ = s => document.querySelector(s), el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; }, txt = (e, s) => { if (e.textContent !== s) e.textContent = s; }, { hypot, max, min, ceil } = Math;

/** The timer behind each skill that lasts, and how long it runs. */
export const LASTS = { surge: ['boost', 3.1], shield: ['shield', 8], ghost: ['ghost', 5], rail: ['rail', 6], titan: ['titan', 6], blaze: ['blaze', 3.2], well: ['well', 3], grapple: ['hook', 1.7], leap: ['boost', 1.6] };
export const PICKING = { manual: 'Manual', assist: 'Assisted', auto: 'Automatic' };
/** Would skill k do something right now? { s: words for the player, ok, to: the rival it would go for }. Uses the same rules as the skill itself. */
export function outlook(race, c, k) {
  if (!race.live) return { s: 'READY', ok: true }; if (c.out > 0) return { s: 'WRECKED', ok: false };
  if (k === 'missile' || k === 'grapple') { const to = race.aim(c, k); return to ? { s: 'TARGET ACQUIRED', ok: true, to } : { s: 'NO TARGET', ok: false }; }
  if (k === 'repair' && c.hp >= 99.5) return { s: 'FULL HEALTH', ok: false };
  if (k === 'shock' || k === 'emp') { const n = race.reach(c, k).length; return n ? { s: n > 1 ? `${n} TARGETS` : 'TARGET ACQUIRED', ok: true, n } : { s: 'NO TARGET', ok: false }; }
  const l = LASTS[k]; if (l && k !== 'surge' && k !== 'leap' && c[l[0]] > .2) return { s: 'ACTIVE', ok: false }; return { s: 'READY', ok: true };
}
/** Which of the offered skills helps most now; 0 when nothing stands out. */
export function suggest(race, c, offer) {
  const w = k => k === 'repair' ? (c.hp < 45 ? 5 : c.hp < 70 ? 2 : -1) : k === 'missile' || k === 'grapple' ? (race.aim(c, k) ? 3 : -1) : k === 'shock' || k === 'emp' ? (race.reach(c, k).length ? 2.5 : 0) : k === 'shield' ? 1.5 : k === 'surge' ? 2 : 1;
  let b = 0; offer.forEach((k, i) => { if (w(k) > w(offer[b])) b = i; }); return b;
}
/** Should the game press the button for the player now? held = seconds since the skill was put in the slot: never before the player could read what it is. */
export const pressNow = (race, c, k, held) => { if (held < 1.6) return false; const o = outlook(race, c, k), close = race.prey(c, 24); return k === 'repair' ? c.hp < 65 : k === 'missile' || k === 'grapple' || k === 'shock' || k === 'emp' ? o.ok : k === 'surge' || k === 'leap' ? !(c.boost > 0) : !!close || held > 12; };

/** g = { mode(): manual, assist or auto; key(): the key for "use"; touch; sfx(k); pick(i) } */
export function createAbilityHud(g) {
  const offer = $('#offer'), item = $('#item'), run = $('#running'), note = $('#abil'), warn = $('#warn'); let shown = null, cards = [], best = 0, held = 0, had = null, noteT = 0, acts = [], flash = null, flashT = 0, wait = 0;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pulses = new WeakMap();
  function pulse(node) {
    pulses.get(node)?.cancel();
    if (motion.matches || !node.animate) return;
    pulses.set(node, node.animate([
      { opacity: .55, translate: '0 8px' },
      { opacity: 1, translate: '0 0' }
    ], { duration: 220, easing: 'cubic-bezier(.2,1.2,.5,1)' }));
  }
  const say = (title, sub, k, tone = '') => { note.replaceChildren(el('i', { innerHTML: icon(k) }), el('b', { textContent: title }), el('span', { textContent: sub || '' })); note.className = tone; note.style.setProperty('--c', SKILLS[k]?.c || '#ffb24a'); note.hidden = false; pulse(note); noteT = 2.4; };
  return {
    say, get busy() { return !note.hidden; }, clear() { offer.hidden = note.hidden = warn.hidden = true; run.replaceChildren(); shown = had = null; acts = []; held = noteT = flashT = 0; },
    /** A skill of the player's has started. */ began(k, sig) { const l = LASTS[k]; if (l) { acts = acts.filter(a => a.f !== l[0] || a.e?.remove()); acts.push({ k, f: l[0], d: 0, sig }); } },
    flash(s) { flash = s; flashT = 1; },
    update(race, c, dt) {
      const m = g.mode(), O = c.offer;
      if (O !== shown) {
        shown = O; if (O) { best = suggest(race, c, O); wait = m === 'manual' ? 9 : 1.1; const auto = m === 'auto' && g.touch;
          cards = O.map((k, i) => { const s = SKILLS[k], b = el('button', { type: 'button' }, el('kbd', { textContent: g.touch ? 'Tap' : i + 1 }), el('em', { textContent: s.g }), el('i', { innerHTML: icon(k) }), el('b', { textContent: s.n }), el('span', { textContent: s.d })); b.style.setProperty('--c', s.c); b.classList.toggle('best', m !== 'manual' && i === best); b.addEventListener('pointerdown', e => { e.preventDefault(); if (race.live) g.pick(i); }); return b; });
          offer.replaceChildren(...cards, el('u')); offer.classList.toggle('mini', auto); offer.hidden = false; g.sfx('cards'); }
        else { offer.hidden = true; }
      }
      if (O) { offer.lastChild.style.transform = `scaleX(${max(0, c.offerT / 4)})`; if ((wait -= dt) <= 0) g.pick(best); }
      // the slot
      const k = c.item; if (k !== had) { had = k; held = 0; if (k) pulse(item); } held += dt;
      if (k) { const o = outlook(race, c, k); txt(item.querySelector('small'), o.to ? `${o.s}: ${o.to.cfg.name}` : o.s); item.classList.toggle('wait', !o.ok); if (m === 'auto' && race.live && !c.out && !c.finish && pressNow(race, c, k, held)) race.use(c); } else txt(item.querySelector('small'), '');
      // what is running: read from the car itself, so the seconds are true
      if (c.shield > 0 && !acts.some(a => a.f === 'shield')) acts.push({ k: 'shield', f: 'shield', d: 0 }); if (c.emp > 0 && !acts.some(a => a.f === 'emp')) acts.push({ k: 'emp', f: 'emp', d: 0, bad: true });
      for (const a of acts) { const t = c[a.f]; a.d = max(a.d, t); if (!a.e) { a.e = el('div', { className: a.bad ? 'bad' : '' }, el('i', { innerHTML: icon(a.k) }), el('b', { textContent: a.bad ? 'Engine cut' : SKILLS[a.k].n }), el('span'), el('u')); a.e.style.setProperty('--c', SKILLS[a.k].c); run.append(a.e); }
        if (t > 0) { txt(a.e.children[2], t.toFixed(1)); a.e.lastChild.style.transform = `scaleX(${min(1, t / a.d)})`; } else if (!a.end) { a.end = .8; if (!a.sig) g.ends(a.k); a.e.classList.add('end'); txt(a.e.children[2], a.bad ? 'Restarted' : flashT > 0 && flash ? flash : 'Expired'); a.e.lastChild.style.transform = 'scaleX(0)'; } else if ((a.end -= dt) <= 0) { a.e.remove(); a.gone = true; } }
      let M = Infinity;
      if (race.missiles.length && !c.out) {
        const speed = hypot(c.vx, c.vz);
        for (const missile of race.missiles) {
          if (missile.to !== c.id) continue;
          M = min(M, hypot(missile.x - c.x, missile.z - c.z) / max(12, missile.v - speed));
        }
      }
      warn.hidden = M === Infinity; if (!warn.hidden) { txt(warn.children[2], c.shield > 0 ? 'Your shield will stop it' : c.item === 'shield' || c.item === 'ghost' ? `Use ${SKILLS[c.item].n} now` : `${min(9.9, M).toFixed(1)} s`); g.incoming(M); }
      if (acts.some(a => a.gone)) acts = acts.filter(a => !a.gone); if (flashT > 0) flashT -= dt; if (noteT > 0 && (noteT -= dt) <= 0) note.hidden = true;
    },
    /** Names, key and icon of the slot; called when something changes. */
    slots(c) { const s = SKILLS[c.item]; item.classList.toggle('on', !!s); item.classList.toggle('none', !s); item.style.setProperty('--c', s?.c || '#7a8088'); item.querySelector('i').innerHTML = icon(s ? c.item : 'orb'); txt(item.querySelector('span'), s ? s.n : 'Pick up a core'); txt(item.querySelector('em'), s ? g.mode() === 'auto' ? 'AUTO-USE' : s.v : ''); item.setAttribute('aria-label', s ? `${s.n}: ${s.v}` : 'No skill yet'); const q = $('#sig'), z = SKILLS[c.st.ab]; q.style.setProperty('--c', z.c); q.querySelector('i').innerHTML = icon(c.st.ab); txt(q.querySelector('span'), c.st.abn); },
  };
}
