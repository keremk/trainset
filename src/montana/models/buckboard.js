import { centered, joined } from '../shared/joined.js';
import { buckboard } from '../shared/wagons.js';
export const info = {
  kind: 'building', type: 'wagon',
  name: 'Buckboard',
  about: 'Light wagon with one horse between the shafts',
  color: 0x6d4a30,
  paints: [{ name: 'Wheels', color: 0x8a4a2a }],
};
export default (kit) => centered(joined(kit, 'Buckboard'), (b) => buckboard(kit, b, { color: 0x6d4a30, wheels: 0x8a4a2a, driver: null, step: 0 }), 1.39);
