import { home } from '../shared/homes.js';
export const info = { kind: 'building', name: 'Ryokan inn', about: 'Wide timber inn with an upper gallery and white entrance curtain', color: 0x573a27, paints: [{ name: 'Clay walls', color: 0xddd2ba }, { name: 'Roof tiles', color: 0x4f555a }] };
export default (kit) => home(kit, kit.batch('Ryokan inn'), 'machiya-inn');
