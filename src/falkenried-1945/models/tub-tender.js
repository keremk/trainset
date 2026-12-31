import { along, arch, ONE, dull } from '../shared/shapes.js';
import { gear } from '../shared/gear.js';
export const info = {
  kind: 'wagon', type: 'service', name: 'Tub tender', about: 'Round-bellied tender of the class 52, full of coal', color: 0x3b3f3e,
  length: 9.2, pivots: 4.6, axles: 4, axleSpan: 1.8, wheel: 0.5, gear: false,
};
export default function (kit) {
  const b = kit.batch('Tender'), { matte } = kit.finish, paint = dull(kit), steel = paint, satin = paint, blackIron = paint, body = 0x3b3f3e, black = 0x1b1b1b, r = kit.random(3);
  gear(kit, info);
  const belly = arch(1.42, -1.1, 14, 1.95);
  b.add(along(kit, [...belly, [-1.42, 2.7], [-1.1, 3.05], [1.1, 3.05], [1.42, 2.7]], 7.7), body, [0, 0, 0], ONE, paint);
  for (const x of [-3.86, 3.86]) b.box(black, [x, 1.05, 0], [0.2, 0.4, 2.5], satin);
  b.box(black, [0, 0.95, 0], [7.6, 0.22, 0.7], blackIron);
  for (const s of [-1, 1]) {
    for (const z of [-0.87, 0.87]) { b.cyl(black, [s * 4.15, 1.05, z], 0.1, 0.5, 'x', blackIron, 12); b.cyl(0x4b4843, [s * 4.5, 1.05, z], 0.23, 0.06, 'x', steel, 18); }
    // Coal boards
    b.box(body, [0.6, 3.3, s * 1.14], [5.6, 0.62, 0.05], paint);
    for (const x of [-2, -0.7, 0.6, 1.9, 3.2]) b.box(body, [x, 3.3, s * 1.18], [0.08, 0.62, 0.06], paint);
    for (const x of [-3, -1, 1, 3]) b.box(0x2c302f, [x, 2.32, s * 1.425], [0.05, 0.75, 0.02], satin);
    kit.sign(b, 'DR  Bw FALKENRIED', [0.2, 2.42, s * 1.435], [3.2, 0.3], { ink: '#d8d2bd', back: 'none', turn: s > 0 ? 0 : Math.PI });
    b.rod(0x5a5751, [-3.8, 1.5, s * 1.46], [-3.8, 2.7, s * 1.46], 0.02, steel, 5);
    for (const y of [1.4, 1.8, 2.2, 2.6]) b.box(black, [-3.6, y, s * 1.46], [0.4, 0.04, 0.1], satin);
  }
  for (const x of [-2.2, 3.4]) b.box(body, [x, 3.3, 0], [0.05, 0.62, 2.3], paint);
  b.ball(0x161617, [0.6, 3.1, 0], [2.7, 0.75, 1.1], matte);
  for (let i = 0; i < 90; i++) {
    const u = r() * 2 - 1, v = r() * 2 - 1;
    b.ball(i % 3 ? 0x141415 : 0x242425, [0.6 + u * 2.6, 3.2 + 0.62 * Math.sqrt(Math.max(0, 1 - 0.7 * u * u - 0.7 * v * v)), v * 1.02], [0.14 + r() * 0.12, 0.12, 0.16], matte, [r() * 6, r() * 6, 0]);
  }
  b.cyl(black, [-3, 3.12, 0], 0.42, 0.16, 'y', satin, 20);
  b.box(0x6b5636, [-2.7, 3.2, 0.8], [1.6, 0.1, 0.08], matte); b.rod(0x55524e, [-3.6, 3.16, -0.8], [-1.8, 3.2, -0.7], 0.03, steel, 5);
  b.cyl(0xffe9bd, [-3.98, 1.75, 0.8], 0.12, 0.05, 'x', kit.finish.warm, 14);
}
