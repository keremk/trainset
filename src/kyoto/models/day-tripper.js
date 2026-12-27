import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
import { tone } from '../shared/skin.js';
export const info = { kind: 'person', type: 'traveler', name: 'Day tripper', about: 'Sun hat, backpack and good shoes for a long walk', color: 0x9aa7a0, paints: [{ name: 'Trousers', color: 0x8c7f68 }, { name: 'Backpack', colors: [0x2f3a52, tone(0x2f3a52, 0, 0.3)] }, { name: 'Hair', color: 0x6a4a2e }] };
export default (kit) => person(kit, figure(kit, 'Day tripper'), { main: 0x9aa7a0, second: 0x8c7f68, bag: 0x2f3a52, hat: 'sun', hair: 0x6a4a2e, shoes: 0xd8d4ca, walk: true });
