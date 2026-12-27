import { cabin } from '../shared/cabin.js';
export const info = { kind: 'building', type: 'home', name: 'Dark log chalet', about: 'Tarred logs with green frames under a low, wide roof', color: 0x5f4230, paints: [{ name: 'Frames', color: 0x2f5a3c }] };
export default (kit) => { cabin(kit, { seed: 4, w: 10, d: 7.6, rise: 3.1, log: 0x5f4230, trim: 0x2f5a3c, door: 0x9c2b22, roof: 0x3a3e45 }); };
