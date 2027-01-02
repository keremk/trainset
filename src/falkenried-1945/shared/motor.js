import { PI, O, ONE, profile, along } from './shapes.js';
import { handle, roll } from './fittings.js';
import { crew } from './people.js';

// A roof stretched over bows with a little slack between them. The dark
// rear opening is set back under a rolled flap.
export function canvasTop(kit, b, x1, x2, y, half, wall, rise, color) {
  const f = kit.finish, len = x2 - x1;
  const hoop = [[-half, -0.07], [-half, wall - 0.045], ...Array.from({ length: 11 }, (_, i) =>
    [-half * Math.cos(i * PI / 10), wall + rise * Math.sin(i * PI / 10)]), [half, wall - 0.045], [half, -0.07]];
  const rows = Array.from({ length: 17 }, (_, i) => {
    const sag = Math.abs(Math.sin(i * PI / 4));
    return hoop.map(([z, h]) => [x1 + len * i / 16, y + h - sag * (h < 0 ? 0.061 : 0.043), z * (1 - 0.023 * sag)]);
  });
  const canvas = kit.material({ side: kit.T.DoubleSide, roughness: 0.98 });
  b.add(kit.loft(rows, (i) => i % 4 === 0 ? 0xffffff : 0xd7d3c4, false), color, O, ONE, canvas);
  b.add(along(kit, hoop, 0.04), color, [x2 - 0.02, y, 0], ONE, f.matte);
  b.add(along(kit, hoop.map(([z, h]) => [z * 0.97, h * 0.992]), 0.04), 0x24211c, [x1 + 0.174, y - 0.032, 0], ONE, f.matte);
  roll(kit, b, [x1 + 0.084, y + wall - 0.003, 0], 1.94 * half, 0.076, color);
  for (const s of [-1, 1]) {
    const z = s * (half + 0.007);
    for (let k = 0; k < 4; k++) {
      const x = x1 + len * k / 4;
      for (const j of [0, 1]) b.rod(0x958868, [x + len * 0.124, y - 0.276, z], [x + len * (0.008 + 0.234 * j), y + 0.033, z + s * 0.018], 0.011, f.matte, 4);
      b.box(0x463d2a, [x + len * 0.124, y - 0.274, z], [0.094, 0.056, 0.079], f.satin);
    }
  }
}

export function axle(kit, b, x, r, span) {
  const f = kit.finish;
  b.cyl(0x30302b, [x, r, 0], 0.058, span, 'z', f.satin, 8);
  b.stone(0x2a2923, [x, r, 0], [0.172, 0.169, 0.22], f.satin);
  for (const s of [-1, 1]) {
    b.box(0x31302b, [x, r + 0.095, s * span * 0.32], [0.7, 0.08, 0.083], f.satin);
    for (const q of [-1, 1]) b.box(0x31302b, [x + 0.29 * q, r + 0.192, s * span * 0.32], [0.055, 0.213, 0.083], f.satin);
  }
}

