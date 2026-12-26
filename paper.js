// Everything drawn by hand on the menus: wobbly pen outlines, crayon colouring-in and the punched exercise-book pages.
const NS = 'http://www.w3.org/2000/svg', mk = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
const rng = s => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647, f1 = v => v.toFixed(1);
export const fontReady = Promise.race([document.fonts.load('20px "Gochi Hand"'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});

// a rectangle the way a hand draws it: each side bows a little and the ends never quite meet
function box(w, h, r, j, open) {
  const J = () => (r() - .5) * 2 * j, c = [[0, 0], [w, 0], [w, h], [0, h]].map(p => [p[0] + J(), p[1] + J()]); let d = `M${f1(c[0][0])} ${f1(c[0][1])}`;
  for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 170)), end = open && i === 3 ? [b[0] + J() + 1, b[1] - 3] : b; let q = a;
    for (let k = 1; k <= n; k++) { const e = k === n ? end : [a[0] + (b[0] - a[0]) * k / n + J() * .7, a[1] + (b[1] - a[1]) * k / n + J() * .7]; d += `Q${f1((q[0] + e[0]) / 2 + J())} ${f1((q[1] + e[1]) / 2 + J())} ${f1(e[0])} ${f1(e[1])}`; q = e; } }
  return d;
}
// one long zigzag that fills a box, like colouring in without lifting the crayon
export function scribble(w, h, r, step = 9, slant = .55, m = 3) {
  let d = '', up = false; for (let c = -slant * h + m; c < w - m; c += step * (.8 + r() * .4)) { const lo = Math.max(m, (m - c) / slant), hi = Math.min(h - m, (w - m - c) / slant); if (hi - lo < 2) continue; const P = [[c + slant * lo, h - lo], [c + slant * hi, h - hi]]; if (up) P.reverse(); up = !up; for (const p of P) d += `${d ? 'L' : 'M'}${f1(p[0] + (r() - .5) * 3)} ${f1(p[1] + (r() - .5) * 4)}`; }
  return d;
}
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 99991; return h + 3; };
const O = 10;      // the drawing hangs over the edge of its box by this much
export function ink(el) {
  const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return; let s = el.querySelector(':scope > svg.ink'); if (s && s.dataset.z === `${w},${h}`) return; s?.remove();
  s = mk('svg', { class: 'ink', 'aria-hidden': 'true', width: w + O * 2, height: h + O * 2, viewBox: `${-O} ${-O} ${w + O * 2} ${h + O * 2}` }); s.dataset.z = `${w},${h}`; const r = rng(hash((el.id || el.textContent) + w));
  if (el.classList.contains('page')) { const edge = box(w, h, r, 2.6), holes = []; for (let y = 34; y < h - 24; y += 62) holes.push(`M${20 + 8} ${y}a8 8 0 1 0 -16 0a8 8 0 1 0 16 0Z`); const H = el.classList.contains('plain') ? '' : holes.join('');
    mk('path', { class: 'shade', d: edge + 'Z' + H, transform: 'translate(7 8)' }, s); mk('path', { class: 'leaf', d: edge + 'Z' + H, 'fill-rule': 'evenodd' }, s);
    let lines = ''; for (let y = 58; y < h - 10; y += 30) lines += `M4 ${y}H${w - 4}`; mk('path', { class: 'rule', d: lines }, s); if (H) { mk('path', { class: 'margin', d: `M43 4V${h - 4}` }, s); mk('path', { class: 'hole', d: H }, s); } mk('path', { class: 'edge', d: edge }, s); }
  else { const e = box(w, h, r, 1.7); mk('path', { class: 'b', d: e + 'Z' }, s); mk('path', { class: 's', d: scribble(w, h, r), pathLength: 1 }, s); mk('path', { class: 'o', d: e }, s); mk('path', { class: 'o2', d: box(w, h, r, 2.2, true) }, s);
    const X = w + 12, Y = h + 12; mk('path', { class: 'ring', d: box(X, Y, r, 3, true), transform: 'translate(-6 -6)' }, s); }
  el.prepend(s);
}
const SEL = '.pen,.page', see = new ResizeObserver(l => l.forEach(e => ink(e.target))), known = new WeakSet();
const meet = el => { if (!known.has(el)) { known.add(el); see.observe(el); } ink(el); };
export function watch(root) { root.querySelectorAll(SEL).forEach(meet); new MutationObserver(l => { for (const m of l) { if (m.target.matches?.(SEL) && !m.target.querySelector(':scope > svg.ink')) ink(m.target); for (const n of m.addedNodes) if (n.nodeType === 1 && !n.closest('svg')) { if (n.matches(SEL)) meet(n); n.querySelectorAll(SEL).forEach(meet); } } }).observe(root, { childList: true, subtree: true }); }
export const pens = root => root.querySelectorAll(SEL).forEach(meet);

