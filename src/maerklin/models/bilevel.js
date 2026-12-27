import { crown, ends, letter, pane, shell, sides } from '../shared/rail.js';
export const info = { kind: 'wagon', type: 'coach', name: 'Bi-level car', about: 'Red double-deck coach of the Regional Express, 2nd class', color: 0xc3161d, paints: [{ name: 'Doors and lines', color: 0xe4e5e3 }, { name: 'Roof', color: 0x636a6e }], length: 23.32, pivots: 17.1, axles: 4, axleSpan: 2.2, wheel: 0.44, number: '26-35 092-0' };
const RED = info.color, WHITE = 0xe4e5e3, ROOF = 0x636a6e;
export default function (kit) {
  const b = kit.batch('Bi-level car'), { paint, satin, enamel, casting, chrome } = kit.finish;
  const L = 11.3, W = 1.4, low = 6.85, belt = 3.02;
  // Above the belt the walls lean in, floor by floor
  const slope = (y) => (y <= belt ? W : W - 0.03 * (y - belt) - 0.085 * (y - belt) ** 2.4);
  const upper = [belt, 3.3, 3.6, 3.86, 4.02].map((y) => [y, slope(y)]);
  shell(kit, b, RED, [-L, L], () => [[0.98, W], [belt, W], ...upper.slice(1)], paint);
  shell(kit, b, ROOF, [-L - 0.01, L + 0.01], () => [[3.98, slope(4.0) + 0.012], ...crown(4.02, slope(4.02) + 0.012, 0.52, 2.5)], satin);
  // The lower deck hangs between the trucks
  shell(kit, b, 0x4d5154, [-low - 0.35, low + 0.35], () => [[0.3, 1.16], [0.5, W - 0.03], [1.0, W]], satin);
  b.box(0x3a3d40, [0, 0.3, 0], [2 * low + 0.4, 0.08, 2.2], casting);
  for (const s of sides) b.box(0x3f4346, [s * 9.1, 0.94, 0], [4.3, 0.16, 2.5], satin);
  for (const e of sides) {
    const z = e * (W + 0.004), off = Math.PI * 0;
    // White lines: a straight one at the belt, and one below that steps up over the trucks
    b.box(WHITE, [0, belt, z], [2 * L, 0.12, 0.02], enamel);
    b.box(WHITE, [0, 0.95, z], [2 * low, 0.18, 0.02], enamel);
    for (const s of sides) {
      b.box(WHITE, [s * (L - 1.98), 1.08, z], [3.96, 0.16, 0.02], enamel);
      b.box(WHITE, [s * (low + 0.24), 1.015, z], [0.66, 0.17, 0.02], enamel, [0, 0, s * 0.27]);
      // Double doors
      const d = s * 8.6;
      b.box(WHITE, [d, 2.02, z], [2.02, 2.12, 0.05], enamel);
      for (const u of [-1.01, 0, 1.01]) b.box(0x2b2d2f, [d + u, 2.02, z + e * 0.012], [0.028, 2.12, 0.05], satin);
      b.box(0x2b2d2f, [d, 3.09, z + e * 0.01], [2.05, 0.03, 0.05], satin);
      for (const u of [-0.3, 0.3]) pane(b, kit, { x: d + u, y: 2.12, z: z + e * 0.022, w: 0.24, h: 1.26, r: 0.12, edge: 0.045 });
      b.cyl(0x2c8a4b, [d + 0.09, 1.75, z + e * 0.05], 0.045, 0.02, 'z', enamel, 12);
      b.box(0x54585b, [d, 0.9, z], [1.9, 0.05, 0.16], satin);
      // Windows of the middle deck at each end
      pane(b, kit, { x: s * 10.42, y: 2.4, z, w: s * e > 0 ? 0.98 : 0.62, h: 0.72 });
    }
    // Two rows of windows
    for (const [y, h] of [[1.52, 0.76], [3.47, 0.66]]) {
      const lean = y > 3 ? 0.115 : 0, at = e * (slope(y) + 0.004);
      for (let i = 0; i < 8; i++) pane(b, kit, { x: (i - 3.5) * 1.42, y, z: at, w: 1.08, h, lean });
      for (const s of sides) pane(b, kit, { x: s * 6.2, y, z: at, w: 0.6, h, lean });
    }
    // Destination panel
    b.box(0xdfe0dc, [0, 2.5, z], [1.1, 0.19, 0.03], enamel);
  }
  letter(kit, b, 'REGIONAL EXPRESS', 3.1, 2.5, W + 0.012, [2.5, 0.2]);
  letter(kit, b, '2', 5.68, 1.7, W + 0.012, [0.16, 0.3]);
  letter(kit, b, '2', -5.68, 1.7, W + 0.012, [0.16, 0.3]);
  letter(kit, b, '50 80 26-35 092-0 DBz', -3.6, 0.7, W - 0.008, [2.3, 0.13], '#e6e6e2');
  // Ends: rubber gangways, tail lamps, a ladder of handrails
  for (const s of sides) {
    b.box(0xb0151b, [s * (L + 0.02), 2.4, 0], [0.03, 3.0, 2.5], satin);
    b.round(0x1f2123, [s * (L + 0.13), 2.28, 0], [0.24, 2.5, 1.5], 0.09, satin);
    b.box(0x5e6265, [s * (L + 0.24), 2.2, 0], [0.04, 2.1, 0.98], satin);
    for (const z of [-1.14, 1.14]) { b.cyl(0xb8201b, [s * (L + 0.04), 1.4, z], 0.08, 0.05, 'x', enamel, 14); b.rod(0xd9dad6, [s * (L + 0.09), 1.6, z], [s * (L + 0.09), 2.7, z], 0.018, chrome, 6); }
  }
  for (const s of sides) for (const x of [8.7]) b.box(0x6a6f73, [s * x, 4.42, 0], [2.0, 0.14, 1.5], satin);
  ends(kit, b, 23.32, { beam: 0x3a3d40, y: 1.05 });
}
