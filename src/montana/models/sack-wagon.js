import { centered, joined } from '../shared/joined.js';
import { buckboard } from '../shared/wagons.js';
export const info = {
  kind: 'building', type: 'wagon',
  name: 'Wagon with flour sacks',
  about: 'An old farmer brings home a month of supplies',
  color: 0x4a5b48,
  paints: [{ name: 'Wheels', color: 0x8a4a2a }, { name: 'Shirt', color: 0x7d7048 }],
};
export default (kit) => centered(joined(kit, 'Wagon with flour sacks'), (b) => buckboard(kit, b, { cargo: 'sacks', color: 0x4a5b48, wheels: 0x8a4a2a, step: 0, driver: { shirt: 0x7d7048, hat: 0xb59a6c, beard: 0x8a8178, hair: 0x8a8178 } }), 1.39);
