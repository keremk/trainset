import { board, distanceToTrack, siding } from '../railway/line.ts';
import { clamp, random, smooth, TAU } from '../math.ts';
import { bank, height, cottages, flatSite, noise, path, riverY } from './fields.ts';

// A half-metre lattice shared by the terrain, roots and surface colours.
// Plants sit on the same triangles that we draw, including on the steep banks.
export const nx = board.x * 4,
  nz = board.z * 4,
  stride = nx + 1;
const count = stride * (nz + 1);
const houses = cottages.map(({ x, z, w, d, yaw }) => ({
  x,
  z,
  w: w * 0.5,
  d: d * 0.5,
  s: Math.sin(yaw),
  c: Math.cos(yaw),
}));

// Include the last, sometimes partial row of the board.
export function cell(x: number, z: number, width: number) {
  const rows = Math.floor((2 * board.z) / width) + 1;
  return Math.floor((x + board.x) / width) * rows + Math.floor((z + board.z) / width);
}

export function railwayDistance(x: number, z: number) {
  let d = distanceToTrack(x, z);
  if (x > -17 && x < 36 && z < -23) {
    const line = siding(x + 14);
    d = Math.min(d, Math.hypot(Math.max(0, -14 - x, x - 32), (line.z - z) * line.dx));
  }
  return d;
}

export function builtUp(x: number, z: number, buffer = 0) {
  if (flatSite(x, z)) return true;
  return houses.some((h) => {
    const u = x - h.x,
      v = z - h.z;
    return Math.abs(u * h.c - v * h.s) < h.w + buffer && Math.abs(u * h.s + v * h.c) < h.d + buffer;
  });
}

export class Ground {
  readonly roots: { x: number; z: number }[] = [];
  readonly levels = new Float32Array(count);
  readonly moisture = new Float32Array(count);
  readonly crags = new Float32Array(count);
  readonly cover = new Float32Array(count);
  readonly contact = new Float32Array(count);

  constructor() {
    const { levels, moisture, crags } = this;
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        levels[j * stride + i] = height(i * 0.5 - board.x, j * 0.5 - board.z);
      }
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const k = j * stride + i,
          x = i * 0.5 - board.x,
          z = j * 0.5 - board.z;
        const slope = Math.hypot(
          levels[k + (i < nx ? 1 : 0)] - levels[k - (i ? 1 : 0)],
          levels[k + (j < nz ? stride : 0)] - levels[k - (j ? stride : 0)],
        );
        const lump = noise(0.38 * x, 0.38 * z);
        const wet = smooth(7, 1, bank(x, z));
        moisture[k] = clamp(
          0.05 +
            0.56 * noise(0.103 * x, 0.111 * z) +
            0.46 * lump +
            0.29 * noise(x * 1.1, z * 1.1) +
            0.26 * wet -
            0.19 -
            0.11 * slope,
        );
        crags[k] = smooth(0.62, 1.56, slope + (lump - 0.5) * 0.81 + 0.26 * noise(1.19 * z, 1.19 * x));
      }
  }

  at(x: number, z: number) {
    const u = clamp((x + board.x) * 2, 0, nx),
      v = clamp((z + board.z) * 2, 0, nz);
    const i = Math.min(Math.floor(u), nx - 1),
      j = Math.min(Math.floor(v), nz - 1);
    // Both triangles share the (0,0) to (1,1) diagonal.
    const a = j * stride + i,
      b = a + stride + 1,
      tx = u - i,
      tz = v - j;
    const c = a + (tx > tz ? 1 : stride);
    const wa = 1 - Math.max(tx, tz),
      wb = Math.min(tx, tz),
      wc = 1 - wa - wb;
    const sample = (f: Float32Array) => wa * f[a] + wb * f[b] + wc * f[c];
    const y = this.levels;
    return {
      y: sample(y),
      dx: 2 * (tx > tz ? y[c] - y[a] : y[b] - y[c]),
      dz: 2 * (tx > tz ? y[b] - y[c] : y[c] - y[a]),
      moisture: sample(this.moisture),
      rock: sample(this.crags),
      cover: sample(this.cover),
      contact: sample(this.contact),
    };
  }

  // Bake crown shelter and diffuse contact into the slope itself. Flat
  // shadow discs float on the downhill side of trees and shrubs.
  stamp(x: number, z: number, radius: number, amount: number, layer = this.contact) {
    const u = (x + board.x) * 2,
      v = (z + board.z) * 2,
      r = 2 * radius;
    for (let j = Math.max(0, Math.ceil(v - r)); j <= Math.min(nz, v + r); j++)
      for (let i = Math.max(0, Math.ceil(u - r)); i <= Math.min(nx, u + r); i++) {
        const q = ((i - u) ** 2 + (j - v) ** 2) / (r * r),
          k = j * stride + i;
        if (q < 1) layer[k] = Math.max(layer[k], amount * (1 - q) ** 2);
      }
  }
}

