// The race. You take off from the kitchen floor, then loop the house. Each gate is one ring, or a choice: low and easy, or high past a fan or a swinging light, which fills your zoom.
import * as T from 'three';
const V = (x, y, z) => new T.Vector3(x, y, z);
const COURSE = [                                  // [rings, extra points after them that keep the racing line clear of furniture]
  [[V(20, 3.4, -19)], [V(15, 3.6, -24.6)]],
  [[V(-1, 2.3, -26), V(1, 7.4, -27)]], [[V(-20, 3.4, -19)], [V(-23.4, 3.4, -14)]],
  [[V(-26, 2.3, -10), V(-26, 6, -10)]], [[V(-30, 3.4, 0)], [V(-29.6, 3.4, 4.6)]],
  [[V(-23.4, 2.3, 9.6), V(-24, 6, 9)]], [[V(-14, 3.4, 9.5)], [V(-7.6, 4.2, 9)]],
  [[V(-1.4, 6.3, 4.6)]], [[V(0, 11, -4.4)], [V(2.6, 13.4, -11.4)]], [[V(14, 13.4, -15.4)], [V(20.4, 14, -10.5)]],
  [[V(26.6, 12.3, -6.6), V(26, 15, -8)]], [[V(29, 13.4, 0)]],
  [[V(22.6, 12.3, 6.4), V(23, 14.9, 8)]], [[V(14, 13.4, 9.5)]], [[V(0, 14, 9.5)]], [[V(-14, 13.4, 9.5)]],
  [[V(-24.4, 12.3, 9), V(-25, 15, 9)]], [[V(-30, 13.4, 0)]],
  [[V(-25, 12.3, -9), V(-24.5, 15, -9.5)]], [[V(-14, 13.4, -15.4)], [V(-5, 13.8, -16)]],
  [[V(0, 14, -12.6)]], [[V(0, 7.6, -1.4)], [V(2.4, 4.4, 5.6)]], [[V(14, 3.4, 9.5)], [V(18.2, 3.2, 5.4)]],
  [[V(24, 2.3, 3.6), V(24.5, 6, 9)]], [[V(31, 3.4, 0)], [V(32.4, 3, -4.6)]],
  [[V(32.6, 2.3, -9.6), V(28.5, 6, -10)], [V(28, 4, -15)]],
];
export const GATES = COURSE.map(c => c[0]);
export const RUNWAY = { z: -4.2, half: 2.5 };      // you roll along it heading west
export function line(pick) {                      // a loop through the house. pick(i) says which ring to take, 0 low or 1 high
  const pts = [], at = []; COURSE.forEach(([g, via], i) => { at.push(pts.length); pts.push(g[g.length > 1 ? pick(i) : 0]); if (via) pts.push(...via); });
  const c = new T.CatmullRomCurve3(pts, true, 'centripetal'); c.arcLengthDivisions = 900; const L = c.getLengths(900), len = L[900];
  return { c, len, gate: at.map(k => L[Math.round(k / pts.length * 900)] / len) };
}
// the start: straight out of the kitchen door, through the tunnel under the stairs, into the library, then onto the loop at the lounge door
export const START = [V(14, 3.4, -7.4), V(0, 2.9, -8.4), V(-14, 3.4, -8)], JOIN = 4, WEST = V(-1, 0, 0);
export const takeoff = (x, z) => { const c = new T.CatmullRomCurve3([V(x, .3, z), V(Math.min(x - 3, 27), .3, z * .5 + RUNWAY.z * .5), V(21, 1.7, -5), START[0], START[1], START[2], V(-22, 3.4, -7.4), V(-28, 3.4, -4), GATES[JOIN][0]], false, 'centripetal'); return { c, len: c.getLength() }; };
const base = [line(() => 0), line(() => 1)];
export const dirs = GATES.map((g, i) => g.map((_, j) => base[j].c.getTangentAt(base[j].gate[i]).normalize()));
export const FANS = [ { x: 27, z: -13, y: 6.9, top: 8.4 }, { x: -28, z: -5.6, y: 6.9, top: 8.4 }, { x: -19.4, z: 9, y: 6.9, top: 8.4 }, { x: 28.4, z: -4.4, y: 15.9, top: 17.4 }, { x: -20.6, z: -12.6, y: 15.9, top: 17.4 } ];
export const LAMPS = [ // a hanging light: top point, cord, which way it swings
  { x: 27.6, z: 6.6, top: 8.4, l: 2.4, ax: 'z', a: .75 }, { x: -5, z: -26, top: 11.7, l: 4.2, ax: 'z', a: .7 }, { x: 5.5, z: 9.5, top: 18.4, l: 4.2, ax: 'z', a: .75, c: 0x7fd0ea }, { x: -5.5, z: 9.5, top: 18.4, l: 4.2, ax: 'z', a: .75, c: 0xff9f6a, ph: 1.6 }, { x: 19, z: 8.8, top: 17.4, l: 2.3, ax: 'z', a: .8 }, { x: -28.2, z: 5.4, top: 17.4, l: 2.3, ax: 'x', a: .8 } ];
