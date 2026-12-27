import { centered, joined } from '../shared/joined.js';
import { buckboard } from '../shared/wagons.js';
export const info = {
  kind: 'building', type: 'wagon',
  name: 'Hay wagon',
  about: 'Two horses and the first hay of the summer',
  color: 0x6d4a30,
  paints: [{ name: 'Wheels', color: 0x8a4a2a }, { name: 'Shirt', color: 0x9a4a38 }],
};
export default (kit) => centered(joined(kit, 'Hay wagon'), (b) => buckboard(kit, b, { cargo: 'hay', color: 0x6d4a30, wheels: 0x8a4a2a, single: false, driver: { shirt: 0x9a4a38, vest: 0, hat: 0xc2a468 } }), 1.15);
