import { cabin } from '../shared/cabin.js';
export const info = { kind: 'building', type: 'home', name: 'Red cabin', about: 'Small red cabin with white frames', color: 0x93291f, paints: [{ name: 'Frames', color: 0xf1ece0 }] };
export default (kit) => { cabin(kit, { seed: 7, w: 6.8, d: 6, h: 2.6, rise: 3.2, log: 0x93291f, trim: 0xf1ece0, door: 0x2f4f7d, balcony: false }); };
