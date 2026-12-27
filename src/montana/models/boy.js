import { joined } from '../shared/joined.js';
import { child } from '../shared/people.js';
export const info = {
  kind: 'person', type: 'local',
  name: 'Boy with a hoop',
  about: 'Rolls it down Main Street all afternoon',
  color: 0x6b7f96,
  paints: [{ name: 'Hoop', color: 0x9a7c54 }],
};
export default function (kit) {
  const b = joined(kit, 'Boy with a hoop');
  child(kit, b, { girl: false, color: 0x6b7f96 });
  b.ring(0x9a7c54, [0.42, 0.36, 0.1], 0.35, 0.02, 'x', kit.finish.matte);
}
