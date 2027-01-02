import { sherman } from '../shared/armour.js';
export const info = { kind: 'building', footprint: [2.872, 10.736], type: 'wagon', name: 'Burnt-out Sherman', about: 'Hit on the road into town, still smoking', color: 0x3a2c22 };
export default function (kit) {
  const b = kit.batch('Sherman wreck');
  b.stamp([0, 0, 0], -Math.PI / 2, () => sherman(kit, b, { wreck: true }));
  kit.smoke([0, 2.6, -0.4], { size: 1.6, height: 15, drift: 6, seconds: 9, puffs: 30, color: 0x24211f });
}
