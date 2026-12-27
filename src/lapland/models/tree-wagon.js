import { winter, garland, present, star } from '../shared/winter.js';
import { folk } from '../shared/folk.js';
export const info = { kind: 'wagon', type: 'freight', name: 'Christmas tree wagon', about: 'Open wagon with a lit tree, presents and an elf', color: 0x1f4a34, paints: [{ name: 'Gold', color: 0xd9a63a }], length: 8.4, axles: 2, axleSpan: 4.2, wheel: 0.46 };
export default function (kit) {
  const b = kit.batch('Tree wagon'), F = winter(kit), { paint, metal, blackIron, steel, boards, enamel } = kit.finish, green = 0x1f4a34, gold = 0xd9a63a, r = kit.random(9);
  b.box(0x1d1e20, [0, 0.86, 0], [7.6, 0.32, 1.9], blackIron);
  b.box(0x7d5233, [0, 1.12, 0], [7.8, 0.14, 2.7], boards);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) b.box(green, [0, 1.32 + i * 0.25, s * 1.32], [7.7, 0.22, 0.07], paint);
    for (let i = 0; i < 3; i++) b.box(green, [s * 3.86, 1.32 + i * 0.25, 0], [0.07, 0.22, 2.7], paint);
    for (let i = 0; i <= 6; i++) b.box(gold, [-3.8 + i * 1.267, 1.6, s * 1.37], [0.08, 0.8, 0.05], metal);
    for (let i = 0; i < 3; i++) garland(kit, b, F, [-3.8 + i * 2.53, 2.02, s * 1.38], [-1.27 + i * 2.53, 2.02, s * 1.38], { sag: 0.16 });
    for (const z of [-0.87, 0.87]) { b.cyl(0x1d1e20, [s * 3.98, 1.02, z], 0.09, 0.3, 'x', blackIron, 10); b.cyl(0x6f7478, [s * 4.14, 1.02, z], 0.21, 0.06, 'x', steel, 18); }
  }
  // A small tree that still fits under the loading gauge
  b.cyl(0x7d5233, [0.2, 1.4, 0], 0.32, 0.4, 'y', boards, 12, 0.38);
  for (let t = 0; t < 8; t++) for (let i = 0; i < 12 - t; i++) {
    const a = ((i + t * 0.5) / (12 - t)) * kit.TAU, q = 1.02 * (1 - t / 8.6), y = 1.75 + t * 0.29, at = (k, d) => [0.2 + Math.cos(a) * q * k, y + d, Math.sin(a) * q * k];
    b.rod(t % 2 ? 0x2c5638 : 0x35653f, at(0, 0.14), at(0.9, -0.05), 0.13 * (1 - t / 11), F.needles, 5);
    b.stone(0xf4f7fb, at(0.72, 0.09), [0.15, 0.05, 0.15], F.snow, [0, a, 0]);
    b.stone(0xffffff, at(1.02, -0.05), [0.045, 0.045, 0.045], [F.lights, F.lights, F.red, F.blue][(i + t) % 4]);
    if ((i + t) % 3 === 0) b.ball(i % 2 ? 0xb3231d : gold, at(0.95, -0.16), [0.075, 0.075, 0.075], enamel);
  }
  b.cyl(0x2c5638, [0.2, 4.0, 0], 0.12, 0.4, 'y', F.needles, 7, 0.02);
  star(kit, b, [0.2, 4.28, 0], 0.22, F.lights);
  for (let i = 0; i < 26; i++) { const x = (r() < 0.5 ? -1 : 1) * (1.5 + r() * 1.9), s = 0.4 + r() * 0.3; if (x < -2.4) continue; present(kit, b, [x, 1.19 + (i > 15 ? 0.4 : 0), (r() - 0.5) * 1.7], [s, s * 0.85, s], i, r() * 3); }
  folk(kit, b, { at: [-3.0, 1.19, 0], turn: -kit.PI / 2, size: 0.74, coat: 0xb3261f, trousers: 0x2f6a3f, boots: 0x7a4a2c, hat: 0xb3261f, hatKind: 'elf', belt: 0x3a241a, scarf: 0xe7c35c, hem: 0.76, handL: [0.44, 1.7, 0.1], handR: [-0.3, 0.98, 0.2] });
}
