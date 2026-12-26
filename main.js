// Paper Pilot: flying, racing, crumpling and everything on screen.
import * as T from 'three';
import { Ink, U, bakeShadows, Kit } from './ink.js';
import { buildHouse, around, floorBelow, roomAt } from './house.js';
import { GATES, dirs, line, takeoff, START as FIRST, JOIN, WEST, FANS, LAMPS, RUNWAY } from './course.js';
import { CRAFT, TIERS, build, RIVALS, paintCanvas, makePlane, makeFan, makeLamp, makeRings, makeLights, makeVane, makeBand, makeDart, makeBox, FOLDS, outline, RING_R } from './things.js';
import { makeCockpit } from './cockpit.js';
import { sound } from './sound.js';
import { makeStudio } from './studio.js';

const $ = i => document.getElementById(i), LAPS = 2, NG = GATES.length, V = T.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (r, dt) => 1 - Math.exp(-r * dt);
const kept = { ...(window.claude?.hot?.data || {}) };      // what you have won: kept in this browser, and carried over when the game updates while it is open
const store = { get(k, d) { try { const v = localStorage.getItem('paperdrive-' + k); if (v != null) return JSON.parse(v) ?? d; } catch { /* storage is blocked here */ } return kept[k] ?? d; }, set(k, v) { kept[k] = v; try { localStorage.setItem('paperdrive-' + k, JSON.stringify(v)); return true; } catch { return false; /* private window or full: play on without saving */ } } };
window.claude?.hot?.snapshot?.(() => kept);
const open = p => p.need === 1 ? races > 0 || tried : p.need <= races;      // the Racer and the Glider open after your first go, even if you stop before the end
let races = store.get('races', 0), tried = store.get('tried', false), best = store.get('best2', null), hard = store.get('hard', 0), coins = store.get('coins', 0), craft = store.get('craft', 0), tier = store.get('tier', 0), armed = store.get('missiles', true), pilot = store.get('pilot', true); if (!CRAFT[craft] || !open(CRAFT[craft])) craft = 0; if (!TIERS[tier] || TIERS[tier].need > races) tier = 0;

const r = new T.WebGLRenderer({ canvas: $('view'), powerPreference: 'high-performance' }); r.outputColorSpace = T.LinearSRGBColorSpace; r.autoClear = false;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(70, 1, .1, 160), ink = new Ink(r); buildHouse(scene); bakeShadows(r, scene);
const START = [33.6, RUNWAY.z];
let quality = 1; const size = () => { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 1.75) * quality; r.setPixelRatio(d); r.setSize(w, h, false); ink.size(Math.round(w * d), Math.round(h * d)); cam.aspect = w / h; cam.fov = w < h ? 86 : 70; cam.updateProjectionMatrix(); pit.cam.aspect = w / h; pit.cam.fov = cam.fov; pit.cam.updateProjectionMatrix(); };
const pit = makeCockpit(); pit.cam = new T.PerspectiveCamera(70, 1, .02, 10);
const fans = FANS.map(makeFan), lamps = LAMPS.map(makeLamp), rings = makeRings(scene), lights = makeLights(), vane = makeVane(); [...fans, ...lamps, lights, vane].forEach(o => scene.add(o.g));
const shade = () => { const k = new Kit(); k.tube(0, 0, 0, 1, 1, .02, 0x4a3560, 0, 18); const m = k.mesh(); scene.add(m); return m; };

/* ---------- who is flying ---------- */
const flyer = (canvas, o = {}, F) => { const m = makePlane(canvas, F), f = { m, sh: shade(), pos: new V(), prev: new V(), vel: new V(), yaw: 0, pitch: 0, roll: 0, v: 0, prog: 0, down: 0, done: 0, ...o }; m.g.scale.setScalar(o.scale || 1); scene.add(m.g, m.ball); f.bv = new V(); return f; };
let kit = build(craft, tier); const shape = () => kit.F;
const me = flyer(paintCanvas(...kit.paint), {}, shape()), ai = RIVALS.map(o => flyer(paintCanvas(o.paint, o.a, o.b), o));
const wear = (c, n = tier) => { craft = c; tier = n; store.set('craft', c); store.set('tier', n); refold(); }, refold = () => { kit = build(craft, tier); me.scale = kit.size; studio.refresh(); scene.remove(me.m.g, me.m.ball); me.m = makePlane(studio.canvas, shape()); scene.add(me.m.g, me.m.ball); };
const studio = makeStudio({ store, own: () => paintCanvas(...kit.paint), level: () => races, coins: () => coins, spend: n => { coins -= n; store.set('coins', coins); sound.start(); sound.box(); }, outline: () => outline(shape()), show: () => { me.m.tex.needsUpdate = true; }, done: () => home() });
let mode = 'title', kind = 'race', t = 0, clock = 0, count = 0, passed = 0, ini = 0, combo = 0, boost = 0, near = 0, safe = 0, rolling = false, fp = store.get('fp', false), shake = 0, room = '', lapAt = 0, wrong = 0, ghostT = 0;
const fwd = (f, o = new V()) => o.set(Math.sin(f.yaw) * Math.cos(f.pitch), Math.sin(f.pitch), Math.cos(f.yaw) * Math.cos(f.pitch));

/* ---------- controls: keys, Xbox pad, touch ---------- */
const keys = {}, inp = { x: 0, y: 0 }; let touch = null;
addEventListener('keydown', e => { if (mode === 'paint') { if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); studio.undo(); } if (e.code === 'Escape') home(); return; } if (e.repeat) { if (/Arrow|Space/.test(e.code)) e.preventDefault(); return; } keys[e.code] = 1; if (/Arrow|Space/.test(e.code) && mode !== 'title') e.preventDefault();
  if (e.code === 'Space') fire(); if (/Shift/.test(e.code)) spin(); if (e.code === 'KeyC') view(); if (e.code === 'KeyM') mute(); if (e.code === 'KeyR' && mode === 'fly' && !me.down) crumple(me, 'Back to your last ring'); if (e.code === 'Escape' || e.code === 'KeyP') pause(); });
addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; if (mode === 'fly') pause(); });
$('view').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; touch = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; }); addEventListener('pointermove', e => { if (touch?.id === e.pointerId) { touch.dx = clamp((e.clientX - touch.x) / 70, -1, 1); touch.dy = clamp((touch.y - e.clientY) / 70, -1, 1); } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (touch?.id === e.pointerId) touch = null; });
const dead = (v, z) => Math.abs(v) < z ? 0 : v;
// the Xbox pad is looked at once a frame, menus and pause included
const pad = { on: false, x: 0, y: 0, now: [], new: [], used: false, hit(i) { const w = this.new[i]; this.new[i] = false; return w; },
  look() { let p = null; try { p = [...(navigator.getGamepads?.() || [])].find(g => g && g.connected); } catch { /* the pad is blocked here */ } this.on = !!p; if (!p) { this.new = []; this.x = this.y = 0; return; } const b = p.buttons.map(q => !!q?.pressed); this.new = b.map((v, i) => v && !this.now[i]); this.now = b; this.x = p.axes[0] || 0; this.y = p.axes[1] || 0; if (this.new.some(Boolean) || Math.hypot(this.x, this.y) > .5) this.used = true; } };
