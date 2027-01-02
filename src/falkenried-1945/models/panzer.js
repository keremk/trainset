import { panzer } from '../shared/armour.js';
export const info = { kind: 'building', footprint: [3.426, 14.106], type: 'wagon', name: 'Panzer IV tank', about: 'German medium tank with side skirts and branches as camouflage', color: 0xa28f5e };
export default function (kit) {
  const b = kit.batch('Panzer');
  b.stamp([0, 0, 0], -Math.PI / 2, () => panzer(kit, b, { start: 0.4, fire: true }));
}
