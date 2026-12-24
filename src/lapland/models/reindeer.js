import { reindeer } from '../shared/reindeer.js';
export const info = { kind: 'person', name: 'Reindeer', about: 'Lapland reindeer with full antlers', color: 0x7a5a42 };
export default (kit) => { reindeer(kit, kit.batch('Reindeer'), {}); };
