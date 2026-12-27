import { centered, joined } from '../shared/joined.js';
import { stagecoach } from '../shared/wagons.js';
export const info = {
  kind: 'building', type: 'wagon',
  name: 'Stagecoach',
  about: 'Red Concord coach with four horses and the mail',
  color: 0x8f2b1f,
  paints: [{ name: 'Wheels', color: 0xc99a35 }, { name: 'Gold', color: 0xcfa24a }],
};
export default (kit) => centered(joined(kit, 'Stagecoach'), (b) => stagecoach(kit, b), 2.84);
