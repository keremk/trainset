import { person } from '../shared/people.js';
export const info = { kind: 'person', name: 'Visitor with a camera', about: 'Photographing the cherry blossom', color: 0x6f8a78, paints: [{ name: 'Trousers', color: 0xb09a78 }] };
export default (kit) => { const b = kit.batch('Visitor with a camera'); person(kit, b, { main: 0x6f8a78, second: 0xb09a78, prop: 'camera', bag: 0x8a4a32, hat: 'sun', hair: 0x6a4a2e, shoes: 0xd8d4ca }); };
