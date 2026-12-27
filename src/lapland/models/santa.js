import { folk } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'festive', name: 'Santa Claus', about: 'Waves when a train comes and holds the list in the other hand', color: 0xb01f1a };
export default function (kit) {
  const b = joined(kit, 'Santa');
  folk(kit, b, { size: 1.1, wide: 1.36, coat: 0xb01f1a, trousers: 0xb01f1a, boots: 0x1d1917, trim: 0xf6f2ea, belt: 0x1d1917, beard: 0xf6f2ea, hair: 0xf2eee6, hat: 0xb01f1a, hatKind: 'santa', mitts: 0x231d1a, hem: 0.58, handL: [0.55, 1.86, 0.12], handR: [-0.24, 1.12, 0.34],
    // The arm hangs down until a train is near. Then it goes up and waves.
    moves: { armL: [{ does: 'pose', when: 'no train', axis: 'z', angle: -1.75, seconds: 0.9, reach: 48, shadow: true }, { does: 'swing', when: 'train', axis: 'z', angle: 0.34, seconds: 0.95, reach: 48 }] } });
  b.box(0xf3ead2, [-0.2, 1.18, 0.5], [0.24, 0.5, 0.015], kit.finish.satin, [-0.35, 0, 0]);
  b.cyl(0xf3ead2, [-0.2, 0.93, 0.6], 0.035, 0.27, 'x', kit.finish.satin, 8);
  for (let i = 0; i < 6; i++) b.box(0x4a3a30, [-0.2, 1.34 - i * 0.055, 0.458 + i * 0.02], [0.16, 0.008, 0.01], kit.finish.matte);
}
