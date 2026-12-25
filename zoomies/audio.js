// Sound effects and a chiptune loop, all synthesized: no files to download, works offline.
// The AudioContext only starts after a tap or key press (browsers block sound before that).
const KEY = "zoomies-mute";
let ac = null, out = null, noiseBuf = null;
let muted = (() => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } })();

export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem(KEY, m ? "1" : "0"); } catch {}
  if (out) out.gain.value = m ? 0 : 0.5;
}

export function unlock() { // call from a click or key handler
  if (!ac) {
    const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    out = ac.createGain(); out.gain.value = muted ? 0 : 0.5; out.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  }
  if (ac.state === "suspended") ac.resume();
}

// One note: wave type, start and end pitch (Hz), length (s), volume, delay (s).
function tone(type, f0, f1, len, vol = 0.3, at = 0, dest = out) {
  if (!ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(dest); o.start(t); o.stop(t + len + 0.02);
}
function noise(len, vol = 0.3, freq = 2000, at = 0, dest = out) {
  if (!ac) return;
  const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = "bandpass"; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  s.connect(f).connect(g).connect(dest); s.start(t); s.stop(t + len + 0.02);
}
const arp = (notes, step, type = "square", vol = 0.18) => notes.forEach((f, k) => tone(type, f, f, step * 1.4, vol, k * step));

const SFX = {
  jump: () => tone("square", 300, 620, 0.12, 0.12),
  land: () => noise(0.06, 0.12, 900),
  hardLand: () => { noise(0.12, 0.25, 500); tone("sine", 140, 60, 0.12, 0.3); },
  pickup: () => arp([660, 990], 0.05, "square", 0.15),
  fish: () => tone("triangle", 1200, 1800, 0.06, 0.08),
  bell: () => { for (const d of [0, 0.12]) { tone("sine", 2100, 2050, 0.25, 0.1, d); tone("sine", 3150, 3100, 0.2, 0.05, d); } }, // a bike bell: ring ring
  tick: () => tone("square", 1200, 1200, 0.02, 0.05),
  ding: () => arp([880, 1320, 1760], 0.05, "triangle", 0.25),
  use: () => { noise(0.15, 0.15, 3000); tone("sawtooth", 400, 900, 0.15, 0.1); },
  block: () => arp([1046, 1318, 1568], 0.06, "triangle", 0.25),
  boing: () => tone("sine", 220, 880, 0.3, 0.25),
  pass: () => { noise(0.25, 0.15, 4000); arp([523, 659, 784, 1046], 0.06, "square", 0.14); },
  passed: () => arp([392, 330], 0.1, "square", 0.12),
  nice: () => arp([1318, 1760], 0.05, "triangle", 0.2),
  beep: () => tone("square", 440, 440, 0.15, 0.2),
  go: () => tone("square", 880, 880, 0.4, 0.25),
  finalLap: () => arp([523, 659, 784, 1046, 784, 1046], 0.08, "square", 0.18),
  finish: () => arp([523, 659, 784, 1046, 784, 1046, 1318], 0.11, "square", 0.22),
  stamp: () => { noise(0.12, 0.35, 400); tone("sine", 160, 70, 0.18, 0.4); arp([784, 1046, 1318], 0.07, "triangle", 0.2); },
  star: () => arp([1046, 1568], 0.06, "triangle", 0.22),
  backfire: () => { arp([523, 494, 466, 440], 0.12, "triangle", 0.22); },
  // hits, one per kind
  scared: () => { tone("sawtooth", 900, 1800, 0.15, 0.15); tone("sawtooth", 1800, 600, 0.2, 0.12, 0.15); },
  slow: () => { noise(0.3, 0.2, 1200); tone("sine", 600, 200, 0.3, 0.15); },
  pot: () => { noise(0.25, 0.35, 700); tone("sine", 180, 50, 0.25, 0.4); },
  dizzy: () => { for (let k = 0; k < 4; k++) tone("sine", 600 + k * 120, 400, 0.18, 0.1, k * 0.09); },
  bump: () => { noise(0.1, 0.3, 1500); tone("square", 220, 110, 0.12, 0.2); },
  laser: () => tone("sine", 2000, 2400, 0.4, 0.08),
  tangled: () => { noise(0.2, 0.15, 2500); tone("triangle", 500, 250, 0.3, 0.2); },
  // Map reskins (a map's theme.sounds picks these): Mumbai's auto-rickshaw horn and a chai slurp.
  honk: () => { for (const d of [0, 0.16]) { tone("square", 640, 610, 0.11, 0.12, d); tone("square", 810, 780, 0.11, 0.08, d); } },
  slurp: () => { noise(0.25, 0.12, 1800); tone("sine", 300, 700, 0.25, 0.12); },
  camel: () => { for (const d of [0, 0.09, 0.18]) tone("sawtooth", 150, 95, 0.12, 0.2, d); tone("sawtooth", 130, 70, 0.3, 0.18, 0.27); }, // Cairo's camel: a gurgling groan
  surf: () => { noise(0.45, 0.22, 900); noise(0.35, 0.14, 2600, 0.12); tone("sine", 260, 620, 0.35, 0.1); }, // Sydney's surfboard: a wave breaking
  rev: () => { tone("sawtooth", 70, 190, 0.28, 0.16); tone("square", 95, 260, 0.28, 0.07); tone("sawtooth", 150, 230, 0.3, 0.14, 0.26); noise(0.5, 0.1, 700); }, // Reykjavik's snowmobile: two pulls on the throttle
};
export function sfx(name) { if (ac && !muted) SFX[name]?.(); }

// ---- music: a soft, laid-back loop (C G Am F), quiet under the effects. Its own on/off, kept apart from mute.
const MUSIC_KEY = "zoomies-music";
let musicOn = (() => { try { return localStorage.getItem(MUSIC_KEY) !== "0"; } catch { return true; } })();
export const isMusicOn = () => musicOn;
export function setMusicOn(on) {
  musicOn = on;
  try { localStorage.setItem(MUSIC_KEY, on ? "1" : "0"); } catch {}
  if (!on) silence(); else if (wanted) play();
}

const BPM = 112, ROOT = 130.81; // C3
const hz = (semi) => ROOT * 2 ** (semi / 12);
const CHORDS = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]]; // C, G, Am, F
const BASS = [-12, -5, -3, -7];
const MELODY = [ // eighth notes per bar, -1 = rest
  [16, -1, -1, 19, -1, -1, 16, -1], [14, -1, -1, -1, 11, -1, 14, -1],
  [12, -1, -1, 16, -1, -1, 19, -1], [17, -1, 16, -1, 14, -1, -1, -1],
];
let timer = 0, nextAt = 0, stepN = 0, tempo = 1, bus = null, wanted = false;

