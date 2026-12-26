// Everything that moves: paper planes, fans, lights, rings, the start lights and the toothpick weather vane.
import * as T from 'three';
import { Kit, material, INK } from './ink.js';
import { GATES, dirs, FANS, LAMPS, RUNWAY } from './course.js';

/* ---------- paint ---------- */
export const CRAFT = [   // the three you start with (two of them after one race) have tiers. The last two are one of a kind
  { name: 'Classic', fold: 0, need: 0 }, { name: 'Racer', fold: 1, need: 1, notes: ['No flaps', 'Flaps, pointier', 'Detailed, pointier', 'Pointiest, really fast'], long: [1, 1.13, 1.27, 1.44], size: [1, 1.06, 1.12, 1.2] },
  { name: 'Glider', fold: 2, need: 1, notes: ['No flaps', 'Flaps, wider', 'Detailed, wider', 'Widest, really fast'] },
  { name: 'Hot Paper', fold: 0, need: 40, solo: true, v: 14.4, turn: 3.25, flaps: true, detail: 3, paint: ['flames', '#2b2536', '#ff7a2e'], note: 'Fast and fancy' },
  { name: 'Skysail', fold: 0, need: 50, solo: true, sail: true, v: 16.8, turn: 3.5, paint: ['sail', '#fffdf4', '#f2b63c'], note: 'The best one' } ];
export const TIERS = [   // v is how fast, turn is how sharply it steers. Flaps come in at tier 1 and make it easier to steer
  { name: 'Starter', need: 0, note: 'No flaps', v: 9.6, turn: 2.5, size: 1, wide: 1, detail: 0 }, { name: 'Tier 1', need: 10, note: 'Flaps, steers better', v: 10.2, turn: 3, size: 1, wide: 1.15, detail: 0, flaps: true },
  { name: 'Tier 2', need: 20, note: 'More detailed', v: 11.4, turn: 3.1, size: 1, wide: 1.3, detail: 2, flaps: true }, { name: 'Tier 3', need: 30, note: 'Smaller, really fast', v: 14, turn: 3.2, size: .82, wide: 1.72, detail: 3, flaps: true } ];
export function build(c, tier) { const C = CRAFT[c], t = C.solo ? C : TIERS[tier], f = FOLDS[C.fold], F = C.sail ? { ...f, sail: true } : { ...f, flaps: t.flaps, detail: t.detail || 0, w: f.id === 'glider' && !C.solo ? f.w * t.wide : f.w, nose: f.nose * (C.long ? C.long[tier] : 1) };
  return { F, base: t.v, v: t.v * (C.solo ? 1 : f.v), turn: t.turn * (C.solo ? 1 : f.turn), size: C.solo ? 1 : C.size ? C.size[tier] : t.size, paint: C.paint || ['notebook', '#fffaf0', '#e4574c'] }; }
export const RIVALS = [   // v is measured against the plane you are flying
  { name: 'Snips', line: 'sneaky, cuts every corner', a: '#e0362f', b: '#2b2536', paint: 'stripes', v: 1.05, lane: 1.0, wob: .1, risk: .16, scale: .95 },
  { name: 'Chunk', line: 'big and slow, never crashes', a: '#2f6fc4', b: '#fffaf0', paint: 'checks', v: .985, lane: 0, wob: .06, risk: 0, scale: 1.4 },
  { name: 'Wobble', line: 'very fast, crashes a lot', a: '#ffd02e', b: '#e4574c', paint: 'spots', v: 1.13, lane: -.3, wob: .6, risk: .42, scale: 1 },
  { name: 'Duchess', line: 'smooth and never in a hurry', a: '#7a3fb8', b: '#ffd98a', paint: 'stars', v: 1.02, lane: -.5, wob: .02, risk: .1, scale: 1.05 },
  { name: 'Zip', line: 'quick starter, bad at corners', a: '#53c0f0', b: '#fffaf0', paint: 'flames', v: 1.08, lane: -.9, wob: .2, risk: .26, scale: .85 },
  { name: 'Biscuit', line: 'always a bit crumbly', a: '#c98a52', b: '#5a2f26', paint: 'spots', v: 1.0, lane: .4, wob: .25, risk: .3, scale: 1 },
  { name: 'Inky', line: 'leaks a bit', a: '#fffaf0', b: '#2f3f9a', paint: 'spots', v: 1.035, lane: .2, wob: .3, risk: .22, scale: 1.1 },
  { name: 'Doodle', line: 'daydreams all the way round', a: '#fffaf0', b: '#ff8fb0', paint: 'notebook', v: .95, lane: .6, wob: .5, risk: .2, scale: 1 },
  { name: 'Moss', line: 'old, wise and hard to catch', a: '#2f6b4f', b: '#c9e07a', paint: 'checks', v: 1.06, lane: -.2, wob: .04, risk: .08, scale: 1.1 } ];
