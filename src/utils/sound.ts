let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.05);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function vibrate(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore unsupported haptic errors
    }
  }
}

/**
 * Crisp, modern Web Audio API synthesized UI feedback (zero external files).
 * Respects the top-bar sound/haptics toggle via the `enabled` parameter.
 */
export function playFeedbackSound(
  type: 'click' | 'ack' | 'nak' | 'hint' | 'levelup',
  enabled: boolean
): void {
  if (!enabled) return;

  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playTone = (
    freq: number,
    startOffset: number,
    duration: number,
    volume: number,
    wave: OscillatorType = 'sine',
    endFreq?: number,
    filterCutoff?: number
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        now + startOffset + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.linearRampToValueAtTime(volume, now + startOffset + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

    if (filterCutoff) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterCutoff, now + startOffset);
      filter.Q.setValueAtTime(0.9, now + startOffset);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.03);
  };

  // Subtle soft mechanical tick (filtered micro-transient + delicate muted tap)
  if (type === 'click') {
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(2800, now);
    bandpass.Q.setValueAtTime(2.2, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.022, now + 0.002);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);
    noise.connect(bandpass);
    bandpass.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.018);

    playTone(1420, 0, 0.028, 0.022, 'sine', 780);
    return;
  }

  // Gentle soft hint chime (warm open fifth)
  if (type === 'hint') {
    playTone(587.33, 0, 0.14, 0.035, 'sine', undefined, 2200);
    playTone(880.0, 0.065, 0.2, 0.03, 'sine', undefined, 2400);
    return;
  }

  // Gentle low muted double-thud bass tone (calm, tactile reject knock)
  if (type === 'nak') {
    vibrate([28, 35, 28]);
    playTone(156, 0, 0.13, 0.065, 'triangle', 108, 380);
    playTone(132, 0.125, 0.18, 0.055, 'triangle', 86, 340);
    return;
  }

  // Bright rising major-9th harmonic chime arpeggio synced with the green pipeline pulse
  if (type === 'ack') {
    vibrate(22);
    // Cmaj9: C5, E5, G5, B5, D6
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((freq, i) => {
      const start = i * 0.075;
      const dur = i === notes.length - 1 ? 0.58 : 0.34;
      playTone(freq, start, dur, 0.048, 'sine');
      // Subtle airy octave chime partial for crystalline shimmer
      playTone(freq * 2, start, dur * 0.65, 0.012, 'sine');
    });
    return;
  }

  // Brief shimmering synth swell for Rank Up / Streak Milestone
  if (type === 'levelup') {
    vibrate([22, 28, 42]);
    // Warm filtered Cmaj9 synth pad swell
    const chord = [261.63, 392.0, 493.88, 587.33, 659.25];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + 0.42);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 1.05);
    filter.Q.setValueAtTime(1.1, now);

    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, now);
    padGain.gain.linearRampToValueAtTime(0.036, now + 0.24);
    padGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

    filter.connect(padGain);
    padGain.connect(ctx.destination);

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((idx - 2) * 5, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + 1.2);
    });

    // Shimmering high sparkle cascade (E6 → G6 → B6 → D7)
    [1318.51, 1567.98, 1975.53, 2349.32].forEach((freq, i) => {
      playTone(freq, 0.14 + i * 0.085, 0.48, 0.022, 'sine');
    });
  }
}
