import { person } from '../shared/people.js';
export const info = { kind: 'person', name: 'Lady in kimono', about: 'Spring kimono with a flower in her hair', color: 0xd9a0ae, paints: [{ name: 'Sash', color: 0x7d8f5a }] };
export default (kit) => { const b = kit.batch('Lady in kimono'); person(kit, b, { style: 'kimono', main: 0xd9a0ae, sash: 0x7d8f5a, pattern: 0xfaf0f0, bun: true, flower: 0xf3e6ea, purse: 0xb5563c }); };
