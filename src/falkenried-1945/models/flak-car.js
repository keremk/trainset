import { camo, soldier, sandbags, dull, planks } from '../shared/shapes.js';
import { gear } from '../shared/gear.js';
export const info = {
  kind: 'wagon', type: 'freight', name: 'Flak wagon', about: 'Quadruple 20 mm guns behind sandbags guard the train', color: 0x5e3024,
  length: 10, pivots: 4.8, axles: 2, axleSpan: 4.8, wheel: 0.5, gear: false,
};
export default function (kit) {
  const b = kit.batch('Flak wagon'), f = { ...kit.finish, satin: dull(kit), blackIron: dull(kit), steel: dull(kit), boards: planks(kit) }, m = camo(kit), body = 0x5e3024, iron = 0x26241f, c = 0xa28f5e;
  gear(kit, info);
  b.box(iron, [0, 1.02, 0], [9, 0.26, 2.4], f.blackIron);
  for (let i = 0; i < 30; i++) b.box(i % 4 ? 0x5a4632 : 0x4a392a, [-4.36 + i * 0.3, 1.2, 0], [0.285, 0.08, 2.8], f.boards);
  for (const s of [-1, 1]) {
    for (const z of [-0.87, 0.87]) { b.cyl(iron, [s * 4.72, 1.05, z], 0.1, 0.4, 'x', f.blackIron, 12); b.cyl(0x4b4843, [s * 4.94, 1.05, z], 0.23, 0.06, 'x', f.steel, 18); }
    for (let k = 0; k < 2; k++) kit.wall(b, body, [0, 1.36 + k * 0.24, s * 1.38], [9, 0.21, 0.06], f.boards);
    for (const x of [-4.2, -2.1, 0, 2.1, 4.2]) b.box(0x3b231b, [x, 1.42, s * 1.43], [0.09, 0.55, 0.05], f.satin);
    for (const x of [-2.4, 2.4]) { b.box(iron, [x, 0.72, s * 1.02], [0.24, 0.5, 0.14], f.blackIron); b.box(iron, [x, 0.95, s * 1.02], [1.3, 0.09, 0.1], f.blackIron); }
  }
  b.stamp([0, 1.24, 0], 0, () => {
    sandbags(kit, b, [[-2.3, -1.05], [2.3, -1.05]], 3, 3); sandbags(kit, b, [[-2.3, 1.05], [2.3, 1.05]], 3, 4);
    sandbags(kit, b, [[-2.4, -0.9], [-2.4, 0.9]], 3, 5); sandbags(kit, b, [[2.4, -0.9], [2.4, 0.9]], 3, 6);
    b.cyl(c, [0, 0.18, 0], 0.75, 0.3, 'y', m, 18, 0.6);
    b.move({ does: 'sway', at: [0, 0.3, 0], axis: 'y', angle: 0.5, seconds: 15 }, () => {
      b.cyl(c, [0, 0.5, 0], 0.4, 0.5, 'y', m, 16);
      for (const z of [-0.4, 0.4]) b.box(c, [0, 0.95, z], [0.7, 0.7, 0.08], m);
      b.stamp([0.1, 1.2, 0], [0, 0, 0.5], () => {
        for (const z of [-0.32, 0.32]) for (const y of [-0.16, 0.16]) {
          b.box(0x2a2a2c, [0.1, y, z], [0.9, 0.13, 0.11], f.blackIron); b.rod(0x2a2a2c, [0.5, y, z], [1.95, y, z], 0.03, f.blackIron, 7);
          b.cyl(0x2a2a2c, [1.95, y, z], 0.05, 0.16, 'x', f.blackIron, 8, 0.03);
        }
      });
      b.box(c, [0.75, 0.95, 0.68], [0.03, 1.1, 0.6], m, [0, 0.2, 0.2]); b.box(c, [0.75, 0.95, -0.68], [0.03, 1.1, 0.6], m, [0, -0.2, 0.2]);
      b.box(0x2e2c22, [-0.6, 0.62, 0], [0.35, 0.07, 0.4], f.matte);
      b.ball(0x59614f, [-0.55, 0.98, 0], [0.16, 0.3, 0.22], f.matte); b.ball(0xc99a78, [-0.5, 1.37, 0], [0.1, 0.12, 0.09], f.matte); b.ball(0x3f463e, [-0.52, 1.44, 0], [0.15, 0.115, 0.135], f.matte);
      b.rod(0x4c514b, [-0.5, 0.7, 0.12], [0.05, 0.45, 0.16], 0.08, f.matte, 6); b.rod(0x4c514b, [-0.5, 0.7, -0.12], [0.05, 0.45, -0.16], 0.08, f.matte, 6);
    });
    b.stamp([-1.6, 0, 0.45], 1.2, () => soldier(kit, b, { side: 'de', pose: 'carry', weapon: 'none' }));
    b.stamp([1.7, 0, -0.4], 0.6, () => soldier(kit, b, { side: 'de', pose: 'point', weapon: 'none' }));
  });
  b.stamp([-3.6, 1.24, 0.1], -0.8, () => soldier(kit, b, { side: 'de', pose: 'stand' }));
  for (const [x, z] of [[3.3, 0.6], [3.3, -0.5], [4, 0.1]]) b.box(0x57604c, [x, 1.44, z], [0.55, 0.4, 0.4], f.matte, [0, x + z, 0]);
}
