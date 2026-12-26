// All the sound is made here from scratch: music, start beeps, wind, rings and crumples.
let ac, out, mus, wind, noise, on = true, timer = 0, step = 0, next = 0, heat = 0;
export const sound = {
  get on() { return on; },
  start() { if (ac) { ac.resume?.(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    out = ac.createGain(); out.gain.value = on ? .55 : 0; const cp = ac.createDynamicsCompressor(); out.connect(cp); cp.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .5; mus.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = .7; wind = { g: ac.createGain(), f }; wind.g.gain.value = 0; s.connect(f); f.connect(wind.g); wind.g.connect(out); s.start(); },
  toggle() { on = !on; if (out) out.gain.setTargetAtTime(on ? .55 : 0, ac.currentTime, .03); return on; },
  wind(v) { if (wind) { wind.g.gain.setTargetAtTime(Math.max(0, v - 5) * .006, ac.currentTime, .1); wind.f.frequency.setTargetAtTime(220 + v * 42, ac.currentTime, .1); } },
  heat(h) { heat = h; },
  beep(go) { tone('square', go ? 1046 : 523, go ? .75 : .24, .22); tone('triangle', go ? 2093 : 1046, go ? .7 : .2, .12); if (go) tone('square', 1568, .7, .1); },
  ring(n = 0) { const b = 784 * 2 ** ([0, 2, 4, 7, 9][n % 5] / 12); tone('triangle', b, .12, .3); tone('triangle', b * 1.5, .25, .26, .07); },
  crumple() { for (let i = 0; i < 9; i++) hiss(i * .045 + Math.random() * .03, .05, 1800 + Math.random() * 4500, .5); },
  unfold() { hiss(0, .16, 3200, .25); tone('triangle', 392, .15, .12, 0, 784); },
  twang() { tone('sawtooth', 260, .16, .3, 0, 620); hiss(0, .04, 2500, .3); }, boing() { tone('triangle', 300, .3, .4, 0, 900); }, box() { [659, 880, 1175].forEach((f, i) => tone('square', f, .08, .15, i * .06)); }, warn() { tone('square', 880, .08, .16); tone('square', 880, .08, .16, .14); },
  finish() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => { tone('square', f, i > 4 ? .7 : .14, .18, i * .13); tone('triangle', f / 2, i > 4 ? .7 : .14, .25, i * .13); }); },
  music(play) { clearInterval(timer); timer = 0; if (!play || !ac) return; step = 0; next = ac.currentTime + .06; timer = setInterval(tick, 40); },
};
function tone(type, f, len, vol, when = 0, to, dest) { if (!ac) return; const t = Math.max(ac.currentTime, when > 1e3 ? 0 : ac.currentTime + when), o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(dest || out); o.start(t); o.stop(t + len + .02); }
function hiss(when, len, freq, vol, dest) { if (!ac) return; const t = ac.currentTime + Math.max(0, when), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(g); g.connect(dest || out); s.start(t, Math.random() * .8, len + .02); }
// a bouncy chase tune: eight bars, 16 steps each
const N = s => 440 * 2 ** ((s - 69) / 12), CH = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62], [57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]];
const TUNE = ['a--c--e-d-c-a---', 'c--d--c-A---F-A-', 'g--e--g-c---g-e-', 'd--g--f-d---b---', 'a--c--e-g-e-c-a-', 'f--e--c-A--c--A-', 'b--d--g-f-d-b-d-', 'e---G---b---e---'], KEY = { A: 69, F: 65, G: 68, a: 69, b: 71, c: 72, d: 74, e: 76, f: 77, g: 79 };
function tick() {
  while (next < ac.currentTime + .14) { const w = next - ac.currentTime, b = (step >> 4) % 8, s = step & 15, ch = CH[b], part = (step >> 7) % 2;
    if (s % 4 === 0) tone('sine', 150, .13, .75, w, 45, mus); if (s % 8 === 4) hiss(w, .11, 1700, .5, mus); if (s % 2 === 0) hiss(w, .03, 8000, s % 4 === 2 ? .3 : .13, mus); if (heat > .5 && s % 2) hiss(w, .02, 9500, .16, mus);
    if ('x..x..x.x..x..x.'[s] === 'x') tone('sawtooth', N(ch[0] - 24 + (s === 14 ? 7 : 0)), .15, .3, w, 0, mus);
    if (s % 2 === 0) tone('square', N(ch[(s / 2 + b) % 3] + (part ? 12 : 0)), .09, .06, w, 0, mus);
    const n = KEY[TUNE[b][s]]; if (n) { tone('square', N(n), .17, .13, w, 0, mus); tone('triangle', N(n + (part ? 12 : 0)), .22, .2, w, 0, mus); }
    next += 60 / (150 + heat * 8) / 4; step++; }
}
