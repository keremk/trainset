import * as T from 'three';
import { Batch, TAU, halo, warm, type V } from '../render/kit.ts';
import { turned, rivets } from './parts.ts';
import {
  iron,
  steel,
  soot,
  casting,
  blued,
  bright,
  paint,
  sides,
  black,
  brass,
  pine,
  copper,
} from './finishes.ts';

const axis = 2.589;
const steam = 0x20201f;

// Blackened steel, turned lip, domed centre and individual door dogs.
function smokebox(b: Batch) {
  const y = axis;
  b.cyl(0x1c1c1c, [3.119, y, 0], 0.923, 1.485, 'x', casting, 72);
  for (const x of [2.403, 3.763]) {
    b.cyl(iron, [x, y, 0], 0.945, 0.092, 'x', blued, 64);
    b.ring(0x847564, [x + 0.041, y, 0], 0.938, 0.014, 'x', bright, 56);
  }
  turned(
    b,
    0x292827,
    [3.877, y, 0],
    [
      [-0.09, 0.904],
      [-0.056, 0.942],
      [-0.028, 0.952],
      [0.036, 0.949],
      [0.068, 0.92],
      [0.081, 0.893],
      [0.083, 0.816],
      [0.056, 0.749],
    ],
    'x',
    blued,
    72,
  );
  b.ring(black, [3.965, y, 0], 0.787, 0.038, 'x', casting, 64);
  turned(
    b,
    0x262524,
    [3.968, y, 0],
    [
      [-0.031, 0.754],
      [0.014, 0.772],
      [0.039, 0.769],
      [0.07, 0.739],
      [0.104, 0.658],
      [0.135, 0.529],
      [0.159, 0.346],
      [0.168, 0.171],
      [0.171, 0],
    ],
    'x',
    casting,
    72,
  );
  b.ring(0x847667, [4.012, y, 0], 0.764, 0.009, 'x', bright, 64);
  for (let i = 0; i < 36; i++) {
    const a = (TAU * i) / 36,
      c = Math.cos(a),
      s = Math.sin(a);
    b.cyl(0x54504a, [3.959, y + 0.878 * s, 0.878 * c], 0.023, 0.035, 'x', blued, 7);
    if (i % 4 !== 0) continue;
    b.round(iron, [4.009, y + 0.752 * s, 0.752 * c], [0.081, 0.061, 0.215], 0.016, casting, [-a, 0, 0]);
    b.cyl(0x786952, [4.055, y + 0.812 * s, 0.812 * c], 0.04, 0.054, 'x', bright, 6);
    b.cyl(steel, [4.08, y + 0.812 * s, 0.812 * c], 0.021, 0.031, 'x', bright, 8);
  }
  for (const dy of [-0.279, 0.279]) {
    b.round(iron, [4.111, y + dy, -0.472], [0.061, 0.069, 0.572], 0.023, blued, [0, 0.111, 0]);
    b.cyl(iron, [4.064, y + dy, -0.714], 0.061, 0.191, 'y', blued);
    for (const f of [0.0, 0.194])
      b.cyl(0x847865, [4.142, y + dy, -0.337 - f], 0.021, 0.025, 'x', bright, 6);
  }
  b.cyl(0x594e41, [4.153, y, 0], 0.12, 0.059, 'x', blued, 24);
  b.cyl(iron, [4.201, y, 0], 0.081, 0.117, 'x', bright, 12);
  for (const a of [-0.486, 1.36]) {
    const c = Math.cos(a),
      s = Math.sin(a);
    b.rod(0x9b723d, [4.244, y, 0], [4.244, y + 0.371 * s, 0.371 * c], 0.023, bright);
    b.ball(brass, [4.244, y + 0.374 * s, 0.374 * c], [0.035, 0.035, 0.035], bright);
  }
  b.cyl(brass, [4.269, y, 0], 0.042, 0.052, 'x', bright, 6);
  b.cyl(black, [4.299, y, 0], 0.02, 0.022, 'x', blued, 8);
  // Saddle and sloped junction between the smokebox and the buffer deck.
  b.round(soot, [3.366, 1.836, 0], [1.592, 0.407, 1.465], 0.055, casting);
  b.box(iron, [4.071, 1.848, 0], [0.088, 0.456, 1.397], casting, [0, 0, 0.62]);
  for (const dz of [-0.61, -0.381, -0.154, 0.154, 0.381, 0.61])
    b.cyl(0x8c7c62, [4.204, 1.731, dz], 0.024, 0.033, 'x', bright, 6);
  for (const s of sides) {
    b.round(black, [3.707, 1.691, 0.754 * s], [0.887, 0.089, 0.129], 0.014, blued);
    rivets(b, [3.867, 1.723, s * 0.754], [0.115, 0, 0], 3, 'y', 1, steel, 0.025);
  }
}

