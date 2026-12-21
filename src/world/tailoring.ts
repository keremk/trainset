import type { Surface, V } from '../render/kit.ts';

type Cloth = Pick<Surface, 'points' | 'indexes'>;

// In the jacket's local frame +Z points forward. For each visible triangle
// keep two edges so we can interpolate the depth anywhere on the cloth.
function triangles({ points: p, indexes }: Cloth) {
  const faces = [];
  for (let i = 0; i < indexes.length; i += 3) {
    const a = 3 * indexes[i],
      b = 3 * indexes[i + 1],
      c = 3 * indexes[i + 2];
    const x = p[a],
      y = p[a + 1],
      z = p[a + 2];
    const bx = p[b] - x,
      by = p[b + 1] - y,
      cx = p[c] - x,
      cy = p[c + 1] - y;
    const det = bx * cy - by * cx;
    if (det <= 1e-10) continue;
    faces.push({
      x,
      y,
      z,
      bx,
      by,
      cx,
      cy,
      det,
      bz: p[b + 2] - z,
      cz: p[c + 2] - z,
      minY: Math.min(y, p[b + 1], p[c + 1]),
      maxY: Math.max(y, p[b + 1], p[c + 1]),
    });
  }
  return faces;
}

// Sample the finished coat and neckband once while building the model.
// At the neckline use whichever garment is nearer the front.
export function frontOf(...layers: Cloth[]) {
  const faces = layers.flatMap(triangles);
  return (x: number, y: number) => {
    let depth = -Infinity;
    for (const f of faces) {
      if (y < f.minY || y > f.maxY) continue;
      const dx = x - f.x,
        dy = y - f.y;
      const u = dx * f.cy - dy * f.cx,
        v = dy * f.bx - dx * f.by;
      if (u < -1e-10 || v < -1e-10 || u + v > f.det + 1e-10) continue;
      depth = Math.max(depth, f.z + (u * f.bz + v * f.cz) / f.det);
    }
    if (!Number.isFinite(depth)) throw Error('A garment extends beyond its supporting surface');
    return depth;
  };
}

type Row = [y: number, from: number, to: number, lift: number];
type Depth = ReturnType<typeof frontOf>;

// Cut a pattern in horizontal rows (metres). Curve each row over the
// underlying cloth. A little extra fullness in the middle makes a soft fold.
function panel(depth: Depth, rows: Row[], cols: number, side = 1, roll = 0) {
  const points: number[] = [],
    indexes: number[] = [],
    backing: number[] = [];
  const grid = rows.map(([y, from, to, lift]) =>
    Array.from({ length: cols + 1 }, (_, j) => {
      // At a pointed end, the entire row reduces to a single vertex.
      if (from === to && j > 0) return backing.length - 1;
      const t = side > 0 ? j / cols : 1 - j / cols;
      const x = side * (from + (to - from) * t);
      const base = depth(x, y);
      points.push(x, y, base + lift + roll * 4 * t * (1 - t));
      backing.push(base);
      return backing.length - 1;
    }),
  );

  // Fold each cut edge into its backing. Split normals at the crease so
  // even a thin layer has a distinct edge in profile.
  function hem(a: number, b: number) {
    if (a === b) return;
    const start = points.length / 3;
    for (const i of [a, b]) {
      const k = i * 3;
      points.push(points[k], points[k + 1], points[k + 2], points[k], points[k + 1], backing[i] - 0.002);
    }
    indexes.push(start, start + 1, start + 2, start + 2, start + 1, start + 3);
  }
  for (let i = 1; i < grid.length; i++) {
    const low = grid[i - 1],
      high = grid[i];
    for (let j = 0; j < cols; j++) {
      if (low[j] !== low[j + 1]) indexes.push(low[j], low[j + 1], high[j]);
      if (high[j] !== high[j + 1]) indexes.push(high[j], low[j + 1], high[j + 1]);
      if (i === 1) hem(low[j], low[j + 1]);
      if (i === grid.length - 1) hem(high[j + 1], high[j]);
    }
    hem(high[0], low[0]);
    hem(low[cols], high[cols]);
  }
  const edge = grid.map((row): V => {
    const i = 3 * row[side > 0 ? cols : 0];
    return [points[i], points[i + 1], points[i + 2]];
  });
  return { points, indexes, edge };
}

