import * as T from 'three';
import { swiss, type SwissId } from '../railway/catalog.ts';
import { Batch, Surface, PI, lettering, numberPlate, warm, type V } from '../render/kit.ts';
import { black, blued, bright, iron, nickel, steel, sides, casting, paint } from './finishes.ts';
import { saloon } from './panorama.ts';
import { collector, runningBoard, trucks } from './swiss-gear.ts';

const stripe = 0xe8e5db,
  roof = 0x69717a,
  blackBand = 0x17212a,
  red = 0xcf1426;
const pane = new T.MeshStandardMaterial({
  roughness: 0.115,
  metalness: 0.27,
  vertexColors: true,
  envMapIntensity: 1.55,
});
const glass = new T.MeshStandardMaterial({
  color: 0x688998,
  roughness: 0.12,
  metalness: 0.43,
  transparent: true,
  opacity: 0.43,
  side: T.DoubleSide,
  depthWrite: false,
  envMapIntensity: 1.85,
});
const tailLamp = new T.MeshStandardMaterial({
  color: 0xfeba90,
  emissive: 0xec2208,
  emissiveIntensity: 2,
});
const destination = new T.MeshStandardMaterial({ color: 0x101715, emissive: 0x131914 });

// Loft rounded horizontal profiles. Endpoints vary with height for the
// reclining windscreen, projecting buffer skirt and narrower roof.
export type Slice = [y: number, back: number, front: number, w: number, r: number];
export function hull(b: Batch, c: number, rows: Slice[], skin: T.Material = paint) {
  const g = new Surface();
  const steps = 5,
    n = 4 * (steps + 1);
  rows.forEach(([y, left, right, w, r], i) => {
    for (let q = 0; q < 4; q++)
      for (let j = 0; j <= steps; j++) {
        const a = ((q + j / steps) * PI) / 2;
        const x = (q === 0 || q === 3 ? right - r : left + r) + r * Math.cos(a);
        const z = (q < 2 ? w - r : -w + r) + r * Math.sin(a);
        g.points.push(x, y, z);
      }
    for (let j = 0; j < n; j++) {
      const k = n * i + j,
        t = n * i + ((j + 1) % n);
      if (i) g.indexes.push(k - n, k, t, t, t - n, k - n);
      if (!i || i === rows.length - 1) {
        const mid = n * rows.length + (i ? 1 : 0);
        if (i) g.indexes.push(mid, t, k);
        else g.indexes.push(mid, k, t);
      }
    }
  });
  for (const row of [rows[0], rows.at(-1)!]) g.points.push((row[1] + row[2]) / 2, row[0], 0);
  b.add(g.data(), c, [0, 0, 0], [1, 1, 1], skin);
}
function label(
  b: Batch,
  at: V,
  w: number,
  h: number,
  text: string,
  angle: number,
  ink = '#fff',
  variable = false,
) {
  b.plane(0xffffff, at, w, h, variable ? numberPlate(text, ink) : lettering(text, ink), [0, angle, 0]);
}
function logo(b: Batch, x: number, y: number, z: number, scale: number, sbb = false) {
  b.box(0xf02229, [x, y, z], [scale * (sbb ? 2.36 : 1), scale, 0.018], paint);
  b.box(0xfefdfa, [x, y, z + 0.016], [scale * (sbb ? 1.88 : 0.77), scale * 0.166, 0.024], paint);
  b.box(0xfefdfa, [x, y, z + 0.016], [scale * 0.166, scale * 0.77, 0.024], paint);
  if (sbb)
    for (const d of sides)
      for (const e of sides)
        b.box(
          0xfefdfa,
          [x + d * 0.815 * scale, y + e * 0.174 * scale, z + 0.017],
          [scale * 0.58, scale * 0.15, 0.023],
          paint,
          [0, 0, -d * e * 0.77],
        );
}
function door(b: Batch, x: number, z: number, wide: boolean, c: number, base = 1.16, top = 3.54) {
  const w = wide ? 1.49 : 0.89,
    mid = (base + top) / 2;
  b.round(0x1b262f, [x, mid, z], [w + 0.08, top - base + 0.035, 0.064], 0.031, casting);
  b.round(c, [x, mid, z + 0.027], [w, top - base, 0.052], 0.026, paint);
  for (const d of wide ? sides : [0]) {
    const u = x + d * 0.362;
    b.round(black, [u, top - 0.696, z + 0.056], [wide ? 0.535 : 0.602, 1.108, 0.049], 0.024, casting);
    b.round(0x18323f, [u, top - 0.691, z + 0.08], [wide ? 0.45 : 0.524, 1.013, 0.026], 0.012, pane);
  }
  if (wide) b.box(black, [x, mid, z + 0.055], [0.026, top - base, 0.025], casting);
  for (const f of sides) {
    b.box(0x8e989e, [x, base - 0.077 + (f - 1) * 0.134, z + 0.015], [w + 0.146, 0.06, 0.265], bright);
    b.rod(
      steel,
      [x + f * (w / 2 + 0.102), base + 0.182, z + 0.061],
      [x + f * (w / 2 + 0.102), base + 1.068, z + 0.061],
      0.017,
      bright,
    );
  }
  b.cyl(0x6bb464, [x + w * 0.37, base + 0.706, z + 0.067], 0.067, 0.032, 'z', paint);
  b.cyl(0xddd4c3, [x + w * 0.37, base + 0.706, z + 0.085], 0.041, 0.014, 'z', casting);
}
function gangway(b: Batch, x: number) {
  b.box(iron, [x - 0.19, 2.38, 0], [0.462, 2.58, 1.386], casting);
  for (let i = 0; i < 5; i++)
    b.box(i % 2 ? 0x353639 : 0x111314, [x - 0.055 - i * 0.071, 2.415, 0], [0.04, 2.572, 1.495], casting);
  b.box(0x43484d, [x, 2.409, 0], [0.035, 2.432, 1.227], casting);
  b.box(0x222931, [x + 0.02, 2.809, 0], [0.032, 0.862, 0.772], pane);
}
function rooftop(b: Batch, x: number, y: number, w: number, ac = true) {
  b.round(0x545e68, [x, y + 0.12, 0], [w, 0.235, 1.992], 0.071, casting);
  b.box(0x8a9499, [x, y + 0.244, 0], [w - 0.113, 0.048, 1.866], casting);
  if (ac)
    for (const k of sides) {
      const u = x + k * w * 0.23;
      b.cyl(iron, [u, y + 0.275, 0], 0.462, 0.045, 'y', blued, 22);
      for (let i = -4; i <= 4; i++)
        b.box(
          0x7d8388,
          [u, y + 0.304, i * 0.084],
          [Math.sqrt(0.214 - i * i * 0.007) * 2, 0.024, 0.024],
          casting,
        );
      b.cyl(0x7b7771, [u, y + 0.321, 0], 0.125, 0.032, 'y', casting);
    }
  for (const s of sides)
    for (let j = 0; j < 3; j++)
      b.box(0x242a2c, [x, y + 0.079 + j * 0.048, s * 1.003], [w - 0.176, 0.023, 0.023], blued);
}

