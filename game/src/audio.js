// The Gloaming Catch — every sound is synthesized with WebAudio.
// No audio files, no network: oscillators and filtered noise only.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = "sine", gain = 0.16, slide = 0, delay = 0 } = {}) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.12, from = 1200, to = 300, delay = 0 } = {}) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.45, { gain: 0.1, from: 500, to: 2400 }); },
  plop() { tone(320, 0.22, { slide: -210, gain: 0.2 }); noise(0.18, { gain: 0.06, from: 900, to: 300 }); },
  nibble() { tone(880, 0.09, { type: "triangle", gain: 0.07 }); },
  bite() {
    tone(1320, 0.14, { type: "triangle", gain: 0.18 });
    tone(1760, 0.2, { type: "triangle", gain: 0.16, delay: 0.09 });
  },
  hook() { noise(0.2, { gain: 0.14, from: 2000, to: 500 }); tone(520, 0.16, { slide: 260, gain: 0.12 }); },
  reelTick() { tone(2100, 0.03, { type: "square", gain: 0.025 }); },
  splash() { noise(0.35, { gain: 0.13, from: 1400, to: 350 }); },
  snap() { noise(0.12, { gain: 0.2, from: 3200, to: 900 }); tone(190, 0.3, { slide: -120, gain: 0.14, delay: 0.05 }); },
  escape() { tone(440, 0.4, { slide: -240, gain: 0.12 }); noise(0.4, { gain: 0.08, from: 800, to: 250 }); },
  coin() { tone(1560, 0.1, { type: "triangle", gain: 0.12 }); tone(2090, 0.22, { type: "triangle", gain: 0.12, delay: 0.07 }); },
  buy() { sfx.coin(); tone(1040, 0.18, { type: "triangle", gain: 0.1, delay: 0.14 }); },
  caught(rare) {
    const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784, 1046];
    notes.forEach((n, i) => tone(n, 0.34, { type: "triangle", gain: 0.15, delay: i * 0.1 }));
    noise(0.5, { gain: 0.1, from: 1200, to: 300 });
  },
  dayWin() { [392, 523, 659, 784].forEach((n, i) => tone(n, 0.5, { type: "triangle", gain: 0.14, delay: i * 0.14 })); },
  dayLose() { [392, 330, 262].forEach((n, i) => tone(n, 0.55, { type: "triangle", gain: 0.12, delay: i * 0.18 })); },
  click() { tone(720, 0.06, { type: "triangle", gain: 0.06 }); },
};