// the name: Paper is cut from lined paper, Pilot is coloured in with crayon
export function logo(el) {
  const s = mk('svg', { viewBox: '0 0 560 262', 'aria-hidden': 'true' }), defs = mk('defs', {}, s), T = { 'font-family': 'Gochi Hand, Comic Sans MS, cursive', 'font-size': 158 }, W = [['Paper', 14, 118, -4], ['Pilot', 118, 226, -4]], r = rng(41);
  W.forEach(([t, x, y, a], i) => { const c = mk('clipPath', { id: 'lg' + i }, defs); mk('text', { ...T, x, y, transform: `rotate(${a} ${x} ${y})` }, c).textContent = t; });
  mk('path', { class: 'trail', d: 'M20 214C52 236 84 226 92 200C99 176 70 168 66 190C60 224 150 262 300 246C400 236 452 214 498 176' }, s);
  const word = ([t, x, y, a], cls) => { mk('text', { ...T, x, y, class: cls, transform: `rotate(${a} ${x} ${y})` }, s).textContent = t; };
  W.forEach((w, i) => { word(w, 'under'); }); W.forEach((w, i) => { word(w, 'fill' + i); const g = mk('g', { 'clip-path': `url(#lg${i})` }, s); if (!i) { let d = ''; for (let y = -30; y < 190; y += 17) d += `M0 ${y + 34}L520 ${y}`; mk('path', { d, class: 'lrule' }, g); } else mk('path', { d: scribble(420, 190, r, 13, .5, 0), class: 'lcray', transform: 'translate(100 70)' }, g); });
  const p = mk('g', { transform: 'translate(518 158) rotate(48) scale(1.05)', class: 'lplane' }, s); mk('path', { d: 'M0 -34L26 26L0 14L-26 26Z' }, p); mk('path', { d: 'M0 -34V14' }, p); el.append(s);
}
// a crayon bar that fills from the left. Give it a number from 0 to 1
export function bar(el, w = 200, h = 20) { const r = rng(17), s = mk('svg', { viewBox: `-4 -4 ${w + 8} ${h + 8}`, 'aria-hidden': 'true' }), id = 'bar' + (bar.n = (bar.n || 0) + 1), c = mk('clipPath', { id }, mk('defs', {}, s)), R = mk('rect', { x: -4, y: -4, width: w + 8, height: h + 8 }, c), e = box(w, h, r, 1.6); mk('path', { class: 'b', d: e + 'Z' }, s); const g = mk('g', { 'clip-path': `url(#${id})` }, s); mk('path', { class: 't', d: e + 'Z' }, g); mk('path', { class: 's', d: scribble(w, h, r, 7, .7, 2) }, g); mk('path', { class: 'o', d: e }, s); el.replaceChildren(s); return v => R.setAttribute('width', f1(4 + Math.max(0, Math.min(1, v)) * w + (v >= 1 ? 4 : 0))); }