function panorama(b: Batch, id: 'berninaFirst' | 'berninaSecond') {
  const spec = swiss[id],
    first = id === 'berninaFirst',
    end = spec.length / 2 - 0.391;
  const color = spec.color;
  const bottom = 2.026,
    windowEnd = end - 1.42;
  hull(b, color, [
    [1.012, -end + 0.092, end - 0.092, 1.152, 0.184],
    [1.3, -end, end, 1.328, 0.157],
    [bottom, -end, end, 1.328, 0.157],
  ]);
  b.box(0x302a2b, [0, 1.996, 0], [windowEnd * 2, 0.085, 2.55], casting);
  b.box(0x827b76, [0, 3.737, 0], [end * 2, 0.133, 1.16], casting);
  b.round(roof, [0, 3.814, 0], [end * 2 + 0.035, 0.124, 1.384], 0.055, casting);
  // First class has a single seat by one window and a pair across the aisle.
  const bays = first ? 6 : 7,
    pitch = (windowEnd * 2) / bays,
    seat = saloon(first);
  for (const s of sides) {
    const dir = s > 0 ? 0 : PI;
    b.stamp([0, 0, 0], dir, [1, 1, 1], () => {
      for (const f of sides) {
        const x = f * (end - 0.694);
        if (s === 1) b.round(color, [x, 2.871, 0], [1.421, 1.795, 2.57], 0.117, paint);
        door(b, x, 1.32, false, color, 1.235, 3.551);
      }
      b.box(blackBand, [0, 2.052, 1.31], [windowEnd * 2, 0.16, 0.056], casting);
      b.box(stripe, [0, 1.92, 1.331], [end * 2 - 0.25, 0.054, 0.03], paint);
      b.box(0x873141, [0, 1.239, 1.318], [end * 2 - 0.13, 0.128, 0.045], casting);
      if (first) b.box(0xfeca38, [0, 3.633, 0.983], [windowEnd * 2, 0.052, 0.086], paint);
      label(b, [0, 1.624, 1.34], 4.22, 0.328, 'BERNINA EXPRESS', 0);
      label(b, [-4.7, 1.573, 1.339], 2.42, 0.144, 'Rhätische Bahn', 0);
      label(b, [4.394, 1.482, 1.34], 1.466, 0.133, spec.number, 0, '#ffefe8', true);
      label(b, [-windowEnd + 0.227, 1.673, 1.349], 1.29, 0.388, first ? '1' : '2', 0);
      for (let i = 0; i <= bays; i++) {
        const left = -windowEnd + i * pitch;
        const frame: V[] = [
          [left, 2.065, 1.312],
          [left, 3.076, 1.312],
          [left, 3.31, 1.285],
          [left, 3.523, 1.186],
          [left, 3.684, 0.963],
          [left, 3.742, 0.621],
        ];
        b.pipe(0x212933, frame, 0.062, casting);
        if (i === bays) break;
        const center = left + pitch * 0.5;
        for (let j = 1; j < frame.length; j++) {
          const a = frame[j - 1],
            d = frame[j],
            dist = Math.hypot(d[1] - a[1], d[2] - a[2]);
          b.plane(0xffffff, [center, (d[1] + a[1]) / 2, (d[2] + a[2]) / 2], pitch, dist + 0.001, glass, [
            Math.atan2(d[2] - a[2], d[1] - a[1]),
            0,
            0,
          ]);
        }
        for (const f of sides) {
          const x = center + pitch * f * 0.355;
          for (const z of first && s === 1 ? [0.84] : [0.535, 1.021]) seat(b, x, z, f);
        }
        b.round(0xbca385, [center, 2.211, 0.824], [0.451, 0.048, 0.901], 0.023, casting);
        b.box(0x332e2b, [left + 0.063, 2.548, 1.249], [0.083, 0.98, 0.054], casting);
      }
      gangway(b, end + 0.306);
    });
  }
}