export function startMusic() { wanted = true; tempo = 1; play(); }
export function stopMusic() { wanted = false; silence(); }
export const setTempo = (x) => { tempo = x; };

function play() {
  if (!ac || timer || !musicOn) return;
  bus = ac.createGain(); bus.gain.value = 0.16; bus.connect(out);
  nextAt = ac.currentTime + 0.05; stepN = 0;
  timer = setInterval(schedule, 50);
}
function silence() {
  clearInterval(timer); timer = 0;
  if (bus) { const b = bus; b.gain.setTargetAtTime(0, ac.currentTime, 0.1); setTimeout(() => b.disconnect(), 600); bus = null; }
}

function schedule() {
  const s8 = 60 / (BPM * tempo) / 2;
  while (nextAt < ac.currentTime + 0.15) {
    const at = nextAt - ac.currentTime, bar = (stepN >> 3) % 4, n = stepN % 8, chord = CHORDS[bar];
    if (n % 4 === 0) tone("sine", hz(BASS[bar]), hz(BASS[bar]), s8 * 3.5, 0.5, at, bus); // soft bass on beats 1 and 3
    const arp = chord[[0, 1, 2, 1][n % 4]] + 12;
    tone("triangle", hz(arp), hz(arp), s8 * 0.9, 0.09, at, bus); // gentle plucked arpeggio
    const m = MELODY[bar][n];
    if (m >= 0) tone("sine", hz(m + 12), hz(m + 12), s8 * 2.2, 0.16, at, bus);
    if (n % 2 === 1) noise(0.02, 0.025, 8000, at, bus); // a light shaker on the off-beats
    nextAt += s8; stepN++;
  }
}
