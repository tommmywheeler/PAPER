// The mansion: ten rooms on two floors round a great hall. x runs west to east, z north to south, upstairs is y = 10.
import * as T from 'three';
import { Kit, newId } from './ink.js';
export const ROOMS = [
  { id: 'hall', name: 'Great Hall', x: [-14, 14], z: [-19, 19], y: [0, 18.4], wall: 0x3f5f9e, wk: 4, floor: 0xe0785a, fk: 2, ceil: 0xf6e7cf },
  { id: 'dining', name: 'Dining Room', x: [14, 38], z: [0, 18], y: [0, 8.4], wall: 0xc23a48, wk: 4, floor: 0xb8683f, fk: 1, ceil: 0xf7dfc2 },
  { id: 'kitchen', name: 'Kitchen', x: [14, 38], z: [-19, 0], y: [0, 8.4], wall: 0x58bfae, wk: 8, floor: 0x2f8f8c, fk: 2, ceil: 0xfdf3d6 },
  { id: 'garden', name: 'Glasshouse', x: [-26, 26], z: [-38, -19], y: [0, 11.8], wall: 0x9ecf9a, wk: 8, floor: 0x7fb27a, fk: 2, ceil: 0xffe0b0 },
  { id: 'library', name: 'Library', x: [-36, -14], z: [-19, 0], y: [0, 8.4], wall: 0x2f6b4f, wk: 3, floor: 0x9a5530, fk: 1, ceil: 0xe9cfa0 },
  { id: 'lounge', name: 'Lounge', x: [-38, -14], z: [0, 18], y: [0, 8.4], wall: 0xf08a4b, wk: 3, floor: 0xc98a52, fk: 1, ceil: 0xffeccb },
  { id: 'bedroom', name: 'Bedroom', x: [14, 34], z: [-19, 0], y: [10, 17.4], wall: 0x6db4ec, wk: 3, floor: 0xd6a069, fk: 1, ceil: 0xf2f4ff },
  { id: 'bathroom', name: 'Bathroom', x: [14, 33], z: [0, 15], y: [10, 17.4], wall: 0xf49ab4, wk: 8, floor: 0xe56f93, fk: 2, ceil: 0xfff1f3 },
  { id: 'music', name: 'Music Room', x: [-36, -14], z: [0, 18], y: [10, 17.4], wall: 0x7a4fb0, wk: 4, floor: 0xa8623d, fk: 1, ceil: 0xecdcf8 },
  { id: 'playroom', name: 'Playroom', x: [-36, -14], z: [-19, 0], y: [10, 17.4], wall: 0xffd04a, wk: 3, floor: 0xe3a45e, fk: 1, ceil: 0xfff7dc },
];
export const roomAt = p => ROOMS.find(r => p.x > r.x[0] && p.x < r.x[1] && p.z > r.z[0] && p.z < r.z[1] && p.y > r.y[0] - .5 && p.y < r.y[1] + .5);
// doorways: the wall they are in, middle, floor. All 6.4 wide and 6.8 high
const D = (axis, at, c, y = 0) => ({ axis, at, c, y, w: 6.4, h: 6.8 });
export const DOORS = [D('x', 14, 9.5), D('z', 0, 31), D('z', -19, 20), D('z', -19, -20), D('z', 0, -30), D('x', -14, 9.5), D('x', 14, -8), D('x', -14, -8), D('z', -19, 9), D('z', -19, -9),
  D('x', 14, -15.4, 10), D('z', 0, 29, 10), D('x', 14, 9.5, 10), D('x', -14, 9.5, 10), D('z', 0, -30, 10), D('x', -14, -15.4, 10)];

// the open doors, in the same order: which side of the wall they swing to, then how far each of the pair stands off the wall, in degrees
const LEAF = [[-1, 22, 22], [1, 20, 20], [-1, 7, 7], [-1, 7, 7], [1, 20, 12], [1, 22, 22], [-1, 5, 14], [1, 5, 14], [-1, 7, 7], [-1, 7, 7],
  [1, 90, 6], [-1, 7, 90], [-1, 22, 22], [1, 22, 22], [-1, 7, 7], [-1, 90, 6]];

// ---- things you can hit ----
export const solids = []; const G = new Map(), CELL = 4; let stamp = 0;
export function solid(x0, y0, z0, x1, y1, z1, obs = true) { x0 += Kit.ox; x1 += Kit.ox; z0 += Kit.oz; z1 += Kit.oz; const s = { x0, y0, z0, x1, y1, z1, obs, st: 0 }; solids.push(s); for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = i * 1000 + j; G.has(k) ? G.get(k).push(s) : G.set(k, [s]); } return s; }
export function around(x, z, r, f) { stamp++; for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const s of G.get(i * 1000 + j) || []) if (s.st !== stamp) { s.st = stamp; f(s); } }
export function floorBelow(p) { let y = 0; around(p.x, p.z, .01, s => { if (p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1 && s.y1 <= p.y && s.y1 > y) y = s.y1; }); return y; }

