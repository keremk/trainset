import { centered, joined } from '../shared/joined.js';
import { medicine } from '../shared/wagons.js';
export const info = {
  kind: 'building', type: 'wagon',
  name: 'Medicine show',
  about: 'Dr. Bell praises his elixir from the stage',
  color: 0x3f6b62,
  paints: [{ name: 'Canvas', color: 0xe9dcb4 }, { name: 'Wheels', color: 0x8a3b26 }, { name: 'Coat', color: 0x6b2f3a }],
};
export default (kit) => centered(joined(kit, 'Medicine show'), (b) => medicine(kit, b), 1.23, -1.07);
