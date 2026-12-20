import { catalog } from '../railway/catalog.ts';
import { Batch, PI, lettering, numberPlate, random } from '../render/kit.ts';
import { rivets, roof, windowPanel, roofEnd } from './parts.ts';
import {
  brass,
  black,
  blued,
  bright,
  casting,
  copper,
  iron,
  lining,
  paint,
  pine,
  sides,
  soot,
  steel,
} from './finishes.ts';

function panelLining(b: Batch, x: number, y: number, z: number, w: number, h: number) {
  const s = Math.sign(z);
  for (const f of sides) {
    b.box(brass, [x, y + f * h * 0.5, z], [w + 0.018, 0.018, 0.012], lining);
    b.box(brass, [x + f * w * 0.5, y, z], [0.018, h, 0.012], lining);
    b.box(0x9a6b30, [x, y + f * (h * 0.5 - 0.037), z], [w - 0.066, 0.007, 0.012], lining);
    b.box(0x9a6b30, [x + f * (w * 0.5 - 0.037), y, z], [0.007, h - 0.064, 0.012], lining);
    for (const d of sides)
      b.cyl(
        brass,
        [x + f * (w / 2 - 0.022), y + d * (h / 2 - 0.021), z + s * 0.009],
        0.016,
        0.016,
        'z',
        bright,
        8,
      );
  }
}

function waterTanks(b: Batch) {
  for (const s of sides) {
    b.round(pine, [0.17, 2.173, s * 1.042], [3.528, 1.012, 0.692], 0.052, paint);
    b.round(0x16271c, [0.17, 2.694, s * 1.042], [3.576, 0.057, 0.725], 0.022, casting);
    b.box(brass, [0.17, 2.718, s * 1.407], [3.529, 0.01, 0.014], bright);
    b.box(0x111914, [0.17, 1.694, s * 1.382], [3.543, 0.062, 0.047], blued);
    b.cyl(iron, [1.34, 2.752, s * 1.093], 0.222, 0.063, 'y', blued, 32);
    b.cyl(pine, [1.34, 2.795, s * 1.093], 0.242, 0.042, 'y', paint, 32);
    b.ring(0x89724d, [1.34, 2.806, s * 1.093], 0.239, 0.012, 'y', bright);
    b.cyl(iron, [1.172, 2.826, s * 1.093], 0.028, 0.24, 'z', blued, 12);
    b.pipe(
      brass,
      [
        [1.31, 2.826, s * 1.014],
        [1.317, 2.867, s * 1.039],
        [1.322, 2.871, s * 1.193],
        [1.322, 2.821, s * 1.223],
      ],
      0.016,
      bright,
    );
    panelLining(b, 0.167, 2.194, s * 1.393, 3.349, 0.858);
    for (const y of [1.84, 2.546])
      rivets(b, [-1.42, y, s * 1.388], [0.158, 0, 0], 21, 'z', s, 0x3e4c36, 0.016);
    for (const x of [-1.425, 0.175, 1.754])
      rivets(b, [x, 1.967, s * 1.388], [0, 0.145, 0], 4, 'z', s, 0x3c4733, 0.016);
    rivets(b, [1.927, 1.819, s * 1.224], [0, 0.134, 0], 6, 'x', 1, 0x414d39, 0.021);
    b.box(0x69604a, [1.942, 2.17, s * 1.252], [0.032, 0.716, 0.032], bright);
    b.cyl(iron, [1.945, 2.127, s * 1.046], 0.045, 0.683, 'y', casting);
    for (const h of [1.814, 2.448]) b.cyl(brass, [1.945, h, s * 1.048], 0.06, 0.049, 'y', bright, 8);
  }
}

