import { reindeer } from '../shared/reindeer.js';
import { winter, present } from '../shared/winter.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', type: 'fun', name: "Santa's sleigh", about: 'Red and gold sleigh with four harnessed reindeer', color: 0xa8231d, paints: [{ name: 'Gold', color: 0xd9a63a }] };
export default function (kit) {
  const b = joined(kit, 'Sleigh'), F = winter(kit), { enamel, metal, satin, matte } = kit.finish, red = 0xa8231d, gold = 0xd9a63a;
  const Z = -3.4;
  // Runners that curl up in front
  for (const s of [-1, 1]) {
    const line = [];
    for (let i = 0; i <= 12; i++) line.push([s * 0.62, 0.06, Z - 1.5 + i * 0.25]);
    for (let i = 1; i <= 10; i++) { const a = (i / 10) * 4.2; line.push([s * 0.62, 0.06 + 0.42 * (1 - Math.cos(a)) * (1 - i * 0.03), Z + 1.5 + 0.42 * Math.sin(a) * (1 - i * 0.03) + 0.1]); }
    for (let i = 0; i < line.length - 1; i++) b.rod(gold, line[i], line[i + 1], 0.045, metal, 6);
    for (const z of [-1.1, -0.2, 0.8]) b.rod(gold, [s * 0.62, 0.08, Z + z], [s * 0.5, 0.52, Z + z], 0.035, metal, 5);
  }
  // Body: slices from back to front
  const slice = (z, floor, rim, half) => [[-half, rim, Z + z], [-half * 0.92, floor + 0.12, Z + z], [-half * 0.6, floor, Z + z], [half * 0.6, floor, Z + z], [half * 0.92, floor + 0.12, Z + z], [half, rim, Z + z], [half * 0.9, rim, Z + z], [half * 0.8, floor + 0.2, Z + z], [-half * 0.8, floor + 0.2, Z + z], [-half * 0.9, rim, Z + z]];
  const cuts = [[-1.55, 0.75, 1.95, 0.62], [-1.35, 0.55, 1.8, 0.72], [-0.8, 0.48, 1.4, 0.76], [0, 0.48, 1.05, 0.76], [0.8, 0.52, 1.15, 0.72], [1.35, 0.75, 1.5, 0.62], [1.6, 1.1, 1.75, 0.5]];
  b.add(kit.loft(cuts.map((q) => slice(...q)), 0xffffff), red, [0, 0, 0], [1, 1, 1], enamel);
  for (const s of [-1, 1]) for (let i = 0; i < cuts.length - 1; i++) b.rod(gold, [s * cuts[i][3], cuts[i][2], Z + cuts[i][0]], [s * cuts[i + 1][3], cuts[i + 1][2], Z + cuts[i + 1][0]], 0.045, metal, 6);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.ring(gold, [s * 0.77, 0.88, Z - 0.7 + i * 0.62], 0.16, 0.025, 'x', metal);
  b.round(0x5c1a22, [0, 0.95, Z + 0.1], [1.25, 0.2, 0.6], 0.08, satin);
  b.round(0x5c1a22, [0, 1.35, Z - 0.22], [1.25, 0.75, 0.16], 0.07, satin);
  // The sack
  const bag = (y, r, z = 0) => Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * kit.TAU, k = 1 + 0.06 * Math.sin(i * 2.6); return [Math.cos(a) * r * k, y, Z - 0.95 + z + Math.sin(a) * r * 0.85 * k]; });
  b.add(kit.loft([bag(0.65, 0.42), bag(0.9, 0.58), bag(1.35, 0.6), bag(1.75, 0.46), bag(1.95, 0.3), bag(2.05, 0.4), bag(2.0, 0.3)], 0xffffff), 0x7a4a2c, [0, 0, 0], [1, 1, 1], matte);
  for (let i = 0; i < 6; i++) present(kit, b, [Math.cos(i * 1.05) * 0.24, 1.95 + (i % 2) * 0.1, Z - 0.95 + Math.sin(i * 1.05) * 0.2], [0.28, 0.3, 0.28], i, i);
  for (const s of [-1, 1]) { b.rod(gold, [s * 0.55, 1.6, Z + 1.35], [s * 0.7, 2.0, Z + 1.5], 0.025, metal, 5); b.cyl(0xffffff, [s * 0.7, 1.85, Z + 1.55], 0.08, 0.2, 'y', F.lantern, 6); }
  // Two pairs of reindeer in harness
  for (const [z, k] of [[0.7, 0], [3.4, 1]]) for (const s of [-1, 1]) reindeer(kit, b, { at: [s * 0.55, 0, z], harness: 0xb3231d, red: k === 1 && s === 1, stride: s * 0.16, hide: [0x7a5a42, 0x8d6e54, 0x6a4c38, 0x9a8068][k * 2 + (s > 0 ? 1 : 0)] });
  b.rod(0x7d5233, [0, 0.72, Z + 1.5], [0, 0.95, 3.6], 0.04, satin, 6);
  for (const s of [-1, 1]) { b.rod(0x4a2a1c, [s * 0.3, 1.25, Z + 0.7], [s * 0.42, 1.3, 1.2], 0.014, satin, 4); b.rod(0x4a2a1c, [s * 0.42, 1.3, 1.2], [s * 0.42, 1.3, 3.9], 0.014, satin, 4); }
}
