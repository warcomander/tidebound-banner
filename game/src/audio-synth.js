// All sound is synthesized WebAudio: steps, bow, shield clang, splash,
// shrine bell, ember crackle. M toggles mute. No audio files, no network.
let ctx = null;
let muted = false;
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; return muted; }

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const osc = a.createOscillator(), g = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function noise(dur, gain = 0.1, filterFreq = 1200, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const len = Math.max(1, (a.sampleRate * dur) | 0);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.06),
  step: () => noise(0.06, 0.05, 700),
  move: () => { tone(330, 0.1, 'triangle', 0.05, 440); },
  bow: () => { noise(0.16, 0.09, 2600); tone(880, 0.14, 'sine', 0.05, 520); },
  clang: () => { tone(1180, 0.22, 'square', 0.045); tone(1770, 0.16, 'square', 0.03); },
  thud: () => { tone(120, 0.18, 'sine', 0.16, 55); noise(0.12, 0.08, 500); },
  crit: () => { tone(990, 0.2, 'sawtooth', 0.07, 1560); noise(0.2, 0.1, 3000); },
  miss: () => noise(0.18, 0.06, 1800),
  splash: () => noise(0.35, 0.11, 900),
  ember: () => { noise(0.4, 0.1, 1600); tone(220, 0.3, 'sawtooth', 0.04, 110); },
  mend: () => { tone(523, 0.25, 'sine', 0.08); tone(784, 0.35, 'sine', 0.08, null, 0.12); },
  bell: () => { tone(1046, 0.9, 'sine', 0.1); tone(1568, 0.7, 'sine', 0.05); tone(2093, 0.5, 'sine', 0.03); },
  rally: () => { tone(392, 0.16, 'triangle', 0.1); tone(523, 0.16, 'triangle', 0.1, null, 0.13); tone(659, 0.28, 'triangle', 0.1, null, 0.26); },
  ko: () => { tone(196, 0.4, 'triangle', 0.12, 98); noise(0.3, 0.08, 600); },
  victory: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.16)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'triangle', 0.1, null, i * 0.2)),
};
