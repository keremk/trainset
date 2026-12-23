import * as T from 'three';
import { random, smooth, texture } from '../render/kit.ts';

// One tile for grass fibres, stone relief and mineral/moss patches. Make
// its expensive noise once, then let texture filtering handle distance.
export function groundTile() {
  const n = 384;
  const rn = random(83971);
  const relief = new Float32Array(n * n);
  const field = new Float32Array(n * n);
  const tex = texture(n, n, (c) => {
    const d = c.createImageData(n, n);
    // Periodic value noise. Each band is shared by the rock and soil.
    // Each axis visits the same lattice. Compute the sample pair and
    // interpolation weight once per coordinate instead of once per texel.
    const from = new Uint16Array(n),
      to = new Uint16Array(n),
      blend = new Float64Array(n);
    for (let s = 4; s <= 256; s *= 2) {
      const samples = new Float32Array(s * s);
      for (let i = 0; i < samples.length; i++) samples[i] = rn() - 0.5;
      const weight = (4 / s) ** 0.58;
      for (let i = 0; i < n; i++) {
        const u = (i * s) / n;
        from[i] = Math.floor(u);
        to[i] = (from[i] + 1) % s;
        blend[i] = smooth(0, 1, u - from[i]);
      }
      for (let j = 0; j < n; j++) {
        const row = from[j] * s,
          next = to[j] * s,
          t = blend[j];
        for (let i = 0; i < n; i++) {
          const x = from[i],
            a = blend[i],
            b = to[i];
          const val =
            (samples[row + x] * (1 - a) + samples[row + b] * a) * (1 - t) +
            (samples[next + x] * (1 - a) + samples[next + b] * a) * t;
          field[j * n + i] += val * weight;
        }
      }
    }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = j * n + i;
        const f = field[k];
        const seam = Math.abs(Math.sin(((j * 6 + i) * Math.PI) / n + f * 1.72));
        const crack = Math.abs(Math.sin(((i * 7 - j * 2) * Math.PI) / n + f * 2.01));
        relief[k] = f * 0.81 - 0.183 * smooth(0.33, 0.041, seam) - 0.14 * smooth(0.23, 0.031, crack);
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = j * n + i,
          t = 4 * k;
        const dx = relief[j * n + ((i + 1) % n)] - relief[j * n + ((i + n - 1) % n)];
        const dy = relief[((j + 1) % n) * n + i] - relief[((j + n - 1) % n) * n + i];
        const grit = rn() - 0.5;
        d.data[t] = 128 + field[k] * 138;
        d.data[t + 1] = 142 + relief[k] * 104 - 476 * (dy + 0.75 * dx) + grit * 58;
        d.data[t + 2] = 122 + field[k] * 69 + grit * 125;
        d.data[t + 3] = 255;
      }
    // A bed of short static fibres remains visible between taller blades.
    for (let i = 0; i < 23000; i++) {
      const x = rn() * n,
        y = rn() * n;
      const a = rn() * 6.28,
        dx = Math.sin(a) * 5,
        dy = Math.cos(a) * 4;
      for (let j = 0; j < 6; j++) {
        const k =
          ((Math.floor(y + n + (dy * j) / 6) % n) * n + (Math.floor(x + n + (dx * j) / 6) % n)) * 4;
        d.data[k + 2] = d.data[k + 2] * 0.49 + 18 + j * 22;
      }
    }
    c.putImageData(d, 0, 0);
  });
  tex.colorSpace = T.NoColorSpace;
  tex.anisotropy = 2;
  return tex;
}
