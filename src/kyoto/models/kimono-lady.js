import { person } from '../shared/people.js';
import { figure } from '../shared/crowd.js';
import { tone } from '../shared/skin.js';
export const info = { kind: 'person', type: 'local', name: 'Lady in kimono', about: 'Spring kimono with a flower in her hair', color: 0xd9a0ae, shades: [tone(0xd9a0ae, 0x000000, 0.28)], paints: [{ name: 'Sash', colors: [0x7d8f5a, tone(0x7d8f5a, 0xb02a3a, 0.6)] }] };
export default (kit) => person(kit, figure(kit, 'Lady in kimono'), { style: 'kimono', main: 0xd9a0ae, sash: 0x7d8f5a, pattern: 0xfaf0f0, bun: true, flower: 0xf3e6ea, purse: 0xb5563c, walk: true });