addEventListener('pointerdown', () => { pad.used = false; mark(null); });
// menus on the pad: stick or arrows to move, A to press, B to go back, Menu to pause and carry on
let sel = null, selKey = '', selIn = '', wait = 0; const BACK = { title: null, folding: 'unfold', paint: 'painted', paused: 'resume', over: 'home' };
const mark = b => { sel?.classList.remove('sel'); sel = b; if (b) { b.classList.add('sel'); selKey = b.id || b.textContent; b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } };
function menu(dt) {
  const id = Object.keys(BACK).find(i => !$(i).hidden); if (!id) { if (sel) mark(null); selIn = ''; if (pad.hit(9)) pause(); return; } if (!pad.on || !pad.used) return;
  const all = [...$(id).querySelectorAll('button:not(:disabled)')].filter(b => b.offsetParent), mid = b => { const q = b.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2, q]; };
  if (id !== selIn) { selIn = id; mark($(id).querySelector('.go.main:not(:disabled)') || all[0]); wait = .25; } else if (!sel || !all.includes(sel)) mark(all.find(b => (b.id || b.textContent) === selKey) || all[0]);
  if (pad.hit(9)) { if (id === 'paused') return pause(); if (id === 'title') return go('race'); } if (pad.hit(1) && BACK[id]) { $(BACK[id]).click(); return; } if (pad.hit(0) && sel) { const b = sel; b.click(); b.blur(); pad.new = []; return; }
  const X = pad.now[15] ? 1 : pad.now[14] ? -1 : Math.abs(pad.x) > .55 && Math.abs(pad.x) > Math.abs(pad.y) ? Math.sign(pad.x) : 0, Y = X ? 0 : pad.now[13] ? 1 : pad.now[12] ? -1 : Math.abs(pad.y) > .55 ? Math.sign(pad.y) : 0; if (!X && !Y) { wait = 0; return; } if ((wait -= dt) > 0) return; wait = wait < -.5 || !menu.held ? .32 : .15; menu.held = true; setTimeout(() => { if (!wait) menu.held = false; }, 200);
  const [x, y, q] = mid(sel); let best = null, bd = 1e9; for (const b of all) { if (b === sel) continue; const [u, v, w] = mid(b), dx = u - x, dy = v - y, along = dx * X + dy * Y; if (X ? along < 4 || Math.min(q.bottom, w.bottom) - Math.max(q.top, w.top) < 4 : along < Math.min(q.height, w.height) * .6) continue; const d = along + (X ? Math.abs(dy) * 2 : Math.max(0, w.left - x, x - w.right) * 2 + Math.abs(dx) * .15); if (d < bd) { bd = d; best = b; } } if (best) mark(best);
}
function read(dt) {
  let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); if (touch) { x = touch.dx; y = touch.dy; }
  const sx = pad.on ? dead(pad.x, .14) : 0, ay = Math.abs(pad.y), lean = Math.max(.3, Math.abs(sx) * .55), sy = !pad.on || ay < lean ? 0 : Math.sign(pad.y) * Math.min(1, (ay - lean) / (.95 - lean)); if (sx || sy) { x = Math.sign(sx) * Math.min(1, Math.max(0, (Math.abs(sx) - .14) / .8)) ** 1.25; y = -sy; }
  if (pad.hit(3)) view(); if (pad.hit(2)) spin(); if (pad.hit(7) || pad.hit(0)) fire(); if (pad.hit(1) && mode === 'fly' && !me.down) crumple(me, 'Back to your last ring');
  if (pilot) y = -y;      // pilot style, on every kind of control: pull down to climb, push up to dive
  inp.x += (x - inp.x) * ease(12, dt); inp.y += (y - inp.y) * ease(7, dt);
}
const view = () => { fp = !fp; store.set('fp', fp); camLabel(); }, camLabel = () => { $('cam').textContent = fp ? 'Third person' : 'Cockpit'; }, mute = () => { const o = sound.toggle(); $('snd').textContent = o ? 'Sound on' : 'Sound off'; };
const pause = () => { if (mode === 'fly' || mode === 'count') { me.back = mode; mode = 'pause'; sound.music(0); sound.wind(0); show('paused'); } else if (mode === 'pause') { mode = me.back; if (mode === 'fly') sound.music(1); show(null); } };

