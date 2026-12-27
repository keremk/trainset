import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
import { tone } from '../shared/skin.js';
export const info = { kind: 'person', type: 'local', name: 'Couple in kimono', about: 'Walking the old street together', color: 0x8fa6b8, shades: [tone(0x8fa6b8, 0x000000, 0.28)], paints: [{ name: 'His robe', colors: [0x3d4650, tone(0x3d4650, 0x000000, 0.28)] }, { name: 'Sash', colors: [0xc9566a, tone(0xc9566a, 0xb02a3a, 0.6)] }] };
export default (kit) => {
  const b = figure(kit, 'Couple in kimono');
  b.stamp([-0.34, 0, 0], [0, 0.15, 0], [1, 1, 1], () => person(kit, b, { style: 'kimono', main: 0x8fa6b8, sash: 0xc9566a, pattern: 0xf4f0e6, bun: true, flower: 0xd6485a, purse: 0xd8c08a, walk: true }));
  b.stamp([0.34, 0, 0.05], [0, -0.1, 0], [1.05, 1.05, 1.05], () => person(kit, b, { style: 'kimono', long: true, main: 0x3d4650, sash: 0xb9ad94, walk: true }));
};