function passenger(b: Batch, id: 'regio' | 'intercity' | 'allegraCentre') {
  const spec = swiss[id],
    end = spec.length / 2 - 0.367,
    c = spec.color;
  const ic = id === 'intercity',
    local = id === 'regio',
    high = ic ? 4.439 : 3.708;
  hull(b, c, [
    [1.02, -end + 0.052, end - 0.052, 1.177, 0.135],
    [1.334, -end, end, 1.343, 0.12],
    [high - 0.248, -end, end, 1.343, 0.12],
    [high, -end, end, 1.241, 0.21],
  ]);
  hull(b, roof, [
    [high - 0.042, -end - 0.012, end + 0.012, 1.274, 0.18],
    [high + 0.124, -end, end, 1.17, 0.16],
    [high + 0.271, -end + 0.038, end - 0.038, 0.817, 0.139],
  ]);
  if (ic) b.round(c, [0, 0.86, 0], [10.78, 0.892, 2.71], 0.112, paint);
  for (const s of sides)
    b.stamp([0, 0, 0], s < 0 ? PI : 0, [1, 1, 1], () => {
      const rows = ic ? [1.336, 3.521] : [2.795];
      for (const y of rows) {
        const lower = y < 2,
          n = lower ? 6 : ic ? 10 : 7,
          span = lower ? 10.236 : (end - 1.89) * 2;
        if (!local) b.box(blackBand, [0, y, 1.362], [span + 0.27, ic ? 1.176 : 1.372, 0.064], paint);
        for (let i = 0; i < n; i++) {
          const x = ((i - (n - 1) / 2) * span) / n,
            w = span / n - 0.126;
          b.round(local ? 0xa9aea9 : black, [x, y, 1.387], [w, ic ? 1 : 1.109, 0.061], 0.03, casting);
          b.round(
            i % 3 === 0 ? 0x1c3441 : 0x1a303d,
            [x, y, 1.422],
            [w - 0.074, ic ? 0.936 : 1.033, 0.024],
            0.012,
            pane,
          );
          if (local || i % 3 === 1)
            b.box(local ? nickel : blackBand, [x, y + 0.2, 1.442], [w - 0.074, 0.032, 0.019], casting);
        }
      }
      for (const f of sides)
        door(
          b,
          (end - 1.074) * f,
          1.371,
          !local,
          ic ? red : local ? c : 0xe9ece8,
          ic ? 0.928 : 1.088,
          3.56,
        );
      b.box(stripe, [0, ic ? 2.158 : 1.89, 1.352], [(end - 1.745) * 2, 0.053, 0.024], paint);
      label(
        b,
        [0, ic ? 2.378 : 1.592, 1.361],
        3.066,
        0.257,
        ic ? 'SBB  CFF  FFS' : 'Rhätische Bahn',
        0,
        ic ? '#20242c' : '#ffffff',
      );
      if (ic) logo(b, -2.36, 2.39, 1.361, 0.304, true);
      label(
        b,
        [end - 3.355, ic ? 2.323 : 1.495, 1.359],
        1.3,
        0.145,
        spec.number,
        0,
        ic ? '#2a3035' : '#ffffff',
        true,
      );
      label(
        b,
        [-end + 2.146, ic ? 2.386 : 1.601, 1.371],
        1.296,
        0.334,
        '2',
        0,
        ic ? '#252d32' : '#ffffff',
      );
      gangway(b, end + 0.27);
      if (!local) rooftop(b, end * 0.62, high + 0.236, 2.783);
    });
  if (!local && !ic) collector(b, 0, high + 0.26, 1, false);
}