function chimney(b: Batch) {
  const x = 3.23;
  turned(
    b,
    soot,
    [x, 3.404, 0],
    [
      [-0.052, 0.493],
      [0.045, 0.465],
      [0.096, 0.45],
      [0.131, 0.38],
      [0.166, 0.344],
      [0.228, 0.319],
      [0.286, 0.308],
      [0.337, 0.305],
      [0.817, 0.336],
      [0.86, 0.354],
      [0.878, 0.386],
      [0.955, 0.386],
      [0.976, 0.353],
      [0.976, 0.277],
      [0.931, 0.267],
    ],
    'y',
    blued,
    48,
  );
  for (const [h, r] of [
    [0.102, 0.448],
    [0.864, 0.361],
    [0.956, 0.386],
  ])
    b.ring(0x594f41, [x, 3.409 + h, 0], r, 0.012, 'y', bright, 40);
  b.cyl(0x030303, [x, 4.323, 0], 0.277, 0.026, 'y', casting, 40);
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10;
    b.cyl(steel, [x + 0.413 * Math.sin(a), 3.523, 0.413 * Math.cos(a)], 0.023, 0.044, 'y', bright, 6);
  }
}

function fittings(b: Batch) {
  for (const x of [-0.89, 0.7]) {
    const scale = x === 0.7 ? 1 : 0.86;
    turned(
      b,
      pine,
      [x, 3.423, 0],
      [
        [0, 0.446],
        [0.113, 0.444],
        [0.139, 0.421],
        [0.171, 0.402],
        [0.41, 0.4],
        [0.475, 0.387],
        [0.536, 0.351],
        [0.571, 0.316],
        [0.603, 0.253],
        [0.626, 0.182],
        [0.638, 0.097],
        [0.643, 0],
      ].map(([h, r]) => [h * scale, r * scale]),
      'y',
      paint,
      44,
    );
    b.ring(0x987246, [x, 3.423 + 0.129 * scale, 0], 0.437 * scale, 0.019, 'y', bright, 40);
    b.cyl(brass, [x, 3.438 + 0.642 * scale, 0], 0.076, 0.023, 'y', bright, 16);
    b.cyl(0x55452d, [x, 3.464 + 0.642 * scale, 0], 0.033, 0.026, 'y', bright, 6);
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10;
      b.cyl(
        iron,
        [x + 0.422 * scale * Math.sin(a), 3.424 + 0.131 * scale, 0.422 * scale * Math.cos(a)],
        0.021,
        0.042,
        'y',
        blued,
        6,
      );
    }
  }
  // Twin pop valves on a turned and fluted pedestal.
  const x = 1.763;
  turned(
    b,
    brass,
    [x, 3.459, 0],
    [
      [0, 0.261],
      [0.108, 0.264],
      [0.144, 0.216],
      [0.186, 0.21],
      [0.209, 0.233],
      [0.344, 0.233],
      [0.41, 0.163],
      [0.447, 0.101],
      [0.459, 0],
    ],
    'y',
    bright,
    40,
  );
  for (const h of [0.147, 0.238, 0.346])
    b.ring(brass, [x, 3.459 + h, 0], h === 0.147 ? 0.218 : 0.231, 0.018, 'y', bright, 32);
  for (const f of sides) {
    b.cyl(brass, [x, 3.962, f * 0.106], 0.058, 0.237, 'y', bright, 16);
    b.cyl(0xffcc74, [x, 4.042, f * 0.106], 0.077, 0.041, 'y', bright, 16);
    b.cyl(0x71391c, [x, 4.081, f * 0.106], 0.032, 0.02, 'y', bright, 12);
  }
  b.cyl(steel, [1.769, 4.102, 0], 0.03, 0.473, 'z', bright, 8);
  // Feed and injector lines, attached at stanchions with tiny nuts and unions.
  for (const s of sides) {
    for (const x of [-1.23, -0.324, 0.404, 1.34, 2.211, 3.134, 3.692]) {
      b.cyl(soot, [x, 2.981, 0.876 * s], 0.039, 0.201, 'z', blued, 10);
      b.cyl(brass, [x, 2.981, 0.964 * s], 0.041, 0.055, 'x', bright, 12);
      b.cyl(0x775939, [x, 2.981, 0.99 * s], 0.026, 0.041, 'z', bright, 6);
    }
    b.cyl(brass, [1.156, 2.981, 0.964 * s], 0.022, 5.396, 'x', bright, 10);
    b.cyl(0xab7844, [0.472, 2.728, 1.029 * s], 0.019, 3.859, 'x', bright, 10);
    b.cyl(0x765034, [-0.011, 3.31, 0.622 * s], 0.022, 3.042, 'x', bright, 10);
    for (const x of [-1.251, -0.357, 0.432, 1.357]) {
      b.cyl(iron, [x, 3.303, 0.591 * s], 0.022, 0.146, 'z', blued, 8);
      b.cyl(brass, [x, 3.31, 0.625 * s], 0.033, 0.041, 'x', bright, 10);
    }
    b.pipe(
      copper,
      [
        [0.549, 3.727, s * 0.341],
        [0.556, 3.563, s * 0.438],
        [0.591, 3.399, s * 0.655],
        [0.644, 3.225, s * 0.809],
        [0.676, 2.816, s * 0.971],
        [0.615, 2.439, s * 1.094],
      ],
      0.031,
      bright,
    );
    b.pipe(
      brass,
      [
        [1.54, 3.31, s * 0.627],
        [2.12, 3.31, s * 0.623],
        [2.243, 3.202, s * 0.752],
        [2.356, 2.96, s * 0.857],
        [2.356, 2.783, s * 1.047],
        [2.29, 1.852, s * 1.13],
      ],
      0.026,
      bright,
    );
    for (const x of [2.259, 2.741]) {
      const z = x < 2.3 ? 1.121 : 1.034;
      b.cyl(0x36332f, [x, 2.137, z * s], 0.086, 0.824, 'y', blued, 20);
      for (const h of [1.761, 2.052, 2.444]) b.cyl(brass, [x, h, z * s], 0.107, 0.046, 'y', bright, 12);
      b.cyl(brass, [x, 2.564, z * s], 0.072, 0.081, 'y', bright, 6);
      b.cyl(steel, [x, 2.616, z * s], 0.029, 0.064, 'y', bright, 8);
      b.pipe(
        x < 2.3 ? copper : soot,
        [
          [x, 2.534, z * s],
          [x, 2.718, z * s],
          [x, 2.782, (z - 0.123) * s],
          [x - 0.084, 2.799, 0.809 * s],
        ],
        0.04,
        bright,
      );
    }
    b.pipe(
      steam,
      [
        [3.189, 2.708, 0.84 * s],
        [3.197, 2.665, 1.025 * s],
        [3.18, 2.533, 1.145 * s],
        [3.168, 1.723, 1.145 * s],
      ],
      0.101,
      blued,
    );
    for (const h of [1.811, 2.487]) b.cyl(0x655a4e, [3.17, h, 1.146 * s], 0.122, 0.048, 'y', bright, 20);
    const line: V[] = [
      [2.261, 1.926, 1.108 * s],
      [2.393, 1.821, 1.222 * s],
      [2.699, 1.78, 1.261 * s],
      [3.618, 1.78, 1.261 * s],
      [3.672, 1.875, 1.257 * s],
      [3.692, 2.387, 1.024 * s],
      [3.692, 2.427, 0.794 * s],
    ];
    b.pipe(copper, line, 0.022, bright);
    for (const x of [2.566, 2.844, 3.534])
      b.cyl(brass, [x, 1.78, 1.26 * s], 0.044, 0.076, 'x', bright, 8);
    b.cyl(0x695032, [3.71, 2.403, 0.921 * s], 0.058, 0.124, 'z', bright, 6);
  }
  b.pipe(
    brass,
    [
      [3.821, 2.982, -0.952],
      [3.898, 3.217, -0.736],
      [3.926, 3.449, -0.423],
      [3.929, 3.578, 0],
      [3.926, 3.449, 0.423],
      [3.898, 3.217, 0.736],
      [3.821, 2.982, 0.952],
    ],
    0.019,
    bright,
  );
  b.cyl(0x876330, [3.812, 3.569, 0], 0.046, 0.317, 'x', bright, 10);
}