export type Plant = {
  x: number;
  y: number;
  z: number;
  h: number;
  w: number;
  angle: number;
  kind: number;
  tint: number;
  light: number;
};
const firTones = [0x697b36, 0x537439, 0x4c662e, 0x617837, 0x516739, 0x486434];
const deciduous = [0x829534, 0x819039, 0x788b37, 0x748e36, 0x99a03e, 0xaf8b35, 0xb07732];
const shrubs = [0x6a752d, 0x596324, 0x697f30, 0x808631, 0x576728, 0x758739];

export function plantWoodland(ground: Ground) {
  const rn = random(36979);
  const trees: Plant[] = [],
    bushes: Plant[] = [];
  function place(x: number, z: number, h: number, kind: number) {
    const fir = kind < 3,
      palette = fir ? firTones : deciduous;
    const w = h * ((fir ? 0.99 : 0.91) + rn() * 0.36);
    const radius = w * (fir ? 0.24 : 0.325);
    ground.roots.push({ x, z });
    trees.push({
      x,
      y: ground.at(x, z).y,
      z,
      h,
      w,
      kind,
      angle: rn() * TAU,
      tint: palette[Math.floor(rn() * palette.length)],
      light: 0.78 + rn() * 0.47,
    });
    ground.stamp(x, z, radius * 1.56, 1, ground.cover);
    ground.stamp(x, z, radius * 0.92, 0.66);
  }
  // Frame the platform and the river without blocking the tracking cameras.
  for (const [x, z, h, k] of [
    [-5, 15, 12.7, 1],
    [-9, 15.2, 9.3, 0],
    [-13, 14.8, 10.2, 4],
    [15, 14.7, 11.3, 1],
    [19.1, 14.6, 8.7, 0],
    [24.8, 19.5, 8.35, 2],
    [28.2, 21.6, 4.2, 0],
    [-20.3, 22, 10.6, 1],
    [-22.1, 25, 7.7, 3],
    [-40.5, 26, 11, 1],
    [-43.9, 22.3, 12.7, 2],
    [33.2, 23, 5.6, 0],
    [36.2, 21, 7.1, 0],
  ])
    place(x, z, h, k);
  for (let i = 0; i < 1950; i++) {
    const x = (rn() - 0.5) * 140,
      z = rn() * 56 - 28;
    if (
      Math.hypot(Math.max(0, Math.abs(x) - 39), z) > 28.15 ||
      railwayDistance(x, z) < 4.88 ||
      builtUp(x, z, 2.4) ||
      path(x, z) < 2.78 ||
      bank(x, z) < 1.86 ||
      (z < -19 && x > -18 && x < 38)
    )
      continue;
    const site = ground.at(x, z);
    if (site.rock > 0.78 || (site.y < 1.38 && noise(x * 0.12, z * 0.12) < 0.69)) continue;
    if (trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < Math.min(4.5, t.h * 0.265 + 1.3) ** 2))
      continue;
    const h = 4.7 + rn() ** 0.88 * 8.46;
    const kind = rn() < (site.y > 3 ? 0.12 : 0.36) ? 3 + Math.floor(rn() * 2) : Math.floor(3 * rn());
    const stationBank = x > 22 && x < 43 && z > 19;
    place(x, z, stationBank ? h * 0.61 : h, stationBank ? kind % 3 : kind);
  }
  function bush(x: number, z: number, size: number) {
    const d = railwayDistance(x, z);
    if (Math.abs(x) > 79.4 || Math.abs(z) > 45.4 || d < 2.64 || builtUp(x, z, 0.4) || path(x, z) < 1.82)
      return;
    const site = ground.at(x, z);
    if (site.y < riverY + 0.09 || site.rock > 0.91 || site.contact > 0.61) return;
    const h = Math.min(size, d < 4.2 ? 0.74 : 1.75);
    const w = h * (1.16 + rn() * 0.68);
    const tint = shrubs[Math.floor(rn() * shrubs.length)];
    bushes.push({
      x,
      y: site.y,
      z,
      w,
      h,
      angle: rn() * TAU,
      kind: 5,
      tint,
      light: 0.73 + 0.35 * rn() - 0.21 * site.cover,
    });
    ground.stamp(x, z, Math.max(0.66, w * 0.67), 0.65);
  }
  for (let i = 0; i < 2000; i++) {
    const x = rn() * 157 - 78.5,
      z = rn() * 90 - 45;
    const s = ground.at(x, z);
    const margin = 4 * s.cover * (1 - s.cover);
    const thicket =
      noise(x * 0.21 + 19, z * 0.21) +
      0.16 * s.moisture +
      0.34 * margin +
      0.16 * smooth(4, 1, bank(x, z));
    if (thicket < 0.61 + rn() * 0.28) continue;
    const size = 0.47 + rn() ** 1.41 * (0.92 + margin * 0.73);
    bush(x, z, size);
    const angle = TAU * rn();
    // One neighbour is certain. The next two have decreasing chances.
    for (let j = 0; j <= 3 * rn(); j++) {
      const a = angle + j * 2.35;
      bush(x + size * Math.cos(a) * 1.03, z + size * Math.sin(a) * 0.94, size * (0.37 + rn() * 0.48));
    }
  }
  // Low thickets on the stone ledges and around the platform approaches.
  for (let i = 0; i < 3600; i++) {
    const x = rn() * 145 - 72.5,
      z = rn() * 64 - 32;
    const site = ground.at(x, z);
    if (site.rock < 0.16 || site.rock > 0.78 || site.cover > 0.6 || noise(x * 0.42, z * 0.42) < 0.53)
      continue;
    const s = 0.33 + rn() * 0.65;
    bush(x, z, s);
    bush(x + s * 0.4, z - s * 0.44, s * 0.68);
  }
  for (const [x, z, r] of [
    [8.3, 37.8, 1.05],
    [14.5, 36.57, 0.79],
    [4.4, 38.04, 0.61],
    [24.8, 36, 1.06],
    [-8.37, 36.52, 0.95],
  ]) {
    bush(x, z, r);
    for (let i = 0; i < 6; i++)
      bush(x + (rn() - 0.5) * 1.9, z + (rn() - 0.5) * 1.23, r * (0.31 + 0.46 * rn()));
  }
  // A broken skirt of creeping plants at the foot of the cuttings.
  for (let i = 0; i < 4700; i++) {
    const x = rn() * 145 - 72.5,
      z = rn() * 61 - 30.5;
    const site = ground.at(x, z),
      d = railwayDistance(x, z);
    if (
      site.y < riverY + 0.15 ||
      d < 2.56 ||
      site.contact > 0.56 ||
      builtUp(x, z, 0.14) ||
      path(x, z) < 1.26
    )
      continue;
    if (Math.hypot(site.dx, site.dz) < 0.33 && site.cover < 0.36 && site.y > -0.6) continue;
    const group = noise(0.62 * x, 0.62 * z);
    if (group < 0.431 || (site.rock > 0.88 && group < 0.73)) continue;
    for (let j = 0; j < 4; j++) {
      const u = x + 1.27 * rn() - 0.635,
        v = z + 1.27 * rn() - 0.635;
      const root = ground.at(u, v);
      if (
        root.y < riverY + 0.03 ||
        railwayDistance(u, v) < 2.21 ||
        builtUp(u, v, 0.1) ||
        path(u, v) < 1.22
      )
        continue;
      const h = (0.23 + 0.56 * rn() ** 1.42) * (0.62 + 0.62 * group);
      const tint = shrubs[Math.floor(rn() * shrubs.length)];
      bushes.push({
        x: u,
        y: root.y,
        z: v,
        h,
        w: h * 1.51,
        angle: rn() * TAU,
        kind: 6,
        tint,
        light: 0.66 + 0.52 * rn() - 0.27 * site.cover,
      });
      ground.stamp(u, v, h, 0.5);
    }
  }
  // A low skirt of wood sorrel and bracken. Grow in loose clumps on
  // one side of the trunk, leaving part of the flared base exposed.
  for (const tree of trees) {
    const base = TAU * rn();
    for (let i = 0; i < 5; i++) {
      const a = base + (rn() - 0.5) * 2.46;
      const r = tree.w * (0.023 + rn() * 0.093);
      const x = tree.x + r * Math.cos(a),
        z = tree.z + r * Math.sin(a);
      const site = ground.at(x, z);
      if (
        site.y < riverY + 0.03 ||
        builtUp(x, z, 0.1) ||
        path(x, z) < 1.22 ||
        railwayDistance(x, z) < 2.21
      )
        continue;
      const h = 0.14 + rn() ** 1.4 * 0.38;
      const tint = rn() > 0.76 ? 0x9a6f2e : 0x849038;
      bushes.push({
        x,
        y: site.y,
        z,
        h,
        w: h * 1.78,
        angle: rn() * TAU,
        kind: 6,
        tint,
        light: 0.48 + 0.38 * rn(),
      });
      ground.stamp(x, z, h * 0.78, 0.62);
    }
  }
  return { trees, bushes };
}
