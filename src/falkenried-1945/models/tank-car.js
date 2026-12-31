import { panzer } from '../shared/armour.js';
import { dull, planks } from '../shared/shapes.js';
import { gear } from '../shared/gear.js';
export const info = {
  kind: 'wagon', type: 'freight', name: 'Heavy flat wagon with Panzer', about: 'Four-axle flat wagon with a chained Panzer IV', color: 0x4a2b22,
  length: 12.4, pivots: 7.4, axles: 4, axleSpan: 1.8, wheel: 0.47, gear: false,
};
export default function (kit) {
  const b = kit.batch('Tank wagon'), boards = planks(kit), satin = dull(kit), steel = satin, blackIron = satin, body = 0x4a2b22, iron = 0x26241f;
  gear(kit, info);
  b.box(iron, [0, 1.02, 0], [11.3, 0.28, 2.4], blackIron);
  for (let i = 0; i < 38; i++) b.box(i % 5 ? 0x5a4632 : 0x4a392a, [-5.5 + i * 0.297, 1.2, 0], [0.28, 0.08, 2.85], boards);
  for (const s of [-1, 1]) {
    b.box(body, [0, 1.06, s * 1.42], [11.3, 0.26, 0.07], satin);
    kit.sign(b, 'SSyms  Köln  4 612', [3.2, 1.06, s * 1.462], [2.4, 0.2], { ink: '#d8d2bd', back: 'none', turn: s > 0 ? 0 : Math.PI });
    for (const z of [-0.87, 0.87]) { b.cyl(iron, [s * 5.88, 1.05, z], 0.1, 0.4, 'x', blackIron, 12); b.cyl(0x4b4843, [s * 6.12, 1.05, z], 0.23, 0.06, 'x', steel, 18); }
    b.rod(iron, [-3.4, 0.62, s * 1.1], [3.4, 0.62, s * 1.1], 0.05, blackIron, 6);
    for (const x of [-1.8, 1.8]) b.rod(iron, [x, 0.62, s * 1.1], [x, 0.95, s * 1.1], 0.05, blackIron, 6);
    // Chains and wedges
    for (const [x1, x2] of [[-4.4, -2.7], [4.2, 2.6]]) b.rod(0x3a3936, [x1, 1.25, s * 1.3], [x2, 2.0, s * 0.9], 0.035, blackIron, 5);
    for (const x of [-2.75, 2.65]) b.box(0x6b5636, [x, 1.38, s * 1.1], [0.45, 0.3, 0.42], boards, [0, 0, 0.4 * Math.sign(x)]);
  }
  b.stamp([-0.3, 1.24, 0], [0, 0, 0], [0.92, 0.92, 0.92], () => panzer(kit, b, { start: 0.2 }));
}