// A cab with a windshield that follows the rake of the pillars, a shaded
// interior and split side glazing. Local x=0 is the back, x=1 the hood.
export function cab(kit, b, c, m, us) {
  const f = kit.finish, base = us ? 1.72 : 1.755, h = us ? 0.664 : 0.565;
  const x = us ? 0.09 : -0.109, len = us ? 1.15 : 1.193, w = us ? 0.882 : 0.781;
  b.stamp([x, base, 0], 0, [len, h, w], () => {
    b.box(c, [0.014, 0.494, 0], [0.066, 0.99, 2.013], m);
    b.box(0x141714, [0.49, 0.01, 0], [0.92, 0.084, 1.91], f.matte);
    b.box(0x373730, [0.126, 0.154, 0], [0.103, 0.383, 1.5], f.matte);
    b.box(0x393e30, [0.856, 0.028, 0], [0.234, 0.151, 1.92], f.matte);
    for (const s of [-1, 1]) {
      b.add(profile(kit, [[0.04, 0], [0.04, 1], [0.79, 1], [1, 0]], 0.01), 0xe7dcbf, [0, 0, s * 0.987], ONE, f.tinted);
      for (const [a, u] of [[0.06, 0.06], [0.716, 0.716], [0.99, 0.787]])
        b.rod(c, [a, 0, s], [u, 1, s], u === 0.716 ? 0.014 : 0.039, m, 6);
      b.box(c, [0.485, -0.01, s], [1.01, 0.094, 0.089], m);
      b.box(c, [0.41, 0.936, s], [0.79, 0.064, 0.09], m);
      b.rod(0x232423, [0.828, 0.907, 0.47 * s], [0.932, 0.383, 0.306 * s], 0.012, f.satin, 4);
      b.rod(0x232423, [0.935, 0.37, 0.121 * s], [0.901, 0.519, 0.804 * s], 0.017, f.satin, 4);
      b.rod(c, [0.842, 0.31, s], [0.932, 0.576, 1.257 * s], 0.016, m, 5);
      b.cyl(0x34362f, [0.932, 0.59, 1.26 * s], 0.095, 0.042, 'x', f.satin, 10);
    }
    b.box(0xebedec, [0.895, 0.5, 0], [0.01, 1.017, 1.94], f.tinted, [0, 0, 0.2]);
    for (const y of [0.025, 0.96]) b.box(c, [1 - y * 0.2, y, 0], [0.085, 0.104, 2.02], m);
    b.rod(c, [1, 0, 0], [0.8, 1, 0], 0.03, m, 5);
    b.round(us ? 0x675e41 : c, [0.391, 1.02, 0], [0.969, 0.198, 2.132], 0.076, m);
    b.box(0x343a2e, [0.393, 0.941, 0], [0.959, 0.043, 2.114], f.satin);
  });
  crew(kit, b, [x + len * 0.36, base + 0.054, -0.388], us ? 'us' : 'de', PI / 2, true);
  b.ring(0x211e19, [x + len * 0.647, base + 0.057, -0.388], 0.175, 0.014, 'x', f.satin, 12);
  for (const s of [-1, 1]) {
    const z = us ? 0.936 : 0.836;
    b.stamp([x + len * 0.48, base - 0.381, s * z], 0, () => {
      for (const e of [-1, 1]) {
        b.box(0x34352b, [e * 0.489, 0, 0], [0.015, 0.701, 0.019], f.satin);
        b.box(c, [0.486, e * 0.218, 0.008 * s], [0.083, 0.056, 0.063], m);
      }
      b.box(0x36382e, [0, -0.35, 0], [0.985, 0.015, 0.017], f.satin);
      handle(b, [-0.31, 0.217, 0], 0.122, 0x3c3931, f.satin, [s * PI / 2, 0, 0], 0.03);
    });
  }
}

export function bed(kit, b, x, h, w, color, m) {
  const f = kit.finish;
  for (const s of [-1, 1]) {
    const z = s * w;
    b.box(color, [x, h, z], [0.063, 0.63, 0.075], m);
    b.box(0x28251f, [x + 0.127, 0.726, z], [0.134, 0.105, 0.285], f.satin);
    b.cyl(0xa32e22, [x + 0.052, 0.735, z], 0.042, 0.035, 'x', f.satin, 9);
    b.box(0x2d2925, [x + 0.45, 0.705, z], [0.038, 0.624, 0.432], f.matte, [0, 0, -0.1]);
    b.box(0x34362f, [x + 0.395, 0.879, z * 0.628], [0.742, 0.143, 0.147], f.satin);
  }
  for (const s of [-1, 1]) b.box(0x39362b, [x - 0.008, h - 0.267, s * w * 0.678], [0.033, 0.177, 0.042], f.satin);
  b.box(color, [x + 0.122, 0.926, 0], [0.196, 0.121, 1.93 * w], m);
}

// Hinged rear armour, step, tow pintle and paired tail lights.
export function tail(kit, b, x, color, m, double) {
  const f = kit.finish;
  b.stamp([x + (double ? 0.045 : 0), 1.372, 0], [0, 0, double ? 0.074 : 0], () => {
    b.box(0x302d22, O, [0.051, 0.916, 1.268], f.satin);
    for (const s of [-1, 1]) {
      b.box(color, [-0.031, 0, s * 0.312], [0.019, 0.884, 0.612], m);
      for (const h of [-0.307, 0.289]) {
        b.box(0x544e38, [-0.053, h, s * 0.585], [0.034, 0.067, 0.226], f.satin);
        b.cyl(color, [-0.061, h, s * 0.627], 0.028, 0.134, 'y', m, 6);
      }
      b.cyl(0xa32a20, [-0.055, -0.317, s * 0.738], 0.056, 0.079, 'x', f.satin, 8);
    }
    b.box(0x403f35, [-0.063, 0.081, 0], [0.047, 0.044, 0.268], f.satin);
    handle(b, [0.01, -0.483, 0], 0.437, color, m, [PI, PI / 2, 0], 0.221);
    b.box(color, [-0.04, -0.536, 0], [0.112, 0.106, 1.574], m);
  });
}
