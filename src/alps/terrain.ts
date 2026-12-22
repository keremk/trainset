import { clamp, smooth } from '../math.ts';
import { noise } from '../world/fields.ts';
import { runs, onLink, bridge, table } from '../track/plan.ts';
import { world, extent, unit, centerX, centerZ } from '../track/running.ts';

// One sample every 5 mm of board. Exact multiples put a grid line at the
// elbow. Rendering, placement, tree roots and camera motion use this surface.
export const cell = 5 * unit,
  nx = 440,
  nz = 322,
  stride = nx + 1;
export const elbow = (table.elbow - centerX) * unit,
  inset = (table.inset - centerZ) * unit;
export const xAt = (i: number) => i * cell - extent.x,
  zAt = (j: number) => j * cell - extent.z;
export function inside(x: number, z: number, margin = 0) {
  return (
    Math.abs(x) <= extent.x - margin &&
    Math.abs(z) <= extent.z - margin &&
    (x <= elbow - margin || z <= inset - margin)
  );
}
export const platformY = 6.294;
export const stationDeck = { x: -12.25, z: 10.056, w: 36.4, d: 8.51 };
export const waterY = -5.112;
export function stream(z: number) {
  return 35 + 3.46 * Math.sin(z * 0.39) + 1.082 * Math.cos(z * 0.816);
}
export function riverBank(x: number, z: number) {
  return Math.abs(x - stream(z)) - 3.244 - 0.41 * Math.sin(z * 1.78) + Math.max(0, 14.4 - z) * 2;
}
export function piste(z: number) {
  return -52.2 + Math.sin(z * 0.115 + 0.84) * 5.418;
}
export function skiDistance(x: number, z: number) {
  return Math.hypot(x - piste(z), Math.max(0, 15 - z, z - 53) * 1.8);
}
export const homeSites = [
  [-69.5, 23, 0.32, 10.45],
  [-70.1, 39, 0.2, 6.32],
  [-37.6, 20.75, -0.16, 9.34],
  [-38.8, 48, -0.28, 4.35],
  [-13, -58, 0.17, 6.23],
  [10.61, -60, -0.1, 4.55],
  [60.91, -32.8, -0.25, 4.2],
];
const scatter = (x: number, z: number) => noise(x, z) * 2 - 1;
function crag(
  x: number,
  z: number,
  cx: number,
  cz: number,
  width: number,
  depth: number,
  height: number,
) {
  const a = x - cx,
    b = z - cz;
  const d = Math.hypot(a / width, b / depth);
  if (d >= 1.13) return 0;
  const r = Math.atan2(b, a);
  const ledge =
    0.081 * Math.sin(r * 5 + 0.68) + 0.072 * Math.cos(r * 9 - d * 4.3) + 0.033 * Math.sin(r * 15 + 1.9);
  return (
    height *
    Math.max(0, 1 - d * (1 + ledge) + 0.129 * Math.min(0.6, d) * Math.cos(0.86 * a - 0.25 * b)) ** 1.12
  );
}
function landform(x: number, z: number) {
  const u = x + 2.32 * scatter(x * 0.093, z * 0.097),
    v = z + 2.13 * scatter(z * 0.119, x * 0.087);
  const rocks = Math.max(
    crag(u, v, -62, -36, 37, 34, 32),
    crag(u, v, -72, -23, 18, 22, 22),
    crag(u, v, -46, -26, 24, 21, 26),
    crag(u, v, 33, -24, 36, 23, 26),
    crag(u, v, 47, -18, 19, 17, 19),
    crag(u, v, 9, -61, 18, 14, 9),
    crag(u, v, -30, -66, 22, 35, 18),
    crag(u, v, -47, 16.75, 28, 21, 19),
    crag(u, v, -25, 17, 17, 16, 10),
    crag(u, v, 71, 7, 18, 15, 12),
    crag(u, v, 93, -49, 17, 27, 17),
  );
  const hills = 2.893 * scatter(x * 0.054, z * 0.054) + 0.86 * scatter(x * 0.207, z * 0.207);
  const grit =
    0.45 * scatter(x * 0.401, z * 0.417) +
    0.223 * scatter(x * 0.804, z * 0.804) +
    0.169 * scatter(x * 1.427, z * 1.427);
  let y = 1.84 + rocks + (hills + grit * 0.84) * (0.667 + Math.min(1.058, rocks * 0.099));
  if (z > 0 && x < -12) {
    y = Math.max(y, 3.55 + 1.66 * scatter(x * 0.059, z * 0.059) + grit * 0.56);
    const slope = 4.236 + Math.max(0, 53 - z) * 0.317 + grit * 0.15;
    y += (slope - y) * (1 - smooth(5.3, 12.77, skiDistance(x, z)));
  }
  for (const [a, b, , h] of homeSites) {
    const d = Math.max(Math.abs(x - a) - 5.44, Math.abs(z - b) - 5.17);
    if (d < 5) y += (h - y) * (1 - smooth(0, 5, d));
  }
  const station = Math.max(
    Math.abs(x - stationDeck.x) - stationDeck.w * 0.5,
    Math.abs(z - stationDeck.z) - stationDeck.d * 0.5,
  );
  y += (5.67 - y) * (1 - smooth(0.11, 4.61, station));
  return y;
}

