// Tiny WebAudio synth: every sound is an oscillator the game builds itself,
// no audio files. Audio starts only after the player's first gesture, and
// the M key... no — the speaker button in the top bar toggles it.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, gain, when = 0) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime + when);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(ac.currentTime + when);
  osc.stop(ac.currentTime + when + dur + 0.02);
}

export function playPlant() { tone(220, 0.12, 'triangle', 0.15); tone(330, 0.1, 'triangle', 0.1, 0.05); }
export function playWater() { tone(520, 0.25, 'sine', 0.08); tone(380, 0.3, 'sine', 0.08, 0.08); }
export function playHarvest() { tone(523, 0.1, 'triangle', 0.14); tone(659, 0.1, 'triangle', 0.14, 0.08); tone(784, 0.16, 'triangle', 0.14, 0.16); }
export function playCoin() { tone(988, 0.12, 'sine', 0.12); tone(1319, 0.18, 'sine', 0.1, 0.07); }
export function playSquawk() { tone(700, 0.08, 'square', 0.06); tone(500, 0.1, 'square', 0.06, 0.09); }
export function playError() { tone(160, 0.15, 'sawtooth', 0.06); }
export function playDayEnd() { tone(392, 0.12, 'triangle', 0.12); tone(523, 0.2, 'triangle', 0.12, 0.1); }
