import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
import { tone } from '../shared/skin.js';
export const info = { kind: 'person', type: 'traveler', name: 'Visitor with a camera', about: 'Photographing the cherry blossom', color: 0x6f8a78, paints: [{ name: 'Trousers', color: 0xb09a78 }, { name: 'Backpack', colors: [0x8a4a32, tone(0x8a4a32, 0, 0.3)] }, { name: 'Hair', color: 0x6a4a2e }] };
export default (kit) => person(kit, figure(kit, 'Visitor with a camera'), { main: 0x6f8a78, second: 0xb09a78, prop: 'camera', bag: 0x8a4a32, hat: 'sun', hair: 0x6a4a2e, shoes: 0xd8d4ca, stride: 0.08 });
