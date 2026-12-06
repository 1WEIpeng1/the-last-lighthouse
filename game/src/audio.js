// The Last Lighthouse — sound. Everything is synthesized with WebAudio:
// no audio files, no network. AudioContext is only created after a user
// gesture (browser policy); headless runs simply stay silent.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let windNodes = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      /* silent */
    }
  }

  function noise(dur, freq = 800, gain = 0.08, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      const t0 = ac.currentTime + when;
      const len = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = freq;
      const g = ac.createGain();
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(ac.destination);
      src.start(t0);
    } catch {
      /* silent */
    }
  }

  function startWind() {
    const ac = ensure();
    if (!ac || muted || windNodes) return;
    try {
      const len = ac.sampleRate * 2;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      const g = ac.createGain();
      g.gain.value = 0.025;
      const lfo = ac.createOscillator();
      lfo.frequency.value = 0.09;
      const lfoGain = ac.createGain();
      lfoGain.gain.value = 0.014;
      lfo.connect(lfoGain);
      lfoGain.connect(g.gain);
      src.connect(filter);
      filter.connect(g);
      g.connect(ac.destination);
      src.start();
      lfo.start();
      windNodes = { src, lfo, g };
    } catch {
      /* silent */
    }
  }

  function stopWind() {
    if (!windNodes) return;
    try {
      windNodes.src.stop();
      windNodes.lfo.stop();
    } catch {
      /* silent */
    }
    windNodes = null;
  }

  return {
    get muted() {
      return muted;
    },
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
      startWind();
    },
    toggleMute() {
      muted = !muted;
      if (muted) stopWind();
      else startWind();
      return muted;
    },
    click() {
      tone(660, 0.07, 'triangle', 0.06);
    },
    talk() {
      tone(520 + Math.random() * 120, 0.05, 'square', 0.03);
    },
    step() {
      noise(0.06, 500, 0.05);
    },
    pickup() {
      tone(660, 0.12, 'sine', 0.1);
      tone(990, 0.18, 'sine', 0.1, 0.09);
    },
    unlock() {
      tone(392, 0.12, 'triangle', 0.1);
      tone(523, 0.12, 'triangle', 0.1, 0.1);
      tone(659, 0.2, 'triangle', 0.1, 0.2);
      noise(0.15, 2400, 0.05, 0.05);
    },
    use() {
      tone(440, 0.1, 'sine', 0.08);
      tone(554, 0.14, 'sine', 0.08, 0.08);
    },
    wrong() {
      tone(180, 0.16, 'sawtooth', 0.05, 0, 140);
    },
    ignite() {
      noise(0.5, 1200, 0.12);
      tone(220, 0.5, 'sine', 0.08, 0.05, 440);
    },
    fanfare() {
      const seq = [523, 659, 784, 1047];
      seq.forEach((f, i) => tone(f, 0.35, 'triangle', 0.11, i * 0.14));
      tone(1319, 0.6, 'sine', 0.1, 0.6);
    },
  };
}