function headlamps(b: Batch, root: T.Group) {
  for (const s of sides) {
    const x = 4.284,
      z = 1.072 * s,
      y = 1.994;
    b.round(black, [x - 0.034, 1.751, z], [0.213, 0.252, 0.166], 0.018, casting);
    b.round(iron, [x - 0.051, 1.671, z], [0.33, 0.092, 0.33], 0.016, blued);
    b.cyl(iron, [x - 0.076, y, z], 0.225, 0.283, 'x', casting, 36);
    b.cyl(0x715432, [x + 0.054, y, z], 0.231, 0.051, 'x', bright, 36);
    b.cyl(0x2a2926, [x + 0.09, y, z], 0.215, 0.063, 'x', blued, 36);
    b.ring(brass, [x + 0.125, y, z], 0.18, 0.016, 'x', bright, 36);
    b.cyl(0xffffff, [x + 0.129, y, z], 0.159, 0.018, 'x', warm, 36);
    b.cyl(iron, [x - 0.041, y + 0.236, z], 0.075, 0.064, 'y', blued);
    b.cyl(iron, [x - 0.041, y + 0.278, z], 0.098, 0.041, 'y', casting);
    b.ring(iron, [x - 0.041, y + 0.33, z], 0.059, 0.012, 'x', blued, 20);
    b.cyl(brass, [x + 0.066, y, z + s * 0.222], 0.032, 0.055, 'z', bright, 6);
    halo(root, [x + 0.168, y, z], 1.381);
  }
}

export function boiler(b: Batch, root: T.Group) {
  b.round(soot, [0.276, 1.943, 0], [5.01, 0.58, 1.492], 0.131, casting);
  b.cyl(pine, [0.451, axis, 0], 0.892, 4.103, 'x', paint, 72);
  for (const x of [-1.336, -0.397, 0.212, 1.202, 2.299]) {
    b.cyl(soot, [x, axis, 0], 0.916, 0.061, 'x', blued, 64);
    b.cyl(brass, [x, axis, 0], 0.924, 0.027, 'x', bright, 64);
    for (const s of sides) b.cyl(steel, [x, 2.824, 0.897 * s], 0.025, 0.032, 'z', bright, 6);
  }
  smokebox(b);
  chimney(b);
  fittings(b);
  headlamps(b, root);
}