export function paintCanvas(kind, a, b) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b;
  if (kind === 'notebook') { g.fillStyle = '#8fbfe6'; for (let y = 14; y < 256; y += 17) g.fillRect(0, y, 256, 3); g.fillStyle = b; g.fillRect(46, 0, 4, 256); }
  if (kind === 'sail') { for (const x of [0, 56, 188, 244]) g.fillRect(x, 0, 12, 256); g.fillStyle = '#e0392f'; g.fillRect(14, 0, 22, 256); g.fillRect(220, 0, 22, 256); g.fillStyle = '#2f6fc4'; g.fillRect(0, 196, 256, 7); g.fillRect(0, 40, 256, 7); }
  if (kind === 'stripes') for (let i = 0; i < 5; i++) g.fillRect(0, 150 + i * 24, 256, 11);
  if (kind === 'checks') for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * 21.4, 170 + j * 21.4, 21.4, 21.4);
  if (kind === 'spots') for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i * 61) % 256, (i * 97) % 256, 9 + i % 4 * 3, 0, 7); g.fill(); }
  if (kind === 'stars') for (let i = 0; i < 16; i++) { const x = (i * 71 + 20) % 256, y = (i * 113 + 60) % 256, r = 10 + i % 3 * 4; g.beginPath(); for (let k = 0; k < 10; k++) { const R = k % 2 ? r * .45 : r, t = k * .628; g.lineTo(x + Math.sin(t) * R, y - Math.cos(t) * R); } g.fill(); }
  if (kind === 'flames') { for (const [col, o] of [[b, 0], ['#ffd04a', 40]]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 8; i++) { g.quadraticCurveTo(i * 32 - 16, 150 - o * 1.6 + (i % 2) * 60, i * 32, 90 - o * 1.4); } g.lineTo(256, 0); g.fill(); } }
  g.strokeStyle = 'rgba(43,37,54,.35)'; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128, 4); g.lineTo(128 + s * 62, 252); g.stroke(); }
  return c;
}
/* ---------- planes ---------- */
let pid = 0;
export const span = F => F.sail ? [1.56, -1, 1.02] : [F.w, -.55, F.nose];      // half width, back, front: the painting is stretched over exactly this
export function outline(F) {                      // the plane from above, x and y from 0 to 1, nose at the top
  const [w, a, b] = span(F), at = (x, z) => [.5 + x / (2 * w) * .97, .985 - (z - a) / (b - a) * .97], R = F.sail ? [[0, 1.02], [.07, .2], [1.45, .055], [1.56, -.09], [.05, -.10], [.04, -.72], [.34, -1], [0, -.98]] : [[F.blunt, F.nose], [F.w, -.55], [0, -.55]];
  return [...R, ...R.slice().reverse().map(([x, z]) => [-x, z])].flatMap(([x, z]) => at(x, z));
}
function sheet(tris, mat, id, dz = 0, F = FOLDS[0]) {
  const [hw, z0, z1] = span(F);                    // flat triangles with the painting laid over them from above
  const p = [], uv = [], n = [], k = [], c = []; for (const t of tris) { const [A, B, C] = t.map(v => new T.Vector3(...v)), N = B.clone().sub(A).cross(C.clone().sub(A)).normalize(); if (N.y < 0) N.negate(); for (const v of [A, B, C]) { p.push(v.x, v.y, v.z); n.push(N.x, N.y, N.z); uv.push(.5 + v.x / (2 * hw) * .97 + Math.min(0, v.y) * .5, .015 + (v.z + dz - z0) / (z1 - z0) * .97); k.push(0, id); c.push(1, 1, 1); } }
  const g = new T.BufferGeometry(); for (const [a, b, s] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2], ['aK', k, 2], ['aCol', c, 3]]) g.setAttribute(a, new T.Float32BufferAttribute(b, s)); return new T.Mesh(g, mat);
}
// three ways to fold it. The first is there from the start, the others come after one race. w is half the wingspan, nose is how far forward it reaches, blunt is how wide the nose is
export const FOLDS = [
  { id: 'classic', name: 'Classic', note: 'Good at everything', v: 1, turn: 1, w: .55, nose: .72, blunt: .001 },
  { id: 'dart', name: 'Racer', note: 'Fast, hard to steer', v: 1.17, turn: .72, w: .29, nose: 1.2, blunt: .001 },
  { id: 'glider', name: 'Glider', note: 'Slow, easy to steer', v: .88, turn: 1.25, w: .82, nose: .42, blunt: .2 } ];
