import { clamp } from '../math.ts';
import type { EngineSound } from '../project/sounds.ts';
import { railTop, type Frame } from '../railway/line.ts';

// The natural pace of each recording, in km/h. Only steam beats follow the wheels
// closely. Changing the pitch of a diesel by the same amount makes it sound tiny.
const cruising: Record<EngineSound, number> = {
  steam: 20,
  freight: 32,
  diesel: 25,
  electric: 49,
  express: 110,
};
export const signalFor = (engine: EngineSound) =>
  engine === 'steam' ? 'whistle' : engine === 'freight' ? 'western' : 'horn';

export function pace(engine: EngineSound, kmh: number) {
  const ratio = Math.abs(kmh) / cruising[engine];
  const steam = engine === 'steam' || engine === 'freight';
  return {
    motor: clamp(ratio ** (steam ? 0.75 : 0.32), 0.48, 1.65),
    wheels: clamp((Math.abs(kmh) / 35) ** 0.55, 0.48, 1.85),
    effort: Math.sqrt(clamp(ratio, 0, 1.25)),
  };
}

interface Listener {
  position: { x: number; y: number; z: number };
  matrix: { elements: readonly number[] };
}

// Keep a distant train audible in Layout view. The camera's first column points to the
// viewer's right, including when they turn to follow a train going the other way.
export function position(camera: Listener, frame: Frame) {
  const x = frame.x - camera.position.x,
    y = (frame.y ?? railTop) + 1.6 - camera.position.y,
    z = frame.z - camera.position.z;
  const right = camera.matrix.elements;
  const distance = Math.hypot(x, y, z);
  return {
    pan: clamp((0.88 * (x * right[0] + y * right[1] + z * right[2])) / (distance + 6), -1, 1),
    level: 0.12 + 0.88 / (1 + (distance / 35) ** 1.7),
  };
}

// A single rolling sound moves along the train as each coach passes the listener.
export function rolling(camera: Listener, cars: Frame[]) {
  let level = 0,
    sum = 0,
    pan = 0;
  for (const car of cars) {
    const wheel = position(camera, car);
    const weight = wheel.level ** 4;
    level = Math.max(level, wheel.level);
    pan += weight * wheel.pan;
    sum += weight;
  }
  return { level, pan: sum ? pan / sum : 0 };
}

// Generated clips can differ by over 40 dB. Match their average power to the library
// (about -23 dBFS), leaving room for transients and for the other trains. Only change
// the decoded copy. The layout file keeps the original bytes.
export function matchLevel(buffer: AudioBuffer) {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
  let squares = 0,
    peak = 0;
  for (const data of channels) {
    for (let i = 0; i < data.length; i++) {
      squares += data[i] * data[i];
      peak = Math.max(peak, Math.abs(data[i]));
    }
  }
  const rms = Math.sqrt(squares / (buffer.length * channels.length));
  if (!Number.isFinite(rms) || rms < 0.00005) throw Error('Empty sound effect.');
  const gain = Math.min(0.07 / rms, 0.55 / peak, 160);
  for (const data of channels) for (let i = 0; i < data.length; i++) data[i] *= gain;
}

// Crossfade the end of a loop into its beginning, then wrap to the first unmixed frame.
// This also softens seams on recordings brought in with a layout file.
export function joinLoop(buffer: AudioBuffer, seconds: number) {
  const n = Math.min(Math.floor(buffer.length / 4), Math.floor(buffer.sampleRate * seconds));
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const a = buffer.getChannelData(channel);
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 0.5;
      const end = a.length - n + i;
      a[end] = a[end] * Math.cos(t) + a[i] * Math.sin(t);
    }
  }
  return n / buffer.sampleRate;
}