export function buildHouse(scene) {
  let S, F;                                     // S: walls and floors. F: furniture, which throws shadows
  const B = (x, y, z, w, h, d, c, k = 11) => { F.box(x, y + h / 2, z, w, h, d, c, k); solid(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2); };      // y is the underside
  const C = (x, y, z, r0, r1, h, c, k = 0, hit = true) => { F.tube(x, y + h / 2, z, r0, r1, h, c, k); if (hit) { const r = Math.max(r0, r1) * .86; solid(x - r, y, z - r, x + r, y + h, z + r); } };
  const O = (x, y, z, rx, ry, rz, c, k = 0, hit = true) => { F.ball(x, y, z, rx, ry, rz, c, k); if (hit) solid(x - rx * .75, y - ry * .8, z - rz * .75, x + rx * .75, y + ry * .8, z + rz * .75); };
  const slab = (x0, y0, z0, x1, y1, z1, c, k) => { S.one = wallId; S.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c, k); S.one = 0; solid(x0, y0, z0, x1, y1, z1, false); }; let wallId = 0;
  const at = (dx, dz, f) => { Kit.ox = dx; Kit.oz = dz; f(); Kit.ox = Kit.oz = 0; };                // the same furniture, moved
  const TH = .3, WOOD = 0x8a4a2c, DARK = 0x5a2f26, CREAM = 0xfff3dc, GOLD = 0xf2b63c;

  function side(R, axis, at, dir) { wallId = newId();               // one inside wall with its doorways cut out
    const [a0, a1] = axis === 'x' ? R.z : R.x, [y0, y1] = R.y, ds = DOORS.filter(d => d.axis === axis && d.at === at && d.c > a0 && d.c < a1 && d.y >= y0 - .1 && d.y < y1);
    const put = (u0, u1, v0, v1) => { if (u1 - u0 < .01 || v1 - v0 < .01) return; const n0 = Math.min(at, at + dir * TH), n1 = Math.max(at, at + dir * TH); axis === 'x' ? slab(n0, v0, u0, n1, v1, u1, R.wall, R.wk) : slab(u0, v0, n0, u1, v1, n1, R.wall, R.wk); };
    const cuts = [...new Set([a0, a1, ...ds.flatMap(d => [d.c - d.w / 2, d.c + d.w / 2])])].sort((a, b) => a - b);
    for (let i = 0; i < cuts.length - 1; i++) { const m = (cuts[i] + cuts[i + 1]) / 2, hs = ds.filter(d => Math.abs(d.c - m) < d.w / 2).sort((a, b) => a.y - b.y); let v = y0; for (const d of hs) { put(cuts[i], cuts[i + 1], v, d.y); v = d.y + d.h; } put(cuts[i], cuts[i + 1], v, y1); }
  }
  function windowAt(axis, at, dir, c, y, w, h, cloth) {
    const n = at + dir * (TH + .04), q = (u, v, a, b, t, col, k) => axis === 'x' ? S.box(n + dir * t / 2, v, u, t, b, a, col, k) : S.box(u, v, n + dir * t / 2, a, b, t, col, k);
    q(c, y + h / 2, w, h, .06, 0xffffff, 6); for (const u of [-w / 2, 0, w / 2]) q(c + u, y + h / 2, .22, h + .1, .2, CREAM, 0); for (const v of [0, h * .62, h]) q(c, y + v, w + .34, .24, .3, CREAM, 0);
    if (cloth) { for (const u of [-1, 1]) for (let i = 0; i < 3; i++) q(c + u * (w / 2 + .25 + i * .38), y + h / 2 - .3, .36, h + 1.4, .34 + .16 * (i % 2), cloth, 0); q(c, y + h + .55, w + 3, .2, .3, GOLD, 0); }
  }
  const picture = (axis, at, dir, c, y, w, h, a, b) => { const n = at + dir * (TH + .1), q = (u, v, s, t, d, col, e = 0) => axis === 'x' ? S.box(n + dir * e, v, u, d, t, s, col, 0) : S.box(u, v, n + dir * e, s, t, d, col, 0); q(c, y, w, h, .2, GOLD); q(c, y, w - .4, h - .4, .27, a); q(c - w * .1, y - h * .16, w * .5, h * .3, .34, b); q(c + w * .2, y + h * .16, w * .18, w * .18, .34, CREAM); };
  const chair = (x, y, z, a, c) => { const s = Math.sin(a), k = Math.cos(a), bx = -s * .75, bz = -k * .75; B(x, y + 1.1, z, 1.6, .3, 1.6, c, 0); for (const i of [-1, 1]) for (const j of [-1, 1]) F.box(x + i * .65, y + .55, z + j * .65, .2, 1.1, .2, WOOD, 0); B(x + bx, y + 1.4, z + bz, Math.abs(k) * 1.6 + .2, 2.2, Math.abs(s) * 1.6 + .2, WOOD); };
  const table = (x, y, z, w, d, h, c = WOOD) => { B(x, y + h - .3, z, w, .3, d, c); for (const i of [-1, 1]) for (const j of [-1, 1]) B(x + i * (w / 2 - .5), y, z + j * (d / 2 - .5), .4, h - .3, .4, c); };
  const pot = (x, y, z, s, c = 0xd9683f) => { C(x, y, z, .55 * s, .8 * s, 1.1 * s, c); for (let i = 0; i < 6; i++) { const a = i * 1.05 + x, r = .7 * s; F.ball(x + Math.sin(a) * r, y + (1.9 + .35 * (i % 3)) * s, z + Math.cos(a) * r, .28 * s, 1.1 * s, .5 * s, i % 2 ? 0x3f9a58 : 0x64b85a, 9, Math.cos(a) * .7, 0, -Math.sin(a) * .7); } solid(x - .8 * s, y + 1.1 * s, z - .8 * s, x + .8 * s, y + 2.8 * s, z + .8 * s); };
  const lamp = (x, y, z, c) => { C(x, y, z, .7, .6, .2, DARK); C(x, y + .2, z, .1, .1, 4.2, GOLD, 0); C(x, y + 4.2, z, 1, .55, 1.2, c, 10); };
  const sofa = (x, y, z, w, d, face, c) => { B(x, y + .3, z, w, 1, d, c, 0); const b = .7; if (face === 'x+' || face === 'x-') { const s = face === 'x+' ? -1 : 1; B(x + s * (w / 2 - b / 2), y + 1.3, z, b, 1.6, d, c, 0); for (const j of [-1, 1]) B(x, y + 1.3, z + j * (d / 2 - .35), w, .7, .7, c, 0); } else { const s = face === 'z+' ? -1 : 1; B(x, y + 1.3, z + s * (d / 2 - b / 2), w, 1.6, b, c, 0); for (const j of [-1, 1]) B(x + j * (w / 2 - .35), y + 1.3, z, .7, .7, d, c, 0); } };
  const shelf = (x, y, z, w, h, d) => { B(x, y, z, w, h, d, 0xffffff, 5); F.box(x, y + h + .12, z, w + .3, .25, d + .3, DARK, 0); F.box(x, y + .1, z, w + .2, .22, d + .2, DARK, 0); };
  const rug = (x, y, z, w, d, c) => { S.box(x, y + .03, z, w, .06, d, 0xffe9c4, 0); S.box(x, y + .05, z, w - .8, .07, d - .8, c, 7); };

  const furnish = {
    hall() {
      for (let i = 0; i < 20; i++) { const h = (i + 1) * .5, z = 3.6 - i * .8; const lo = z < -5.5 && z > -11.4 ? 5.4 : 0; F.box(0, (h + lo) / 2, z, 8, h - lo, .8, 0xf3dfbe, 0); F.box(0, h + .02, z, 4.6, .06, .84, 0xc7313f, 0); solid(-4, lo, z - .4, 4, h, z + .4); for (const s of [-1, 1]) F.box(s * 3.8, h + .65, z, .14, 1.3, .14, CREAM, 0); }
      const L = Math.hypot(16, 10); for (const s of [-1, 1]) { F.box(s * 3.8, 6.6, -4, .3, .25, L, WOOD, 11, Math.atan2(10, 16)); C(s * 3.8, 0, 4.3, .4, .4, 2.4, WOOD, 11); O(s * 3.8, 2.8, 4.3, .5, .5, .5, GOLD); }
      for (const s of [-1, 1]) { for (const z of [-5.75, -11.05]) F.box(s * 4.05, 2.7, z, .3, 5.4, .5, WOOD, 11); F.box(s * 4.05, 5.5, -8.4, .32, .5, 5.8, WOOD, 11); }      // the tunnel straight through the staircase
      F.box(0, 9.7, -15.34, 27.38, .6, 6.68, 0xd99a5c, 1); solid(-14, 9.4, -19, 14, 10, -12, false); S.box(0, 10.03, -15.5, 27, .06, 3, 0xc7313f, 7);
      F.box(0, 9.7, 9.5, 27.4, .6, 7.4, 0xd99a5c, 1); solid(-14, 9.4, 5.8, 14, 10, 13.2, false); S.box(0, 10.03, 9.5, 27, .06, 3, 0xc7313f, 7); for (const z of [5.95, 13.05]) { B(0, 11.1, z, 27.4, .25, .35, WOOD); for (let i = 0; i < 32; i++) F.box(-13.2 + i * .85, 10.55, z, .14, 1.1, .14, CREAM, 0); } for (const s of [-1, 1]) for (const z of [6.4, 12.6]) C(s * 9.4, 0, z, .5, .42, 9.4, CREAM);
      for (const s of [-1, 1]) { B(s * 9, 11.1, -12.1, 10, .25, .35, WOOD); for (let i = 0; i < 12; i++) F.box(s * (4.4 + i * .82), 10.55, -12.1, .14, 1.1, .14, CREAM, 0); C(s * 6, 0, -12.6, .7, .6, 9.4, CREAM); C(s * 12.6, 0, -12.6, .7, .6, 9.4, CREAM); }
      for (const s of [-1, 1]) { B(s * 12.6, 0, 16.8, 1.8, 1.2, 1.8, CREAM, 0); armour(s * 12.6, 1.2, 16.8); pot(s * 12, 0, 2.5, 1.2, 0x3a66b0); }
      B(0, 0, 18.5, 6, 7.4, .4, 0x7a2f2a); O(1.2, 3.4, 18.2, .25, .25, .25, GOLD); S.box(0, .03, 11.5, 5, .06, 11, 0xc7313f, 7);
      windowAt('z', 19, -1, -9, 11, 5, 5.6, 0xc7313f); windowAt('z', 19, -1, 9, 11, 5, 5.6, 0xc7313f); windowAt('z', 19, -1, 0, 9.4, 6, 7.6); windowAt('z', -19, 1, 0, 11.4, 7, 5.2, 0xc7313f);
      picture('x', 14, -1, -1.2, 12.6, 4, 4.6, 0x5aa0a0, 0xf2b63c); picture('x', -14, 1, -1.2, 12.6, 4, 4.6, 0xe88a5a, 0x5a3f7a);
    },
    dining() {
      at(-1.6, -2.7, () => { rug(29, 0, 13.4, 17, 8.6, 0x4d6fb0); table(29, 0, 13.5, 14, 4.4, 2.2); F.box(29, 2.23, 13.5, 13.2, .05, 1.8, CREAM, 0);
      for (let i = 0; i < 5; i++) { chair(23.6 + i * 2.7, 0, 17, Math.PI, 0xe9b04a); chair(23.6 + i * 2.7, 0, 10, 0, 0xe9b04a); C(23.6 + i * 2.7, 2.2, 12.3, .5, .6, .08, CREAM, 0, 0); C(23.6 + i * 2.7, 2.2, 14.8, .5, .6, .08, CREAM, 0, 0); }
      for (const x of [25, 29, 33]) { C(x, 2.2, 13.5, .35, .2, .25, GOLD); C(x, 2.4, 13.5, .13, .13, 1.1, CREAM, 0, 0); O(x, 3.65, 13.5, .13, .25, .13, 0xffb22e, 10, 0); } O(27, 2.7, 13.6, .7, .5, .6, 0xc06a34); O(31, 2.6, 13.4, .5, .4, .5, 0x7bb04a); });
      at(-3, -4, () => { B(29, 0, 21, 9, 2.4, 1.4, DARK); C(26.5, 2.4, 21, .4, .55, 1, 0x4d8fc0); C(31.5, 2.4, 21, .4, .55, 1, 0x4d8fc0); B(29, 2.4, 21, 1.6, 1.2, .8, GOLD, 0); }); at(-6, -3, () => { B(42.8, 0, 12, 1.6, 5.4, 6, DARK); for (const y of [2.6, 4]) F.box(41.98, y, 12, .1, 1, 5, 0xffe6b4, 5); });
      pot(36, 0, 16, 1.3); pot(16, 0, 16.2, 1.1); windowAt('z', 18, -1, 20, 2.4, 4, 4.6, 0xf2b63c); windowAt('z', 18, -1, 32.4, 2.4, 4, 4.6, 0xf2b63c); picture('z', 0, 1, 22, 5.2, 5, 3.4, 0x3f8f8c, 0xf08a4b); picture('z', 18, -1, 26, 5.6, 4, 3, 0xf0d9a4, 0x8a3f5a);
    },
    kitchen() {
      const top = (x, z, w, d, c = 0xf2c14e) => { B(x, 0, z, w, 2, d, c, 0); B(x, 2, z, w + .2, .25, d + .2, CREAM, 0); const n = Math.round(Math.max(w, d) / 1.8); for (let i = 1; i < n; i++) w > d ? F.box(x - w / 2 + i * w / n, 1.05, z, .06, 1.7, d + .06, 0xc48a25, 0) : F.box(x, 1.05, z - d / 2 + i * d / n, w + .06, 1.7, .06, 0xc48a25, 0); };
      at(-1.2, -.4, () => { top(27.6, -11, 6.8, 3.6); C(25, 2.25, -11, .8, 1, .7, 0xd9683f); O(24.8, 3.1, -11, .4, .4, .4, 0xe0463f); O(25.3, 3.1, -10.8, .4, .4, .4, 0x8ec04a); B(29, 2.25, -11.2, 2, .15, 1.2, WOOD); O(29, 2.7, -11.2, .7, .4, .4, 0xd99a5c); for (let i = 0; i < 3; i++) { C(25.5 + i * 2.1, 0, -8.2, .12, .12, 1.4, DARK); C(25.5 + i * 2.1, 1.4, -8.2, .6, .6, .22, 0xe4574c); } });
      top(36.6, -9.8, 2, 9.4); at(-6, 2.8, () => { B(42.4, 0, -20, 2.6, 7, 3, 0xe4574c, 0); F.box(41, 4.2, -20, .2, .08, 2.8, 0x5a1f26, 0); F.box(40.98, 5.2, -21, .2, 1.4, .18, CREAM, 0); });
      at(-4, 3, () => { top(33.2, -20.8, 10.4, 2); B(33, 0, -20.6, 3, 2.4, 2.4, 0x3d4a5c, 0); for (const i of [-.7, .7]) C(33 + i, 2.4, -20.6, .5, .5, .08, 0x1f2430, 0, 0); C(32.3, 2.48, -20.6, .5, .5, .8, 0x9fb8c8); B(33, 5.6, -21, 3.2, 3, 1.6, 0x9fb8c8, 0); });
      for (const z of [-13.4, -6.2]) B(37, 5, z, 1.4, 2.4, 3, 0xf2c14e, 0); windowAt('x', 38, -1, -9.8, 3.2, 3.2, 4); for (let i = 0; i < 3; i++) { C(36.6, 2.25, -12.6 + i * 1.2, .35, .35, .9, [0xe0463f, 0xffffff, 0x4d8fc0][i]); }
      picture('z', 0, -1, 21.4, 5.4, 4, 3, 0xffe28a, 0xe4574c);
      // the runway is just the floor, with toy cone pieces along its edges, one every two floor tiles
      const P = [0xe0463f, 0xffd04a, 0x3a8fd0, 0x4fb06a, 0xf08a3c]; let n = 0;
      for (let x = 17.6; x <= 35.4; x += 3.2) for (const s of [-1, 1]) { const c = P[n++ % 5], z = -4.2 + s * 2.6; F.tube(x, .09, z, .42, .42, .18, c, 0, 18); F.tube(x, .52, z, .38, .2, .7, c, 0, 18); F.tube(x, .93, z, .17, .17, .14, c, 0, 12); }
    },
    garden() {
      for (let x = -23; x <= 25; x += 6) { S.box(x, 6, -37.5, 5.9, 11.6, .1, 0xffffff, 6); F.box(x + 3, 6, -37.3, .3, 13, .4, CREAM, 0); } for (const s of [-1, 1]) for (let z = -35; z <= -22; z += 6) { S.box(s * 25.5, 6, z, .1, 11.6, 5.9, 0xffffff, 6); S.box(s * 25.3, 6, z + 3, .4, 13, .3, CREAM, 0); }
      for (const y of [1, 5, 9]) { S.box(0, y, -37.3, 52, .22, .3, CREAM, 0); for (const s of [-1, 1]) S.box(s * 25.3, y, -28.5, .3, .22, 19, CREAM, 0); } S.box(0, 11.7, -28.5, 51, .1, 18.6, 0xffffff, 6); for (let x = -20; x <= 20; x += 8) S.box(x, 11.5, -28.5, .3, .4, 19, CREAM, 0);
      at(1, 4.4, () => { C(8, 0, -36, 3, 3.2, 1.2, 0xe9dcc4); C(8, 1.2, -36, 2.7, 2.7, .1, 0x5cc7d6, 0, 0); C(8, 1.2, -36, .6, .5, 2, 0xe9dcc4); C(8, 3, -36, .6, 1.9, .6, 0xe9dcc4); C(8, 3.6, -36, 1.7, 1.7, .06, 0x5cc7d6, 0, 0); O(8, 4.3, -36, .5, .7, .5, 0x9fe4ea); });
      const palm = (x, z, h) => { C(x, 0, z, 1.5, 1.7, 1.1, 0xc05a3c); for (let i = 0; i < 7; i++) F.tube(x + Math.sin(i * .35) * .35, 1.1 + (i + .5) * h / 7, z, .42, .34, h / 7 + .05, i % 2 ? 0xa8703f : 0x8a5a34, 0); solid(x - .5, 1, z - .5, x + .6, 1 + h, z + .5); for (let i = 0; i < 9; i++) { const a = i * .7; F.ball(x + .3 + Math.sin(a) * 2, h + 1.1 - .2 * (i % 2), z + Math.cos(a) * 2, .55, .14, 2.3, i % 2 ? 0x3f9a58 : 0x6cc05a, 9, .32, a, 0); } solid(x - 2, h + .7, z - 2, x + 2.6, h + 1.5, z + 2); };
      palm(-9.5, -34.6, 6.2); palm(17.5, -34.8, 7); palm(-22.4, -34.6, 5.8); palm(22.4, -29.5, 5.8); palm(-3, -21.4, 6.4); for (const [x, z, s] of [[-17.6, -35.6, 1.5], [-13.6, -36, 1.2], [-1.6, -35.6, 1.3], [-23.6, -29, 1.5], [23.4, -24, 1.4], [14.4, -21.2, 1.2], [24, -35.8, 1.2]]) pot(x, 0, z, s, [0xd9683f, 0x3a8f9c, 0xf2c14e][Math.abs(x | 0) % 3]);
      for (let i = 0; i < 6; i++) F.ball(1.6 + i * 2.2, 2.1, -36.6, .4, .4, .4, [0xe0463f, 0xf49ab4, 0xffd04a][i % 3], 0); B(7, 0, -36.6, 13.6, 1.7, 1.2, 0xa9683f);
    },
    library() {
      shelf(-34.9, 0, -9, 1.6, 7.3, 15); shelf(-30, 0, -17.9, 10, 7.3, 1.6); shelf(-15.2, 0, -15.2, 1.6, 7.3, 6); shelf(-20.2, 0, -1.1, 11, 7.3, 1.6); 
      rug(-26.6, 0, -9.4, 9.4, 8, 0xb0413a); at(5.6, 0.6, () => { table(-37.4, 0, -8.6, 3, 5.4, 2.2, DARK); chair(-39.7, 0, -8.6, Math.PI / 2, 0xb0413a); C(-37.4, 2.2, -10.2, .4, .3, .3, GOLD); C(-37.4, 2.5, -10.2, .08, .08, 1, GOLD, 0, 0); C(-37.4, 3.3, -10.2, .7, .4, .6, 0x58b07a, 10); for (let i = 0; i < 4; i++) B(-37.3 + .1 * (i % 2), 2.2 + i * .25, -7.4, 1.1, .25, 1.5, [0xc7313f, 0x3a66b0, 0xf2b63c, 0x3f8f5a][i], 0); });
      at(5.6, 0.6, () => { sofa(-28.4, 0, -4.4, 5, 2.4, 'z-', 0x8a3a2c); lamp(-31.9, 0, -3.6, 0xffd98a); }); at(1.8, -1.4, () => { C(-19, 0, -14, .9, .3, 1.4, DARK); O(-19, 2.7, -14, 1.3, 1.3, 1.3, 0x4d9fc0); F.ring(-19, 2.7, -14, 1.5, .1, GOLD, 0, 0, .6, 0); });
      at(8, 2, () => { for (let i = 0; i < 9; i++) F.box(-41.2, .5 + i * .8, -15.5, .5, .12, 1.4, WOOD, 0); F.box(-41.3, 3.65, -16.2, .15, 7.3, .15, WOOD, 0); F.box(-41.3, 3.65, -14.8, .15, 7.3, .15, WOOD, 0); }); 
    },
    lounge() {
      rug(-26, 0, 9.4, 13, 9, 0x3a8f8c); at(3.2, -3.9, () => { sofa(-29.5, 0, 19, 9, 3, 'z-', 0x3a66b0);  for (const [x, c] of [[-32.6, 0xffd04a], [-26.4, 0xf49ab4]]) F.box(x, 2, 19.2, 1.3, 1.3, .5, c, 0, -.3, 0, .2); }); sofa(-35.6, 0, 10.4, 3, 6, 'x+', 0xc7313f);
      at(5.4, 0, () => { B(-24.5, 0, 1.3, 7, 4, 2, 0xb0553f, 8); B(-24.5, 4, 1.2, 7.8, .4, 2.4, CREAM, 0); B(-24.5, 4.4, .9, 4.6, 4.6, 1.2, 0xb0553f, 8); F.box(-24.5, 1.4, 2.32, 3.8, 2.6, .1, 0x2a1420, 0); for (let i = 0; i < 5; i++) F.ball(-25.6 + i * .55, 1 + .3 * (i % 2), 2.4, .3, .6 + .3 * (i % 2), .15, i % 2 ? 0xffb22e : 0xff6a2e, 10); C(-27, 4.4, 1.5, .3, .4, .9, 0x3a8f8c); B(-22.4, 4.4, 1.5, .9, 1.1, .5, GOLD, 0); });
      at(3.4, -3.4, () => { table(-32.5, 0, 14.6, 3.4, 2.4, 1.3); F.box(-32.5, 1.4, 14.4, .9, .2, 1.2, 0xc7313f, 0); }); lamp(-33, 0, 16.2, 0xffe08a); pot(-36.2, 0, 16, 1.3); pot(-15.9, 0, 15.9, 1.2); at(-0.2, -3.6, () => { B(-18.6, 0, 19.5, 2, 2, 2, WOOD); C(-18.6, 2, 19.5, .5, .5, .3, DARK); F.tube(-18.6, 3.1, 19.2, .2, 1, 1.4, GOLD, 0, 14, -.9); });
      windowAt('x', -38, 1, 4.6, 2.4, 4, 4.6, 0x3a8f8c); windowAt('x', -38, 1, 13, 2.4, 4, 4.6, 0x3a8f8c); picture('z', 18, -1, -26.3, 6, 6, 3.6, 0x7fc4dd, 0x3f7a4a);
    },
    bedroom() {
      const y = 10; rug(26, y, -7.6, 11, 8.6, 0xe0637a); at(-1.4, 3, () => { B(25, y, -17.2, 6.4, 1.3, 8.6, WOOD); F.box(25, y + 1.75, -17, 6, .9, 8.2, CREAM, 0); solid(22, y, -21, 28, y + 2.2, -12.9); F.box(25, y + 1.8, -15.6, 6.3, 1, 5.6, 0x3a66b0, 7); B(25, y, -21.4, 7, 4.4, .5, WOOD); for (const s of [-1, 1]) F.ball(25 + s * 1.5, y + 2.6, -20, 1.2, .5, .8, 0xffffff, 0); });
      at(-1.4, 3, () => { B(30, y, -20.8, 2, 2, 1.8, WOOD); C(30, y + 2, -20.8, .4, .3, .8, 0xe0637a); C(30, y + 2.7, -20.8, .8, .5, .9, 0xffe08a, 10); }); at(-10, 2.6, () => { B(42.6, y, -14, 2.4, 6.4, 7, 0xf3dfbe, 0); F.box(41.36, y + 3.2, -14, .06, 6, .12, DARK, 0); for (const s of [-.4, .4]) F.ball(41.3, y + 3.2, -14 + s, .14, .14, .14, GOLD, 0); });
      table(17.4, y, -5, 3, 5, 2.4, WOOD); chair(19.8, y, -5, -Math.PI / 2, 0x6db4ec); B(16.8, y + 2.4, -5, .5, 1.5, 2.4, 0x2a2f45, 0); at(-1.4, .4, () => { C(24, y, -2.6, 1.3, 1.6, 1.6, 0xd6a45e, 0); for (let i = 0; i < 4; i++) F.ball(23.4 + i * .4, y + 1.8, -2.6 + .3 * (i % 2), .5, .4, .5, [0xe0463f, 0x6db4ec, 0xffd04a, 0xffffff][i], 0); });
      for (const [x, z] of [[31.8, -17], [16.4, -10.4]]) { O(x, y + 1, z, 1, 1, .9, 0xb0744a); O(x, y + 2.4, z, .8, .75, .7, 0xb0744a); for (const s of [-1, 1]) F.ball(x + s * .6, y + 3, z, .3, .3, .2, 0xb0744a, 0); F.ball(x, y + 2.25, z + .6, .35, .28, .25, 0xf0d0a0, 0); }
      windowAt('z', -19, 1, 30.6, y + 2, 3.8, 4.4, 0xffd04a); windowAt('x', 34, -1, -4, y + 2, 4, 4.4, 0xffd04a); picture('z', 0, -1, 19.2, y + 5, 4, 3, 0xffd9a0, 0x3a66b0);
    },
    bathroom() {
      const y = 10; rug(23.6, y, 8, 6, 3.4, 0x58bfae); at(-2.6, -6.8, () => { B(26, y + .3, 19.4, 10, 2.2, 3.8, 0xffffff, 0); F.box(26, y + 2.45, 19.4, 9.2, .2, 3, 0x7fd8e6, 0); for (const i of [-1, 1]) for (const j of [-1, 1]) F.ball(26 + i * 4.3, y + .25, 19.4 + j * 1.4, .4, .4, .4, GOLD, 0); for (let i = 0; i < 12; i++) O(22.4 + i * .65, y + 2.7 + .25 * (i % 3), 19 + Math.sin(i * 2.1), .55, .5, .55, 0xffffff, 0, i % 3 === 0);
      F.ball(28.7, y + 3.05, 19, .7, .45, .5, 0xffd04a, 0); F.ball(28.2, y + 3.65, 19, .38, .38, .38, 0xffd04a, 0); F.ball(27.8, y + 3.6, 19, .22, .08, .16, 0xf08a4b, 0); C(31.4, y + 2.4, 19.4, .15, .15, 1.4, GOLD, 0); F.box(30.9, y + 3.8, 19.4, 1.2, .2, .25, GOLD, 0); });
      at(-11, -2, () => { B(42.7, y, 9, 2, 2.4, 7, 0x58bfae, 0); B(42.7, y + 2.4, 9, 2.2, .2, 7.2, 0xffffff, 0); for (const z of [7.2, 10.8]) { C(42.7, y + 2.6, z, .6, .9, .4, 0xffffff); C(43.5, y + 2.6, z, .1, .1, .8, GOLD, 0, 0); } S.box(43.6, y + 5, 9, .12, 3, 6, 0xbfe6ee, 0); S.box(43.66, y + 5, 9, .1, 3.4, 6.4, GOLD, 0); });
      at(-11, -5, () => { B(41.6, y, 17.4, 2, 1.3, 2, 0xffffff, 0); C(41.4, y + 1.3, 17.4, 1, 1.1, .3, 0xffffff); B(43, y + 1, 17.4, .9, 2.4, 2.4, 0xffffff, 0); }); C(15.9, y, 13.4, 1, 1.2, 2.2, 0xf2c14e); F.ball(15.9, y + 2.2, 13.4, 1, .5, 1.2, 0xffffff, 0); pot(15.8, y, 2, 1.1, 0x3a8f9c);
      at(-4, 0, () => { B(25, y, 1.2, 7, 5, 1.4, 0xffffff, 0); for (let i = 0; i < 4; i++) F.box(22.4 + i * 1.7, y + 1 + (i % 2) * 2, 2, 1.5, .9, .5, [0xe0637a, 0x58bfae, 0xffd04a, 0x6db4ec][i], 0); }); windowAt('z', 15, -1, 23.4, y + 3.1, 4.4, 3.4, 0x58bfae);
    },
    music() {
      const y = 10; rug(-24.6, y, 9.4, 11, 8.6, 0x4a3a8a); at(4.6, -3.2, () => { B(-37, y + 1.8, 17, 5, 1.1, 6.4, 0x2a1f35, 0); for (const [i, j] of [[-2, -2.6], [2, -2.6], [0, 2.6]]) B(-37 + i, y, 17 + j, .4, 1.8, .4, 0x2a1f35, 0); F.box(-37, y + 2.5, 13.5, 4.8, .3, 1.1, 0xffffff, 0); for (let i = 0; i < 12; i++) if (i % 7 !== 2 && i % 7 !== 6) F.box(-39.1 + i * .38, y + 2.7, 13.7, .2, .16, .7, 0x1a1020, 0); F.box(-35.6, y + 4.4, 17.2, 5, .2, 6.2, 0x2a1f35, 0, 0, 0, .75); solid(-39, y + 2.9, 14.5, -34.5, y + 5.8, 20); B(-37, y, 11.6, 2.6, 1.3, 1.2, 0xc7313f, 0); });
      at(1.4, -3.6, () => { C(-24, y, 19, 1.6, 1.6, 1.6, 0xe4574c); C(-24, y + 1.6, 19, 1.65, 1.65, .12, CREAM); C(-21, y, 19.6, 1, 1, 2, 0xffd04a); C(-21, y + 2, 19.6, 1.05, 1.05, .1, CREAM); C(-26.6, y, 19.8, .08, .08, 3.6, GOLD); C(-26.6, y + 3.6, 19.8, 1.2, .9, .1, GOLD, 0); });
      const cello = (x, z, s, c) => { O(x, y + 1.3 * s, z, .95 * s, 1 * s, .3 * s, c, 11); O(x, y + 2.7 * s, z, .72 * s, .8 * s, .28 * s, c, 11); B(x, y + 3.2 * s, z + .1, .22, 2.3 * s, .22, DARK); }; cello(-16, 3.6, 1.2, 0xc06a34); cello(-17.8, 1.9, .85, 0xe08a44);
      at(3.4, 0, () => { B(-26, y, 1.3, 7, 3, 1.4, WOOD); for (let i = 0; i < 6; i++) C(-28.4 + i * 1, y + 3, 1.3, .3, .3, 1 + i * .35, GOLD); }); shelf(-35, y, 5.6, 1.4, 5.8, 6); C(-32.6, y, 3.2, .08, .08, 3, DARK); F.box(-32.6, y + 3.3, 3.2, 1.6, 1.1, .1, CREAM, 0, -.3); pot(-15.8, y, 16.2, 1.1);
      windowAt('z', 18, -1, -26.6, y + 2, 4.4, 4.4, 0xc7313f); windowAt('x', -36, 1, 13, y + 2, 4.4, 4.4, 0xc7313f); picture('x', -14, -1, 15.4, y + 4.6, 3.4, 3.8, 0xf2b63c, 0x2a1f35);
    },
    playroom() {
      const y = 10, P = [0xe4574c, 0x3a8fd0, 0x4fb06a, 0xf08a4b, 0x9a5fc0]; rug(-25, y, -9.2, 11.4, 8.4, 0x4fb06a); let n = 0; for (const [x, z, h] of [[-34.4, -17.4, 4], [-32.2, -17.6, 3], [-34.6, -15.2, 2], [-34.7, -2, 2], [-17.6, -17.6, 3], [-15.6, -2.2, 2], [-18.4, -1.8, 4]]) for (let i = 0; i < h; i++) B(x + (i % 2) * .15, y + i * 1.5, z, 1.5, 1.5, 1.5, P[n++ % 5], 0);
      at(5.2, 0.6, () => { B(-29, y, -2.4, 3, 2.6, 2.4, 0xe4574c, 0); F.box(-29, y + 1.6, -3.7, 2.2, 1.2, .1, CREAM, 0); }); const rk = (x, z) => { C(x, y + .8, z, 1.1, 1.1, 3.4, 0xffffff); C(x, y + 4.2, z, 1.1, .05, 1.8, 0xe4574c); F.ball(x, y + 3.2, z - .95, .5, .5, .25, 0x7fd0ea, 0); for (let i = 0; i < 4; i++) F.box(x + Math.sin(i * 1.57) * 1.2, y + .9, z + Math.cos(i * 1.57) * 1.2, i % 2 ? 1 : .2, 1.7, i % 2 ? .2 : 1, 0x3a8fd0, 0); }; rk(-33.4, -9); 
      at(4, 0.8, () => { for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; S.box(-29 + Math.sin(a) * 4.5, y + .12, -10 + Math.cos(a) * 3.2, .3, .1, 1.5, DARK, 0, 0, Math.atan2(Math.sin(a) * 3.8, Math.cos(a) * 5.4)); } });
      at(3.4, 2.6, () => { O(-24, y + 1.3, -19.6, 1.3, 1.3, 1.3, 0xff8fb0); F.ring(-24, y + 1.3, -19.6, 1.33, .1, CREAM, 0, 1.57); }); at(5.6, 2.8, () => { table(-32, y, -20, 4.4, 2.6, 2, 0x3a8fd0); B(-32, y + 2, -20.4, 3, 2.4, 1.4, 0xf49ab4, 0); F.tube(-32, y + 5, -20.4, 2.3, .05, 1.2, 0xc7313f, 0, 4, 0, .785); });
      windowAt('z', -19, 1, -29.5, y + 2.2, 2.6, 4.2, 0xe4574c); windowAt('x', -36, 1, -8.4, y + 2.2, 4.6, 4.2, 0xe4574c); for (let i = 0; i < 9; i++) S.box(-25.6 + i * 1.2, y + 6.6 - Math.sin(i / 8 * 3.14) * .6, -.5, .9, .8, .06, P[i % 5], 0, 0, 0, .785); 
    },
  };
  function armour(x, y, z) { C(x - .35, y, z, .25, .25, 1.6, 0xa9b8cc); C(x + .35, y, z, .25, .25, 1.6, 0xa9b8cc); C(x, y + 1.6, z, .55, .8, 1.6, 0xb8c6d8); O(x, y + 3.6, z, .45, .55, .45, 0xb8c6d8); F.box(x, y + 3.65, z - .4, .6, .1, .2, 0x2a1f35, 0); F.ball(x, y + 4.4, z + .1, .12, .5, .3, 0xc7313f, 0); for (const s of [-1, 1]) F.tube(x + s * .95, y + 2.4, z, .2, .22, 1.5, 0xa9b8cc, 0, 10); F.tube(x + 1.3, y + 2.4, z - .3, .06, .06, 5, WOOD, 0, 6); }

  for (const R of ROOMS) {
    S = new Kit(); F = new Kit(); const [x0, x1] = R.x, [z0, z1] = R.z, [y0, y1] = R.y;
    wallId = newId(); slab(x0, y0 - .5, z0, x1, y0, z1, R.floor, R.fk); wallId = newId(); slab(x0, y1, z0, x1, y1 + .5, z1, R.ceil, 0);
    side(R, 'x', x0, 1); side(R, 'x', x1, -1); side(R, 'z', z0, 1); side(R, 'z', z1, -1);
    if (R.id !== 'garden') for (let x = x0 + 5; x < x1 - 2; x += 5) S.box(x, y1 - .2, (z0 + z1) / 2, .5, .4, z1 - z0, R.ceil, 0);
    furnish[R.id](); const a = S.mesh(), b = F.mesh(); b.layers.enable(y0 >= 10 ? 2 : 1); scene.add(a, b); R.meshes = [a, b];
  }
  S = new Kit();                                  // door frames
  for (const d of DOORS) { const q = (u, v, a, b, t = .95) => { d.axis === 'x' ? S.box(d.at, v, u, t, b, a, 0xfff3dc, 0) : S.box(u, v, d.at, a, b, t, 0xfff3dc, 0); }; for (const s of [-1, 1]) q(d.c + s * (d.w / 2 + .1), d.y + d.h / 2, .5, d.h); q(d.c, d.y + d.h + .19, d.w + 1.24, .5, 1.06); q(d.c, d.y + d.h + .55, d.w + 1.6, .25, 1.24); }
  DOORS.forEach((d, i) => { const [sd, ...an] = LEAF[i], L = 2.95; an.forEach((g, j) => { const o = j ? 1 : -1, t = g * Math.PI / 180, u = Math.cos(t) * o, n = Math.sin(t) * sd, hu = d.c + o * (d.w / 2 + .12), hn = d.at + sd * .56;      // u runs along the wall, n out from it
    const put = (f, y, w, h, th, c, off = 0) => { const U = hu + u * L * f, N = hn + n * L * f, x = d.axis === 'x' ? N : U, z = d.axis === 'x' ? U : N, dx = d.axis === 'x' ? n : u, dz = d.axis === 'x' ? u : n; S.box(x, d.y + y, z, w, h, th, c, off ? 0 : 11, 0, Math.atan2(-dz, dx)); return [x, z]; };
    put(.5, 3.3, L, 6.6, .16, 0xa8582f); put(.5, 5, L - .9, 2.3, .24, 0xc47a45, 1); put(.5, 1.7, L - .9, 2.2, .24, 0xc47a45, 1); const [x, z] = put(.9, 3.35, .16, .5, .5, 0xf2b63c, 1);
    if (g > 60) { const U0 = hu - .12, U1 = hu + .12, N0 = Math.min(hn, hn + sd * L), N1 = Math.max(hn, hn + sd * L); d.axis === 'x' ? solid(N0, d.y, U0, N1, d.y + 6.6, U1, false) : solid(U0, d.y, N0, U1, d.y + 6.6, N1, false); } }); });
  scene.add(S.mesh());
}
