import { cabin } from '../shared/cabin.js';
export const info = { kind: 'building', type: 'home', name: 'Log chalet', about: 'Honey-colored logs, a loft balcony and a woodpile', color: 0x8a5c39, paints: [{ name: 'Frames', color: 0x9c2b22 }] };
export default (kit) => { cabin(kit, { seed: 1 }); };