// The heavy locomotives have a full-width buffer beam and a driver at
// either end. Their cab profiles differ from the low-floor Allegra cars.
function locomotiveNose(b: Batch, id: 'albula' | 're460', end: number) {
  const spec = swiss[id],
    sbb = id === 're460',
    main = spec.color;
  const rear = end - 2.593,
    front = end - 0.281;
  const slope = sbb ? 0.715 : 0.251;
  const shape: Slice[] = sbb
    ? [
        [0.567, rear, front - 0.798, 1.128, 0.311],
        [0.972, rear, front - 0.347, 1.283, 0.426],
        [1.341, rear, front - 0.091, 1.338, 0.517],
        [1.726, rear, front, 1.371, 0.629],
        [2.019, rear, front - 0.047, 1.382, 0.712],
        [2.312, rear, front - 0.184, 1.36, 0.698],
        [3.49, rear, front - 0.913, 1.293, 0.564],
        [3.798, rear, front - 1.144, 1.206, 0.478],
        [3.913, rear, front - 1.28, 1.057, 0.394],
      ]
    : [
        [0.881, rear, front - 0.27, 1.229, 0.122],
        [1.174, rear, front - 0.054, 1.331, 0.154],
        [1.385, rear, front, 1.345, 0.153],
        [2.424, rear, front - 0.018, 1.35, 0.147],
        [3.557, rear, front - 0.278, 1.315, 0.166],
        [3.763, rear, front - 0.385, 1.174, 0.166],
        [3.811, rear, front - 0.429, 1.025, 0.163],
      ];
  hull(b, main, shape);
  const sill = front - (sbb ? 0.152 : 0),
    angle = Math.atan2(slope, 1.166);
  if (sbb) {
    hull(
      b,
      blackBand,
      [
        [2.209, rear + 0.071, sill + 0.049, 1.381, 0.659],
        [2.357, rear + 0.071, sill - 0.022, 1.383, 0.659],
        [3.517, rear + 0.071, sill - 0.724, 1.323, 0.501],
        [3.673, rear + 0.087, sill - 0.858, 1.282, 0.438],
      ],
      casting,
    );
    // Wrap the windscreen around the two outer corners in shallow facets.
    for (let j = 0; j < 12; j++) {
      const a = (j - 5.5) / 6,
        z = a * 1.129;
      const setback = 0.104 * a * a;
      b.stamp([sill - 0.293 - setback, 2.911, z], a * 0.173, [1, 1, 1], () => {
        b.box(0x243b4c, [0, 0, 0], [0.056, 1.247, 0.197], pane, [0, 0, angle]);
        b.box(black, [0.308, -0.525, 0], [0.067, 0.077, 0.202], blued, [0, 0, angle]);
      });
    }
    hull(
      b,
      0x353942,
      [
        [0.561, rear + 0.028, front - 0.568, 1.151, 0.229],
        [0.947, rear + 0.025, front - 0.208, 1.33, 0.327],
        [1.234, rear + 0.025, front - 0.057, 1.39, 0.423],
      ],
      casting,
    );
    b.stamp([front + 0.023, 1.861, 0], PI / 2, [1, 1, 1], () => logo(b, 0, 0, 0, 0.628));
    b.round(0x222126, [front - 0.974, 3.719, 0], [0.163, 0.223, 0.879], 0.073, blued, [0, 0, angle]);
    b.round(0xffefd9, [front - 0.892, 3.728, 0], [0.091, 0.122, 0.486], 0.044, warm, [0, 0, angle]);
    label(b, [front - 0.016, 1.372, 0], 1.263, 0.132, spec.number, PI / 2, '#ffffff', true);
  } else {
    hull(
      b,
      roof,
      [
        [3.642, rear, front - 0.254, 1.332, 0.138],
        [3.837, rear, front - 0.44, 1.218, 0.16],
        [3.959, rear, front - 0.617, 1.033, 0.209],
      ],
      casting,
    );
    hull(b, stripe, [
      [1.864, rear + 0.007, front + 0.011, 1.368, 0.158],
      [1.962, rear + 0.007, front + 0.008, 1.368, 0.158],
    ]);
    hull(
      b,
      0x3e4549,
      [
        [0.692, rear, front - 0.261, 1.272, 0.253],
        [1.223, rear, front - 0.028, 1.383, 0.136],
      ],
      casting,
    );
    for (const s of sides) {
      b.round(black, [sill - 0.102, 2.969, 0.559 * s], [0.111, 1.183, 1.046], 0.055, casting, [
        0,
        0,
        angle,
      ]);
      b.round(0x233d51, [sill - 0.051, 2.97, 0.559 * s], [0.072, 1.073, 0.966], 0.035, pane, [
        0,
        0,
        angle,
      ]);
      b.rod(steel, [front + 0.05, 2.169, s * 0.174], [front + 0.05, 2.169, s * 1.057], 0.025, bright);
      for (const z of [0.174, 0.736, 1.057])
        b.rod(steel, [front - 0.04, 2.169, s * z], [front + 0.058, 2.169, s * z], 0.019, bright);
    }
    b.round(iron, [front - 0.242, 3.737, 0], [0.229, 0.235, 0.465], 0.077, casting);
    b.cyl(0xffead1, [front - 0.103, 3.737, 0], 0.086, 0.096, 'x', warm);
    label(b, [front + 0.032, 1.716, 0], 1.48, 0.312, spec.number, PI / 2, '#fffada', true);
    label(b, [front + 0.032, 2.176, 0], 0.603, 0.203, 'RhB', PI / 2);
  }
  for (const s of sides) {
    const wx = front - (sbb ? 1.797 : 1.324);
    b.round(black, [wx, 2.968, s * 1.352], [sbb ? 0.963 : 1.448, 1.09, 0.068], 0.034, casting);
    b.round(0x294351, [wx, 2.968, s * 1.388], [sbb ? 0.866 : 1.359, 0.991, 0.031], 0.015, pane);
    b.box(black, [wx - 0.197, 2.969, s * 1.412], [0.051, 1.048, 0.029], casting);
    b.rod(black, [wx + 0.331, 3.448, s * 1.29], [wx + 0.248, 3.107, s * 1.489], 0.027, blued);
    b.round(black, [wx + 0.248, 2.98, s * 1.493], [0.212, 0.327, 0.122], 0.041, blued);
    const glassX = sill + 0.043;
    b.rod(0x13181c, [glassX, 2.391, s * 0.902], [glassX - slope * 0.469, 2.92, s * 0.482], 0.029, blued);
    b.rod(
      0x161b23,
      [glassX - slope * 0.259, 2.672, s * 0.559],
      [glassX - slope * 0.833, 3.342, s * 0.341],
      0.025,
      blued,
    );
    const a = sbb ? 0.359 : 0.077,
      px = front - (sbb ? 0.046 : 0),
      py = sbb ? 1.633 : 1.579;
    b.stamp([px, py, 0.914 * s], a * s, [1, 1, 1], () => {
      b.round(black, [0, 0, 0], [0.133, sbb ? 0.298 : 0.348, sbb ? 0.565 : 0.438], 0.064, blued);
      b.cyl(nickel, [0.066, 0, -0.076 * s], 0.128, 0.043, 'x', bright);
      b.cyl(0xfff9df, [0.099, 0, -0.076 * s], 0.102, 0.031, 'x', warm);
      b.cyl(0x9f151a, [0.081, -0.009, 0.143 * s], 0.06, 0.044, 'x', paint);
    });
    b.cyl(iron, [front - 0.025, 1.082, 0.901 * s], 0.117, 0.391, 'x', blued);
    b.round(iron, [front + 0.17, 1.082, 0.901 * s], [0.101, 0.317, 0.416], 0.049, blued);
    b.rod(steel, [front - 0.168, 0.936, 0.713 * s], [front - 0.238, 0.617, 0.986 * s], 0.039, bright);
    if (!sbb) {
      b.box(0x1f3146, [wx, 2.205, s * 1.359], [0.507, 0.164, 0.036], paint);
      label(b, [wx, 2.205, s * 1.386], 0.686, 0.105, spec.number, s > 0 ? 0 : PI, '#fffada', true);
    }
  }
  b.box(0x242830, [front - 0.057, 0.619, 0], [0.233, 0.316, 2.34], casting, [0, 0, -0.335]);
  b.round(iron, [front + 0.069, 1.056, 0], [0.222, 0.394, 0.516], 0.053, blued);
  b.box(0x9c9081, [front + 0.177, 1.034, 0], [0.097, 0.174, 0.278], casting);
}
function cab(b: Batch, id: 'allegra' | 'allegraTail' | 're460' | 'albula', end: number) {
  if (id === 're460' || id === 'albula') return locomotiveNose(b, id, end);
  const spec = swiss[id],
    main = spec.color;
  const taper = 0.617;
  const base = end - 2.682,
    nose = end - 0.249;
  const shell: Slice[] = [
    [0.671, base, nose - 0.358, 1.101, 0.14],
    [1.236, base, nose - 0.137, 1.304, 0.29],
    [1.745, base, nose, 1.372, 0.349],
    [2.338, base, nose - 0.055, 1.37, 0.378],
    [3.538, base, nose - taper, 1.269, 0.302],
    [3.86, base, nose - taper - 0.275, 1.109, 0.282],
  ];
  hull(b, main, shell);
  hull(
    b,
    blackBand,
    [
      [2.169, base + 0.013, nose - 0.026, 1.396, 0.38],
      [2.344, base + 0.013, nose - 0.023, 1.396, 0.38],
      [3.547, base + 0.013, nose - taper + 0.046, 1.319, 0.35],
      [3.74, base + 0.013, nose - taper - 0.117, 1.257, 0.32],
    ],
    pane,
  );
  const slope = Math.atan2(taper - 0.071, 1.2);
  b.round(
    0x233541,
    [nose - taper * 0.5, 2.936, 0],
    [0.101, 1.172 / Math.cos(slope), 2.235],
    0.05,
    pane,
    [0, 0, slope],
  );
  for (const s of sides) {
    b.box(
      0x121a1e,
      [nose - taper * 0.515, 2.92, s * 1.136],
      [0.085, 1.312 / Math.cos(slope), 0.09],
      paint,
      [0, 0, slope],
    );
    b.rod(
      black,
      [nose + 0.031, 2.322, s * 0.839],
      [nose - taper * 0.452 + 0.025, 2.885, s * 0.502],
      0.031,
      blued,
    );
    b.rod(
      0x36393d,
      [nose - taper * 0.264 + 0.054, 2.653, s * 0.686],
      [nose - taper * 0.839 + 0.139, 3.3, s * 0.298],
      0.022,
      blued,
    );
    b.cyl(nickel, [nose + 0.018, 2.311, s * 0.854], 0.046, 0.072, 'x', bright);
    const x = nose - 1.67;
    b.round(0x253947, [x, 2.94, 1.372 * s], [1.155, 0.923, 0.063], 0.03, pane, [s * -0.062, 0, 0]);
    b.box(steel, [x - 0.442, 2.927, 1.403 * s], [0.023, 0.94, 0.026], bright);
    b.box(0x181818, [x + 0.148, 2.79, 1.437 * s], [0.165, 0.269, 0.132], blued);
    b.rod(black, [x + 0.233, 3.15, 1.262 * s], [x + 0.148, 2.87, 1.493 * s], 0.025, blued);
    b.round(black, [nose - 0.013, 1.845, s * 0.837], [0.132, 0.296, 0.539], 0.064, blued);
    b.cyl(nickel, [nose + 0.061, 1.845, s * 0.914], 0.11, 0.066, 'x', bright);
    b.cyl(
      0xffffff,
      [nose + 0.103, 1.845, s * 0.914],
      0.081,
      0.04,
      'x',
      id === 'allegraTail' ? tailLamp : warm,
    );
    b.cyl(0xa61e19, [nose + 0.069, 1.845, s * 0.723], 0.062, 0.056, 'x', paint);
    b.cyl(iron, [nose - 0.096, 1.216, s * 0.82], 0.107, 0.285, 'x', blued);
    b.round(iron, [nose + 0.035, 1.212, s * 0.82], [0.096, 0.263, 0.408], 0.037, blued);
    b.rod(nickel, [nose - 0.151, 1.376, s * 0.987], [nose - 0.075, 1.589, s * 0.981], 0.025, bright);
  }
  b.round(0x3e474f, [nose - 0.231, 0.816, 0], [0.261, 0.628, 2.553], 0.061, casting, [0, 0, -0.211]);
  b.box(iron, [nose - 0.125, 0.576, 0], [0.127, 0.074, 2.595], blued);
  b.box(black, [nose - 0.044, 1.026, 0], [0.233, 0.372, 0.563], blued);
  b.box(0x777e84, [nose + 0.078, 1.038, 0], [0.119, 0.174, 0.273], casting);
  b.round(0x1f282b, [nose - taper + 0.04, 3.593, 0], [0.15, 0.203, 1.28], 0.059, destination, [
    0,
    0,
    slope,
  ]);
  label(b, [nose - taper + 0.142, 3.57, 0], 1.099, 0.137, 'Tirano', PI / 2, '#ffdd83');
  label(b, [nose + 0.055, 1.83, 0], 0.745, 0.214, 'RhB', PI / 2);
  label(b, [nose - 0.017, 1.494, 0], 0.704, 0.125, spec.number, PI / 2, '#ffffff', true);
  if (id !== 'allegraTail') b.cyl(0xffffd6, [nose - taper - 0.177, 3.785, 0], 0.078, 0.213, 'x', warm);
}

