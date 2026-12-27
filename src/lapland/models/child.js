import { folk } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'person', type: 'local', name: 'Child', about: 'Jumps for joy in a snowsuit', color: 0xd99a2c };
export default function (kit) {
  folk(kit, joined(kit, 'Child'), { size: 0.66, coat: 0xd99a2c, trousers: 0x3a4f86, hat: 0xb3261f, scarf: 0xb3261f, mitts: 0xb3261f, hem: 0.76, handL: [0.46, 1.72, 0.12], handR: [-0.44, 1.66, 0.16] });
}