function bunker(b: Batch, number: string) {
  b.round(pine, [-3.934, 2.208, 0], [1.18, 1.106, 2.773], 0.041, paint);
  b.box(black, [-3.944, 2.764, 0], [1.133, 0.049, 2.717], casting);
  for (const s of sides) {
    const z = s * 1.373;
    b.box(pine, [-3.935, 2.821, z], [1.179, 0.197, 0.036], paint, [-s * 0.076, 0, 0]);
    b.round(iron, [-3.94, 2.935, s * 1.372], [1.204, 0.041, 0.086], 0.012, blued);
    panelLining(b, -3.944, 2.21, s * 1.39, 1.014, 0.935);
    for (const x of [-4.33, -3.565])
      rivets(b, [x, 1.813, s * 1.388], [0, 0.126, 0], 7, 'z', s, 0x415340, 0.018);
    rivets(b, [-4.34, 2.862, s * 1.398], [0.14, 0, 0], 7, 'z', s, 0x485240, 0.021);
    b.cyl(brass, [-4.542, 2.349, 0.968 * s], 0.023, 1.185, 'y', bright, 12);
    for (const y of [1.806, 2.863]) b.cyl(0x393e2a, [-4.54, y, 0.968 * s], 0.043, 0.101, 'x', bright, 8);
    b.cyl(soot, [-4.569, 2.072, 0.657 * s], 0.136, 0.186, 'x', blued, 20);
    b.cyl(0x7d1a0c, [-4.669, 2.072, 0.657 * s], 0.103, 0.033, 'x', paint, 20);
  }
  b.box(pine, [-4.501, 2.839, 0], [0.042, 0.177, 2.758], paint);
  b.box(iron, [-4.513, 2.928, 0], [0.071, 0.046, 2.789], blued);
  b.plane(0xffffff, [-4.534, 2.243, 0], 0.71, 0.204, numberPlate(number, '#f6dfb1', '#171713'), [
    0,
    -PI / 2,
    0,
  ]);
  const rng = random(827);
  for (let i = 0; i < 384; i++) {
    const u = rng(),
      v = rng(),
      r = 0.038 + 0.093 * rng();
    const y = 2.856 + 0.472 * (1 - (u - 0.2) ** 2) * (1 - (2 * v - 1) ** 2) + rng() * 0.102;
    b.stone(
      rng() < 0.8 ? 0x1d1b1a : 0x343031,
      [-4.364 + 0.883 * (1 - u), y, (v - 0.5) * 2.505],
      [r * 1.093, r * 0.74, r],
      blued,
      [rng() * 3, rng() * 3, rng() * 3],
    );
  }
}

function controls(b: Batch) {
  b.box(0x51341d, [-2.418, 1.772, 0], [1.783, 0.157, 2.668], casting);
  b.round(soot, [-1.847, 2.52, 0], [0.55, 1.554, 1.627], 0.16, casting);
  b.cyl(soot, [-1.815, 2.536, 0], 0.727, 0.673, 'x', blued, 40);
  b.ring(copper, [-2.18, 2.536, 0], 0.613, 0.049, 'x', bright);
  b.round(iron, [-2.164, 2.294, 0], [0.135, 0.391, 0.748], 0.053, casting);
  for (const z of [-0.556, -0.24, 0.24, 0.556]) {
    b.cyl(copper, [-2.223, 2.737, z], 0.029, 1.005, 'y', bright);
    b.ring(0x79170b, [-2.256, 2.647, z], 0.109, 0.021, 'x', paint, 16);
    b.cyl(brass, [-2.243, 3.218, z], 0.127, 0.074, 'x', bright, 20);
    b.cyl(0xede0c5, [-2.284, 3.218, z], 0.106, 0.013, 'x', paint, 20);
    b.box(iron, [-2.296, 3.22, z], [0.018, 0.123, 0.014], blued, [z * 3, 0, 0]);
  }
  b.box(0x54402d, [-3.169, 2.372, -0.84], [0.334, 0.115, 0.545], casting);
  b.cyl(iron, [-2.716, 2.38, 0.965], 0.039, 1.101, 'y', blued);
  b.ring(brass, [-2.716, 2.938, 0.965], 0.197, 0.02, 'y', bright, 24);
}

