// The houses of the old street and of the new quarter: one table of options, used by the model files and by landscape.js.
import { machiya } from './machiya.js';
import { house } from './house.js';
const list = {
  'house-brown': [house, { wall: 0xc9b28c, low: 0x7c614a, tile: 0x4c5a60, seed: 5, w: 9.2, d: 7, gable: 0.45, side: 1, car: 0xb9463a }],
  'house-cream': [house, { wall: 0xd9d0bd, low: 0x9a8468, tile: 0x50565b, seed: 3, brick: true, side: 1 }],
  'house-grey': [house, { wall: 0xc3c6c4, low: 0x6f757a, tile: 0x3f4550, seed: 8, w: 7.8, d: 7.8, gable: 0, side: -1, car: 0x6f8fa6 }],
  'machiya-home': [machiya, { wood: 0x4a3122, wall: 0xb98f55, tile: 0x5a6063, w: 5.4, d: 11.5, style: 'home', name: '', cloth: 0x54636b, lamp: '', seed: 5, vent: true }],
  'machiya-inn': [machiya, { wood: 0x573a27, wall: 0xddd2ba, tile: 0x4f555a, w: 9.6, d: 11.5, low: 3.2, high: 3, style: 'home', upper: 'gallery', cloth: 0xeee7d6, name: '宿', nameInk: '#2b2f3a', board: '東山旅館', lamp: '宿', seed: 6 }],
  'machiya-pottery': [machiya, { wood: 0x4b352a, wall: 0xe4dcc8, tile: 0x646a6d, w: 5.8, d: 10, high: 2.3, style: 'open', name: '陶', cloth: 0x2c3f63, board: '清水焼', flag: 0x2c4a72, goods: [0xe8e4d8, 0x35557a, 0x6d8fa8, 0xb9b3a2, 0x7d3f2c], seed: 8 }],
  'machiya-sweets': [machiya, { wood: 0x5a3a26, wall: 0xc7a26a, tile: 0x555b60, w: 7.2, d: 11, style: 'open', name: '甘', cloth: 0xe8dfcb, nameInk: '#7a2c22', board: '京菓子司', bench: true, parasol: true, seed: 3, vent: true }],
  'machiya-tea': [machiya, { wood: 0x3e2a20, wall: 0x7e4031, tile: 0x5d6266, w: 6.4, d: 10.5, low: 3, high: 2.7, style: 'tea', upper: 'blinds', cloth: 0x7b2f35, name: '祇', lamp: '花', seed: 4 }],
};
export function home(kit, b, name, change = {}) { const [draw, o] = list[name]; draw(kit, b, { ...o, ...change }); }
// Draws houses on their plots in one batch, so that a whole street costs as much as one house
export function terraceOf(kit, name, plots) { const b = kit.batch(name); for (const p of plots) { b.stamp([p.x, kit.y(p.x, p.z), p.z], [0, p.turn, 0], [1, 1, 1], () => home(kit, b, p.model, p.change)); kit.block(p.x, p.z, Math.max(p.width, p.depth) / 2 + 0.3); } }
