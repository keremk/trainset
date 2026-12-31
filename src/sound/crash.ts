// Bangs, clanks and clicks without recordings. Model trains are light, so nothing booms for long.
export type CrashSound = 'crash' | 'clank' | 'thud' | 'points' | 'signal' | 'plop' | 'lock';

export function crashSounds(context: AudioContext, output: AudioNode) {
  const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate),
    data = noise.getChannelData(0);
  let seed = 9;
  for (let i = 0; i < data.length; i++) data[i] = ((seed = (seed * 48271) % 2147483647) / 2147483647) * 2 - 1;
  // Too many at once only make mud.
  let voices = 0;

  return (name: CrashSound, strength: number, level: number, side: number) => {
    if (voices > 14 && name !== 'crash') return;
    const now = context.currentTime,
      pan = context.createStereoPanner();
    pan.pan.value = side;
    pan.connect(output);
    let open = 0;
    const track = (node: AudioScheduledSourceNode, seconds: number, chain: AudioNode[]) => {
      open++;
      voices++;
      node.stop(now + seconds);
      node.onended = () => {
        voices--;
        for (const part of [node, ...chain]) part.disconnect();
        if (!--open) pan.disconnect();
      };
    };
    const envelope = (peak: number, seconds: number, wait = 0) => {
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.setValueAtTime(Math.max(1e-4, peak * level), now + wait + 0.002);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + wait + seconds);
      gain.connect(pan);
      return gain;
    };
    const hiss = (type: BiquadFilterType, from: number, to: number, peak: number, seconds: number, wait = 0) => {
      const source = context.createBufferSource(),
        filter = context.createBiquadFilter(),
        gain = envelope(peak, seconds, wait);
      source.buffer = noise;
      filter.type = type;
      filter.Q.value = type === 'bandpass' ? 1.4 : 0.7;
      filter.frequency.setValueAtTime(from, now + wait);
      filter.frequency.exponentialRampToValueAtTime(to, now + wait + seconds);
      source.connect(filter).connect(gain);
      source.start(now + wait, Math.random() * 0.8);
      track(source, wait + seconds + 0.02, [filter, gain]);
    };
    const tone = (type: OscillatorType, from: number, to: number, peak: number, seconds: number, wait = 0) => {
      const source = context.createOscillator(),
        gain = envelope(peak, seconds, wait);
      source.type = type;
      source.frequency.setValueAtTime(from, now + wait);
      source.frequency.exponentialRampToValueAtTime(to, now + wait + seconds);
      source.connect(gain);
      source.start(now + wait);
      track(source, wait + seconds + 0.02, [gain]);
    };
    // Sheet metal rings at frequencies that don't belong together.
    const metal = (base: number, peak: number, seconds: number, wait = 0) => {
      const off = 0.93 + Math.random() * 0.14;
      for (const [i, ratio] of [1, 1.51, 2.27, 3.42, 4.81].entries())
        tone('triangle', base * ratio * off, base * ratio * off * 0.97, peak / (1 + i * 0.8), seconds / (1 + i * 0.3), wait);
    };
    const s = Math.min(1, Math.max(0.05, strength));
    if (name === 'crash') {
      hiss('lowpass', 7000, 260, 0.75 * (0.5 + 0.5 * s), 0.7 + 0.8 * s);
      tone('sine', 120, 34, 0.9 * (0.4 + 0.6 * s), 0.35 + 0.25 * s);
      metal(210, 0.17, 0.7 + 0.5 * s);
      metal(340, 0.1, 0.5, 0.07);
      for (let i = 0; i < 3 + 4 * s; i++) metal(420 + Math.random() * 900, 0.045, 0.25, 0.12 + Math.random() * 0.6);
      hiss('highpass', 5200, 3400, 0.16 * s, 0.9, 0.05);
    } else if (name === 'clank') {
      metal(380 + 420 * Math.random(), 0.05 + 0.1 * s, 0.16 + 0.26 * s);
      hiss('bandpass', 2600, 900, 0.18 * s, 0.09);
    } else if (name === 'thud') {
      tone('sine', 130, 48, 0.2 + 0.45 * s, 0.17 + 0.1 * s);
      hiss('lowpass', 1500, 240, 0.12 + 0.28 * s, 0.16 + 0.12 * s);
      if (s > 0.35) metal(300 + 260 * Math.random(), 0.05 * s, 0.2, 0.01);
    } else if (name === 'points') {
      for (const wait of [0, 0.085]) {
        hiss('bandpass', 3200, 1700, 0.5 * s, 0.035, wait);
        metal(900, 0.05 * s, 0.07, wait);
      }
      tone('square', 96, 90, 0.035, 0.08);
    } else if (name === 'lock') {
      // The bolt that holds the bridge of a turntable in line with a track
      tone('sine', 105, 52, 0.4 * s, 0.16);
      metal(300, 0.09 * s, 0.3);
      hiss('bandpass', 1900, 800, 0.4 * s, 0.05, 0.07);
    } else if (name === 'signal') {
      hiss('bandpass', 4200, 2600, 0.42 * s, 0.025);
      tone('sine', 1250, 1180, 0.06, 0.07);
    } else tone('sine', 250 + 170 * s, 500 + 300 * s, 0.16, 0.09);
  };
}
