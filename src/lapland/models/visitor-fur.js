import { folk } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'local', name: 'Visitor with a fur hat', about: 'Holds a gingerbread heart', color: 0x4c5b3a };
export default function (kit) {
  const b = joined(kit, 'Visitor'), { matte, satin } = kit.finish;
  folk(kit, b, { size: 1.05, wide: 1.08, coat: 0x4c5b3a, trousers: 0x2f2a28, hat: 0x5a4636, hatKind: 'fur', scarf: 0x2f5f8a, skin: 0x8d5f42, hair: 0x1f1712, mitts: 0x2b2a2e, hem: 0.66, handL: [0.16, 1.2, 0.32], handR: [-0.32, 0.88, 0.05], footL: [0.14, 0, 0.06], footR: [-0.13, 0, -0.06] });
  for (const s of [-1, 1]) b.ball(0x8a4f28, [0.16 + s * 0.05, 1.36, 0.38], [0.075, 0.08, 0.02], matte, [0, 0, s * 0.5]);
  b.ball(0x8a4f28, [0.16, 1.3, 0.38], [0.06, 0.09, 0.02], matte);
  b.ring(0xf6f2ea, [0.16, 1.34, 0.4], 0.05, 0.009, 'z', satin);
}
