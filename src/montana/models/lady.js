import { lady } from '../shared/people.js';
export const info = {
  kind: 'person',
  name: 'Lady with a parasol',
  about: 'Long western dress with lace, a bustle and a flowered hat',
  color: 0x8c2f39,
  paints: [{ name: 'Lace', color: 0xefe4cc }],
};
export default function (kit) {
  lady(kit, kit.batch('Lady'), { dress: 0x8c2f39, trim: 0xefe4cc, hat: 0xd9c08a, parasol: 0xf1e6cf, left: 'parasol', right: 'down', hair: 0x5a3420 });
}
