// Little pilot's toys: boosts, pinwheels, balloons, bubbles, and one surprise to find in every room. Nothing here can hurt you.
import * as T from 'three';
import { Kit } from './ink.js';
import { makeBoost } from './things.js';
import { sound } from './sound.js';
const V = T.Vector3, { sin, cos, PI, random, floor, max, min, abs, hypot, sqrt } = Math, TAU = PI * 2, BRIGHT = [0xff5a5a, 0xff9a2e, 0xffd23f, 0x5fd068, 0x4db8ff, 0xb57aff, 0xff7ac0];
const make = f => { const k = new Kit(); f(k); return k.mesh(); };
const group = (...m) => { const g = new T.Group(); g.add(...m); return g; };

/* ---------- the toys themselves ---------- */
const MODEL = {
  pinwheel() { const sails = make(k => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.box(sin(a) * .72, cos(a) * .72, 0, .5, .95, .07, BRIGHT[i % 7], 10, .35, 0, -a); } k.ball(0, 0, .08, .24, .24, .2, 0xfff6e0, 10); }), pole = make(k => k.tube(0, -1.5, -.12, .07, .07, 2.6, 0xfff6e0, 0)), g = group(pole, sails); g.tick = (t, dt, fast) => { sails.rotation.z -= dt * (1.5 + fast * 14); }; return g; },
  balloon(c = 0xff5a5a) { return make(k => { k.ball(0, 0, 0, .56, .68, .56, c, 0); k.tube(0, -.72, 0, .13, .03, .14, c, 0); k.tube(0, -1.35, 0, .02, .02, 1.2, 0xfff6e0, 0, 6); k.ball(-.2, .28, .42, .09, .14, .05, 0xffffff, 10); }); },
  bubble() { return make(k => { k.ball(0, 0, 0, .4, .4, .4, 0xc8f0ff, 10); k.ball(-.13, .16, .3, .1, .08, .06, 0xffffff, 10); }); },
  // a rainbow you fly through
  hall() { return make(k => BRIGHT.slice(0, 6).forEach((c, i) => k.ring(0, 0, 0, 2.5 - i * .19, .115, c, 10))); },
  dining() { return group(...[[-.7, 0, 0xff5a5a], [.05, .55, 0xffd23f], [.75, -.05, 0x4db8ff], [.02, -.5, 0x5fd068]].map(([x, y, c], i) => { const b = MODEL.balloon(c); b.position.set(x, y, i === 3 ? .5 : 0); return b; })); },
  kitchen() { return make(k => { for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * TAU; k.box(sin(a) * .6, -.35, cos(a) * .6, .4, 1.4, .1, i & 1 ? 0xffffff : 0xe8352e, 0, .1, a, 0); } k.tube(0, .3, 0, .62, .68, .12, 0xe8352e, 0); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = sqrt(i) * .15; k.ball(sin(a) * r, .55 + (16 - i) * .025, cos(a) * r, .2, .19, .2, i % 3 ? 0xfff3c4 : 0xffe07a, 0); } }); },
  butterfly(c = 0xff9a2e) { const wing = s => { const m = make(k => { k.ball(s * .26, 0, .1, .27, .03, .24, c, 10); k.ball(s * .2, 0, -.18, .18, .03, .17, 0xfff0a0, 10); }); return m; }, L = wing(-1), R = wing(1), g = group(L, R, make(k => k.ball(0, 0, 0, .05, .05, .28, 0x2b2040, 0))); g.flap = a => { L.rotation.z = -a; R.rotation.z = a; }; return g; },
  library() { const g = make(k => { for (const s of [-1, 1]) { k.box(s * .62, 0, 0, 1.2, .1, 1.6, 0x7a4fb0, 0, 0, 0, s * .3); k.box(s * .58, .12, 0, 1.06, .16, 1.44, 0xfffaf0, 0, 0, 0, s * .3); for (let i = 0; i < 4; i++) k.box(s * .6, .26, -.45 + i * .3, .7, .02, .06, 0x8d74a6, 0, 0, 0, s * .3); } k.ball(0, .75, 0, .16, .16, .16, 0xffd23f, 10); }); g.rotation.x = .5; return group(g); },
  lounge() { const b = make(k => { for (let j = 0; j < 6; j++) { const u = (j + .5) / 6 * PI, r = sin(u) * .82, n = max(4, floor(12 * sin(u))); for (let i = 0; i < n; i++) { const a = i / n * TAU; k.box(sin(a) * r, cos(u) * .82, cos(a) * r, .36, .36, .1, [0xffffff, 0xbfe6ff, 0xffc4ea, 0xfff0a8][(i + j) % 4], 10, u - PI / 2, a, 0); } } k.ball(0, 0, 0, .74, .74, .74, 0x9aa6d8, 0); }), g = group(b, make(k => k.tube(0, 2.4, 0, .03, .03, 3.2, 0xfff6e0, 0, 6))); g.tick = (t, dt, fast) => { b.rotation.y += dt * (.8 + fast * 6); }; return g; },
  bedroom() { return make(k => { for (let i = 0; i <= 14; i++) { const a = -2.3 + i / 14 * 4.6, r = .12 + .3 * cos((i - 7) / 7 * 1.45); k.one = .61; k.ball(-cos(a) * .75, sin(a) * .85, 0, r, r, r * .8, 0xffe07a, 10); } k.one = 0; k.ball(-.8, .1, .36, .05, .05, .04, 0x2b2040, 0); k.tube(.42, .98, 0, .3, .03, .7, 0x4d6fe0, 0, 10, 0, 0, -.9); k.ball(.76, 1.22, 0, .12, .12, .12, 0xffffff, 0); }); },
  bathroom() { return make(k => { k.ball(0, -.15, -.1, .85, .6, 1.05, 0xffd23f, 0); k.ball(0, .25, -1, .28, .3, .35, 0xffd23f, 0, -.6); for (const s of [-1, 1]) k.ball(s * .75, .0, -.15, .18, .34, .6, 0xffc01f, 0); k.ball(0, .72, .55, .55, .52, .52, 0xffd23f, 0); k.ball(0, .62, 1.1, .3, .1, .26, 0xff7a1a, 0); for (const s of [-1, 1]) { k.ball(s * .24, .88, .98, .1, .12, .06, 0x2b2040, 0); k.ball(s * .22, .93, 1.03, .035, .04, .03, 0xffffff, 10); } }); },
  music(c = 0xff7ac0) { return make(k => { k.ball(-.2, -.45, 0, .32, .24, .2, c, 0, 0, 0, .4); k.box(.09, .1, 0, .1, 1.15, .1, c, 0); k.box(.26, .56, 0, .38, .14, .1, c, 0, 0, 0, -.5); }); },
  playroom() { const g = make(k => { k.tube(0, -.55, 0, .06, .85, .8, 0xe8352e, 0); k.tube(0, -.08, 0, .85, .95, .16, 0xffd23f, 0); k.tube(0, .1, 0, .95, .8, .2, 0x4db8ff, 0); k.tube(0, .34, 0, .8, .18, .3, 0x5fd068, 0); k.tube(0, .75, 0, .08, .08, .6, 0xfff6e0, 0); k.ball(0, 1.08, 0, .16, .16, .16, 0xff7ac0, 0); for (let i = 0; i < 6; i++) k.ball(sin(i / 6 * TAU) * .9, .02, cos(i / 6 * TAU) * .9, .1, .1, .1, 0xffffff, 10); }), w = group(g); w.tick = (t, dt, fast) => { g.rotation.y += dt * (3 + fast * 16); w.rotation.z = sin(t * 2.2) * .12; }; return w; },
};
// what each room's surprise says, and its picture for the row of stickers
const ROOM = {
  hall: ['Rainbow!', 'M3 18a9 9 0 0 1 18 0M7 18a5 5 0 0 1 10 0', '#ff9a2e'], kitchen: ['Popcorn!', 'M6 10l2 11h8l2-11zM6 10a3 3 0 0 1 3-4 3.5 3.5 0 0 1 6 0 3 3 0 0 1 3 4', '#ff7a6a'], dining: ['Balloons!', 'M12 15a5 6.5 0 1 0-.1 0M12 15v7', '#ff5a5a'], garden: ['Butterflies!', 'M12 6v13M12 11C8 2 2 5 4 10c1 3 5 3 8 2M12 11c4-9 10-6 8-1-1 3-5 3-8 2M12 13c-5 0-7 6-3 6 2 0 3-3 3-5 0 2 1 5 3 5 4 0 2-6-3-6', '#ffd23f'], library: ['A magic book!', 'M12 6C9 4 5 4 3 5v14c2-1 6-1 9 1 3-2 7-2 9-1V5c-2-1-6-1-9 1zM12 6v14', '#b57aff'],
  lounge: ['Disco!', 'M12 21a7.5 7.5 0 1 0-.1 0M12 2v4M5 11h14M5 16h14M12 6c-4 5-4 10 0 15 4-5 4-10 0-15', '#9fd8ff'], bedroom: ['Goodnight, moon!', 'M16 3a9.5 9.5 0 1 0 4 14A8 8 0 0 1 16 3z', '#ffe07a'], bathroom: ['Quack!', 'M14 11a4 4 0 1 0-6-3l-4 1 4 2c-6 2-5 10 3 10 9 0 10-7 9-10-2 2-4 2-6 0z', '#ffd23f'], music: ['Twinkle, twinkle!', 'M9 18a3 2.5 0 1 1-.1 0M11.5 18V4l7 2v5', '#ff7ac0'], playroom: ['Spinning top!', 'M12 3v5M4 11h16l-8 10zM4 11c2-3 14-3 16 0', '#5fd068'],
};
const TUNE = [0, 0, 7, 7, 9, 9, 7, 5, 5, 4, 4, 2, 2, 0, 7, 7, 5, 5, 4, 4, 2, 7, 7, 5, 5, 4, 4, 2, 0, 0, 7, 7, 9, 9, 7, 5, 5, 4, 4, 2, 2, 0];

