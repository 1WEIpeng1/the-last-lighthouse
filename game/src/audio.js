// The Last Lighthouse — synthesized sound. Every effect is a few
// oscillators through WebAudio: no audio files, nothing to download.
// A headless browser may refuse an AudioContext; everything is guarded.

export function createAudio() {
  const audio = { ctx: null, muted: false };
  // Browsers only let sound start after a user gesture: warm the context
  // up on the first pointer press so the first effect is not swallowed.
  const warm = () => {
    const ctx = ensure(audio);
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  };
  window.addEventListener('pointerdown', warm, { once: true });
  return audio;
}

function ensure(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio.ctx = new AC();
    return audio.ctx;
  } catch {
    return null;
  }
}

function tone(audio, freq, startAt, dur, type = 'sine', vol = 0.12) {
  const ctx = ensure(audio);
  if (!ctx || audio.muted) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, ctx.currentTime + startAt);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + startAt + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startAt + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + startAt);
    osc.stop(ctx.currentTime + startAt + dur + 0.05);
  } catch {
    // Sound is garnish; a failure never breaks the game.
  }
}

export function playSound(audio, name) {
  if (!audio || audio.muted) return;
  switch (name) {
    case 'click':
      tone(audio, 660, 0, 0.07, 'triangle', 0.08);
      break;
    case 'pickup':
      tone(audio, 523, 0, 0.09, 'sine', 0.12);
      tone(audio, 784, 0.08, 0.12, 'sine', 0.12);
      break;
    case 'unlock':
      tone(audio, 392, 0, 0.08, 'square', 0.06);
      tone(audio, 523, 0.09, 0.14, 'square', 0.06);
      break;
    case 'success':
      tone(audio, 523, 0, 0.1, 'sine', 0.12);
      tone(audio, 659, 0.09, 0.1, 'sine', 0.12);
      tone(audio, 784, 0.18, 0.18, 'sine', 0.12);
      break;
    case 'refuse':
      tone(audio, 196, 0, 0.16, 'sawtooth', 0.05);
      break;
    case 'start':
      tone(audio, 330, 0, 0.12, 'sine', 0.1);
      tone(audio, 440, 0.1, 0.16, 'sine', 0.1);
      break;
    case 'win':
      [523, 659, 784, 1047].forEach((f, i) => tone(audio, f, i * 0.12, 0.3, 'sine', 0.13));
      tone(audio, 1319, 0.5, 0.5, 'sine', 0.1);
      break;
    default:
      break;
  }
}