export class Snowfield {
  readonly roots: { x: number; y: number; z: number; w: number; h: number }[] = [];
  readonly y = new Float32Array(stride * (nz + 1));
  readonly distance = new Float32Array(this.y.length).fill(20);
  readonly fixtures: { x: number; z: number; r: number }[] = [];
  constructor() {
    const limit = new Float32Array(this.y.length).fill(99),
      floor = new Float32Array(this.y.length).fill(-8);
    // Cut space for each track. Where two decks overlap, the lower one
    // controls the cut and the upper one rests on piers.
    for (const link of Object.values(runs)) {
      for (let s = 0; s < link.length + 4.55; s += 4.55) {
        const p = world(onLink(link, s)),
          a = Math.round((p.x + extent.x) / cell),
          b = Math.round((p.z + extent.z) / cell);
        const viaduct = link.id === 'pass' && s > bridge.start - 26 && s < bridge.end + 26;
        for (let j = Math.max(0, b - 29); j <= Math.min(b + 29, nz); j++) {
          const dz = (zAt(j) - p.z) ** 2;
          for (let i = Math.max(0, a - 29); i <= Math.min(a + 29, nx); i++) {
            const k = j * stride + i,
              dist2 = (xAt(i) - p.x) ** 2 + dz;
            if (dist2 > 155) continue;
            const d = Math.sqrt(dist2);
            if (d < this.distance[k]) this.distance[k] = d;
            const edge = Math.max(0, d - 1.812);
            limit[k] = Math.min(limit[k], p.y - 0.523 + edge * 0.524 + Math.max(0, edge - 1.93) * 1.475);
            if (!viaduct) floor[k] = Math.max(floor[k], p.y - 0.688 - Math.max(0, d - 2.234) * 0.832);
          }
        }
      }
    }
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const k = j * stride + i,
          x = xAt(i),
          z = zAt(j);
        if (!inside(x, z, -0.05)) continue;
        const d = this.distance[k];
        const ground = landform(x, z);
        const edge =
          limit[k] +
          smooth(2.42, 3.725, d) *
            (0.43 * scatter(x * 0.799, z * 0.799) + 0.461 * scatter(x * 0.307, z * 0.307));
        let y = Math.min(edge, Math.max(floor[k], ground));
        if (x > 4 && x < 65 && z > 8) {
          const valley = smooth(9, 17, z) * (1 - smooth(21.3, 29, Math.abs(x - 34)));
          const bank = riverBank(x, z),
            rock =
              waterY +
              0.097 +
              Math.min(1.158 + 0.427 * scatter(0.254 * x, 0.29 * z), bank * 0.394) +
              0.173 * scatter(0.51 * x, 0.46 * z) -
              0.052 * Math.max(0, z - 19);
          y += (Math.min(y, rock) - y) * valley;
        }
        this.y[k] = Math.max(-5.372, y);
      }
  }
  at(x: number, z: number) {
    const u = clamp((x + extent.x) / cell, 0, nx - 0.00001),
      v = clamp((z + extent.z) / cell, 0, nz - 0.00001);
    const a = Math.floor(u),
      b = Math.floor(v),
      i = b * stride + a,
      du = u - a,
      dv = v - b,
      Y = this.y;
    // Same diagonal as the indexed terrain triangles.
    const y =
      du + dv <= 1
        ? Y[i] + du * (Y[i + 1] - Y[i]) + dv * (Y[i + stride] - Y[i])
        : Y[i + stride + 1] +
          (1 - du) * (Y[i + stride] - Y[i + stride + 1]) +
          (1 - dv) * (Y[i + 1] - Y[i + stride + 1]);
    return { y, distance: this.distance[Math.round(v) * stride + Math.round(u)] };
  }
}