export function cab(b: Batch, engine: 'engine' | 'branch' = 'engine') {
  const number = catalog[engine].number;
  if (engine === 'engine') waterTanks(b);
  bunker(b, number);
  controls(b);
  const x = -2.459,
    y = 3.361;
  for (const s of sides) {
    const z = s * 1.359;
    b.round(pine, [x, 2.217, z], [1.817, 1.129, 0.085], 0.035, paint);
    windowPanel(
      b,
      [x, y, z],
      s < 0 ? PI : 0,
      1.81,
      1.186,
      [-0.419, 0.419],
      0.681,
      0.922,
      pine,
      s === 1 ? 0 : 1,
    );
    b.round(iron, [x, 2.799, s * 1.421], [1.81, 0.049, 0.074], 0.012, blued);
    b.box(brass, [x, 2.766, s * 1.416], [1.822, 0.022, 0.03], lining);
    b.round(pine, [-2.898, 2.201, s * 1.409], [0.863, 1.085, 0.033], 0.014, paint);
    panelLining(b, -2.899, 2.219, s * 1.428, 0.73, 0.943);
    panelLining(b, -2.008, 2.219, s * 1.405, 0.737, 0.943);
    b.box(black, [-2.467, 2.757, s * 1.429], [0.027, 2.104, 0.035], blued);
    for (const u of [-3.29, -2.491]) {
      b.cyl(brass, [u, 2.607, s * 1.493], 0.021, 1.736, 'y', bright, 10);
      for (const h of [1.784, 2.783, 3.449])
        b.cyl(0x927951, [u, h, s * 1.449], 0.04, 0.132, 'z', bright, 10);
    }
    b.box(iron, [-2.894, 2.533, s * 1.458], [0.205, 0.038, 0.045], blued);
    b.cyl(brass, [-2.794, 2.548, s * 1.483], 0.025, 0.107, 'y', bright, 10);
    b.plane(
      0xffffff,
      [-2.014, 2.327, s * 1.423],
      0.626,
      0.216,
      numberPlate(number, '#f6dfb1', '#171713'),
      [0, s < 0 ? PI : 0, 0],
    );
    b.plane(
      0xffffff,
      [-2.014, 2.074, s * 1.412],
      0.47,
      0.113,
      lettering('BAYERN', '#d9be85', '', 'bold', true),
      [0, s < 0 ? PI : 0, 0],
    );
    rivets(b, [-3.273, 3.902, s * 1.398], [0.139, 0, 0], 13, 'z', s, 0x555540, 0.02);
    rivets(b, [-1.611, 1.785, s * 1.401], [0, 0.148, 0], 14, 'z', s, 0x5d5f48, 0.02);
    // End spectacles open around the boiler, with real frames and glass.
    const end = s > 0 ? -1.587 : -3.337;
    roofEnd(b, end, 3.966, 2.833, 0.217, pine);
    windowPanel(b, [end, y, 0], (s * PI) / 2, 2.779, 1.186, [-0.997, 0.997], 0.531, 0.777, pine);
    b.round(pine, [end, 2.204, 0], [0.065, 1.092, 2.737], 0.028, paint);
    for (const dz of [-1.28, -0.659, 0.659, 1.28])
      rivets(b, [end + 0.038 * s, 2.896, dz], [0, 0.146, 0], 7, 'x', s, 0x545e48, 0.019);
    b.cyl(brass, [-1.48, 3.694, 0.643 * s], 0.021, 0.239, 'y', bright, 10);
    b.cyl(brass, [-1.469, 3.811, 0.642 * s], 0.042, 0.077, 'y', bright, 10);
  }
  roof(b, x, 3.928, 2.272, 3.097, 0.237, 0x22221f);
  for (const s of sides) {
    b.box(soot, [x, 4.063, s * 0.674], [2.248, 0.215, 0.101], blued);
    b.box(iron, [x, 4.29, s * 0.67], [1.171, 0.244, 0.079], blued);
    for (let i = 0; i < 5; i++)
      b.box(0x8c7955, [x - 0.451 + i * 0.226, 4.311, s * 0.721], [0.033, 0.173, 0.027], bright);
    rivets(b, [x - 0.998, 3.998, s * 1.501], [0.111, 0, 0], 19, 'y', 1, 0x767361, 0.017);
  }
  b.round(0x161715, [x, 4.382, 0], [1.408, 0.087, 1.633], 0.036, blued);
  b.round(soot, [x, 4.339, 0], [1.368, 0.107, 1.462], 0.032, casting);
  b.box(pine, [-1.533, 3.716, 0.514], [0.178, 0.105, 0.067], casting);
  b.box(pine, [-1.533, 3.582, 0.514], [0.178, 0.089, 0.067], casting);
  b.cyl(copper, [-1.433, 3.817, 0.514], 0.038, 0.556, 'y', bright, 12);
  b.cyl(brass, [-1.433, 4.131, 0.514], 0.075, 0.193, 'y', bright, 16);
  b.cyl(steel, [-1.433, 4.251, 0.514], 0.025, 0.091, 'y', bright, 8);
}
