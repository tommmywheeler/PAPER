// Paper Pilot: flying, racing, crumpling and everything on screen.
import * as T from 'three';
import { Ink, U, bakeShadows, Kit } from './ink.js';
import { buildHouse, around, floorBelow, roomAt, ROOMS, DOORS } from './house.js';
import { GATES, dirs, line, takeoff, START as FIRST, JOIN, WEST, FANS, LAMPS, RUNWAY } from './course.js';
import { CRAFT, TIERS, build, RIVALS, paintCanvas, makePlane, makeFan, makeLamp, makeRings, makeLights, makeVane, makeBoost, makeStar, FOLDS, outline, RING_R } from './things.js';
import { fontReady, logo, watch, pens, ink as pen, bar } from './paper.js';
await fontReady;
import { makeCockpit } from './cockpit.js';
import { sound } from './sound.js';
import { makeStudio } from './studio.js';

const $ = i => document.getElementById(i), LAPS = 2, NG = GATES.length, V = T.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (r, dt) => 1 - Math.exp(-r * dt);
const kept = { ...(window.claude?.hot?.data || {}) };      // what you have won: kept in this browser, and carried over when the game updates while it is open
const store = { get(k, d) { try { const v = localStorage.getItem('paperdrive-' + k); if (v != null) return JSON.parse(v) ?? d; } catch { /* storage is blocked here */ } return kept[k] ?? d; }, set(k, v) { kept[k] = v; try { localStorage.setItem('paperdrive-' + k, JSON.stringify(v)); return true; } catch { return false; /* private window or full: play on without saving */ } } };
window.claude?.hot?.snapshot?.(() => kept);
const open = p => p.need === 1 ? races > 0 || tried : p.need <= races;      // the Racer and the Glider open after your first go, even if you stop before the end
let races = store.get('races', 0), tried = store.get('tried', false), best = store.get('best2', null), hard = store.get('hard', 0), coins = store.get('coins', 0), craft = store.get('craft', 0), tier = store.get('tier', 0), pilot = store.get('pilot', true); if (!CRAFT[craft] || !open(CRAFT[craft])) craft = 0; if (!TIERS[tier] || TIERS[tier].need > races) tier = 0;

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
addEventListener('keydown', e => { if (mode === 'paint') { if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); studio.undo(); } if (e.code === 'Escape') home(); return; } if (e.repeat) { if (/Arrow|Space/.test(e.code)) e.preventDefault(); return; } keys[e.code] = 1; if (/Arrow|Space/.test(e.code) && mode !== 'title') e.preventDefault(); if (kind === 'easy' && mode === 'fly' && e.code !== 'Escape') return;      // little hands press everything, so only Escape does anything else
  if (e.code === 'KeyC') view(); if (e.code === 'KeyM') mute(); if (e.code === 'KeyR' && mode === 'fly' && !me.down) crumple(me, 'Back to your last ring'); if (e.code === 'Escape') esc(); if (e.code === 'KeyP' && mode !== 'title') pause(); });
addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; if (mode === 'fly') pause(); });
$('view').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !(kind === 'easy' && mode === 'fly')) return; touch = { cx: e.clientX, id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; }); addEventListener('pointermove', e => { if (touch?.id === e.pointerId) { touch.cx = e.clientX; touch.dx = clamp((e.clientX - touch.x) / 70, -1, 1); touch.dy = clamp((touch.y - e.clientY) / 70, -1, 1); } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (touch?.id === e.pointerId) touch = null; });
const dead = (v, z) => Math.abs(v) < z ? 0 : v;
// the Xbox pad is looked at once a frame, menus and pause included
const pad = { on: false, x: 0, y: 0, now: [], new: [], used: false, hit(i) { const w = this.new[i]; this.new[i] = false; return w; },
  look() { let p = null; try { p = [...(navigator.getGamepads?.() || [])].find(g => g && g.connected); } catch { /* the pad is blocked here */ } this.on = !!p; if (!p) { this.new = []; this.x = this.y = 0; return; } const b = p.buttons.map(q => !!q?.pressed); this.new = b.map((v, i) => v && !this.now[i]); this.now = b; this.x = p.axes[0] || 0; this.y = p.axes[1] || 0; this.x2 = p.axes[2] || 0; if (this.new.some(Boolean) || Math.hypot(this.x, this.y) > .5) this.used = true; } };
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
  if (kind === 'easy' && mode === 'fly') { let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); if (touch) x = clamp((touch.cx / innerWidth - .5) * 5, -1, 1); const s = pad.on ? [pad.x, pad.x2 || 0, (pad.now[15] ? 1 : 0) - (pad.now[14] ? 1 : 0)].reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a, 0) : 0; if (Math.abs(s) > .2) x = clamp(s * 1.2, -1, 1); inp.x += (x - inp.x) * ease(8, dt); inp.y = 0; return; }
  let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); if (touch) { x = touch.dx; y = touch.dy; }
  const sx = pad.on ? dead(pad.x, .14) : 0, ay = Math.abs(pad.y), lean = Math.max(.3, Math.abs(sx) * .55), sy = !pad.on || ay < lean ? 0 : Math.sign(pad.y) * Math.min(1, (ay - lean) / (.95 - lean)); if (sx || sy) { x = Math.sign(sx) * Math.min(1, Math.max(0, (Math.abs(sx) - .14) / .8)) ** 1.25; y = -sy; }
  if (pad.hit(3)) view(); if (pad.hit(1) && mode === 'fly' && !me.down) crumple(me, 'Back to your last ring');
  if (pilot) y = -y;      // pilot style, on every kind of control: pull down to climb, push up to dive
  inp.x += (x - inp.x) * ease(12, dt); inp.y += (y - inp.y) * ease(7, dt);
}
const view = () => { fp = !fp; store.set('fp', fp); camLabel(); if (fp && mode === 'fly') toast(matchMedia('(pointer:coarse)').matches ? 'Cockpit! The menu takes you back out' : 'Cockpit! C or Y takes you back out'); }, press = (id, v) => $(id).setAttribute('aria-pressed', v), camLabel = () => { press('cam0', !fp); press('cam1', fp); };
const hear = (k, v) => { sound.set(k, v); store.set('snd-' + k, v); press(k === 'fx' ? 'snd' : 'mus', v); }, mute = () => { const v = !(sound.on.fx || sound.on.music); hear('fx', v); hear('music', v); }; hear('fx', store.get('snd-fx', true)); hear('music', store.get('snd-music', true));
const pause = () => { if (mode === 'fly' || mode === 'count') { me.back = mode; mode = 'pause'; sound.music(0); sound.wind(0); show('paused'); } else if (mode === 'pause') { mode = me.back; if (mode === 'fly') sound.music(1); show(null); } else if (mode === 'title') show($('paused').hidden ? 'paused' : 'title'); };
const esc = () => { const id = Object.keys(BACK).find(i => !$(i).hidden); if (!id || id === 'title') pause(); else $(BACK[id]).click(); };