export function makeFun({ scene, ROOMS, DOORS, LOW, HIGH, hits, stars, me, toast, trick, push, stickers, eye }) {
  const all = [], add = o => { o.m.visible = false; o.off = 0; o.fast = 0; o.size = o.size || 1; scene.add(o.m); all.push(o); return o; }, tp = new V(), used = stars.map(s => s.p);
  // the nearest clear place to (u, v) in a room that is not on top of something else
  const spot = (R, u, v, rad, gap) => { const y = R.y[0] > 5 ? HIGH : LOW, w = R.x[1] - R.x[0], d = R.z[1] - R.z[0]; for (let i = 0; i < 160; i++) { const a = i * 2.4, k = sqrt(i) * .6, x = R.x[0] + u * w + cos(a) * k, z = R.z[0] + v * d + sin(a) * k; if (x < R.x[0] + 2 || x > R.x[1] - 2 || z < R.z[0] + 2 || z > R.z[1] - 2 || (R.id === 'hall' && abs(x) < 6 && z < 6) || used.some(p => abs(p.y - y) < 3 && hypot(p.x - x, p.z - z) < gap) || hits(tp.set(x, y, z), rad)) continue; const p = new V(x, y, z); used.push(p); return p; } return null; };
  const R = Object.fromEntries(ROOMS.map(r => [r.id, r]));

  // one surprise a room
  const found = new Set(), big = {}; let tune = 0, chase = 0, disco = 0, colour = 0;
  for (const r of ROOMS) { const p = r.id === 'hall' ? new V(0, LOW, 9) : spot(r, .5, .5, 1.5, 3); if (!p) continue; if (r.id === 'garden' || r.id === 'music') { big[r.id] = { p, id: r.id }; continue; } big[r.id] = add({ m: MODEL[r.id](), p, id: r.id, room: r.id, reach: r.id === 'hall' ? 2.4 : 2, again: r.id === 'hall' ? 5 : 11, spin: r.id === 'hall' || r.id === 'lounge' || r.id === 'playroom' ? 0 : .6 }); }
  // music room: a ring of notes. Each one plays the next bit of the tune
  if (big.music) for (let i = 0; i < 9; i++) { const p = spot(R.music, .5 + sin(i / 9 * TAU) * .3, .5 + cos(i / 9 * TAU) * .3, .8, 1.9); if (p) add({ m: MODEL.music(BRIGHT[i % 7]), p, room: 'music', reach: 1.5, again: 5, spin: 1, note: 1 }); }
  // the glasshouse: butterflies that come along with you
  const fly = []; if (big.garden) { for (let i = 0; i < 6; i++) { const m = MODEL.butterfly(BRIGHT[(i * 3 + 1) % 7]); m.visible = false; m.scale.setScalar(1.25); scene.add(m); fly.push({ m, a: i / 6 * TAU, p: big.garden.p.clone(), q: new V() }); } add({ m: new T.Group(), p: big.garden.p, room: 'garden', reach: 2.6, again: 14 }); }
  for (const id of ['kitchen', 'garden', 'library', 'dining', 'lounge', 'bedroom', 'playroom', 'bathroom']) { const p = spot(R[id], .25, .7, 1.2, 3.2) || spot(R[id], .75, .3, 1.1, 2.6); if (p) add({ m: MODEL.pinwheel(), p, wheel: 1, reach: 1.7, again: 3, stay: 1 }); }
  for (const [id, n, f] of [['bathroom', 9, 'bubble'], ['garden', 12, 'bubble'], ['dining', 4, 'balloon'], ['playroom', 5, 'balloon'], ['hall', 4, 'balloon'], ['kitchen', 3, 'balloon'], ['library', 3, 'balloon']]) for (let i = 0; i < n; i++) { const p = spot(R[id], .5 + sin(i * 2.4 + 1) * .34, .5 + cos(i * 2.4 + 1) * .34, .8, 1.7); if (p) add({ m: MODEL[f](BRIGHT[(i * 2 + n) % 7]), p, pop: f, reach: 1.25, again: 12, bob: .3, size: f === 'bubble' ? .75 + (i % 3) * .3 : 1 }); }
  // boosts sit in the doorways, so you whoosh into the next room
  for (const i of [0, 2, 3, 5, 6, 9, 10, 12, 13, 15]) { const D = DOORS[i], m = makeBoost(); m.rotation.y = D.axis === 'x' ? PI / 2 : 0; m.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.side = T.DoubleSide; } }); add({ m, p: new V(D.axis === 'x' ? D.at : D.c, D.y > 5 ? HIGH : LOW, D.axis === 'x' ? D.c : D.at), boost: 1, reach: 2.6, again: 4 }); }

  // bits that fly about: confetti, popcorn, little stars and the rainbow trail
  const bits = [], KINDS = { paper: [70, i => make(k => k.box(0, 0, 0, .2, .02, .13, BRIGHT[i % 7], 10))], corn: [34, () => make(k => { k.ball(0, 0, 0, .13, .12, .13, 0xfff3c4, 0); k.ball(.09, .05, 0, .09, .09, .09, 0xffe49a, 0); })], drop: [16, () => make(k => k.ball(0, 0, 0, .06, .06, .06, 0xe8f8ff, 10))], star: [26, i => make(k => { for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; k.tube(sin(a) * .09, cos(a) * .09, 0, .07, .01, .18, i % 3 ? 0xffd23f : 0xffffff, 10, 5, 0, 0, -a); } })], dart: [18, i => make(k => { for (const s of [-1, 1]) k.box(s * .1, 0, 0, .2, .015, .42, i % 2 ? 0xffffff : BRIGHT[i % 7], 0, 0, s * .35, s * .3); })], trail: [54, i => make(k => k.ball(0, 0, 0, .13, .13, .13, BRIGHT[i % 6], 10))] }, pool = {};
  for (const id in KINDS) { const [n, f] = KINDS[id]; pool[id] = { n: 0, l: Array.from({ length: n }, (_, i) => { const m = f(i); m.visible = false; scene.add(m); const b = { m, id, life: 0, v: new V() }; bits.push(b); return b; }) }; }
  const throwOut = (id, p, n, sp, upk = 1, life = 1.8) => { const P = pool[id]; for (let i = 0; i < n; i++) { const b = P.l[P.n++ % P.l.length], a = random() * TAU, u = random() * 2 - .6, s = sp * (.5 + random() * .7); b.v.set(cos(a) * s, (u + .5) * s * upk, sin(a) * s); b.m.position.copy(p); b.m.rotation.set(random() * 6, random() * 6, random() * 6); b.life = b.len = life * (.7 + random() * .5); b.g = id === 'star' ? 1.5 : id === 'dart' ? .6 : 7; b.drag = id === 'paper' ? 2.2 : .6; b.m.visible = true; } };
  const from = new V(); let drip = 0, tn = 0, now = 0;
  const hurrah = id => { const o = ROOM[id], fresh = !found.has(id); if (id !== 'music' || fresh) toast(o[0]); if (!fresh) return; found.add(id); stickers(id); if (found.size === Object.keys(ROOM).length) setTimeout(() => { if (!api.on) return; toast('You found everything!'); sound.finish(); trick('loop'); colour = 25; for (let i = 0; i < 6; i++) setTimeout(() => api.on && throwOut(i & 1 ? 'star' : 'paper', me.pos, 14, 6), i * 380); }, 1500); };
  function touch(o) {
    o.off = o.stay ? 0 : o.again; o.wait = o.again; o.fast = 1; from.copy(o.p); from.y += sin(now * 1.7 + o.p.x) * (o.bob || .1);
    if (o.boost) { push(1.25); sound.whoosh(); trick('roll'); return; }
    if (o.wheel) { push(.5); sound.wheel(); trick('loop'); throwOut('paper', from, 10, 4); return; }
    if (o.pop) { sound.pop(); throwOut(o.pop === 'bubble' ? 'drop' : 'paper', from, o.pop === 'bubble' ? 6 : 14, o.pop === 'bubble' ? 2.5 : 5); return; }
    if (o.note) { sound.note(TUNE[tune++ % TUNE.length]); throwOut('star', from, 3, 2.5); return hurrah('music'); }
    const id = o.room; hurrah(id);
    if (id === 'hall') { colour = 14; sound.sparkle(); push(.6); } else if (id === 'dining') { for (let i = 0; i < 4; i++) setTimeout(() => sound.pop(), i * 110); throwOut('paper', from, 44, 7); } else if (id === 'kitchen') { for (let i = 0; i < 9; i++) setTimeout(() => { if (api.on) { sound.pop(.6); throwOut('corn', o.p, 4, 5, 1.7, 2.2); } }, i * 130); }
    else if (id === 'garden') { chase = 26; sound.sparkle(); } else if (id === 'library') { sound.sparkle(); throwOut('dart', from, 18, 6, 1.2, 3.2); throwOut('star', from, 10, 4); } else if (id === 'lounge') { disco = 7; sound.disco(); trick('twirl'); } else if (id === 'bedroom') { sound.lullaby(); throwOut('star', from, 26, 4, 1.4, 3); } else if (id === 'bathroom') { sound.quack(); setTimeout(() => sound.quack(), 330); throwOut('drop', from, 14, 5, 1.6); } else if (id === 'playroom') { sound.wheel(); trick('twirl'); throwOut('paper', from, 20, 6); push(.4); }
    if (id !== 'hall') o.leave = id === 'dining' ? 0 : 1.6;      // most of them do their thing before they vanish for a bit
  }
  const api = {
    on: false, found, all,
    goals: () => all.filter(o => o.room && !found.has(o.room) && !(o.wait > 0)),
    reset() { found.clear(); tune = 0; chase = disco = colour = 0; for (const o of all) { o.off = o.wait = o.leave = 0; o.fast = 0; o.in = 1; } bits.forEach(b => { b.life = 0; b.m.visible = false; }); fly.forEach(f => f.p.copy(big.garden.p)); },
    stop() { api.on = false; for (const o of all) o.m.visible = false; for (const b of bits) b.m.visible = false; for (const f of fly) f.m.visible = false; },
    update(dt, t, rush) {
      now = t; const p = me.pos; disco = max(0, disco - dt); chase = max(0, chase - dt); colour = max(0, colour - dt);
      for (const o of all) { o.off = max(0, o.off - dt); o.wait = max(0, (o.wait || 0) - dt); o.leave = max(0, (o.leave || 0) - dt); o.fast = max(0, o.fast - dt * .4); const live = o.off <= 0 || o.leave > 0, far = abs(o.p.y - p.y) > 9 || hypot(o.p.x - p.x, o.p.z - p.z) > 46; o.in = live ? min(1, (o.in ?? 1) + dt * 4) : 0; o.m.visible = live && !far && (o.p.distanceTo(eye) > (o.id === 'hall' ? 0 : o.pop ? 1.3 : 2.1));      // nothing is ever drawn right in front of the camera
        if (!live) continue;
        const jump = o.leave > 0 ? abs(sin((1.6 - o.leave) * 8)) * .7 : 0; o.m.position.set(o.p.x, o.p.y + sin(t * 1.7 + o.p.x) * (o.bob || .1) + jump, o.p.z); if (o.spin) o.m.rotation.y = (o.id === 'bedroom' || o.id === 'bathroom' || o.id === 'library' ? (hypot(p.x - o.p.x, p.z - o.p.z) > 1.6 ? o.look = Math.atan2(p.x - o.p.x, p.z - o.p.z) : o.look || 0) + sin(t * .8) * .25 : t * o.spin + o.p.x) + (o.leave > 0 ? (1.6 - o.leave) * 9 : 0); if (o.wheel) o.m.rotation.y = sin(t * .5 + o.p.x) * .5; const s = o.size * o.in * (1 + (o.boost ? .07 * sin(t * 6) : 0) + jump * .2) * (o.leave > 0 && o.leave < .25 ? o.leave * 4 : 1); o.m.scale.setScalar(max(.01, s)); o.m.tick?.(t, dt, o.fast);
        if (!(o.wait > 0) && hypot(o.p.x - p.x, o.p.z - p.z) < o.reach && abs(o.p.y - p.y) < 2.4) touch(o); }
      for (const [i, f] of fly.entries()) { const near = chase > 0 && chase < 25.8; f.a += dt * (near ? 1.8 : .9); const r = near ? 1.15 + .25 * sin(t * 2 + i) : 1.6, c = near ? p : big.garden.p; if (near) { const u = (i % 2 ? 1 : -1) * (.95 + (i >> 1) * .45 + .15 * sin(t * 2 + i)), w = .5 + (i >> 1) * .55 + .3 * sin(t * 1.3 + i), S = sin(me.yaw), C = cos(me.yaw); f.q.set(p.x + S * w + C * u, p.y + .35 + sin(t * 2.6 + i * 2) * .35, p.z + C * w - S * u); } else f.q.set(c.x + cos(f.a) * r, c.y + .3 + sin(t * 2.6 + i * 2) * .5, c.z + sin(f.a) * r); from.copy(f.p); f.p.lerp(f.q, 1 - Math.exp(-(near ? 6 + rush * 6 : 1.6) * dt)); { const e = f.p.distanceTo(eye); f.m.visible = e < 40 && e > 1.7; f.m.scale.setScalar(near ? .85 : 1.25); } f.m.position.copy(f.p); const dx = f.p.x - from.x, dz = f.p.z - from.z; if (hypot(dx, dz) > 1e-4) f.m.rotation.y = Math.atan2(dx, dz); f.m.children.length && f.m.flap(.15 + abs(sin(t * 11 + i)) * 1.05); }
      if (disco > 0 && (tn -= dt) < 0) { tn = .16; from.copy(big.lounge.p); throwOut('paper', from, 5, 6, 1.1, 1.5); }
      // a rainbow trail behind you when you whoosh, and all the time after the rainbow
      if ((rush > .12 || colour > 0) && (drip -= dt) < 0) { drip = .035; const b = pool.trail.l[pool.trail.n++ % pool.trail.l.length], k = (pool.trail.n % 6 - 2.5) * .15; b.m.position.set(p.x - sin(me.yaw) * .7 + cos(me.yaw) * k, p.y - .04 + sin(t * 9) * .05, p.z - cos(me.yaw) * .7 - sin(me.yaw) * k); b.v.set(0, 0, 0); b.g = 0; b.drag = 0; b.life = b.len = 1.1; b.m.visible = true; }
      for (const b of bits) { if (b.life <= 0) continue; b.life -= dt; if (b.life <= 0) { b.m.visible = false; continue; } b.v.y -= b.g * dt; b.v.multiplyScalar(Math.exp(-b.drag * dt)); b.m.position.addScaledVector(b.v, dt); if (b.id !== 'trail') { b.m.rotation.x += dt * 5; b.m.rotation.z += dt * 3; } b.m.scale.setScalar(max(.01, min(1, b.life / b.len * 2.2) * max(0, min(1, (b.m.position.distanceTo(eye) - 1.2) / 1.3)) * (b.id === 'trail' ? 1 : 1.25))); }
    },
  };
  return api;
}
export const STICKERS = ROOM;
