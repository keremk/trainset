import { ends, letter, louvres, pane, rail, shell, sides, upright } from '../shared/rail.js';
export const info = { kind: 'locomotive', type: 'diesel', name: 'BR 218 diesel', about: 'Red diesel engine of the German railway for regional trains', color: 0xc3161d, paints: [{ name: 'Roof and band', color: 0x5d6367 }, { name: 'Frame', color: 0x555b5f }], length: 15.83, pivots: 8.3, axles: 4, axleSpan: 2.7, wheel: 0.48, cab: [6.5, 2.98, 0.3, 0], headlight: 7.5, sound: 'diesel', number: '218 424-0' };
const RED = info.color, GREY = 0x5d6367, FRAME = 0x555b5f;
export default function (kit) {
  const b = kit.batch('BR 218'), { paint, satin, tinted, blackIron, casting, chrome, warm, enamel } = kit.finish;
  // Bodyside widens to the belt, then leans in. The nose leans back above it.
  const wall = (y) => (y < 2.78 ? 1.42 + ((y - 1.56) / 1.22) * 0.07 : 1.49 - ((y - 2.78) / 0.86) * 0.07);
  const slices = [[1.555, -7.25, 7.25, 1.415, 0.24], [1.57, -7.26, 7.26, 1.42, 0.24], [2.7, -7.46, 7.46, 1.485, 0.26], [2.78, -7.47, 7.47, 1.49, 0.27], [2.86, -7.44, 7.44, 1.485, 0.28], [3.62, -6.963, 6.963, 1.422, 0.3], [3.64, -6.95, 6.95, 1.42, 0.3]];
  kit.hull(b, RED, slices, paint);
  kit.hull(b, GREY, [[3.62, -7.02, 7.02, 1.45, 0.32], [3.7, -7.03, 7.03, 1.46, 0.34], [3.86, -6.78, 6.78, 1.36, 0.42], [4.04, -6.32, 6.32, 1.08, 0.46], [4.16, -5.75, 5.75, 0.7, 0.4], [4.19, -5.5, 5.5, 0.4, 0.3]], satin);
  // Frame: a deep grey sill that drops at both ends
  b.box(FRAME, [0, 1.32, 0], [14.6, 0.46, 2.84], satin);
  for (const s of sides) {
    b.box(FRAME, [s * 7.2, 1.16, 0], [0.5, 0.78, 2.8], satin);
    b.box(FRAME, [s * 7.0, 1.6, 0], [1.1, 0.05, 2.96], satin);
    b.box(0x2a2c2e, [s * 7.12, 0.62, 0], [0.12, 0.42, 2.3], blackIron, [0, 0, s * 0.16]);
  }
  for (const e of sides) {
    b.box(0x4c5053, [0, 1.555, e * 1.425], [14.0, 0.025, 0.02], satin);
    for (const x of [-4.95, 4.95]) b.box(0x4a4e51, [x, 1.3, e * 1.43], [0.62, 0.3, 0.03], satin);
    for (const [x, w] of [[-3.1, 0.14], [-1.15, 0.12], [2.35, 0.16], [-6.1, 0.2]]) b.box(0xd8d9d6, [x, 1.36, e * 1.425], [w, 0.1, 0.012], enamel);
  }
  letter(kit, b, '218 424-0', 0.4, 1.32, 1.425, [0.92, 0.17]);
  // Tank and battery boxes between the trucks
  b.round(0x222426, [0, 0.72, 0], [4.7, 0.78, 2.5], 0.09, casting);
  for (const e of sides) {
    for (const x of [-1.75, -0.6, 0.6, 1.75]) b.box(0x2c2f31, [x, 0.76, e * 1.26], [1.05, 0.56, 0.05], casting);
    b.box(0x3a3d40, [0, 0.98, e * 1.29], [0.4, 0.06, 0.03], casting);
    b.pipe(0x2c2f31, [[-2.35, 0.5, e * 1.12], [-2.55, 0.42, e * 1.1], [-2.95, 0.62, e * 1.08]], 0.035, casting);
  }
  // Sides: the grey band with its white line, windows and grilles
  const lean = 0.081, at = (y) => wall(y);
  for (const e of sides) {
    b.stamp([0, 3.3, e * (at(3.3) - 0.006)], [-e * lean, 0, 0], 1, () => {
      b.round(0xe9e8e2, [0, 0, 0], [11.56, 0.7, 0.03], 0.012, enamel);
      b.box(GREY, [0, 0.012, e * 0.006], [11.48, 0.64, 0.03], satin);
      for (const x of [-4.95, 4.95]) for (const u of [-0.33, 0.33]) b.box(0x54595d, [x + u, 0, e * 0.022], [0.018, 0.62, 0.008], satin);
    });
    for (const [x, w] of [[-3.05, 0.78], [-1.4, 1.2], [0.0, 1.2], [2.35, 0.82], [3.45, 0.82]]) louvres(b, kit, { x, y: 3.3, z: e * (at(3.3) + 0.012), w, h: 0.52, color: GREY, dark: 0x4a4e52, upright: true, slat: 0.085, lean });
    for (const x of [-4.05, 1.3]) pane(b, kit, { x, y: 3.32, z: e * (at(3.32) + 0.01), w: 0.62, h: 0.42, lean });
    for (const [x, w] of [[-3.05, 0.86], [-1.42, 1.24], [0.0, 1.24], [2.45, 0.9]]) louvres(b, kit, { x, y: 2.22, z: e * (at(2.22) + 0.004), w, h: 0.8, color: RED, dark: 0x6e1013, upright: true, slat: 0.09, lean: -0.057 });
    // Cab side windows with a slanted front edge
    for (const s of sides) {
      const x = s * 6.45, z = e * (at(3.24) + 0.004);
      b.stamp([x, 3.23, z], [-e * lean, 0, 0], 1, () => {
        for (const [u, w, v] of [[-s * 0.24, 0.62, 0], [s * 0.3, 0.4, 0]]) {
          b.round(0xcfd1cf, [u, v, 0], [w + 0.08, 0.58, 0.04], 0.05, chrome);
          b.round(0xffffff, [u, v, e * 0.012], [w, 0.5, 0.04], 0.04, tinted);
        }
      });
      // Doors with long grab rails
      const d = s * 4.95;
      for (const u of [-0.36, 0.36]) b.box(0x8d1015, [d + u, 2.28, e * (at(2.28) + 0.002)], [0.014, 1.4, 0.012], satin, [e * 0.057, 0, 0]);
      b.box(0x8d1015, [d, 1.6, e * (at(1.6) + 0.006)], [0.72, 0.014, 0.012], satin);
      for (const u of [-0.45, 0.45]) upright(b, kit, 0xd9dad6, d + u, e * at(2.3), 1.66, 2.82, 0.018);
      b.box(0xd9dad6, [d - s * 0.22, 2.5, e * (at(2.5) + 0.03)], [0.13, 0.03, 0.03], chrome);
      for (let i = 0; i < 3; i++) b.box(0x2a2c2e, [d, 0.98 - i * 0.24, e * 1.34], [0.52, 0.03, 0.22], casting);
      for (const u of [-0.27, 0.27]) b.rod(0x2a2c2e, [d + u, 1.1, e * 1.42], [d + u, 0.48, e * 1.42], 0.016, casting, 5);
    }
  }
  // Both faces
  for (const s of sides) {
    const nose = (y) => (y < 2.7 ? 7.26 + ((y - 1.56) / 1.14) * 0.2 : 7.44 - ((y - 2.86) / 0.78) * 0.49);
    for (const z of [-0.61, 0.61]) {
      b.stamp([s * (nose(3.26) + 0.002), 3.26, z], [0, 0, s * 0.56], 1, () => {
        b.round(0x1a1c1e, [0, 0, 0], [0.05, 0.78, 1.1], 0.02, satin);
        b.round(0xffffff, [s * 0.012, 0, 0], [0.05, 0.68, 1.0], 0.02, tinted);
        b.rod(0x16181a, [s * 0.05, -0.33, z * 0.4], [s * 0.05, 0.2, -z * 0.2], 0.012, satin, 5);
      });
    }
    // White stripe, and lamps in a bright frame
    b.box(0xf0efea, [s * (nose(2.36) + 0.004), 2.36, 0], [0.02, 0.24, 2.42], enamel, [0, 0, -s * 0.17]);
    for (const z of [-0.93, 0.93]) {
      const x = s * (nose(1.98) + 0.012);
      b.round(0xc9cbc9, [x, 1.98, z], [0.05, 0.3, 0.74], 0.05, chrome);
      b.round(0x9c1217, [x + s * 0.012, 1.98, z], [0.05, 0.23, 0.67], 0.05, satin);
      b.cyl(0xffffff, [x + s * 0.035, 1.98, z - Math.sign(z) * 0.2], 0.095, 0.04, 'x', warm, 18);
      b.cyl(0xc42018, [x + s * 0.035, 1.98, z + Math.sign(z) * 0.2], 0.085, 0.04, 'x', enamel, 16);
      rail(b, kit, 0xd9dad6, [s * nose(2.6), 2.62, z - 0.3], [s * nose(2.6), 2.62, z + 0.3], [s * 0.06, 0, 0], 0.014);
    }
    b.cyl(GREY, [s * 6.92, 3.83, 0], 0.15, 0.24, 'x', satin, 18);
    b.cyl(0xffffff, [s * 7.05, 3.83, 0], 0.115, 0.03, 'x', warm, 18);
    b.stamp([s * nose(2.68), 2.62, 0], [0, (s * Math.PI) / 2, 0], 1, () => kit.sign(b, '218 424-0', [0, 0, -0.03], [0.72, 0.13], { ink: '#f2f1ec', back: 'none' }));
  }
  // Roof: exhausts, fan and hatches
  for (const x of [-4.4, -2.0, -0.1]) b.round(0x555b5f, [x, 4.18, 0], [1.6, 0.08, 1.5], 0.03, satin);
  for (const [x, z] of [[1.5, 0], [2.2, 0.0], [3.45, 0.18], [4.05, -0.12]]) { b.cyl(0x5a5f63, [x, 4.24, z], 0.24, 0.16, 'y', satin, 20); b.cyl(0x1c1e20, [x, 4.322, z], 0.17, 0.012, 'y', satin, 18); }
  b.cyl(0x54595d, [-4.4, 4.24, 0], 0.62, 0.07, 'y', satin, 28);
  for (let i = 0; i < 4; i++) b.box(0x8b9094, [-4.4, 4.285, 0], [1.2, 0.015, 0.04], satin, [0, (i * Math.PI) / 4, 0]);
  for (const s of sides) { b.cyl(0x8b8f92, [s * 5.35, 4.22, 0.4], 0.035, 0.42, 'x', chrome, 10); b.cyl(0x8b8f92, [s * 5.6, 4.22, 0.4], 0.075, 0.1, 'x', chrome, 14, 0.04); }
  ends(kit, b, 15.83, { y: 1.06, step: false });
}