/* ---------- screens ---------- */
const show = id => { if (id === 'paused') { const t = mode === 'title'; $('menuname').textContent = t ? 'Settings' : 'Paused'; $('resume').textContent = t ? 'Done' : 'Carry on'; $('quit').hidden = t; for (const r of document.querySelectorAll('.big')) r.hidden = !t && kind === 'easy'; } for (const s of ['title', 'paint', 'folding', 'paused', 'over']) $(s).hidden = s !== id; $('hud').hidden = !!id; if (id) { $(id).scrollTop = 0; } else pens($('hud')); };
let tt = 0; const toast = (s, big, joke) => { $('toast').textContent = s; if (joke) { const j = document.createElement('small'); j.textContent = joke; $('toast').append(j); } $('toast').className = big ? 'pen say big on' : 'pen on'; if (!big) pen($('toast')); tt = big ? 1.1 : joke ? 3 : 1.9; };
const time = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`, ord = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
// folding: the outline of the sheet after each fold, eight points going round
const SHEET = [.2, .05, .5, .05, .5, .05, .8, .05, .8, .5, .8, .95, .2, .95, .2, .5], CORNERS = [.2, .35, .5, .05, .5, .05, .8, .35, .8, .5, .8, .95, .2, .95, .2, .5];
const STEPS = { classic: [SHEET, CORNERS, [.32, .55, .5, .05, .5, .05, .68, .55, .74, .75, .8, .95, .2, .95, .26, .75], [.25, .62, .5, .05, .5, .05, .75, .62, .92, .94, .5, .86, .5, .86, .08, .94]], dart: [SHEET, CORNERS, [.4, .5, .5, .03, .5, .03, .6, .5, .64, .75, .68, .95, .32, .95, .36, .75], [.4, .5, .5, .01, .5, .01, .6, .5, .74, .97, .5, .9, .5, .9, .26, .97]], glider: [SHEET, [.2, .32, .4, .32, .6, .32, .8, .32, .8, .5, .8, .95, .2, .95, .2, .5], [.2, .5, .36, .32, .64, .32, .8, .5, .8, .6, .8, .95, .2, .95, .2, .6], [.1, .38, .36, .22, .64, .22, .9, .38, .98, .8, .5, .84, .5, .84, .02, .8]] };
let fo = null; function paper(k) { const g = $('sheet').getContext('2d'), S = STEPS[FOLDS[fo.i].id], a = S[Math.floor(k)], b = S[Math.min(3, Math.floor(k) + 1)], u = k % 1, e = u * u * (3 - 2 * u), pt = a.map((v, i) => (v + (b[i] - v) * e) * 360); g.clearRect(0, 0, 360, 360); g.save(); g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 16; i += 2) g.lineTo(pt[i], pt[i + 1]); g.closePath(); g.save(); g.clip(); g.drawImage(studio.canvas, 0, 0, 360, 360); g.restore(); g.strokeStyle = '#1f1430'; g.lineWidth = 6; g.stroke(); g.setLineDash(fo.n < 3 ? [10, 9] : []); g.lineWidth = 3; g.beginPath(); g.moveTo(180, (pt[3] + pt[5]) / 2); g.lineTo(180, (pt[11] + pt[13]) / 2); g.stroke(); g.restore(); }
function startFold(i) { fo = { i, n: 0, k: 0 }; $('foldname').textContent = FOLDS[i].name; $('foldnote').textContent = 'Tap the paper to fold it'; $('crease').textContent = 'Fold 1 of 3'; show('folding'); paper(0); }
function crease() { if (fo.busy) return; if (fo.n === 3) { wear(fo.i); hangar(); return show('title'); } fo.n++; fo.busy = 1; sound.start(); sound.unfold(); const t0 = performance.now(); const go = now => { const u = clamp((now - t0) / 380, 0, 1); paper(fo.n - 1 + u * .9999); if (u < 1) return requestAnimationFrame(go); paper(fo.n); fo.busy = 0; $('crease').textContent = fo.n === 3 ? 'Fly this one' : `Fold ${fo.n + 1} of 3`; }; requestAnimationFrame(go); }
$('crease').onclick = $('sheet').onclick = crease; $('unfold').onclick = () => show('title');
const top = () => TIERS.findLastIndex(x => x.need <= races);
const pbtn = () => { const b = document.createElement('button'); b.className = 'pen'; return b; };
const upNext = () => { const all = [...TIERS.slice(1), ...CRAFT.filter(p => p.solo)].sort((a, b) => a.need - b.need), i = all.findIndex(p => p.need > races), n = all[i], from = i > 0 ? all[i - 1].need : 0; return n ? { n, k: (races - from) / (n.need - from) } : { k: 1 }; };
const fill = { lvl: bar($('lvlbar'), 330, 22), over: bar($('overbar'), 300, 22), spd: bar($('spd'), 90, 16), trn: bar($('trn'), 90, 16), boost: bar($('bar'), 230, 22) };
function hangar() {
  $('planes').replaceChildren(...CRAFT.map((p, i) => { const lock = !open(p), k = build(i, p.solo ? 0 : tier), b = pbtn(), o = document.createElement('canvas'), g = o.getContext('2d'), q = outline(k.F), W = p.sail ? 140 : Math.min(140, k.F.w * 200), H = 104; o.width = 150; o.height = 116; g.lineJoin = 'round'; g.save(); g.beginPath(); for (let j = 0; j < q.length; j += 2) g.lineTo(75 + (q[j] - .5) * W, 6 + q[j + 1] * H); g.closePath(); g.save(); g.clip(); g.drawImage(i === craft ? studio.canvas : paintCanvas(...k.paint), 75 - W / 2, 6, W, H); g.restore(); g.strokeStyle = '#1f1430'; g.lineWidth = 5; g.stroke(); g.restore(); g.lineWidth = 3; g.beginPath(); g.moveTo(75, 8); g.lineTo(75, 104); g.stroke();
    const n = document.createElement('b'), s = document.createElement('span'); n.textContent = p.name; s.textContent = lock ? (p.need === 1 ? 'After 1 race' : `Level ${p.need}`) : p.note || FOLDS[p.fold].note; b.append(o, n, s); b.disabled = lock; b.setAttribute('aria-pressed', i === craft); b.onclick = () => { if (p.solo) { wear(i); hangar(); } else startFold(i); }; return b; }));
  const solo = CRAFT[craft].solo; $('foldhead').textContent = solo ? `${CRAFT[craft].name}, one of a kind` : CRAFT[craft].name;
  $('folds').replaceChildren(...TIERS.map((x, i) => { const b = pbtn(), n = document.createElement('b'), s = document.createElement('span'), lock = x.need > races; n.textContent = x.name; s.textContent = lock ? `Level ${x.need}` : CRAFT[craft].notes ? CRAFT[craft].notes[i] : x.note; b.append(n, s); b.disabled = lock || solo; b.setAttribute('aria-pressed', !solo && i === tier); b.onclick = () => { wear(craft, i); hangar(); }; return b; }));
  const nx = upNext(); $('lvl').textContent = `Level ${races}`; $('coinnum').textContent = coins; fill.lvl(nx.k); $('next').textContent = !races ? 'Every race wins you levels and coins' : nx.n ? `${nx.n.name} at level ${nx.n.need}` : 'You have every plane'; $('besthint').textContent = best ? `Your best is ${time(best)}` : 'Just you and the clock'; fill.spd((kit.v - 7) / 10); fill.trn((kit.turn - 1.2) / 3);
}
function go(k) { sound.start(); kind = k; reset(); mode = loose() ? 'fly' : 'count'; count = 4.2; if (k === 'easy') { rolling = false; gold = idle = veer = party = 0; me.spin = 0; me.pos.set(0, LOW, 14.5); me.prev.copy(me.pos); me.yaw = Math.PI; me.v = SLOW; $('goldnum').textContent = 0; stars.forEach(s => { s.off = 0; }); $('tip').textContent = matchMedia('(pointer:coarse)').matches ? 'Hold the left or right side to turn' : 'Left and right arrows to turn'; snapCam(); } else steerLabel(); if (loose()) { sound.music(1); lights.set(3, 1); } show(null); document.activeElement?.blur(); boosts.forEach(b => { b.m.visible = !loose(); b.off = 0; }); }
const again = () => go(kind), home = () => { if (!loose() && ini + passed > 0 && !tried) { tried = true; store.set('tried', true); } mode = 'title'; if (kind === 'easy') kind = 'free'; cam.clearViewOffset(); size(); sound.music(0); sound.wind(0); reset(); hangar(); show('title'); };
const openPaint = () => { reset(); mode = 'paint'; me.pos.set(0, 14, 0); rolling = false; ai.forEach(a => { a.on = false; a.m.g.visible = a.sh.visible = false; }); show('paint'); studio.open(); };
const steerLabel = () => { press('ctrl0', pilot); press('ctrl1', !pilot); $('tip').textContent = pilot ? 'Pull down to climb, push up to dive. You can swap this in the menu' : 'Push up to climb, pull down to dive. You can swap this in the menu'; }; steerLabel(); for (const i of [0, 1]) { $('ctrl' + i).onclick = () => { pilot = !i; store.set('pilot', pilot); steerLabel(); }; $('cam' + i).onclick = () => { if (fp !== !!i) view(); }; }
$('cosmetics').onclick = openPaint; $('race').onclick = () => go('race'); $('timed').onclick = () => go('timed'); $('free').onclick = () => go('free'); $('easy').onclick = () => go('easy'); $('resume').onclick = pause; $('quit').onclick = $('home').onclick = home; $('again').onclick = again; for (const [i, f] of [['snd', () => hear('fx', !sound.on.fx)], ['mus', () => hear('music', !sound.on.music)], ['stop', pause], ['settings', pause]]) $(i).onclick = () => { f(); $(i).blur(); }; camLabel();

function reset() {
  t = 0; clock = 0; passed = 0; ini = 0; combo = 0; boost = 0; safe = 0; rolling = true; lapAt = 0; ghostT = 0; room = ''; lights.set(0); me.auto = null; me.tow = false; inp.x = inp.y = 0;
  Object.assign(me, { yaw: -Math.PI / 2, pitch: 0, roll: 0, v: 0, down: 0, done: 0, prog: 0, last: null }); me.pos.set(START[0], .28, START[1]); me.prev.copy(me.pos); me.m.g.visible = true; me.m.ball.visible = false;
  const G = [[31.8, -5.9], [31.8, -2.5], [35.3, -4.2], [30, -4.9], [33.6, -5.9], [33.6, -2.5], [35.3, -5.9], [35.3, -2.5], [30, -3.3]];
  ai.forEach((a, i) => { a.on = kind === 'race'; a.m.g.visible = a.sh.visible = a.on; a.m.ball.visible = false; a.leg = -1; a.path = takeoff(...G[i]); a.s = 0; a.join = false; a.v = 0; a.down = 0; a.done = 0; a.prog = 0; a.ph = i * 2; a.safe = 0; a.zip = 0; a.got = a.eye = -1; place(a, 0); a.look = null; a.prog = firstLeg(a.pos); });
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
  light: ['Not your brightest moment.', 'You saw the light. Then you hit it.'] };
let told = ''; const jibe = why => { const own = JOKES[/wall/.test(why) ? 'wall' : /fan/.test(why) ? 'fan' : /light/.test(why) ? 'light' : 'any'], list = (Math.random() < .55 ? own : JOKES.any).filter(j => j !== told); return told = list[Math.floor(Math.random() * list.length)]; };
function crumple(f, why) { if (f === me && kind === 'easy') return; f.down = 1.25; if (f === me) me.auto = null; else f.zip = 0; f.m.g.visible = false; f.m.ball.visible = true; f.m.ball.position.copy(f.pos); fwd(f, f.bv).multiplyScalar(2.5).setY(2.2); if (f === me) { boost = 0; combo = 0; shake = .5; sound.crumple(); sound.wind(0); toast(why, 0, /last ring/.test(why) ? '' : jibe(why)); } }
function flutter(f, dt) { const b = f.m.ball, y = floorBelow(b.position) + .28; f.bv.y -= 14 * dt; b.position.addScaledVector(f.bv, dt); if (b.position.y < y) { b.position.y = y; f.bv.multiplyScalar(.5); f.bv.y = Math.abs(f.bv.y); } b.rotation.x += dt * 7 * f.bv.length() * .3; b.rotation.z += dt * 3; f.down -= dt; }

/* ---------- you ---------- */
function fly(dt) {
  const P = stats(), p = me.pos; me.prev.copy(p);
  if (me.down) { flutter(me, dt); if (me.down <= 0) { me.down = 0; const g = me.last; me.m.ball.visible = false; me.m.g.visible = true; safe = 1.8; me.unfold = 0; sound.unfold();
      if (g) { p.copy(g.p); me.yaw = Math.atan2(g.d.x, g.d.z); me.pitch = clamp(Math.asin(g.d.y), 0, .4); me.v = P.v * .85; } else { p.set(START[0], .28, START[1]); me.yaw = -Math.PI / 2; me.pitch = 0; me.v = 0; rolling = true; } me.prev.copy(p); me.roll = 0; inp.x = inp.y = 0; snapCam(); } return; }
  me.unfold = Math.min(1, (me.unfold ?? 1) + dt * 3.5); safe = Math.max(0, safe - dt);
  if (!loose() && !rolling && Math.abs(inp.x) < .5) { const G = target().p; let e = 9; for (const g of G) { const a = Math.atan2(g.x - p.x, g.z - p.z) - me.yaw, w = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(w) < Math.abs(e)) e = w; } if (Math.abs(e) < .8) me.yaw += e * ease(1.5, dt) * (1 - 2 * Math.abs(inp.x)); }      // sideways only: it never pushes you up or down
  me.yaw -= inp.x * P.turn * dt * (rolling ? .5 : 1); me.roll += (inp.x * .95 - me.roll) * ease(6, dt);
  const high = p.y - floorBelow(p); let want = inp.y * (inp.y < 0 ? .7 : .82); if (!rolling && want < 0) want = Math.max(want, -Math.max(0, high - .75) * .42);      // it levels out by itself just above the floor
  if (rolling) { want = Math.max(0, want); if (me.v > 5.5 && (inp.y > .3 || p.x < 24.6)) want = .34; else want = 0; if (p.y > 2) rolling = false; } me.pitch += (want - me.pitch) * ease(rolling ? 3 : 4.2, dt);
  const goal = P.v * (1 + .55 * boost) * (1 - .2 * Math.abs(inp.x)) - me.pitch * 2.6;      // it slows a little in a turn, which makes the turn tighter
  me.v += (goal - me.v) * ease(rolling ? .75 : 1.8, dt); fwd(me, me.vel).multiplyScalar(me.v); p.addScaledVector(me.vel, dt);
  if (rolling && p.y < .28) p.y = .28;
  const h = touchHouse(p, .26), z = hazard(p);
  if (h.hit && !(rolling && n.y > .8)) { const into = -me.vel.dot(n) / Math.max(1, me.v); if (n.y > .7) { me.pitch = Math.max(me.pitch, .06); p.addScaledVector(n, h.deep); } else if (into > .7 && !safe) return crumple(me, h.hit.obs ? 'Crumpled!' : 'Splat! Into the wall'); if (n.y <= .7) p.addScaledVector(n, h.deep); if (n.y > .7) { /* skimming a floor or a table top is fine */ } else if (n.y < -.7) me.pitch = Math.min(me.pitch, 0); else { const s = me.vel.addScaledVector(n, -me.vel.dot(n) * 1.15); if (s.lengthSq() > .1) { const y = Math.atan2(s.x, s.z); me.yaw += Math.atan2(Math.sin(y - me.yaw), Math.cos(y - me.yaw)) * ease(9, dt); } } if (Math.abs(n.y) < .7) me.v *= 1 - dt * 1.6; }
  if (z.d < 0 && !safe) return crumple(me, z.what);
  const c = Math.min(h.close - .2, z.d); near = rolling || safe ? 0 : clamp((1.35 - c) / 1.35, 0, 1); boost = clamp(boost + (near > 0 ? near * 1.5 + .15 : me.tow && boost < .7 ? .35 : -.2) * dt, 0, 1);
  cross(); missed(P);
}
let aim = null, close = 1e9;
function missed(P) { if (mode !== 'fly' || loose() || me.down) return; const G = target(), key = ini * 100 + passed; if (aim !== key) { aim = key; close = 1e9; } let j = 0, d = 1e9; G.p.forEach((g, i) => { const e = g.distanceTo(me.pos); if (e < d) { d = e; j = i; } }); close = Math.min(close, d); if (close < 9 ? d < close + 6 : d < close + 18) return;
  const near = close < 9 || !me.last, at = near ? { p: G.p[j], d: G.d[j] } : me.last; me.pos.copy(at.p); me.prev.copy(at.p); me.yaw = Math.atan2(at.d.x, at.d.z); me.pitch = clamp(Math.asin(at.d.y), 0, .4); me.roll = 0; me.v = P.v * .45; me.unfold = .2; boost = 0; safe = 1.4; rolling = false; inp.x = inp.y = 0; aim = null; toast(near ? 'Missed it! Back to the ring' : 'Wrong way! Back to your last ring'); if (near) through(at.p, at.d); snapCam(); }
function cross() { const p = me.pos;
  if (!loose()) { const now = ini * 100 + passed, G = target(); G.p.forEach((g, j) => { const d = G.d[j], a = q.copy(me.prev).sub(g).dot(d), b = n.copy(p).sub(g).dot(d); if (a < 0 && b >= 0 && n.addScaledVector(d, -b).length() < RING_R + .8 && ini * 100 + passed === now) through(g, d); }); }
}
const firstLeg = p => clamp((36 - p.x) / 66, 0, 1) * (JOIN + .6);
const gate = i => ({ p: GATES[i % NG], d: dirs[i % NG] }), target = (k = 0) => { const i = ini + k; return passed ? gate(passed + k) : i < 3 ? { p: [FIRST[i]], d: [WEST] } : gate(JOIN + i - 3); };
function through(g, d) {
  combo++; if (!passed) { ini++; me.last = { p: g.clone(), d }; sound.ring(combo); if (ini === 3) passed = JOIN; return; } passed++; me.last = { p: g.clone(), d }; sound.ring(combo); const G = GATES[(passed - 1) % NG]; if (G.length > 1 && g.y > Math.min(G[0].y, G[1].y) + 1) { boost = Math.min(1, boost + .45); toast('High ring! Boost!'); } const lap = Math.ceil(passed / NG); if ((passed - 1) % NG === 0) { const L = (passed - 1) / NG; if (L === LAPS) return finish(); if (L > 0) toast(`Last lap! ${time(clock)}`); }
}
function finish() { const path = line(() => 0); me.auto = { path, s: path.gate[0], v: me.v }; me.done = clock; mode = 'over'; sound.music(0); sound.wind(0); sound.finish(); const rec = !best || clock < best; if (rec) { best = clock; store.set('best2', best); }
  const all = [{ name: 'You', done: clock, me: 1 }, ...ai.filter(a => a.on).map(a => ({ name: a.name, done: a.done, prog: a.prog, line: a.line, c: a.a === '#fffaf0' ? a.b : a.a }))].sort((a, b) => (a.done || 1e6 - a.prog) - (b.done || 1e6 - b.prog)), pl = all.findIndex(a => a.me) + 1, plus = kind === 'race' ? [3, 2, 1][pl - 1] || 0 : 0, was = races, tougher = kind === 'race' && pl < 3 && hard < 12;
  races += 1 + plus; store.set('races', races); if (tougher) { hard++; store.set('hard', hard); }      // one level for finishing, more for the top three. first or second makes the rivals tougher
  $('badge').textContent = kind === 'timed' ? time(clock) : ord(pl); $('badge').className = kind === 'timed' ? 'time' : ''; $('badge').insertAdjacentHTML('beforeend', '<svg viewBox="0 0 200 110" preserveAspectRatio="none"><path vector-effect="non-scaling-stroke" d="M150 12C90-6 12 14 6 56S70 112 120 104 202 66 188 36 120 2 74 10"/></svg>'); $('report').className = kind === 'timed' ? 'page solo' : 'page'; $('res').textContent = kind === 'timed' ? (rec ? 'New best time!' : 'Two laps done') : pl === 1 ? 'You won!' : pl < 4 ? 'On the podium!' : pl < 7 ? 'Nice flying' : 'Tough race'; $('sub').textContent = kind === 'timed' ? (rec ? 'That is your fastest yet' : `Your best is ${time(best)}`) : `${time(clock)}${rec ? ', your best time yet!' : `, and your best is ${time(best)}`}`;
  $('list').replaceChildren(...(kind === 'timed' ? [] : all.map((a, i) => { const li = document.createElement('li'); if (a.me) li.className = 'me'; const n = document.createElement('span'), s = document.createElement('small'); n.className = 'name'; n.textContent = a.name; if (!a.me) { s.textContent = a.line; n.append(s); } li.innerHTML = `<span>${ord(i + 1)}</span>${dart(a.me ? '#fff' : a.c, 4)}`; li.append(n); return li; })));
  const won = 10 + (kind === 'race' ? [20, 15, 10, 5, 4, 3, 2, 1, 0, 0][pl - 1] : 0); coins += won; store.set('coins', coins); const t0 = TIERS.findLastIndex(x => x.need <= was), t1 = top(), u = CRAFT.findLastIndex(p => p.need > was && p.need <= races), nx = upNext(), next = nx.n, big = !was || t1 > t0 || u > 2; if (t1 > t0) wear(craft, t1);      // you move up to a new tier straight away
  $('new').textContent = u > 2 ? `Level ${races}! New plane: ${CRAFT[u].name}!` : t1 > t0 ? `Level ${races}! ${TIERS[t1].name} unlocked, with new skins!` : !was ? `Level ${races}! You can fold the Racer and the Glider now` : next ? `Level ${races}! ${next.name} unlocks at level ${next.need}` : `Level ${races}! You have every plane`; $('up').textContent = `${1 + plus} ${plus ? 'levels' : 'level'}`; $('won').textContent = `${won} coins`; fill.over(big && was ? 1 : nx.k); if (tougher) $('new').textContent += '. The others will be tougher next time'; $('new').className = big ? 'won' : ''; show('over'); }

/* ---------- boosts: the same ones for everybody, and nobody can take one away from you ---------- */
const stats = () => kit, GRAB = 1.25, PUSH = .5, tan = new V(), side = new V(), up = new V(0, 1, 0);
const boosts = (() => { const L = line(() => 0), out = []; let last = -9, s = 1; for (let i = 1; i < NG; i++) { if (i - last < 3 || GATES[i].length > 1) continue; const u = L.gate[i] + 4 / L.len; if (u > (L.gate[i + 1] ?? 1) - 3 / L.len) continue; const c = L.c.getPointAt(u), d = L.c.getTangentAt(u), w = new V().crossVectors(up, d).normalize();
  for (const o of [s * 1.35, -s * 1.35]) { const p = c.clone().addScaledVector(w, o); if (touchHouse(p, .75).hit || fans.some(f => Math.hypot(p.x - f.o.x, p.z - f.o.z) < 3.6 && Math.abs(p.y - f.o.y) < 1.4) || lamps.some(l => Math.hypot(p.x - l.o.x, p.z - l.o.z) < 2.6 && p.y > l.o.top - l.o.l - 1.6)) continue; if (Math.hypot(p.x - 30, p.z - RUNWAY.z) < 7) continue; const m = makeBoost(); m.position.copy(p); m.rotation.y = Math.atan2(d.x, d.z); m.visible = false; scene.add(m); out.push({ m, p, off: 0 }); last = i; s = -Math.sign(o); break; } } return out; })();
function lift(dt) {
  for (const b of boosts) { b.off -= dt; b.m.visible = b.off <= 0; b.m.position.y = b.p.y + Math.sin(t * 3 + b.p.x) * .1; b.m.scale.setScalar(1 + .06 * Math.sin(t * 6)); if (b.off <= 0 && !me.down && me.pos.distanceTo(b.p) < GRAB) { b.off = 5; boost = Math.min(1, boost + PUSH); sound.box(); toast('Boost!'); } }
  me.tow = !me.down && !rolling && ai.some(a => { if (!a.on || a.down || a.done) return false; q.copy(a.pos).sub(me.pos); const d = q.length(); return d > 1.2 && d < 7 && q.dot(fwd(me, f3)) / d > .93 && f3.dot(fwd(a, n)) > .8; });      // tucked in behind somebody
}
// after the finish the plane flies on by itself along the racing line
function autopilot(dt, P) { const a = me.auto; a.v += (P.v * .95 - a.v) * ease(1.5, dt); a.s = (a.s + a.v * dt / a.path.len) % 1; a.path.c.getPointAt(a.s, q); a.path.c.getTangentAt(a.s, tan); const x = Math.atan2(tan.x, tan.z), dy = Math.atan2(Math.sin(x - me.yaw), Math.cos(x - me.yaw)); me.pos.lerp(q, ease(5, dt)); me.yaw += dy * ease(7, dt); me.pitch += (Math.asin(clamp(tan.y, -1, 1)) - me.pitch) * ease(6, dt); me.roll += (clamp(-dy * 4, -.9, .9) - me.roll) * ease(6, dt); me.v = a.v; fwd(me, me.vel).multiplyScalar(me.v); boost = Math.max(0, boost - .3 * dt); near = 0; if (mode !== 'fly') return; const z = hazard(me.pos); if (z.d < 0 && !safe) return crumple(me, z.what); cross(); }


/* ---------- Little pilot: for small children. Only left and right, it holds its own height and it cannot crash ---------- */
const loose = () => kind === 'free' || kind === 'easy', LOW = 3.4, HIGH = 12.7, SLOW = 5;
const steps = (x, y, z) => { if (Math.abs(x) > 4.3 || z > 5 || z < -12.4) return null; const h = clamp((4 - z) / 1.6, 0, 10); return y > h + .8 ? h + 2.9 : null; };      // over the staircase it follows the stairs up or down
const level = (x, y, z) => Math.max(y > 8.3 ? 0 : LOW, steps(x, y, z) ?? (y > 8.3 ? HIGH : LOW)), rise = (y, want, d) => y + clamp(want - y, -d * .62, d * .62);
const tp = new V(); function room4(a, far = 5) { let y = me.pos.y; for (let s = .5; s <= far; s += .5) { tp.set(me.pos.x + Math.sin(a) * s, y, me.pos.z + Math.cos(a) * s); tp.y = y = rise(y, level(tp.x, y, tp.z), .5); if (touchHouse(tp, .5).deep > .02) return s - .5; } return far; }      // how far it could fly that way
const stars = (() => { const out = [], put = (x, y, z) => { const m = makeStar(); m.visible = false; scene.add(m); out.push({ p: new V(x, y, z), m, off: 0 }); };
  for (const R of ROOMS) { const y = R.y[0] > 5 ? HIGH : LOW, w = R.x[1] - R.x[0], d = R.z[1] - R.z[0]; for (const [u, v] of [[.28, .3], [.72, .45], [.4, .74]]) { let got = null; for (let i = 0; i < 60 && !got; i++) { const a = i * 2.4, k = Math.sqrt(i) * .55, x = R.x[0] + u * w + Math.cos(a) * k, z = R.z[0] + v * d + Math.sin(a) * k; tp.set(x, y, z); if (x > R.x[0] + 2.2 && x < R.x[1] - 2.2 && z > R.z[0] + 2.2 && z < R.z[1] - 2.2 && !(R.id === 'hall' && Math.abs(x) < 6 && z < 6) && !touchHouse(tp, 1.5).hit) got = [x, z]; } if (got) put(got[0], y, got[1]); } }
  for (const z of [1, -4, -9]) put(0, (4 - z) / 1.6 + 2.9, z); return out; })();
let gold = 0, idle = 0, veer = 0, party = 0, way = 0, bold = 0; const turnTo = a => { const e = a - me.yaw; return Math.atan2(Math.sin(e), Math.cos(e)); };
// the staircase counts as a way through too: up from the bottom, down from the top
const WAYS = [...DOORS.map(D => ({ x: D.axis === 'x' ? D.at : D.c, z: D.axis === 'x' ? D.c : D.at, up: D.y > 5, r: .6 })), { x: 0, z: 2, up: false, r: .9, ok: z => z > 4.5 }, { x: 0, z: -9, up: true, r: .9, ok: z => z < -11.5 }];
function glide(dt) {
  const p = me.pos; me.prev.copy(p); me.down = 0; me.unfold = Math.min(1, (me.unfold ?? 1) + dt * 3.5); boost = near = 0; idle = Math.abs(inp.x) > .15 ? 0 : idle + dt;
  const x = clamp(inp.x, -1, 1), ahead = room4(me.yaw); let w = -x * 1.75;
  const face = (o, max, rate) => { const a = Math.atan2(o.x - p.x, o.z - p.z) - me.yaw, e = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(e) < max) w += clamp(e * 2, -1, 1) * rate; };
  if (Math.abs(x) < .4) {      // a little help: it leans towards doors and stars that are nearly straight ahead
    let bd = 11, best = null; for (const D of WAYS) { if (D.up !== (p.y > 8.3) || (D.ok && !D.ok(p.z))) continue; tp.set(D.x, p.y, D.z); const d = tp.distanceTo(p); if (d > 1.8 && d < bd && Math.abs(turnTo(Math.atan2(tp.x - p.x, tp.z - p.z))) < D.r) { bd = d; best = D; } } const mid = steps(p.x, p.y, p.z) !== null && Math.abs(Math.cos(me.yaw)) > .5; if (mid) best = { x: 0, z: p.z + Math.sign(Math.cos(me.yaw)) * 5, r: 1.1 }; if (best) face(best, best.r, 1.1);
    let sd = idle > 1.5 ? 14 : 6, st = null; for (const s of stars) { const d = s.p.distanceTo(p); if (s.off <= 0 && Math.abs(s.p.y - p.y) < 3 && d > 1 && d < sd) { sd = d; st = s; } } if (st && !best) face(st.p, idle > 1.5 ? 1.5 : .6, .8); }
  bold = Math.max(0, bold - dt); if (ahead < (bold ? 1.1 : 3.3)) {      // something in the way: it looks all round, picks the most open way that is not too far to turn, and turns itself
    if (!veer) { let top = -9; for (let i = -5; i <= 6; i++) { const a = me.yaw + i * Math.PI / 6, k = room4(a, 9) - Math.abs(i) * .75 - (i && Math.sign(i) === Math.sign(x) ? 1.5 : 0); if (k > top) { top = k; way = a; } } veer = 1; }
    const e = turnTo(way); if (Math.abs(e) < .2) { veer = 0; bold = 1.4; } w = clamp(e * 4, -1, 1) * (1.4 + 2 * (1 - Math.min(1, ahead / 3.3))); }
  else { if (ahead > 4.4) veer = 0; if (Math.abs(w) > .3) { const s = room4(me.yaw + Math.sign(w) * .9, 2); if (s < 2) w *= s / 2; } }
  me.spin = (me.spin || 0) + (w - (me.spin || 0)) * ease(7, dt); me.yaw += me.spin * dt; me.v += (SLOW * (.45 + .55 * Math.min(1, ahead / 3)) - me.v) * ease(3, dt);
  const y0 = p.y; p.x += Math.sin(me.yaw) * me.v * dt; p.z += Math.cos(me.yaw) * me.v * dt; p.y = rise(p.y, level(p.x, p.y, p.z), me.v * dt); for (let i = 0; i < 3; i++) { const h = touchHouse(p, .3); if (!h.hit) break; p.addScaledVector(n, h.deep + .001); }
  me.pitch += (clamp((p.y - y0) / Math.max(.001, me.v * dt), -.6, .6) * .8 - me.pitch) * ease(5, dt); me.roll += (clamp(-me.spin * .4, -.6, .6) - me.roll) * ease(5, dt); party = Math.max(0, party - dt * 1.1);
}
function shine(dt) { for (const [i, s] of stars.entries()) { s.off -= dt; const on = kind === 'easy' && s.off <= 0; if (on !== s.m.visible) s.m.visible = on; if (!on) continue; s.m.position.copy(s.p); s.m.position.y += Math.sin(t * 2 + i) * .12; s.m.rotation.y = t * 1.6 + i; s.m.scale.set(1, 1, .7).multiplyScalar(Math.min(1, .2 - s.off) * 1.15);
    if (mode === 'fly' && Math.hypot(s.p.x - me.pos.x, s.p.z - me.pos.z) < 1.6 && Math.abs(s.p.y - me.pos.y) < 2.2) { s.off = 20; gold++; if (gold % 10) sound.ring(gold - 1); else { party = 1; sound.finish(); toast(`${gold} stars!`); } $('goldnum').textContent = gold; const g = $('gold'); g.classList.remove('pop'); void g.offsetWidth; g.classList.add('pop'); } } }

/* ---------- the others ---------- */
const t2 = new V();
function place(a, dt) { const c = a.path.c, u = clamp(a.s, 0, 1); c.getPointAt(u, q); c.getTangentAt(u, tan); c.getTangentAt(clamp(u + 3 / a.path.len, 0, 1), t2); side.crossVectors(up, tan).normalize(); const bend = tan.x * t2.z - tan.z * t2.x, fly = a.leg < 0 ? 0 : 1;
  a.bank = (a.bank || 0) + (bend * 2.6 - (a.bank || 0)) * ease(4, dt || 1); let inside = a.lane > .8 ? -clamp(a.bank, -1, 1) * 1.1 : a.lane; if (fly && !a.done) for (let i = 0; i < boosts.length; i++) { const b = boosts[i]; n.copy(b.p).sub(q); const d = n.length(), k = a.leg * 100 + i; if (d < 9 && n.dot(tan) > -.5 && a.got !== k) { if (a.eye !== k) { a.eye = k; a.keen = Math.random() < .55; } if (a.keen) inside = clamp(n.dot(side), -1.5, 1.5); if (a.pos.distanceTo(b.p) < GRAB) { a.got = k; a.zip = Math.min(1, a.zip + PUSH); } } } a.zip = Math.max(0, a.zip - .2 * dt); a.off = (a.off ?? 0) + ((fly * inside) - (a.off ?? 0)) * ease(2, dt); a.prev.copy(a.pos); a.pos.copy(q).addScaledVector(side, a.off + fly * a.wob * Math.sin(t * 2.3 + a.ph)); a.pos.y += fly * a.wob * .6 * Math.sin(t * 3.1 + a.ph); a.yaw = Math.atan2(tan.x, tan.z); a.pitch = Math.asin(clamp(tan.y, -1, 1)); a.roll = clamp(a.bank, -.95, .95) + fly * a.wob * .5 * Math.sin(t * 4 + a.ph); a.vel.copy(tan).multiplyScalar(a.v); }
function rival(a, dt) {
  if (!a.on) return; if (a.down) { flutter(a, dt); if (a.down <= 0) { a.down = 0; a.m.ball.visible = false; a.m.g.visible = true; a.safe = 3; const g = a.path.gate; if (g) a.s = g.filter(x => x <= a.s).pop() ?? 0; a.v = 4; } return; }
  a.safe = Math.max(0, (a.safe || 0) - dt); const gap = me.prog - a.prog, want = (9.6 + (kit.base - 9.6) * .8) * a.v0() * (.89 + hard * .02) * (1 + clamp(gap * .035, -.09, .05)) * (1 + .55 * a.zip) - clamp(Math.sin(a.pitch), -.5, .5) * 2; a.v += (want - a.v) * ease(a.leg < 0 ? .7 : 1.5, dt); a.s += a.v * dt / a.path.len;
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
function dress(f, dt, turn, climb) { const g = f.m.g, s = (f.scale || 1) * (f === me ? Math.max(.05, f.unfold ?? 1) : 1); g.position.copy(f.pos); g.rotation.set(-f.pitch, f.yaw, f.roll + (f === me && party ? party * party * (3 - 2 * party) * 6.283 : 0)); g.scale.setScalar(s); f.m.setFlaps(turn, climb); const y = floorBelow(f.pos), h = f.pos.y - y, k = .5 * s * clamp(1.15 - h * .09, .3, 1); f.sh.visible = !f.down && (f === me || f.on); f.sh.position.set(f.pos.x, y + .11, f.pos.z); f.sh.scale.set(k, 1, k * 1.15); f.sh.rotation.y = f.yaw; }

/* ---------- camera ---------- */
const inside = () => fp && kind !== 'easy';
const cp = new V(), look = new V(), f3 = new V(); let cyaw = 0, cpit = 0, camD = 3.1, lift1 = 0, liftY = 0;      // Little pilot: with a wall close behind, the camera goes up instead of in
const clear = p => { let ok = true; around(p.x, p.z, .2, s => { if (p.x > s.x0 - .15 && p.x < s.x1 + .15 && p.y > s.y0 - .15 && p.y < s.y1 + .15 && p.z > s.z0 - .15 && p.z < s.z1 + .15) ok = false; }); return ok; };
function snapCam() { cyaw = me.yaw; cpit = me.pitch; camD = 3.1; }
function camera(dt) {
  shake = Math.max(0, shake - dt); const sh = shake * .25; cyaw += Math.atan2(Math.sin(me.yaw - cyaw), Math.cos(me.yaw - cyaw)) * ease(5.5, dt); cpit += (me.pitch - cpit) * ease(4, dt);

  if (inside() && !me.down) { fwd(me, f3); cam.position.copy(me.pos).addScaledVector(f3, .1); cam.position.y += .12; cam.up.set(0, 1, 0); cam.lookAt(look.copy(cam.position).add(f3)); cam.rotateZ(-me.roll * .5); }
  else { const back = 3.1 + boost * .5; f3.set(Math.sin(cyaw) * Math.cos(cpit * .8), Math.sin(cpit * .8), Math.cos(cyaw) * Math.cos(cpit * .8)); const o = me.down ? me.m.ball.position : me.pos; let d = back; for (let i = 1; i <= 24; i++) { cp.copy(o).addScaledVector(f3, -back * i / 24); cp.y += 1.05 * i / 24; if (!clear(cp)) { d = back * Math.max(2, i - 1) / 24; break; } } if (kind === 'easy' && d < 1.7) { let k = 0; for (const [u, v] of [[1.3, 1.5], [.7, 1.9], [1.6, .8], [.3, 2.1]]) { cp.copy(o).addScaledVector(f3, -u); cp.y += v; if (clear(cp) && clear(look.copy(o).lerp(cp, .5))) { k = v; d = Math.max(d, u); lift1 = v; break; } } if (!k) lift1 = 0; } else lift1 = 0; liftY += (lift1 - liftY) * ease(6, dt); camD += (d - camD) * ease(d < camD ? 22 : 3.5, dt); camD = Math.min(camD, d + .3); d = camD; cam.position.copy(o).addScaledVector(f3, -d); cam.position.y += Math.max(liftY, 1.05 * d / back); cam.up.set(0, 1, 0); cam.lookAt(look.copy(o).addScaledVector(f3, 5)); cam.rotateZ(-me.roll * .12); }
  cam.position.x += (Math.random() - .5) * sh; cam.position.y += (Math.random() - .5) * sh; const fov = (cam.aspect < 1 ? 86 : 70) + boost * 12; if (Math.abs(cam.fov - fov) > .05) { cam.fov += (fov - cam.fov) * ease(5, dt); cam.updateProjectionMatrix(); }
}
// the plane turning slowly beside the paint panel, wherever the panel leaves room
function pose() { me.yaw = t * .55; me.pitch = 0; me.roll = Math.sin(t * .8) * .18; const b = $('panel').getBoundingClientRect(), W = innerWidth, H = innerHeight, side = W - b.right > 220, cx = side ? (b.right + W) / 2 : W / 2, cy = side ? H / 2 : Math.max(60, b.top / 2), room = side ? Math.min(1, (W - b.right) / H) : Math.min(1, b.top * 1.5 / H), R = (CRAFT[craft].sail ? 3.9 : Math.max(2.15, kit.F.w * kit.size * 2.7)) / Math.max(.35, room); cam.fov = 45; cam.position.set(me.pos.x, me.pos.y + R * .72, me.pos.z + R * .8); cam.up.set(0, 1, 0); cam.lookAt(me.pos); cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); }
const tour = line(i => i % 3 ? 1 : 0);
function sweep() { const u = (t * 3.4 / tour.len + .012) % 1; tour.c.getPointAt(u, cam.position); tour.c.getPointAt((u + .014) % 1, look); cam.up.set(0, 1, 0); cam.lookAt(look); }

/* ---------- screen furniture ---------- */
const pr = new V(); let roomT = 0, old = {}; const set = (id, v) => { if (old[id] !== v) { old[id] = v; $(id).textContent = v; } };
const dart = (c, w = 5) => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M38 20 4 36 12 20 4 4Z" fill="${c}" stroke="#1f1430" stroke-width="${w}" stroke-linejoin="round"/><path d="M36 20H12" stroke="#1f1430" stroke-width="${w * .6}"/></svg>`, mark1 = (c, k) => { const i = document.createElement('i'); i.innerHTML = dart(c, k ? 3.5 : 6); if (k) i.className = k; $('dots').append(i); return i; };
const dots = RIVALS.map(o => mark1(o.a === '#fffaf0' ? o.b : o.a)), mine = mark1('#fff', 'me'), far = p => `${clamp(p / (LAPS * NG + 1), 0, 1) * 100}%`;      // the track line: where everyone is between the start and the finish
function hud(dt) {
  if ((tt -= dt) < 0) $('toast').classList.remove('on'); const R = roomAt(me.pos); if (R && R.name !== room) { room = R.name; set('room', room); pen($('room')); roomT = 2.6; } { const c = (roomT -= dt) > 0 ? 'pen on' : 'pen'; if ($('room').className !== c) { $('room').className = c; if (roomT > 0) pen($('room')); } } $('tip').hidden = mode !== 'count' || races > 2;
  const race = !loose(), kid = kind === 'easy'; $('gold').hidden = !kid; if (kid) $('tip').hidden = t > 7; for (const i of ['stats', 'track', 'time']) $(i).hidden = !race; $('arrow').hidden = !race || mode !== 'fly'; $('boostbox').hidden = kid || fp || mode === 'count'; const bq = Math.round(boost * 100) / 100; if (old.bq !== bq) fill.boost(old.bq = bq); { const c = near > .15, w = me.tow && !loose(); if (c) set('close', 'So close!'); else if (w) set('close', 'Slipstream!'); $('close').className = (c || w) && mode === 'fly' && !me.down ? 'on' : ''; } if (!race) return;
  const lap = clamp(Math.ceil(passed / NG), 1, LAPS), G = target();  set('time', time(clock)); const g = G.p.reduce((a, b) => a.distanceTo(me.pos) < b.distanceTo(me.pos) ? a : b), D = me.last ? Math.max(6, me.last.p.distanceTo(g)) : 24, part = clamp(1 - g.distanceTo(me.pos) / D, 0, .99); me.prog = passed > JOIN ? passed + part : firstLeg(me.pos);
  $('place').hidden = kind !== 'race'; if (kind === 'race') set('place', ord(1 + ai.filter(a => a.prog > me.prog).length)); set('lap', `Lap ${lap} of ${LAPS}`); mine.style.left = far(me.prog); ai.forEach((a, i) => { dots[i].hidden = !a.on; if (a.on) dots[i].style.left = far(a.prog); }); $('either').hidden = G.p.length < 2 || lap > 1;
  pr.copy(g).applyMatrix4(cam.matrixWorldInverse); const bh = pr.z > 0; pr.copy(g).project(cam); let x = pr.x, y = pr.y; if (bh) { x = -x; y = -y; } const off = bh || Math.abs(x) > .92 || Math.abs(y) > .88; $('arrow').hidden = !off || mode !== 'fly'; if (off) { const m = Math.max(Math.abs(x) / .82, Math.abs(y) / (cam.aspect < 1 ? .54 : .66), .001); x /= m; y /= m; $('arrow').style.transform = `translate(${(x * .5 + .5) * innerWidth}px,${(.5 - y * .5) * innerHeight}px) rotate(${Math.atan2(-y * innerHeight, x * innerWidth)}rad)`; }
}

