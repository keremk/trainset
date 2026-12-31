import { sherman } from '../shared/armour.js';
export const info = { kind: 'building', type: 'wagon', name: 'M4 Sherman tank', about: 'US medium tank with sandbags on its nose', color: 0x575b3c };
export default function (kit) {
  const b = kit.batch('Sherman');
  b.stamp([0, 0, 0], -Math.PI / 2, () => sherman(kit, b, { fire: true }));
}
