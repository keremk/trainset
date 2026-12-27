import { folk, knit } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
import { onSkates } from '../shared/motion.js';
export const info = { kind: 'person', type: 'sport', name: 'Skater on one leg', about: 'One long glide all the way round', color: 0x7a2f58, paints: [{ name: 'Hat', colors: knit(0xf1ece0) }, { name: 'Scarf', color: 0xe7c35c }, { name: 'Trousers', color: 0x23252c }] };
export default (kit) => onSkates(kit, joined(kit, 'Skater on one leg'), 'glide', { coat: 0x7a2f58, hat: 0xf1ece0, scarf: 0xe7c35c, trousers: 0x23252c, longHair: true });
