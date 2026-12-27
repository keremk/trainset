import { chassis, crown, ends, letter, shell, sides } from '../shared/rail.js';
export const info = { kind: 'wagon', type: 'freight', name: 'Refrigerator car', about: 'White Interfrigo car for fruit and fish, with a silver roof', color: 0xeceeea, paints: [{ name: 'Roof', color: 0xa9adae }], length: 10, pivots: 5.4, axles: 2, axleSpan: 2, wheel: 0.47, number: '806 2 274-9' };
const WHITE = info.color, ROOF = 0xa9adae, BLACK = 0x1d1f21;
export default function (kit) {
  const b = kit.batch('Refrigerator car'), { paint, satin, enamel, casting, metal, matte } = kit.finish;
  const L = 4.35, W = 1.38, y0 = 1.3, y1 = 3.32;
  chassis(kit, b, 8.8, { y: 1.12 });
  shell(kit, b, WHITE, [-L, L], () => [[y0, W], [y1, W]], paint);
  // Rounded roof with its own white ends
  shell(kit, b, ROOF, [-L - 0.07, L + 0.07], () => [[y1 - 0.03, W + 0.07], ...crown(y1, W + 0.07, 0.72, 2.3, 12)], metal, false);
  shell(kit, b, WHITE, [-L - 0.02, L + 0.02], () => crown(y1 - 0.02, W + 0.03, 0.7, 2.3, 12), paint);
  for (const s of sides) b.box(0x8d9192, [s * (L + 0.05), y1 - 0.02, 0], [0.06, 0.05, 2 * W + 0.1], satin);
  for (const [x, z] of [[-0.42, 0], [0, 0.17], [0, -0.17], [0.42, 0]]) { b.cyl(ROOF, [x, 4.08, z], 0.15, 0.09, 'y', metal, 18); b.cyl(0x8d9192, [x, 4.14, z], 0.19, 0.04, 'y', metal, 18); }
  for (const e of sides) {
    const z = e * (W + 0.002);
    // Double door with rounded corners, hinges and bars
    b.round(0xc9ccc8, [0, 2.32, z], [2.04, 1.9, 0.02], 0.1, satin);
    b.round(WHITE, [0, 2.32, z + e * 0.006], [1.99, 1.85, 0.026], 0.1, paint);
    b.box(0xb9bdb9, [0, 2.32, z + e * 0.018], [0.02, 1.84, 0.012], satin);
    for (const s of sides) {
      for (const y of [1.62, 2.32, 3.02]) b.box(WHITE, [s * 0.86, y, z + e * 0.03], [0.34, 0.05, 0.03], enamel);
      b.rod(0xd4d6d2, [s * 0.16, 1.46, z + e * 0.045], [s * 0.16, 3.16, z + e * 0.045], 0.018, enamel, 6);
      b.box(0xd4d6d2, [s * 0.16, 2.1, z + e * 0.06], [0.05, 0.3, 0.03], enamel);
      // Rope hooks at the corners
      b.box(BLACK, [s * (L - 0.05), 1.72, z], [0.09, 0.66, 0.05], casting);
      for (const y of [1.48, 1.96]) b.box(BLACK, [s * (L - 0.12), y, z + e * 0.02], [0.18, 0.07, 0.05], casting);
    }
    // Step below the door
    for (const y of [0.78, 1.06]) b.box(0xe6e8e4, [0, y, e * 1.42], [1.9, 0.055, 0.2], enamel);
    for (const x of [-0.92, 0.92]) b.box(0xe6e8e4, [x, 0.94, e * 1.38], [0.06, 0.44, 0.14], enamel);
    // Chalk board with its grid
    const x = -e * 3.42;
    b.box(0x26292b, [x, 1.72, z], [1.06, 0.72, 0.03], matte);
    for (let i = 0; i <= 4; i++) { b.box(0xd9dbd8, [x + 0.12 + i * 0.08, 1.66, z + e * 0.018], [0.008, 0.34, 0.006], enamel); b.box(0xd9dbd8, [x + 0.28, 1.49 + i * 0.085, z + e * 0.018], [0.32, 0.008, 0.006], enamel); }
    for (const u of [0, 1, 2]) b.box(0xd9dbd8, [x - 0.38 + u * 0.14, 1.55, z + e * 0.018], [0.11, 0.1, 0.006], enamel);
    // Load table
    for (let i = 0; i <= 3; i++) b.box(0x24272a, [x + 0.06, 2.62 + i * 0.1, z + e * 0.004], [0.8, 0.01, 0.01], enamel);
    for (let i = 0; i <= 4; i++) b.box(0x24272a, [x - 0.34 + i * 0.2, 2.77, z + e * 0.004], [0.01, 0.3, 0.01], enamel);
  }
  letter(kit, b, 'INTERFRIGO', -2.2, 2.66, W + 0.004, [1.02, 0.17], '#1d2023');
  letter(kit, b, '11 RIV-IF  80 DB', -2.12, 2.02, W + 0.004, [1.05, 0.12], '#1d2023');
  letter(kit, b, '806 2 274-9', -2.12, 1.8, W + 0.004, [1.12, 0.18], '#1d2023');
  letter(kit, b, 'RIV  UIC  RR', 3.5, 2.72, W + 0.004, [0.72, 0.12], '#1d2023');
  // Brakeman's platform on one end, a ladder on the other
  const x = -L - 0.03, out = -L - 0.42;
  b.box(BLACK, [(x + out) / 2, 2.28, 0], [0.42, 0.045, 1.5], satin);
  for (const z of [-0.75, 0.75]) {
    b.pipe(BLACK, [[x, 1.42, z], [out, 1.5, z], [out, 3.05, z], [x, 3.1, z]], 0.028, satin);
    b.rod(BLACK, [out, 1.5, z * 0.5], [out, 2.28, z * 0.5], 0.022, satin, 6);
    for (const y of [1.55, 1.8, 2.05]) b.rod(BLACK, [out, y, z], [out, y, z * 0.5], 0.018, satin, 5);
  }
  for (const y of [2.68, 3.05]) b.rod(BLACK, [out, y, -0.36], [out, y, 0.75], 0.024, satin, 6);
  b.rod(BLACK, [out, 2.28, -0.36], [out, 3.05, -0.36], 0.022, satin, 6);
  for (const s of sides) for (const z of [-0.9, 0.9]) b.rod(BLACK, [s * (L + 0.08), 1.5, z * 1.36], [s * (L + 0.08), 2.0, z * 1.36], 0.02, satin, 6);
  for (const z of [-0.42, 0.42]) b.box(0xd8dad6, [L + 0.02, 2.3, z], [0.03, 1.7, 0.03], satin);
  ends(kit, b, 10, { beam: BLACK, y: 1.08 });
}