/* ---------- screens ---------- */
const show = id => { for (const s of ['title', 'paint', 'folding', 'paused', 'over']) $(s).hidden = s !== id; $('hud').hidden = id === 'title' || id === 'over' || id === 'folding' || id === 'paint'; };
let tt = 0; const toast = (s, big, joke) => { $('toast').textContent = s; if (joke) { const j = document.createElement('small'); j.textContent = joke; $('toast').append(j); } $('toast').className = big ? 'big on' : 'on'; tt = big ? 1.1 : joke ? 3 : 1.9; };
const time = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`, ord = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
// folding: the outline of the sheet after each fold, eight points going round
const SHEET = [.2, .05, .5, .05, .5, .05, .8, .05, .8, .5, .8, .95, .2, .95, .2, .5], CORNERS = [.2, .35, .5, .05, .5, .05, .8, .35, .8, .5, .8, .95, .2, .95, .2, .5];
const STEPS = { classic: [SHEET, CORNERS, [.32, .55, .5, .05, .5, .05, .68, .55, .74, .75, .8, .95, .2, .95, .26, .75], [.25, .62, .5, .05, .5, .05, .75, .62, .92, .94, .5, .86, .5, .86, .08, .94]], dart: [SHEET, CORNERS, [.4, .5, .5, .03, .5, .03, .6, .5, .64, .75, .68, .95, .32, .95, .36, .75], [.4, .5, .5, .01, .5, .01, .6, .5, .74, .97, .5, .9, .5, .9, .26, .97]], glider: [SHEET, [.2, .32, .4, .32, .6, .32, .8, .32, .8, .5, .8, .95, .2, .95, .2, .5], [.2, .5, .36, .32, .64, .32, .8, .5, .8, .6, .8, .95, .2, .95, .2, .6], [.1, .38, .36, .22, .64, .22, .9, .38, .98, .8, .5, .84, .5, .84, .02, .8]] };
let fo = null; function paper(k) { const g = $('sheet').getContext('2d'), S = STEPS[FOLDS[fo.i].id], a = S[Math.floor(k)], b = S[Math.min(3, Math.floor(k) + 1)], u = k % 1, e = u * u * (3 - 2 * u), pt = a.map((v, i) => (v + (b[i] - v) * e) * 360); g.clearRect(0, 0, 360, 360); g.save(); g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 16; i += 2) g.lineTo(pt[i], pt[i + 1]); g.closePath(); g.save(); g.clip(); g.drawImage(studio.canvas, 0, 0, 360, 360); g.restore(); g.strokeStyle = '#1f1430'; g.lineWidth = 6; g.stroke(); g.setLineDash(fo.n < 3 ? [10, 9] : []); g.lineWidth = 3; g.beginPath(); g.moveTo(180, (pt[3] + pt[5]) / 2); g.lineTo(180, (pt[11] + pt[13]) / 2); g.stroke(); g.restore(); }
function startFold(i) { fo = { i, n: 0, k: 0 }; $('foldname').textContent = FOLDS[i].name; $('foldnote').textContent = `${FOLDS[i].note}. Tap to make each fold.`; $('crease').textContent = 'Fold'; show('folding'); paper(0); }
function crease() { if (fo.busy) return; if (fo.n === 3) { wear(fo.i); hangar(); return show('title'); } fo.n++; fo.busy = 1; sound.start(); sound.unfold(); const t0 = performance.now(); const go = now => { const u = clamp((now - t0) / 380, 0, 1); paper(fo.n - 1 + u * .9999); if (u < 1) return requestAnimationFrame(go); paper(fo.n); fo.busy = 0; if (fo.n === 3) $('crease').textContent = 'Fly this one'; }; requestAnimationFrame(go); }
$('crease').onclick = $('sheet').onclick = crease; $('unfold').onclick = () => show('title'); $('missiles').onclick = () => { armed = !armed; store.set('missiles', armed); hangar(); };
const top = () => TIERS.findLastIndex(x => x.need <= races);
function hangar() {
  $('missiles').textContent = armed ? 'Missiles on' : 'Missiles off'; $('missiles').setAttribute('aria-pressed', armed);
  $('planes').replaceChildren(...CRAFT.map((p, i) => { const lock = !open(p), k = build(i, p.solo ? 0 : tier), b = document.createElement('button'), o = document.createElement('canvas'), g = o.getContext('2d'), q = outline(k.F), W = p.sail ? 140 : Math.min(140, k.F.w * 200), H = 104; o.width = 150; o.height = 116; g.lineJoin = 'round'; g.save(); g.beginPath(); for (let j = 0; j < q.length; j += 2) g.lineTo(75 + (q[j] - .5) * W, 6 + q[j + 1] * H); g.closePath(); g.save(); g.clip(); g.drawImage(i === craft ? studio.canvas : paintCanvas(...k.paint), 75 - W / 2, 6, W, H); g.restore(); g.strokeStyle = '#1f1430'; g.lineWidth = 5; g.stroke(); g.restore(); g.lineWidth = 3; g.beginPath(); g.moveTo(75, 8); g.lineTo(75, 104); g.stroke();
    const n = document.createElement('b'), s = document.createElement('span'); n.textContent = p.name; s.textContent = lock ? (p.need === 1 ? 'After 1 race' : `Level ${p.need}`) : p.note || FOLDS[p.fold].note; b.append(o, n, s); b.disabled = lock; b.setAttribute('aria-pressed', i === craft); b.onclick = () => { if (p.solo) { wear(i); hangar(); } else startFold(i); }; return b; }));
  const solo = CRAFT[craft].solo; $('foldhead').textContent = solo ? `${CRAFT[craft].name} is one of a kind, so it has no tiers` : `${CRAFT[craft].name} tiers`;
  $('folds').replaceChildren(...TIERS.map((x, i) => { const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'), lock = x.need > races; n.textContent = x.name; s.textContent = lock ? `Level ${x.need}` : CRAFT[craft].notes ? CRAFT[craft].notes[i] : x.note; b.append(n, s); b.disabled = lock || solo; b.setAttribute('aria-pressed', !solo && i === tier); b.onclick = () => { wear(craft, i); hangar(); }; return b; }));
  $('tally').textContent = `Level ${races}. ${coins} coins. ${best ? `Best time ${time(best)}` : 'Every race wins levels and coins, and a top three place wins more'}`;
}
function go(k) { sound.start(); kind = k; reset(); mode = k === 'free' ? 'fly' : 'count'; count = 4.2; if (k === 'free') { sound.music(1); lights.set(3, 1); } show(null); document.activeElement?.blur(); boxes.forEach(b => { b.m.visible = armed && k === 'race'; b.off = 0; }); }
const again = () => go(kind), home = () => { if (kind !== 'free' && ini + passed > 0 && !tried) { tried = true; store.set('tried', true); } mode = 'title'; cam.clearViewOffset(); size(); sound.music(0); sound.wind(0); reset(); hangar(); show('title'); };
const openPaint = () => { reset(); mode = 'paint'; me.pos.set(0, 14, 0); rolling = false; ai.forEach(a => { a.on = false; a.m.g.visible = a.sh.visible = false; }); show('paint'); studio.open(); };
const steerLabel = () => { for (const i of ['ctrl', 'ctrl2']) $(i).textContent = pilot ? 'Pilot controls' : 'Normal controls'; for (const i of ['how1', 'how2']) $(i).textContent = pilot ? 'Pilot controls: down goes up, up dives.' : 'Normal controls: up goes up, down dives.'; }; steerLabel(); for (const i of ['ctrl', 'ctrl2']) $(i).onclick = () => { pilot = !pilot; store.set('pilot', pilot); steerLabel(); };
$('cosmetics').onclick = openPaint; $('race').onclick = () => go('race'); $('timed').onclick = () => go('timed'); $('free').onclick = () => go('free'); $('resume').onclick = pause; $('quit').onclick = $('home').onclick = home; $('fire').onclick = () => { fire(); $('fire').blur(); }; $('spin').onclick = () => { spin(); $('spin').blur(); }; $('again').onclick = again; for (const [i, f] of [['snd', mute], ['cam', view], ['stop', pause]]) $(i).onclick = () => { f(); $(i).blur(); }; camLabel();

function reset() {
  t = 0; clock = 0; passed = 0; ini = 0; combo = 0; boost = 0; safe = 0; rolling = true; lapAt = 0; ghostT = 0; room = ''; lights.set(0); shots.splice(0).forEach(s => scene.remove(s.m)); me.item = null; me.auto = null; me.spin = 0; steer = null; inp.x = inp.y = 0;
  Object.assign(me, { yaw: -Math.PI / 2, pitch: 0, roll: 0, v: 0, down: 0, done: 0, prog: 0, last: null }); me.pos.set(START[0], .28, START[1]); me.prev.copy(me.pos); me.m.g.visible = true; me.m.ball.visible = false;
  const G = [[31.8, -5.9], [31.8, -2.5], [35.3, -4.2], [30, -4.9], [33.6, -5.9], [33.6, -2.5], [35.3, -5.9], [35.3, -2.5], [30, -3.3]];
  ai.forEach((a, i) => { a.on = kind === 'race'; a.m.g.visible = a.sh.visible = a.on; a.m.ball.visible = false; a.leg = -1; a.path = takeoff(...G[i]); a.s = 0; a.join = false; a.v = 0; a.down = 0; a.done = 0; a.prog = 0; a.ph = i * 2; a.safe = 0; a.arm = 8 + i * 2.5; a.spin = 0; place(a, 0); a.look = null; a.prog = firstLeg(a.pos); });
  snapCam();
}

/* ---------- hitting things ---------- */
const q = new V(), n = new V();
function touchHouse(p, rad) {                      // the deepest thing the plane is touching, and how near the closest obstacle is
  let deep = 0, hit = null, close = 9; around(p.x, p.z, 1.8, s => { const cx = clamp(p.x, s.x0, s.x1), cy = clamp(p.y, s.y0, s.y1), cz = clamp(p.z, s.z0, s.z1), dx = p.x - cx, dy = p.y - cy, dz = p.z - cz; let d = Math.hypot(dx, dy, dz);
    if (s.obs && d < close) close = d; if (d >= rad) return; if (d > 1e-4) q.set(dx / d, dy / d, dz / d); else { const e = [[p.x - s.x0, -1, 0, 0], [s.x1 - p.x, 1, 0, 0], [p.y - s.y0, 0, -1, 0], [s.y1 - p.y, 0, 1, 0], [p.z - s.z0, 0, 0, -1], [s.z1 - p.z, 0, 0, 1]].sort((a, b) => a[0] - b[0])[0]; q.set(e[1], e[2], e[3]); d = -e[0]; }
    if (rad - d > deep) { deep = rad - d; hit = s; n.copy(q); } }); return { deep, hit, close };
}
function hazard(p) {                               // nearest moving danger: how far, and what it is
  let d = 9, what = '', src = null; for (const f of fans) { const dx = p.x - f.o.x, dz = p.z - f.o.z, R = Math.hypot(dx, dz); if (R > 4) continue; const a = Math.atan2(dx, dz), k = Math.abs(((a - f.a) % (Math.PI / 2) + Math.PI * 1.25) % (Math.PI / 2) - Math.PI / 4), arc = Math.max(0, k * R - .3), e = Math.hypot(Math.max(0, Math.abs(p.y - f.o.y) - .05), Math.max(0, R - 2.7), Math.min(arc, .9)) - .28; if (e < d) { d = e; src = f; what = 'Chopped by the fan!'; } }
  for (const l of lamps) { const e = p.distanceTo(l.bulb) - 1.02; if (e < d) { d = e; src = l; what = 'Bonked by the light!'; } } return { d, what, src };
}
const JOKES = {
  any: ["You're the worst flyer I've ever seen in my entire life!", 'My gran flies better than that, and she is a teapot.', 'Did you fold that plane with your feet?', 'That was a landing. Technically.', 'Straight in the recycling bin.', 'Have you tried flying AROUND things?', 'Congratulations, you invented the paper ball.', 'Even Doodle saw that coming, and he was daydreaming.', 'Ten out of ten for crashing.', 'Your pilot licence was drawn in crayon, wasn\'t it?'],
  wall: ['The wall was there the whole time.', 'The wall wins again!', 'That wall has been there since 1874.', 'Doors. We have so many doors.', 'You missed the door by an entire wall.'],
  fan: ['The fan is not your biggest fan.', 'You are confetti now.', 'Spin class went badly.'],
  light: ['Not your brightest moment.', 'You saw the light. Then you hit it.'],
  shot: ['They are going to brag about that all day.', 'Was that your plane or a target?', 'Try dodging next time. It is great.'] };
let told = ''; const jibe = why => { const own = JOKES[/wall/.test(why) ? 'wall' : /fan/.test(why) ? 'fan' : /light/.test(why) ? 'light' : /got you|own band/.test(why) ? 'shot' : 'any'], list = (Math.random() < .55 ? own : JOKES.any).filter(j => j !== told); return told = list[Math.floor(Math.random() * list.length)]; };
function crumple(f, why) { f.down = 1.25; f.spin = 0; if (f === me) { me.auto = null; if (steer) { steer.life = 0; steer = null; } } f.m.g.visible = false; f.m.ball.visible = true; f.m.ball.position.copy(f.pos); fwd(f, f.bv).multiplyScalar(2.5).setY(2.2); if (f === me) { boost = 0; combo = 0; shake = .5; sound.crumple(); sound.wind(0); toast(why, 0, /last ring/.test(why) ? '' : jibe(why)); } }
function flutter(f, dt) { const b = f.m.ball, y = floorBelow(b.position) + .28; f.bv.y -= 14 * dt; b.position.addScaledVector(f.bv, dt); if (b.position.y < y) { b.position.y = y; f.bv.multiplyScalar(.5); f.bv.y = Math.abs(f.bv.y); } b.rotation.x += dt * 7 * f.bv.length() * .3; b.rotation.z += dt * 3; f.down -= dt; }

/* ---------- you ---------- */
function fly(dt) {
  const P = stats(), p = me.pos; me.prev.copy(p);
  if (me.down) { flutter(me, dt); if (me.down <= 0) { me.down = 0; const g = me.last; me.m.ball.visible = false; me.m.g.visible = true; safe = 1.8; me.unfold = 0; sound.unfold();
      if (g) { p.copy(g.p); me.yaw = Math.atan2(g.d.x, g.d.z); me.pitch = clamp(Math.asin(g.d.y), 0, .4); me.v = P.v * .85; } else { p.set(START[0], .28, START[1]); me.yaw = -Math.PI / 2; me.pitch = 0; me.v = 0; rolling = true; } me.prev.copy(p); me.roll = 0; inp.x = inp.y = 0; snapCam(); } return; }
  me.unfold = Math.min(1, (me.unfold ?? 1) + dt * 3.5); safe = Math.max(0, safe - dt);
  if (me.auto) return autopilot(dt, P);
  if (kind !== 'free' && !rolling && Math.abs(inp.x) < .5) { const G = target().p; let e = 9; for (const g of G) { const a = Math.atan2(g.x - p.x, g.z - p.z) - me.yaw, w = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(w) < Math.abs(e)) e = w; } if (Math.abs(e) < .8) me.yaw += e * ease(1.5, dt) * (1 - 2 * Math.abs(inp.x)); }      // sideways only: it never pushes you up or down
  me.yaw -= inp.x * P.turn * dt * (rolling ? .5 : 1); me.roll += (inp.x * .95 - me.roll) * ease(6, dt);
  const high = p.y - floorBelow(p); let want = inp.y * (inp.y < 0 ? .7 : .82); if (!rolling && want < 0) want = Math.max(want, -Math.max(0, high - .75) * .42);      // it levels out by itself just above the floor
  if (rolling) { want = Math.max(0, want); if (me.v > 5.5 && (inp.y > .3 || p.x < 24.6)) want = .34; else want = 0; if (p.y > 2) rolling = false; } me.pitch += (want - me.pitch) * ease(rolling ? 3 : 4.2, dt);
  const goal = P.v * (1 + .55 * boost) * (1 - .2 * Math.abs(inp.x)) - me.pitch * 2.6;      // it slows a little in a turn, which makes the turn tighter
  me.v += (goal - me.v) * ease(rolling ? .75 : 1.8, dt); fwd(me, me.vel).multiplyScalar(me.v); p.addScaledVector(me.vel, dt);
  if (rolling && p.y < .28) p.y = .28;
  const h = touchHouse(p, .26), z = hazard(p);
  if (h.hit && !(rolling && n.y > .8)) { const into = -me.vel.dot(n) / Math.max(1, me.v); if (n.y > .7) { me.pitch = Math.max(me.pitch, .06); p.addScaledVector(n, h.deep); } else if (into > .7 && !safe) return crumple(me, h.hit.obs ? 'Crumpled!' : 'Splat! Into the wall'); if (n.y <= .7) p.addScaledVector(n, h.deep); if (n.y > .7) { /* skimming a floor or a table top is fine */ } else if (n.y < -.7) me.pitch = Math.min(me.pitch, 0); else { const s = me.vel.addScaledVector(n, -me.vel.dot(n) * 1.15); if (s.lengthSq() > .1) { const y = Math.atan2(s.x, s.z); me.yaw += Math.atan2(Math.sin(y - me.yaw), Math.cos(y - me.yaw)) * ease(9, dt); } } if (Math.abs(n.y) < .7) me.v *= 1 - dt * 1.6; }
  if (z.d < 0 && !safe) return crumple(me, z.what);
  const c = Math.min(h.close - .2, z.d); near = rolling || safe ? 0 : clamp((1.35 - c) / 1.35, 0, 1); boost = clamp(boost + (near > 0 ? near * 1.5 + .15 : -.2) * dt, 0, 1);
  cross(); missed(P);
}
let aim = null, close = 1e9;
function missed(P) { if (mode !== 'fly' || kind === 'free' || me.auto || me.down) return; const G = target(), key = ini * 100 + passed; if (aim !== key) { aim = key; close = 1e9; } let j = 0, d = 1e9; G.p.forEach((g, i) => { const e = g.distanceTo(me.pos); if (e < d) { d = e; j = i; } }); close = Math.min(close, d); if (close < 9 ? d < close + 6 : d < close + 18) return;
  const near = close < 9 || !me.last, at = near ? { p: G.p[j], d: G.d[j] } : me.last; me.pos.copy(at.p); me.prev.copy(at.p); me.yaw = Math.atan2(at.d.x, at.d.z); me.pitch = clamp(Math.asin(at.d.y), 0, .4); me.roll = 0; me.v = P.v * .45; me.unfold = .2; boost = 0; safe = 1.4; rolling = false; inp.x = inp.y = 0; aim = null; toast(near ? 'Missed it! Back to the ring' : 'Wrong way! Back to your last ring'); if (near) through(at.p, at.d); snapCam(); }
function cross() { const p = me.pos;
  if (kind !== 'free') { const now = ini * 100 + passed, G = target(); G.p.forEach((g, j) => { const d = G.d[j], a = q.copy(me.prev).sub(g).dot(d), b = n.copy(p).sub(g).dot(d); if (a < 0 && b >= 0 && n.addScaledVector(d, -b).length() < RING_R + .8 && ini * 100 + passed === now) through(g, d); }); }
}
const firstLeg = p => clamp((36 - p.x) / 66, 0, 1) * (JOIN + .6);
const gate = i => ({ p: GATES[i % NG], d: dirs[i % NG] }), target = (k = 0) => { const i = ini + k; return passed ? gate(passed + k) : i < 3 ? { p: [FIRST[i]], d: [WEST] } : gate(JOIN + i - 3); };
function through(g, d) {
  combo++; if (!passed) { ini++; me.last = { p: g.clone(), d }; sound.ring(combo); if (ini === 3) passed = JOIN; return; } passed++; me.last = { p: g.clone(), d }; sound.ring(combo); const G = GATES[(passed - 1) % NG]; if (G.length > 1 && g.y > Math.min(G[0].y, G[1].y) + 1) { boost = Math.min(1, boost + .45); toast('High ring! Zoom!'); } const lap = Math.ceil(passed / NG); if ((passed - 1) % NG === 0) { const L = (passed - 1) / NG; if (L === LAPS) return finish(); if (L > 0) toast(`Last lap! ${time(clock)}`); }
}
function finish() { const path = line(() => 0); me.auto = { path, s: path.gate[0], v: me.v }; me.done = clock; mode = 'over'; sound.music(0); sound.wind(0); sound.finish(); const rec = !best || clock < best; if (rec) { best = clock; store.set('best2', best); }
  const all = [{ name: 'You', done: clock, me: 1 }, ...ai.filter(a => a.on).map(a => ({ name: a.name, done: a.done, prog: a.prog, line: a.line }))].sort((a, b) => (a.done || 1e6 - a.prog) - (b.done || 1e6 - b.prog)), pl = all.findIndex(a => a.me) + 1, plus = kind === 'race' ? [3, 2, 1][pl - 1] || 0 : 0, was = races, tougher = kind === 'race' && pl < 3 && hard < 12;
  races += 1 + plus; store.set('races', races); if (tougher) { hard++; store.set('hard', hard); }      // one level for finishing, more for the top three. first or second makes the rivals tougher
  $('res').textContent = kind === 'timed' ? time(clock) : pl === 1 ? 'You won!' : `You came ${ord(pl)}`; $('sub').textContent = `${rec ? 'New best time' : `Best time ${time(best)}`}${kind === 'timed' ? '' : `. You took ${time(clock)}`}`;
  $('list').replaceChildren(...(kind === 'timed' ? [] : all.map((a, i) => { const li = document.createElement('li'); if (a.me) li.className = 'me'; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = `${ord(i + 1)}  ${a.name}`; s.textContent = a.line || 'that is you'; li.append(b, s); return li; })));
  const won = 10 + (kind === 'race' ? [20, 15, 10, 5, 4, 3, 2, 1, 0, 0][pl - 1] : 0); coins += won; store.set('coins', coins); const t0 = TIERS.findLastIndex(x => x.need <= was), t1 = top(), u = CRAFT.findLastIndex(p => p.need > was && p.need <= races), next = [...TIERS.slice(1), ...CRAFT.filter(p => p.solo)].find(p => p.need > races), big = !was || t1 > t0 || u > 2; if (t1 > t0) wear(craft, t1);      // you move up to a new tier straight away
  $('new').textContent = u > 2 ? `Level ${races}! New plane: ${CRAFT[u].name}!` : t1 > t0 ? `Level ${races}! ${TIERS[t1].name} unlocked, with new skins!` : !was ? `Level ${races}! You can fold the Racer and the Glider now` : next ? `Level ${races}! ${next.name} unlocks at level ${next.need}` : `Level ${races}! You have every plane`; $('up').textContent = `You won ${1 + plus} ${plus ? 'levels' : 'level'} and ${won} coins, so you have ${coins} coins.${tougher ? ' The others will be tougher next time!' : ''}`; $('new').className = big ? 'won' : ''; show('over'); }

/* ---------- missiles ---------- */
const stats = () => kit;
const shots = []; let steer = null;            // steer is the dart you are flying yourself
const boxes = [2, 6, 11, 14, 19, 22].flatMap(i => [-.95, .95].map(o => { const m = makeBox(), d = dirs[i][0], p = GATES[i][0].clone().addScaledVector(d, 3.6); p.x += d.z * o; p.z -= d.x * o; m.position.copy(p); m.visible = false; scene.add(m); return { m, p, off: 0 }; }));
function spin() { if (mode === 'fly' && !me.down && !me.auto && (me.spin || 0) <= -.25) { me.spin = .6; sound.unfold(); } }
function fire() {
  if (mode !== 'fly' || me.down) return; if (steer) { steer.life = 0; return; } const it = me.item; if (!it) return; if (--it.n < 1) me.item = null;
  if (it.k === 'band') { shoot('band', me); return; }
  steer = shoot('dart', me); const path = line(() => Math.random() < .5 ? 0 : 1), i = (passed - 1 + NG) % NG, a = path.gate[i], b = path.gate[i + 1] ?? 1; let bs = a, bd = 1e9; for (let k = 0; k <= 40; k++) { const s = a + (b - a) * k / 40, d = path.c.getPointAt(s, q).distanceTo(me.pos); if (d < bd) { bd = d; bs = s; } } me.auto = { path, s: bs, v: me.v }; toast('You are steering the dart!');
}
function shoot(k, from, tg) { const m = k === 'band' ? makeBand() : makeDart(from === me ? 0x53c0f0 : 0xb06ae0), s = { k, from, m, tg, life: k === 'band' ? 1.5 : 5, pos: from.pos.clone(), yaw: from.yaw, pitch: from.pitch, v: k === 'band' ? 30 : from === me ? 17 : 13.5, age: 0 }; s.pos.addScaledVector(fwd(from, f3), .9);
  if (k === 'band') { let bd = .93; for (const f of [me, ...ai]) { if (f === from || f.down || (f !== me && !f.on)) continue; q.copy(f.pos).addScaledVector(f.vel, .25).sub(s.pos); const d = q.length(), c = q.dot(f3) / d; if (d < 24 && c > bd) { bd = c; s.yaw = Math.atan2(q.x, q.z); s.pitch = Math.asin(q.y / d); } } } if (from === me || s.pos.distanceTo(me.pos) < 18) sound.twang(); scene.add(m); shots.push(s); return s; }
// while you steer a dart the plane follows the plain racing line by itself: it takes every ring, but it cannot dodge
function autopilot(dt, P) { const a = me.auto; a.v += (P.v * .95 - a.v) * ease(1.5, dt); a.s = (a.s + a.v * dt / a.path.len) % 1; a.path.c.getPointAt(a.s, q); a.path.c.getTangentAt(a.s, tan); const x = Math.atan2(tan.x, tan.z), dy = Math.atan2(Math.sin(x - me.yaw), Math.cos(x - me.yaw)); me.pos.lerp(q, ease(5, dt)); me.yaw += dy * ease(7, dt); me.pitch += (Math.asin(clamp(tan.y, -1, 1)) - me.pitch) * ease(6, dt); me.roll += (clamp(-dy * 4, -.9, .9) - me.roll) * ease(6, dt); me.v = a.v; fwd(me, me.vel).multiplyScalar(me.v); boost = Math.max(0, boost - .3 * dt); near = 0; if (mode !== 'fly') return; const z = hazard(me.pos); if (z.d < 0 && !safe) return crumple(me, z.what); cross(); }
function battle(dt) {
  const on = armed && kind === 'race'; me.spin = (me.spin || 0) - dt; if (!on) return;
  for (const b of boxes) { b.off -= dt; b.m.visible = b.off <= 0; b.m.rotation.y += dt * 1.6; b.m.position.y = b.p.y + Math.sin(t * 2.6 + b.p.x) * .15; if (b.off <= 0 && !me.down && !me.auto && me.pos.distanceTo(b.p) < 1.15) { b.off = 5; me.item = Math.random() < .6 ? { k: 'band', n: 3 } : { k: 'dart', n: 1 }; sound.box(); toast(me.item.k === 'band' ? 'Three rubber bands!' : 'A dart you can steer!'); } }
  for (const a of ai) { a.spin -= dt; if (a.down || a.leg < 0 || a.done) continue; a.arm -= dt; if (a.arm > 0) continue; fwd(a, f3); const tg = [me, ...ai].find(f => { if (f === a || f.down || (f === me && safe)) return false; q.copy(f.pos).sub(a.pos); const d = q.length(); return d > 3 && d < 15 && q.dot(f3) / d > .85; }); if (!tg) { a.arm = .4; continue; } const dart = Math.random() < .25; shoot(dart ? 'dart' : 'band', a, tg); a.arm = 14 + Math.random() * 12; if (tg === me) { sound.warn(); toast(dart ? `${a.name} sent a dart! Dodge it!` : `${a.name} fired a band! Spin!`); } }
  for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.life -= dt; s.age += dt; const w = Math.max(1, Math.ceil(s.v * dt / .3));
    if (s === steer) { s.yaw -= inp.x * 2.5 * dt; s.pitch += (inp.y * .9 - s.pitch) * ease(6, dt); } else if (s.k === 'dart' && s.tg && !s.tg.down) { q.copy(s.tg.pos).sub(s.pos); const y = Math.atan2(q.x, q.z), e = Math.atan2(Math.sin(y - s.yaw), Math.cos(y - s.yaw)), r = 1.15 * dt; s.yaw += clamp(e, -r, r); s.pitch += clamp(Math.asin(q.y / q.length()) - s.pitch, -r, r); }
    for (let j = 0; j < w && s.life > 0; j++) { s.pos.addScaledVector(fwd(s, f3), s.v * dt / w); if (touchHouse(s.pos, .12).hit) { s.life = 0; if (s.pos.distanceTo(me.pos) < 14 || s === steer) sound.boing(); break; }
      for (const f of [me, ...ai]) { if (f === s.from || f.down || (f !== me && !f.on) || (f === me ? safe : f.safe) || s.pos.distanceTo(f.pos) > (f.scale > 1.2 ? 1 : .8)) continue; if (s.k === 'band' && f !== me && s.roll !== f) { s.roll = f; if (Math.random() < .4) f.spin = .6; }
        if (s.k === 'band' && f.spin > 0) { s.yaw += Math.PI; s.pitch = -s.pitch; s.from = f; s.life = 1.2; sound.boing(); if (f === me) toast('Deflected!'); else if (f.pos.distanceTo(me.pos) < 16) toast(`${f.name} bounced it back!`); break; }
        s.life = 0; crumple(f, s.from === me ? 'Hit by your own band!' : `${s.from.name} got you!`); if (s.from === me) { sound.crumple(); toast(`You got ${f.name}!`); } break; } }
    s.m.position.copy(s.pos); s.m.rotation.set(-s.pitch, s.yaw, s.k === 'band' ? s.age * 14 : s.age * 5, 'YXZ'); if (s.life <= 0) { scene.remove(s.m); s.m.geometry.dispose(); shots.splice(i, 1); if (s === steer) { steer = null; me.auto = null; inp.x = inp.y = 0; safe = Math.max(safe, .5); snapCam(); } } }
}

/* ---------- the others ---------- */
const tan = new V(), side = new V(), t2 = new V(), up = new V(0, 1, 0);
function place(a, dt) { const c = a.path.c, u = clamp(a.s, 0, 1); c.getPointAt(u, q); c.getTangentAt(u, tan); c.getTangentAt(clamp(u + 3 / a.path.len, 0, 1), t2); side.crossVectors(up, tan).normalize(); const bend = tan.x * t2.z - tan.z * t2.x, fly = a.leg < 0 ? 0 : 1;
  a.bank = (a.bank || 0) + (bend * 2.6 - (a.bank || 0)) * ease(4, dt || 1); const inside = a.lane > .8 ? -clamp(a.bank, -1, 1) * 1.1 : a.lane; a.off = (a.off ?? 0) + ((fly * inside) - (a.off ?? 0)) * ease(2, dt); a.prev.copy(a.pos); a.pos.copy(q).addScaledVector(side, a.off + fly * a.wob * Math.sin(t * 2.3 + a.ph)); a.pos.y += fly * a.wob * .6 * Math.sin(t * 3.1 + a.ph); a.yaw = Math.atan2(tan.x, tan.z); a.pitch = Math.asin(clamp(tan.y, -1, 1)); a.roll = clamp(a.bank, -.95, .95) + fly * a.wob * .5 * Math.sin(t * 4 + a.ph); a.vel.copy(tan).multiplyScalar(a.v); }
function rival(a, dt) {
  if (!a.on) return; if (a.down) { flutter(a, dt); if (a.down <= 0) { a.down = 0; a.m.ball.visible = false; a.m.g.visible = true; a.safe = 3; const g = a.path.gate; if (g) a.s = g.filter(x => x <= a.s).pop() ?? 0; a.v = 4; } return; }
  a.safe = Math.max(0, (a.safe || 0) - dt); const gap = me.prog - a.prog, want = (9.6 + (kit.base - 9.6) * .8) * a.v0() * (.89 + hard * .02) * (1 + clamp(gap * .035, -.09, .13)) - clamp(Math.sin(a.pitch), -.5, .5) * 2; a.v += (want - a.v) * ease(a.leg < 0 ? .7 : 1.5, dt); a.s += a.v * dt / a.path.len;
  if (a.s >= 1) { a.leg++; a.s = 0; a.join = a.leg === 0; if (a.leg >= LAPS) { if (!a.done) a.done = clock; } a.path = line(() => Math.random() < .5 ? 0 : 1); a.path.c.getPointAt(0); if (a.join) a.s = a.path.gate[JOIN]; }
  place(a, dt); if (a.leg < 0) a.prog = firstLeg(a.pos); else { const g = a.path.gate; let i = g.findLastIndex(x => x <= a.s + 1e-6); if (i < 0) i = 0; const e = g[i + 1] ?? 1; a.prog = 1 + a.leg * NG + i + clamp((a.s - g[i]) / (e - g[i]), 0, .99); }
  if (a.leg >= 0 && !a.safe) { const z = hazard(a.pos); if (z.d < .5 && a.risk) { a.safe = 2.5; if (Math.random() < a.risk * 1.6 / (1 + hard * .12)) crumple(a); } }
}
RIVALS.forEach((o, i) => { const v = o.v; ai[i].v0 = () => v; });

/* ---------- fans, lights, weather vane ---------- */
function animate(dt) {
  const fl = [me, ...ai.filter(a => a.on)].filter(f => !f.down && mode === 'fly');
  for (const f of fans) { f.a += dt * 2.7; f.blades.rotation.y = f.a; }
  for (const l of lamps) { const a = Math.sin(t * 1.55 + (l.o.ph || 0)) * l.o.a; l.g.rotation[l.o.ax === 'z' ? 'x' : 'z'] = l.o.ax === 'z' ? -a : a; const d = Math.sin(a) * l.o.l, y = l.o.top - Math.cos(a) * l.o.l; l.bulb.set(l.o.x + (l.o.ax === 'z' ? 0 : d), y, l.o.z + (l.o.ax === 'z' ? d : 0)); }
  let gust = 0; for (const f of fl) { const d = f.pos.distanceTo(vane.g.position); if (d < 6) gust += (6 - d) * f.v * .02; } vane.w += (.5 * Math.sin(t * .7) + gust * 5 - vane.w) * ease(1.3, dt); vane.spin.rotation.y += vane.w * dt;
}
function dress(f, dt, turn, climb) { const g = f.m.g, s = (f.scale || 1) * (f === me ? Math.max(.05, f.unfold ?? 1) : 1); g.position.copy(f.pos); g.rotation.set(-f.pitch, f.yaw, f.roll + (f.spin > 0 ? (1 - f.spin / .6) * 6.283 : 0)); g.scale.setScalar(s); f.m.setFlaps(turn, climb); const y = floorBelow(f.pos), h = f.pos.y - y, k = .5 * s * clamp(1.15 - h * .09, .3, 1); f.sh.visible = !f.down && (f === me || f.on); f.sh.position.set(f.pos.x, y + .11, f.pos.z); f.sh.scale.set(k, 1, k * 1.15); f.sh.rotation.y = f.yaw; }

/* ---------- camera ---------- */
const cp = new V(), look = new V(), f3 = new V(); let cyaw = 0, cpit = 0, camD = 3.1;
const clear = p => { let ok = true; around(p.x, p.z, .2, s => { if (p.x > s.x0 - .15 && p.x < s.x1 + .15 && p.y > s.y0 - .15 && p.y < s.y1 + .15 && p.z > s.z0 - .15 && p.z < s.z1 + .15) ok = false; }); return ok; };
function snapCam() { cyaw = me.yaw; cpit = me.pitch; camD = 3.1; }
function camera(dt) {
  shake = Math.max(0, shake - dt); const sh = shake * .25; cyaw += Math.atan2(Math.sin(me.yaw - cyaw), Math.cos(me.yaw - cyaw)) * ease(5.5, dt); cpit += (me.pitch - cpit) * ease(4, dt);
  if (steer) { fwd(steer, f3); cam.position.copy(steer.pos).addScaledVector(f3, -2.3); cam.position.y += .75; if (!clear(cam.position)) cam.position.copy(steer.pos); cam.up.set(0, 1, 0); cam.lookAt(look.copy(steer.pos).addScaledVector(f3, 6)); cam.rotateZ(-inp.x * .25); }
  else if (fp && !me.down) { fwd(me, f3); cam.position.copy(me.pos).addScaledVector(f3, .1); cam.position.y += .12; cam.up.set(0, 1, 0); cam.lookAt(look.copy(cam.position).add(f3)); cam.rotateZ(-me.roll * .5); }
  else { const back = 3.1 + boost * .5; f3.set(Math.sin(cyaw) * Math.cos(cpit * .8), Math.sin(cpit * .8), Math.cos(cyaw) * Math.cos(cpit * .8)); const o = me.down ? me.m.ball.position : me.pos; let d = back; for (let i = 1; i <= 24; i++) { cp.copy(o).addScaledVector(f3, -back * i / 24); cp.y += 1.05 * i / 24; if (!clear(cp)) { d = back * Math.max(2, i - 1) / 24; break; } } camD += (d - camD) * ease(d < camD ? 22 : 3.5, dt); camD = Math.min(camD, d + .3); d = camD; cam.position.copy(o).addScaledVector(f3, -d); cam.position.y += 1.05 * d / back; cam.up.set(0, 1, 0); cam.lookAt(look.copy(o).addScaledVector(f3, 5)); cam.rotateZ(-me.roll * .12); }
  cam.position.x += (Math.random() - .5) * sh; cam.position.y += (Math.random() - .5) * sh; const fov = (cam.aspect < 1 ? 86 : 70) + boost * 12; if (Math.abs(cam.fov - fov) > .05) { cam.fov += (fov - cam.fov) * ease(5, dt); cam.updateProjectionMatrix(); }
}
// the plane turning slowly beside the paint panel, wherever the panel leaves room
function pose() { me.yaw = t * .55; me.pitch = 0; me.roll = Math.sin(t * .8) * .18; const b = $('panel').getBoundingClientRect(), W = innerWidth, H = innerHeight, side = W - b.right > 220, cx = side ? (b.right + W) / 2 : W / 2, cy = side ? H / 2 : Math.max(60, b.top / 2), room = side ? Math.min(1, (W - b.right) / H) : Math.min(1, b.top * 1.5 / H), R = (CRAFT[craft].sail ? 3.9 : Math.max(2.15, kit.F.w * kit.size * 2.7)) / Math.max(.35, room); cam.fov = 45; cam.position.set(me.pos.x, me.pos.y + R * .72, me.pos.z + R * .8); cam.up.set(0, 1, 0); cam.lookAt(me.pos); cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); }
const tour = line(i => i % 3 ? 1 : 0);
function sweep() { const u = (t * 3.4 / tour.len + .012) % 1; tour.c.getPointAt(u, cam.position); tour.c.getPointAt((u + .014) % 1, look); cam.up.set(0, 1, 0); cam.lookAt(look); }

/* ---------- screen furniture ---------- */
const pr = new V(); let old = {}; const set = (id, v) => { if (old[id] !== v) { old[id] = v; $(id).textContent = v; } };
function hud(dt) {
  if ((tt -= dt) < 0) $('toast').className = ''; const R = roomAt(me.pos); if (R && R.name !== room) { room = R.name; set('room', room); }
  const it = me.item, can = mode === 'fly' && !me.down && (it || steer); $('fire').hidden = !can; if (can) set('fire', steer ? 'Let go of the dart (Space)' : it.k === 'band' ? `Fire a rubber band, ${it.n} left (Space)` : 'Launch the dart (Space)'); $('spin').hidden = !armed || kind !== 'race' || mode !== 'fly' || !!steer; $('auto').hidden = !me.auto;
  const race = kind !== 'free'; $('stats').hidden = !race; $('arrow').hidden = !race || mode !== 'fly'; $('zoom').hidden = fp; $('bar').style.transform = `scaleX(${boost})`; $('close').className = near > .15 && mode === 'fly' && !me.down ? 'on' : ''; if (!race) return;
  const lap = clamp(Math.ceil(passed / NG), 1, LAPS), G = target(); set('lap', `Lap ${lap} of ${LAPS}`); set('time', time(clock)); const g = G.p.reduce((a, b) => a.distanceTo(me.pos) < b.distanceTo(me.pos) ? a : b), D = me.last ? Math.max(6, me.last.p.distanceTo(g)) : 24, part = clamp(1 - g.distanceTo(me.pos) / D, 0, .99); me.prog = passed > JOIN ? passed + part : firstLeg(me.pos);
  set('place', kind === 'race' ? ord(1 + ai.filter(a => a.prog > me.prog).length) : 'Timed'); set('ring', `Ring ${passed ? (passed - 1) % NG + 1 : 0} of ${NG}`); $('either').hidden = G.p.length < 2;
  pr.copy(g).applyMatrix4(cam.matrixWorldInverse); const bh = pr.z > 0; pr.copy(g).project(cam); let x = pr.x, y = pr.y; if (bh) { x = -x; y = -y; } const off = bh || Math.abs(x) > .92 || Math.abs(y) > .88; $('arrow').hidden = !off || mode !== 'fly'; if (off) { const m = Math.max(Math.abs(x) / .82, Math.abs(y) / .66, .001); x /= m; y /= m; $('arrow').style.transform = `translate(${(x * .5 + .5) * innerWidth}px,${(.5 - y * .5) * innerHeight}px) rotate(${Math.atan2(-y * innerHeight, x * innerWidth)}rad)`; }
}

/* ---------- the loop ---------- */
function update(dt) {
  pad.look(); menu(dt); if (mode === 'pause') return; t += dt; U.uTime.value = t; read(dt);
  if (mode === 'count') { const b = Math.ceil(count); count -= dt; const c = Math.ceil(count); if (c !== b && c >= 1 && c <= 3) { sound.beep(0); lights.set(4 - c); toast(String(c), 1); } if (count <= 0) { sound.beep(1); lights.set(3, 1); toast('GO!', 1); mode = 'fly'; setTimeout(() => mode === 'fly' && sound.music(1), 420); } }
  if (mode === 'fly' || mode === 'over') { if (mode === 'fly') clock += dt; const n = Math.max(1, Math.ceil(dt / .009)); if (mode === 'fly') for (let i = 0; i < n && mode === 'fly'; i++) fly(dt / n); else { me.prev.copy(me.pos); me.down = 0; autopilot(dt, stats()); } ai.forEach(a => rival(a, dt)); if (mode === 'fly') battle(dt); }
  animate(dt); dress(me, dt, inp.x, inp.y); ai.forEach(a => a.on && dress(a, dt, clamp(a.roll * 1.4, -1, 1), clamp(a.pitch, -1, 1)));
  if (mode === 'title') sweep(); else if (mode === 'paint') pose(); else { camera(dt); hud(dt); } me.m.g.visible = !me.down && !(fp && !steer && mode !== 'title' && mode !== 'paint'); if (mode === 'title') me.sh.visible = false;
  rings(mode === 'title' || mode === 'paint' || kind === 'free' || mode === 'over' ? null : [target(), target(1)], t); sound.wind(mode === 'fly' && !me.down ? me.v : 0); sound.heat(boost);
}
function draw(dt) { ink.m.uniforms.uRush.value = mode === 'fly' ? Math.max(0, boost - .25) * 1.2 : 0; ink.render(scene, cam); if (fp && !steer && !me.down && (mode === 'fly' || mode === 'count' || mode === 'pause')) { pit.update(dt, { t, ix: inp.x, iy: inp.y, v: me.v, alt: Math.max(0, me.pos.y), yaw: me.yaw, boost }); r.clearDepth(); r.render(pit.scene, pit.cam); } }
let last = 0, slow = 0, seen = 0; function frame(now) { if (window.__hold) return; requestAnimationFrame(frame); const ms = now - last, dt = Math.min(.05, ms / 1000 || .016); last = now; if (!document.hidden && ++seen > 40 && ms < 300) { slow += ((ms > 23) - slow) * .02; if (slow > .7 && quality > .5) { quality *= .85; slow = 0; seen = -120; size(); } } update(dt); draw(dt); }
addEventListener('resize', size); size(); reset(); hangar(); show('title'); document.body.classList.add('ready'); for (const b of ['race', 'timed', 'free']) $(b).disabled = false; studio.ready.then(() => { refold(); if (mode === 'title') hangar(); }); requestAnimationFrame(frame);
window.paperPilot = window.paperDrive = { me, ai, inp, keys, update, draw, go, get mode() { return mode; }, get passed() { return passed; }, get ini() { return ini; }, target, set passed(v) { passed = v; }, get clock() { return clock; }, get boost() { return boost; }, set boost(v) { boost = v; }, set fp(v) { fp = v; camLabel(); }, get fp() { return fp; }, cam, canvas: $('view'), fans, lamps, ink, scene, crumple, size, fire, shots, spin, give(k, n) { me.item = { k, n }; }, get steer() { return steer; }, startFold, crease, hangar, openPaint, studio, home, wear, setRaces(n) { races = n; }, setCoins(n) { coins = n; }, get coins() { return coins; }, get kit() { return kit; }, get tier() { return tier; }, get levels() { return [races, hard]; }, set hard(v) { hard = v; }, show, hazard, touchHouse, stats, line, tour, setRolling(v) { rolling = v; }, snapCam };