/* ---------- the loop ---------- */
function update(dt) {
  pad.look(); menu(dt); if (mode === 'pause') return; t += dt; U.uTime.value = t; read(dt);
  if (mode === 'count') { const b = Math.ceil(count); count -= dt; const c = Math.ceil(count); if (c !== b && c >= 1 && c <= 3) { sound.beep(0); lights.set(4 - c); toast(String(c), 1); } if (count <= 0) { sound.beep(1); lights.set(3, 1); toast('GO!', 1); mode = 'fly'; setTimeout(() => mode === 'fly' && sound.music(1), 420); } }
  if (mode === 'fly' || mode === 'over') { if (mode === 'fly') clock += dt; const n = Math.max(1, Math.ceil(dt / .009)); if (mode === 'fly' && kind === 'easy') glide(dt); else if (mode === 'fly') for (let i = 0; i < n && mode === 'fly'; i++) fly(dt / n); else { me.prev.copy(me.pos); me.down = 0; autopilot(dt, stats()); } ai.forEach(a => rival(a, dt)); if (mode === 'fly' && !loose()) lift(dt); }
  animate(dt); shine(dt); dress(me, dt, inp.x, inp.y); ai.forEach(a => a.on && dress(a, dt, clamp(a.roll * 1.4, -1, 1), clamp(a.pitch, -1, 1)));
  if (mode === 'title') sweep(); else if (mode === 'paint') pose(); else { camera(dt); hud(dt); } me.m.g.visible = !me.down && !(inside() && mode !== 'title' && mode !== 'paint'); if (mode === 'title') me.sh.visible = false;
  rings(mode === 'title' || mode === 'paint' || loose() || mode === 'over' ? null : [target(), target(1)], t); sound.wind(mode === 'fly' && !me.down ? me.v : 0); sound.heat(boost);
}
function draw(dt) { ink.m.uniforms.uRush.value = mode === 'fly' ? Math.max(0, boost - .25) * 1.2 : 0; ink.render(scene, cam); if (inside() && !me.down && (mode === 'fly' || mode === 'count' || mode === 'pause')) { pit.update(dt, { t, ix: inp.x, iy: inp.y, v: me.v, alt: Math.max(0, me.pos.y), yaw: me.yaw, boost }); r.clearDepth(); r.render(pit.scene, pit.cam); } }
let last = 0, slow = 0, seen = 0; function frame(now) { if (window.__hold) return; requestAnimationFrame(frame); const ms = now - last, dt = Math.min(.05, ms / 1000 || .016); last = now; if (!document.hidden && ++seen > 40 && ms < 300) { slow += ((ms > 23) - slow) * .02; if (slow > .7 && quality > .5) { quality *= .85; slow = 0; seen = -120; size(); } } update(dt); draw(dt); }
addEventListener('resize', size); size(); reset(); logo($('logo')); hangar(); show('title'); for (const i of ['title', 'paint', 'folding', 'paused', 'over']) watch($(i)); document.body.classList.add('ready'); for (const b of ['race', 'timed', 'free', 'easy']) $(b).disabled = false; studio.ready.then(() => { refold(); if (mode === 'title') hangar(); }); requestAnimationFrame(frame);
window.paperPilot = window.paperDrive = { me, ai, inp, keys, update, draw, go, get mode() { return mode; }, get passed() { return passed; }, get ini() { return ini; }, target, set passed(v) { passed = v; }, get clock() { return clock; }, get boost() { return boost; }, set boost(v) { boost = v; }, set fp(v) { fp = v; camLabel(); }, get fp() { return fp; }, cam, canvas: $('view'), fans, lamps, ink, scene, stars, get gold() { return gold; }, get kind() { return kind; }, crumple, size, boosts, startFold, crease, hangar, openPaint, studio, home, wear, setRaces(n) { races = n; }, setCoins(n) { coins = n; }, get coins() { return coins; }, get kit() { return kit; }, get tier() { return tier; }, get levels() { return [races, hard]; }, set hard(v) { hard = v; }, show, hazard, touchHouse, stats, line, tour, setRolling(v) { rolling = v; }, snapCam };
