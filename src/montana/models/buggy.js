import { centered, joined } from '../shared/joined.js';
import { buckboard } from '../shared/wagons.js';
export const info = {
  kind: 'building', type: 'wagon',
  name: 'Buggy',
  about: 'A couple in their Sunday best out for a drive',
  color: 0x1f2a26,
  paints: [{ name: 'Wheels', color: 0x8f2b1f }, { name: 'Dress', color: 0x7f8fa8 }],
};
export default (kit) => centered(joined(kit, 'Buggy'), (b) => buckboard(kit, b, { color: 0x1f2a26, wheels: 0x8f2b1f, coats: [0x2b211c], driver: { hat: 0, bowler: 0x2b2825, coat: 0x3a3a40, shirt: 0xeee7d8, bandana: 0 }, woman: { dress: 0x7f8fa8, trim: 0xf3ecdb, hat: 0xe3cf9a, left: 'clasp', right: 'clasp' } }), 1.39);