export function shirtFront(depth: Depth, shortJacket = false) {
  // Leave the shirt edge just under the lapel, including on the shorter
  // jacket. The blade narrows to disappear into the same V.
  const opening = shortJacket ? 1.273 : 1.209;
  const notch = 1.42;
  const inside = (y: number) => (0.058 * (y - opening)) / (notch - opening);
  const outside = (y: number) => (0.118 * (y - opening)) / (1.345 - opening);
  const shirt = panel(
    depth,
    [
      [opening, 0, 0, 0.002],
      [1.291, -inside(1.291) * 1.5, inside(1.291) * 1.5, 0.004],
      [1.322, -0.068, 0.068, 0.004],
      [1.36, -0.068, 0.068, 0.004],
      [1.398, -0.068, 0.068, 0.004],
      [1.424, -0.067, 0.067, 0.004],
      [1.439, -0.067, 0.067, 0.004],
      [1.458, -0.067, 0.067, 0.004],
      [1.471, -0.067, 0.067, 0.004],
      [1.479, -0.062, 0.062, 0.004],
      [1.485, -0.053, 0.053, 0.001],
    ],
    4,
  );

  const mid = (opening + 1.291) / 2;
  const lapels = [-1, 1].map((s) =>
    panel(
      depth,
      [
        [opening, 0, 0, 0.005],
        [mid, inside(mid), outside(mid), 0.008],
        [1.291, inside(1.291), outside(1.291), 0.008],
        [1.322, inside(1.322), outside(1.322), 0.008],
        [1.345, inside(1.345), 0.118, 0.009],
        [1.389, inside(1.389), 0.083, 0.009],
        [notch, 0.058, 0.141, 0.009],
        [1.44, 0.062, 0.117, 0.008],
        [1.462, 0.063, 0.085, 0.006],
        [1.479, 0.06, 0.06, 0.004],
      ],
      4,
      s,
      0.002,
    ),
  );
  for (const lapel of lapels) lapel.edge = lapel.edge.filter(([, y]) => y <= notch);

  // The collar folds down from the band either side of the knot.
  const collars = [-1, 1].map((s) =>
    panel(
      depth,
      [
        [1.404, 0.042, 0.042, 0.008],
        [1.439, 0.029, 0.054, 0.009],
        [1.458, 0.023, 0.06, 0.01],
        [1.471, 0.018, 0.062, 0.01],
        [1.481, 0.014, 0.061, 0.009],
        [1.489, 0.01, 0.059, 0.007],
        [1.499, 0.014, 0.055, 0.005],
        [1.508, 0.046, 0.046, 0.001],
      ],
      3,
      s,
      0.0025,
    ),
  );

  const blade = panel(
    depth,
    [
      [opening, 0, 0, 0.005],
      [1.291, -0.025, 0.025, 0.0055],
      [1.322, -0.021, 0.021, 0.007],
      [1.366, -0.017, 0.017, 0.007],
      [1.398, -0.014, 0.014, 0.007],
      [1.439, -0.011, 0.011, 0.007],
      [1.465, -0.01, 0.01, 0.007],
    ],
    2,
    1,
    0.002,
  );
  const knot = panel(
    depth,
    [
      [1.458, -0.009, 0.009, 0.01],
      [1.462, -0.012, 0.012, 0.012],
      [1.48, -0.021, 0.021, 0.013],
      [1.486, -0.021, 0.021, 0.013],
      [1.492, -0.017, 0.017, 0.012],
      [1.496, -0.011, 0.011, 0.01],
    ],
    4,
    1,
    0.005,
  );
  return { opening, shirt, lapels, collars, blade, knot };
}
