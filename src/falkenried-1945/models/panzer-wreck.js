import { panzer } from '../shared/armour.js';
export const info = { kind: 'building', footprint: [6.142, 7.627], type: 'wagon', name: 'Knocked-out Panzer IV', about: 'Lost a track and burnt out', color: 0x3a2c22 };
export default function (kit) {
  const b = kit.batch('Panzer wreck');
  b.stamp([0, 0, 0], -Math.PI / 2, () => panzer(kit, b, { wreck: true }));
  kit.smoke([0, 2.4, 0.6], { size: 1.3, height: 12, drift: 5, seconds: 9, puffs: 24, color: 0x2b2826 });
}
