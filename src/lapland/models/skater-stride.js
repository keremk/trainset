import { folk, knit } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
import { onSkates } from '../shared/motion.js';
export const info = { kind: 'person', type: 'sport', name: 'Skater in full stride', about: 'Pushes off to the left and to the right', color: 0x2f7a5a, paints: [{ name: 'Hat', colors: knit(0xf1ece0) }, { name: 'Scarf', color: 0xb3261f }, { name: 'Trousers', color: 0x23252c }] };
export default (kit) => onSkates(kit, joined(kit, 'Skater in full stride'), 'push', { coat: 0x2f7a5a, hat: 0xf1ece0, scarf: 0xb3261f, trousers: 0x23252c, longHair: false });