function powered(b: Batch, id: 'allegra' | 'allegraTail' | 're460' | 'albula') {
  const spec = swiss[id],
    end = spec.length / 2,
    c = spec.color;
  const double = id === 're460' || id === 'albula',
    sbb = id === 're460';
  const left = double ? -end + 2.318 : -end + 0.344,
    right = end - 2.318,
    mid = (left + right) * 0.5,
    w = right - left;
  b.round(c, [mid, 2.458, 0], [w, 2.728, 2.706], 0.154, paint);
  b.box(stripe, [mid, sbb ? 1.249 : 1.911, 0], [w, sbb ? 0.055 : 0.073, 2.739], paint);
  b.box(iron, [mid, 1.111, 0], [w, 0.255, 2.614], casting);
  b.round(roof, [mid, 3.807, 0], [w + 0.28, 0.305, 2.567], 0.127, casting);
  cab(b, id, end);
  if (double) b.stamp([0, 0, 0], PI, [1, 1, 1], () => cab(b, id, end));
  else b.stamp([0, 0, 0], PI, [1, 1, 1], () => gangway(b, end - 0.051));
  for (const side of sides) {
    b.stamp([0, 0, 0], side < 0 ? PI : 0, [1, 1, 1], () => {
      const m = mid * side;
      if (double) {
        for (const f of sides) door(b, f * (w / 2 - 0.634), 1.37, false, c, 1.234, 3.552);
        for (let i = 0; i < (sbb ? 17 : 12); i++) {
          const y = 1.393 + i * (sbb ? 0.126 : 0.166);
          if ((y > 1.91 && y < 2.86) || y > 3.517) continue;
          b.box(c, [m, y, 1.365], [w - 2.736, 0.047, 0.05], paint);
        }
        for (let j = 0; j < 6; j++)
          b.box(blackBand, [m, 3.564 + j * 0.047, 1.337], [w - 2.676, 0.029, 0.054], casting);
        if (sbb) {
          b.box(0x3c474d, [m, 1.127, 1.372], [w, 0.155, 0.029], casting);
          b.box(blackBand, [m, 3.492, 1.38], [w - 0.08, 0.108, 0.056], casting);
          logo(b, -2.711, 2.423, 1.368, 0.614, true);
          label(b, [0.553, 2.423, 1.366], 4.724, 0.559, 'SBB  CFF  FFS', 0);
        } else {
          label(b, [0, 2.559, 1.363], 4.924, 0.514, 'Rhätische Bahn', 0);
          label(b, [0, 2.162, 1.363], 2.785, 0.18, 'Viafier retica', 0);
          // Enamel crest and silver louvres below the roof eaves.
          b.round(0xf4dd9e, [-2.9, 2.491, 1.389], [0.425, 0.518, 0.062], 0.029, bright);
          logo(b, -2.9, 2.521, 1.423, 0.371);
          for (let i = 0; i < 6; i++)
            b.box(0x525a63, [-2.995 + i * 1.192, 3.656, 1.376], [1.159, 0.305, 0.039], casting);
          for (let j = 0; j < 5; j++)
            b.box(blackBand, [m, 3.531 + j * 0.061, 1.4], [7.121, 0.025, 0.026], blued);
        }
      } else {
        b.box(blackBand, [m, 2.866, 1.367], [w, 1.452, 0.062], paint);
        for (let i = 0; i < 5; i++) {
          const x = (-end + 1.287 + i * 1.732) * side;
          b.round(black, [x, 2.861, 1.401], [1.544, 1.163, 0.056], 0.027, casting);
          b.round(0x213748, [x, 2.874, 1.438], [1.434, 1.068, 0.023], 0.011, pane);
          b.box(0x161e23, [x, 3.162, 1.454], [1.437, 0.029, 0.022], paint);
        }
        door(b, (end - 5.984) * side, 1.408, true, 0xe9ece8, 1.047, 3.538);
        door(b, (end - 2.995) * side, 1.415, false, c, 1.214, 3.536);
        for (let j = 0; j < 8; j++)
          b.box(
            0x384044,
            [(end - 4.49) * side, 2.499 + j * 0.101, 1.416],
            [0.862, 0.045, 0.02],
            casting,
          );
        b.round(0x12151b, [(end - 4.49) * side, 3.378, 1.417], [0.906, 0.212, 0.049], 0.019, blued);
        label(b, [(end - 4.49) * side, 3.381, 1.451], 0.853, 0.159, 'Tirano', 0, '#ffd56d');
        label(b, [(-end + 1.231) * side, 1.641, 1.365], 1.433, 0.345, '2', 0);
        label(b, [-1.42 * side, 1.601, 1.368], 3.177, 0.275, 'Rhätische Bahn', 0);
      }
      label(b, [(right - 2.025) * side, 1.526, 1.382], 1.081, 0.147, spec.number, 0, '#f8f8ed', true);
    });
  }
  for (let i = 0; i < 4; i++)
    b.box(0x8f9493, [mid, 3.985, -0.52 + i * 0.348], [w - 0.51, 0.066, 0.059], casting);
  if (double) {
    for (const f of sides) collector(b, f * (w * 0.345), 3.955, f, f === -1);
    rooftop(b, 0, 3.965, 2.85);
  } else {
    rooftop(b, 1.06, 3.968, 3.526);
    rooftop(b, -6.11, 3.967, 2.144, false);
    collector(b, -3.404, 3.954, -1, id === 'allegra');
  }
  for (const s of sides) {
    b.cyl(0x8a522e, [mid, 4.163, 0.833 * s], 0.028, w - 0.913, 'x', bright, 10);
    for (const k of sides)
      for (let i = 0; i < 3; i++)
        b.cyl(
          0x724537,
          [mid + k * (w / 2 - 0.513), 4.003 + i * 0.072, s * 0.833],
          0.096,
          0.072,
          'y',
          casting,
          10,
        );
  }
}

export function swissVehicle(root: T.Group, id: SwissId) {
  const b = new Batch();
  runningBoard(b, id);
  switch (id) {
    case 'berninaFirst':
    case 'berninaSecond':
      panorama(b, id);
      break;
    case 'allegraCentre':
    case 'intercity':
    case 'regio':
      passenger(b, id);
      break;
    case 'allegraTail':
      b.stamp([0, 0, 0], PI, [1, 1, 1], () => powered(b, id));
      break;
    default:
      powered(b, id);
  }
  b.build(root, swiss[id].name);
  trucks(root, swiss[id]);
}
