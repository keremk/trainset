import { folk, knit } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
import { onSkates } from '../shared/motion.js';
export const info = { kind: 'person', type: 'sport', name: 'Skater', about: 'Round the rink with both hands free', color: 0xd9a13a, paints: [{ name: 'Hat', colors: knit(0x2f5f8a) }, { name: 'Scarf', color: 0xf1ece0 }, { name: 'Trousers', color: 0x23252c }] };
export default (kit) => onSkates(kit, joined(kit, 'Skater'), 'easy', { coat: 0xd9a13a, hat: 0x2f5f8a, scarf: 0xf1ece0, trousers: 0x23252c, longHair: true });