export function makePlane(canvas, F = FOLDS[0]) {
  const tex = new T.CanvasTexture(canvas); tex.wrapS = tex.wrapT = T.RepeatWrapping; const mat = material(tex), g = new T.Group(), id = (++pid * .137) % 1, N = [0, .01, F.nose], R = -.55, H = -.36, ex = z => F.blunt + (F.w - F.blunt) * (F.nose - z) / (F.nose + .55), a = F.w * .30, e = F.w * .70, wy = x => .05 + Math.abs(x) * .11;
  const P = (x, z) => [x, wy(x), z], tris = [];
  let flaps; if (F.sail) {
    const wy = x => .05 + x * x * .10, Q = (s, x, z) => [s * x, wy(x), z], lead = x => .20 - x * .10, trail = x => -.10 + x * .02, sp = [.05, .4, .75, 1.1, 1.45];
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { const u = sp[i], v = sp[i + 1], tr = i === 1 || i === 2 ? () => -.015 : trail; tris.push([Q(s, u, lead(u)), Q(s, u, tr(u)), Q(s, v, tr(v))], [Q(s, u, lead(u)), Q(s, v, tr(v)), Q(s, v, lead(v))]); } tris.push([Q(s, 1.45, lead(1.45)), Q(s, 1.45, trail(1.45)), [s * 1.56, wy(1.45) + .2, -.09]], [[0, .02, -.72], [0, .03, -.98], [s * .34, .24, -1.0]], [[0, .02, 1.02], [s * .06, .06, .2], [s * .03, .04, -.98]], [[0, .02, 1.02], [s * .03, .04, -.98], [0, .06, .2]]); }
    g.add(sheet(tris, mat, id, 0, F)); g.add(sheet([[[0, .02, 1.02], [.06, .05, .2], [0, -.17, .1]], [[0, .02, 1.02], [-.06, .05, .2], [0, -.17, .1]], [[.06, .05, .2], [.03, .03, -.98], [0, -.17, .1]], [[-.06, .05, .2], [-.03, .03, -.98], [0, -.17, .1]]], mat, (id + .31) % 1, 0, F));
    flaps = [-1, 1].map(s => { const w = new T.Group(); const hy = wy(.75); w.position.set(0, hy, -.015); const q = (x, z) => [s * x, wy(x) - hy, z], z = x => trail(x) + .015; w.add(sheet([[q(.41, 0), q(.41, z(.41)), q(.75, z(.75))], [q(.41, 0), q(.75, z(.75)), q(.75, 0)], [q(.75, 0), q(.75, z(.75)), q(1.09, z(1.09))], [q(.75, 0), q(1.09, z(1.09)), q(1.09, 0)]], mat, (id + .55 + s * .1) % 1, -.015, F)); g.add(w); return w; });
  } else {
  if (!F.flaps) for (const s of [-1, 1]) tris.push([N, P(s * .012, R), P(s * F.w, R)], [N, P(s * F.w, R), P(s * F.blunt, F.nose)]);       // a normal paper plane: plain wings
  else for (const s of [-1, 1]) { const T0 = P(s * F.blunt, F.nose), W = ex(H);      // the wing, with a notch left in its back edge for the flap
    tris.push([N, P(s * .06, H), P(s * W, H)], [N, P(s * W, H), T0], [P(s * .06, H), P(s * .06, R), P(s * a, R)], [P(s * .06, H), P(s * a, R), P(s * a, H)], [P(s * e, H), P(s * e, R), P(s * F.w, R)], [P(s * e, H), P(s * F.w, R), P(s * W, H)]); }
  g.add(sheet(tris, mat, id, 0, F)); const kx = F.flaps ? .06 : .012; g.add(sheet([[N, [kx, .055, R], [0, -.22, R]], [N, [-kx, .055, R], [0, -.22, R]]], mat, (id + .31) % 1, 0, F));
  // the flaps: cut into the wing along two slits, hinged at the front, level with the back edge, solid wing either side
  if (F.flaps) flaps = [-1, 1].map(s => { const w = new T.Group(), g0 = .008; const hy = wy((a + e) / 2); w.position.set(0, hy, H); const q = (x, z) => [s * x, wy(x) - hy, z]; w.add(sheet([[q(a + g0, 0), q(a + g0, R - H), q(e - g0, R - H)], [q(a + g0, 0), q(e - g0, R - H), q(e - g0, 0)]], mat, (id + .55 + s * .1) % 1, H, F)); g.add(w); return w; });
  }
  if (F.detail) {                                 // turned-up wing tips, a folded collar and two little fins
    const D = [], lift = (x, z, y = .012) => [x, wy(x) + y, z]; for (const s of [-1, 1]) { const W = F.w, zt = R + .30 * (F.nose - R) * .5, xt = ex(zt), xf = W * .2;
      D.push([P(s * xt, zt), P(s * W, R), [s * (W + .02), wy(W) + .20, R - .05]]); D.push([P(s * xf, R + .30), P(s * xf, R), [s * (xf + .03), wy(xf) + .24, R - .07]]);
      const c0 = F.nose * .72, c1 = F.nose * .22; D.push([lift(s * .004, c0), lift(s * ex(c1) * .82, c1), lift(s * .004, c1 - .16)]); }
    g.add(sheet(D, mat, (id + .77) % 1, 0, F));
  }
  const ball = new Kit(); const B = new T.IcosahedronGeometry(1, 1), q = B.attributes.position, seen = {}; for (let i = 0; i < q.count; i++) { const key = [q.getX(i), q.getY(i), q.getZ(i)].map(v => v.toFixed(2)).join(), r = seen[key] ??= .72 + Math.random() * .5; q.setXYZ(i, q.getX(i) * r, q.getY(i) * r, q.getZ(i) * r); } B.computeVertexNormals(); ball.add(B, 0, 0, 0, .3, .3, .3, 0xfffaf0, 0);
  const ballMesh = ball.mesh(); ballMesh.visible = false;
  g.rotation.order = 'YXZ'; return { g, flaps, ball: ballMesh, tex, setFlaps(turn, climb) { if (!flaps) return; flaps[0].rotation.x = turn * .6 + climb * .35; flaps[1].rotation.x = -turn * .6 + climb * .35; } };      // -x is the right wing
}
/* ---------- fans and lights ---------- */
export function makeFan(o) { const g = new T.Group(), k = new Kit(); k.tube(0, (o.top - o.y) / 2, 0, .1, .1, o.top - o.y, 0xf2b63c); k.tube(0, .05, 0, .5, .42, .5, 0x5a2f26); g.add(k.mesh()); const b = new Kit(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.box(Math.sin(a) * 1.55, 0, Math.cos(a) * 1.55, .62, .09, 2.3, i % 2 ? 0xe4574c : 0xfff3dc, 0, 0, a, 0); } b.ball(0, -.25, 0, .34, .3, .34, 0xfff0b0, 10); const blades = b.mesh(); g.add(blades); g.position.set(o.x, o.y, o.z); return { o, g, blades, a: 0 }; }
export function makeLamp(o) { const g = new T.Group(), k = new Kit(); k.tube(0, -o.l / 2, 0, .05, .05, o.l, 0x2b2536, 0, 6); k.tube(0, -o.l + .1, 0, .95, .2, .8, o.c || 0xffb84a, 0, 16); k.ball(0, -o.l - .3, 0, .42, .42, .42, 0xfff6c8, 10); g.add(k.mesh()); g.position.set(o.x, o.top, o.z); return { o, g, bulb: new T.Vector3() }; }
/* ---------- rings ---------- */
export const RING_R = 2.05;
export function makeRings(scene) {
  const mk = (c1, c2) => { const k = new Kit(); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; k.box(Math.cos(a) * RING_R, Math.sin(a) * RING_R, 0, .26, .62, .34, i % 2 ? c1 : c2, 10, 0, 0, a); } return k.mesh(); };
  const now = mk(0xffb52e, 0xffffff), nxt = mk(0x7fd0ea, 0xe8f7ff), pool = [now, now.clone(), nxt, nxt.clone()]; pool.forEach(m => { m.visible = false; scene.add(m); });
  return (list, t) => { pool.forEach(m => m.visible = false); if (!list) return; list.forEach((g, w) => g.p.forEach((p, j) => { const m = pool[w * 2 + j], d = g.d[j]; m.visible = true; m.position.copy(p); m.lookAt(p.x + d.x, p.y + d.y, p.z + d.z); m.rotateZ(t * (w ? .2 : .7)); const s = w ? .8 : 1 + .05 * Math.sin(t * 7); m.scale.set(s, s, 1); })); };
}
/* ---------- start lights, on a stand made of toy bricks ---------- */
export function makeLights() {
  const g = new T.Group(), k = new Kit(), P = [0xe0463f, 0x3a8fd0, 0xffd04a, 0x4fb06a]; for (const s of [-1, 1]) for (let i = 0; i < 12; i++) k.box(0, .16 + i * .36, s * 3.2, .6, .35, .6, P[(i + (s > 0 ? 1 : 0)) % 4]); k.box(0, 4.6, 0, .5, .5, 7.2, 0xfff3dc); k.box(0, 4.6, 0, .7, 1.3, 4.2, 0x2b2536); g.add(k.mesh());
  const mk = c => { const q = new Kit(); q.ball(0, 0, 0, .14, .46, .46, c, 10); return q.mesh(); }, off = 0x4a4058, bulbs = [-1.3, 0, 1.3].map(z => [off, 0xff3a2e, 0x53e06a].map(c => { const m = mk(c); m.position.set(.38, 4.6, z); g.add(m); return m; }));
  g.position.set(26.6, 0, RUNWAY.z); return { g, set(n, green) { bulbs.forEach((b, i) => b.forEach((m, j) => m.visible = j === (green ? 2 : i < n ? 1 : 0))); } };
}
/* ---------- the weather vane: toothpicks, sticky tack, a paper arrow and a paper-strip streamer ---------- */
export function makeVane() {
  const g = new T.Group(), k = new Kit(), PICK = 0xf0cf94, pick = (x, y, z, l, rx = 0, rz = 0) => { k.tube(x, y, z, .045, .045, l, PICK, 0, 6, rx, 0, rz); };
  k.ball(0, .14, 0, .62, .26, .55, 0x4fa8e0); pick(0, 1.5, 0, 2.8); pick(-.3, .7, 0, 1.4, 0, -.42); pick(.3, .7, 0, 1.4, 0, .42); pick(0, .7, .3, 1.4, -.42); pick(0, 2.1, 0, 1.9, 1.571); pick(0, 2.1, 0, 1.9, 0, 1.571); k.ball(0, 2.1, 0, .13, .13, .13, 0x4fa8e0);
  [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([x, z], i) => k.box(x * 1.05, 2.1, z * 1.05, .34, .34, .34, [0xe0463f, 0xffd04a, 0x4fb06a, 0xfff8ea][i])); g.add(k.mesh());
  const s = new Kit(); s.tube(0, 0, 0, .045, .045, 2.1, PICK, 0, 6, 1.571); s.tube(0, 0, 1.2, .3, .01, .55, 0xe0463f, 0, 3, 1.571); s.box(0, .02, -.95, .04, .62, .6, 0xfffaf0); s.box(.01, .02, -.95, .05, .12, .62, 0x3a8fd0); s.ball(0, 0, 0, .12, .12, .12, 0x4fa8e0); const spin = s.mesh(); spin.position.y = 2.95; g.add(spin); g.position.set(22.6, 0, -.95); return { g, spin, w: .4 };
}
/* ---------- missiles: rubber bands, darts, and the paper boxes you get them from ---------- */
export function makeBand() { const k = new Kit(); k.ring(0, 0, 0, .34, .055, 0xff5a4a, 10, 1.571); const m = k.mesh(); m.scale.set(.62, 1, 1.5); return m; }
export function makeDart(c = 0x53c0f0) { const k = new Kit(); k.tube(0, 0, .1, .07, .07, .8, 0xffd04a, 0, 8, 1.571); k.tube(0, 0, .56, .09, .22, .16, 0xe4574c, 0, 12, 1.571); for (let i = 0; i < 3; i++) k.box(Math.sin(i * 2.09) * .16, Math.cos(i * 2.09) * .16, -.32, .035, .34, .34, c, 0, 0, 0, -i * 2.09); return k.mesh(); }
export function makeBox() { const k = new Kit(); k.box(0, 0, 0, .95, .95, .95, 0xffb52e, 0); k.box(0, 0, 0, .2, .98, .98, 0xe4574c, 0); k.box(0, 0, 0, .98, .98, .2, 0xe4574c, 0); for (const s of [-1, 1]) k.ball(s * .2, .58, 0, .24, .13, .13, 0xe4574c, 0, 0, 0, s * .5); return k.mesh(); }
