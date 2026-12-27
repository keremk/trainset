import { chassis, ends, letter, sides } from '../shared/rail.js';
export const info = { kind: 'wagon', type: 'freight', name: 'Coal gondola', about: 'Open brown car with three heaps of coal', color: 0x66302a, paints: [{ name: 'Coal', color: 0x1b1c1e }], length: 10, pivots: 5.4, axles: 2, axleSpan: 2, wheel: 0.47, number: '510 2 382-7' };
const BROWN = info.color;
export default function (kit) {
  const b = kit.batch('Coal gondola'), { satin, matte, paint, casting, enamel } = kit.finish;
  const L = 4.42, W = 1.38, y0 = 1.27, y1 = 2.86, mid = (y0 + y1) / 2, h = y1 - y0;
  chassis(kit, b, 8.84, { y: 1.12 });
  b.box(0x3c2a24, [0, y0 + 0.02, 0], [2 * L - 0.05, 0.08, 2 * W - 0.05], matte);
  for (const e of sides) {
    const z = e * W;
    b.box(BROWN, [0, mid, z], [2 * L, h, 0.06], paint);
    b.box(BROWN, [0, y1, z + e * 0.02], [2 * L + 0.1, 0.09, 0.13], satin);
    b.box(BROWN, [0, y0 + 0.03, z + e * 0.03], [2 * L + 0.04, 0.09, 0.1], satin);
    for (const x of [-4.38, -2.62, -0.92, 0.92, 2.62, 4.38]) b.box(BROWN, [x, mid, z + e * 0.06], [0.1, h, 0.1], satin);
    // Braces from the door to the top
    for (const s of sides) b.rod(BROWN, [s * 0.98, y0 + 0.85, z + e * 0.06], [s * 1.75, y1 - 0.06, z + e * 0.06], 0.04, satin, 6);
    // Double door
    for (const s of sides) {
      b.box(BROWN, [s * 0.44, mid - 0.02, z + e * 0.045], [0.84, h - 0.12, 0.05], paint);
      for (const y of [y0 + 0.3, y0 + 0.8, y1 - 0.2]) b.box(BROWN, [s * 0.6, y, z + e * 0.085], [0.5, 0.06, 0.04], satin);
    }
    b.rod(BROWN, [0.05, y0 + 0.1, z + e * 0.1], [0.05, y1 - 0.05, z + e * 0.1], 0.025, satin, 6);
    b.box(BROWN, [0.12, y0 + 0.66, z + e * 0.11], [0.26, 0.05, 0.03], satin);
    for (const x of [-3.5, -1.8, 1.8, 3.5]) b.box(0x232527, [x, 1.0, e * 1.2], [0.14, 0.14, 0.1], casting);
    // Load table and data
    const x = -e * 3.55, ink = 0xe8e4da;
    for (let i = 0; i <= 2; i++) b.box(ink, [x, 2.52 + i * 0.1, z + e * 0.034], [0.72, 0.011, 0.012], enamel);
    for (let i = 0; i <= 5; i++) b.box(ink, [x - 0.36 + i * 0.144, 2.62, z + e * 0.034], [0.011, 0.21, 0.012], enamel);
    b.box(ink, [x, 1.72, z + e * 0.034], [0.5, 0.13, 0.01], enamel);
    b.box(BROWN, [x, 1.72, z + e * 0.037], [0.47, 0.1, 0.01], enamel);
  }
  letter(kit, b, '51  80 DB', -1.95, 2.18, W + 0.034, [0.62, 0.13], '#ece8de');
  letter(kit, b, '510 2 382-7', -1.75, 1.96, W + 0.034, [1.1, 0.18], '#ece8de');
  letter(kit, b, 'El-u 061', -1.98, 1.72, W + 0.034, [0.56, 0.12], '#ece8de');
  // Ends with two beams and ribs
  for (const s of sides) {
    b.box(BROWN, [s * L, mid, 0], [0.06, h, 2 * W], paint);
    b.box(BROWN, [s * (L + 0.02), y1, 0], [0.13, 0.09, 2 * W + 0.1], satin);
    b.box(BROWN, [s * (L + 0.05), 2.42, 0], [0.09, 0.09, 2 * W], satin);
    for (const z of [-1.3, -0.45, 0.45, 1.3]) b.box(BROWN, [s * (L + 0.06), mid - 0.1, z], [0.1, h - 0.2, 0.09], satin);
    for (const e of sides) b.rod(0x232527, [s * (L + 0.16), 1.5, e * 1.2], [s * (L + 0.16), 2.1, e * 1.2], 0.018, satin, 5);
  }
  // Coal: three heaps on a low bed
  const COAL = 0x1b1c1e, r = kit.random(41), heap = (x, z) => {
    let y = 2.32;
    for (const c of [-2.75, 0, 2.75]) y = Math.max(y, 3.2 - 0.62 * ((x - c) / 1.15) ** 2 - 0.42 * (z / 1.1) ** 2);
    return y;
  };
  const nx = 60, nz = 16, rings = Array.from({ length: nx + 1 }, (_, i) => {
    const x = (i / nx - 0.5) * (2 * L - 0.12);
    const top = Array.from({ length: nz + 1 }, (_, j) => { const z = (j / nz - 0.5) * (2 * W - 0.12); return [x, heap(x, z) + (r() - 0.5) * 0.07, z]; });
    return [...top, [x, 1.4, W - 0.1], [x, 1.4, -W + 0.1]];
  });
  b.add(kit.loft(rings, 0xffffff), COAL, [0, 0, 0], [1, 1, 1], matte);
  for (let i = 0; i < 1050; i++) {
    const x = (r() - 0.5) * (2 * L - 0.35), z = (r() - 0.5) * (2 * W - 0.35), s = 0.06 + r() * 0.11;
    b.stone(r() > 0.35 ? COAL : 0x2b2d30, [x, heap(x, z) + 0.01, z], [s, s * 0.8, s * 1.1], r() > 0.5 ? satin : matte, [r() * 3, r() * 3, r() * 3]);
  }
  ends(kit, b, 10, { beam: 0x232527, y: 1.08 });
}
