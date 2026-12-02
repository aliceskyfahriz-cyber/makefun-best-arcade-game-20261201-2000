// Tiny synthesised sound effects. No audio files: every sound is an
// oscillator (or a short noise burst) through the Web Audio API, created
// only after the player's first gesture so browsers allow it.
let context = null;
let muted = false;

export function initAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return;
  }
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    context = new AudioContext();
  } catch {
    context = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone({ frequency, endFrequency, duration, type = 'sine', volume = 0.16, delay = 0 }) {
  if (!context || muted) return;
  const start = context.currentTime + delay;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  if (endFrequency) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(context.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function noise({ duration, volume = 0.22, delay = 0 }) {
  if (!context || muted) return;
  const start = context.currentTime + delay;
  const length = Math.max(1, Math.floor(context.sampleRate * duration));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  const gain = context.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  source.connect(filter).connect(gain).connect(context.destination);
  source.start(start);
}

// Higher combo, higher pickup chirp: the sound tells you the streak.
export function playPickup(combo) {
  const base = 520 + Math.min(combo, 8) * 55;
  tone({ frequency: base, endFrequency: base * 1.6, duration: 0.12, type: 'triangle', volume: 0.14 });
  tone({ frequency: base * 2, duration: 0.07, type: 'sine', volume: 0.06, delay: 0.03 });
}

export function playGoldPickup() {
  tone({ frequency: 660, endFrequency: 1320, duration: 0.16, type: 'triangle', volume: 0.16 });
  tone({ frequency: 990, endFrequency: 1980, duration: 0.14, type: 'sine', volume: 0.08, delay: 0.05 });
}

export function playExplosion() {
  noise({ duration: 0.5, volume: 0.3 });
  tone({ frequency: 220, endFrequency: 38, duration: 0.45, type: 'sawtooth', volume: 0.18 });
}

export function playPulse() {
  tone({ frequency: 180, endFrequency: 720, duration: 0.22, type: 'sine', volume: 0.16 });
}

export function playWaveClear() {
  [523, 659, 784, 1047].forEach((frequency, i) => {
    tone({ frequency, duration: 0.16, type: 'triangle', volume: 0.13, delay: i * 0.09 });
  });
}

export function playGameOver() {
  [392, 330, 262, 196].forEach((frequency, i) => {
    tone({ frequency, duration: 0.28, type: 'triangle', volume: 0.14, delay: i * 0.16 });
  });
}

export function playStart() {
  tone({ frequency: 440, endFrequency: 880, duration: 0.18, type: 'triangle', volume: 0.12 });
}
