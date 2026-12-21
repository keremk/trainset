import * as T from 'three';
import { clamp, random } from '../math.ts';

// A single repeatable atlas for broad stains, granular pigment, downward
// streaks and chipped paint. Bake it on first use and filter its mip chain.
let atlas: T.DataTexture | undefined;
export function patinaMap() {
  if (atlas) return atlas;
  const n = 256,
    seed = random(4017);
  const bytes = new Uint8Array(n * n * 4);
  const layer = (w: number, h = w) => {
    const grid = Float32Array.from({ length: w * h }, () => seed() - 0.5);
    return (u: number, v: number) => {
      const fx = w * u,
        fy = h * v,
        x = fx | 0,
        y = fy | 0;
      const a = fx - x,
        b = fy - y,
        s = a * a * (3 - 2 * a),
        t = b * b * (3 - 2 * b);
      const nextX = (x + 1) % w,
        nextY = ((y + 1) % h) * w,
        row = y * w;
      return (
        (grid[row + x] * (1 - s) + grid[row + nextX] * s) * (1 - t) +
        (grid[nextY + x] * (1 - s) + grid[nextY + nextX] * s) * t
      );
    };
  };
  const broad = layer(5),
    spots = layer(14),
    grain = layer(38),
    fine = layer(113);
  const rain = layer(68, 4),
    drip = layer(151, 6);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = x / n,
        v = y / n,
        i = (y * n + x) * 4;
      const a = spots(u, v),
        b = grain(u, v),
        c = fine(u, v),
        grit = seed() - 0.5;
      const stain = broad(u, v) * 0.62 + a * 0.48 + b * 0.31 + c * 0.18 + grit * 0.08;
      bytes[i] = 255 * clamp(0.5 + stain);
      bytes[i + 1] = 255 * clamp(0.5 + c * 0.65 + b * 0.52 + grit * 0.44);
      bytes[i + 2] = 255 * clamp(0.41 + rain(u, v) * 0.82 + drip(u, v) * 0.71 + grit * 0.08);
      bytes[i + 3] = 255 * clamp(0.45 + stain * 0.37 + a * 0.17 + b * 0.47 + c * 0.31 + grit * 0.24);
    }
  atlas = new T.DataTexture(bytes, n, n);
  atlas.wrapS = atlas.wrapT = T.RepeatWrapping;
  atlas.generateMipmaps = true;
  atlas.minFilter = T.LinearMipmapLinearFilter;
  atlas.magFilter = T.LinearFilter;
  atlas.needsUpdate = true;
  return atlas;
}
