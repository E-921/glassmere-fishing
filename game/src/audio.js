// Synthesised sound: no files, no network. Water, a cast whoosh, the
// bobber's plip, a take that ticks, line singing under tension, and the
// wet thump of a fish in the net. Starts on first input, as browsers ask.
let ctx = null;
let master = null;
export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startWater();
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
function noise(dur, filterFreq, gain = 0.1, delay = 0, type = 'lowpass') {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(master);
  src.start(t0);
}
function startWater() {
  // A slow filtered-noise wash under everything, louder in rain via setRain.
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
  waterGain = ctx.createGain(); waterGain.gain.value = 0.05;
  src.connect(f).connect(waterGain).connect(master);
  src.start();
}
let waterGain = null;
export function setRain(on) { if (waterGain) waterGain.gain.value = on ? 0.11 : 0.05; }

export const sfx = {
  castCharge: () => tone(220, 0.5, 'sine', 0.03, 440),
  cast: () => noise(0.35, 1800, 0.06, 0, 'bandpass'),
  plip: () => { tone(620, 0.14, 'sine', 0.1, 240); noise(0.12, 900, 0.05); },
  nibble: () => tone(880, 0.05, 'square', 0.025),
  take: () => { tone(1240, 0.09, 'square', 0.06); tone(1560, 0.12, 'square', 0.06, null, 0.08); },
  hook: () => { noise(0.18, 2400, 0.09, 0, 'bandpass'); tone(340, 0.2, 'triangle', 0.08, 520); },
  splash: (big = 1) => noise(0.4 * big, 700, 0.12 * big),
  reelClick: () => tone(1900, 0.02, 'square', 0.015),
  lineSing: (tension) => tone(700 + tension * 900, 0.16, 'sine', 0.02 + tension * 0.03),
  snap: () => { tone(1800, 0.08, 'sawtooth', 0.1, 300); noise(0.2, 3000, 0.08, 0, 'highpass'); },
  landed: () => { noise(0.3, 500, 0.14); tone(196, 0.35, 'triangle', 0.1); tone(294, 0.4, 'triangle', 0.09, null, 0.12); tone(392, 0.55, 'triangle', 0.09, null, 0.24); },
  coin: () => { tone(1568, 0.09, 'square', 0.045); tone(2093, 0.22, 'square', 0.045, null, 0.07); },
  denied: () => tone(160, 0.22, 'square', 0.05, 120),
  page: () => noise(0.14, 2600, 0.04, 0, 'bandpass'),
  gull: () => tone(1180, 0.28, 'sawtooth', 0.018, 760),
};
