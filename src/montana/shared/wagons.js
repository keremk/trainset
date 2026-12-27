// Horse-drawn traffic. Everything faces +z, the way it drives.
import { thing, wood } from './western.js';
import { horse } from './animals.js';
import { cowboy, lady } from './people.js';

const COATS = [0x6b3f22, 0x3a2a22, 0x8f6a45, 0x54331f, 0x9a8f82, 0x7a4a26];

function axle(b, kit, z, r, half, color, spokes = 12) {
  for (const s of [-1, 1]) thing.wheel(b, kit, [s * half, r, z], r, 'x', color, spokes, 0.06);
  b.rod(0x3a352f, [-half, r, z], [half, r, z], 0.045, kit.finish.satin, 6);
}

// Harnessed horses in front of a wagon. z is the middle of the first pair.
export function team(kit, b, z, { pairs = 1, single = false, coats = COATS, hands = [0, 1.7, 1], step = 1 } = {}) {
  const f = kit.finish.satin, last = z + (pairs - 1) * 2.75;
  for (let p = 0; p < pairs; p++)
    for (const s of single ? [0] : [-1, 1]) {
      const i = p * 2 + (s > 0 ? 1 : 0);
      b.stamp([s * 0.52, 0, z + p * 2.75], [0, 0, 0], 1, () => horse(kit, b, { coat: coats[i % coats.length], harness: true, saddle: false, step: step * (i % 2 ? 1 : -1), blaze: i % 3 ? 0 : 0xeee6d6, socks: i % 2 ? 0xd8cfbd : 0 }));
      b.rod(0x2d1d12, [s * 0.52 + 0.08, 1.68, last + 1.15], [hands[0], hands[1], hands[2]], 0.01, f, 4);
    }
  if (single) for (const s of [-1, 1]) b.rod(0x5b3f28, [s * 0.4, 0.72, z - 1.7], [s * 0.36, 1.05, z + 0.6], 0.035, f, 6);
  else {
    b.rod(0x5b3f28, [0, 0.62, z - 1.8], [0, 0.92, last + 0.9], 0.045, f, 6);
    for (let p = 0; p < pairs; p++) b.rod(0x5b3f28, [-0.75, 0.7, z - 1.2 + p * 2.75], [0.75, 0.7, z - 1.2 + p * 2.75], 0.035, f, 5);
  }
}

function load(kit, b, kind, y) {
  const { matte, boards } = kit.finish;
  if (kind === 'barrels') for (const [x, z] of [[-0.28, -0.95], [0.28, -0.95], [-0.28, -0.35], [0.28, -0.35]]) thing.barrel(b, kit, x, y, z, 0.86);
  if (kind === 'sacks') for (let i = 0; i < 12; i++) thing.sack(b, kit, i % 2 ? 0.26 : -0.26, y + Math.floor(i / 6) * 0.22, -1.05 + (i % 6 >> 1) * 0.45, i * 0.4);
  if (kind === 'crates') for (const [x, z, h, s] of [[-0.25, -0.9, 0, 0.6], [0.28, -0.8, 0, 0.5], [0, -0.3, 0, 0.8], [-0.1, -0.85, 0.5, 0.6]]) thing.crate(b, kit, x, y + h, z, s, 0.5, 0.5, h);
  if (kind === 'lumber') for (let i = 0; i < 15; i++) b.box([0xc09a62, 0xb08a54, 0xcaa872][i % 3], [-0.36 + (i % 5) * 0.18, y + 0.06 + Math.floor(i / 5) * 0.08, -0.7 + (i % 3) * 0.07], [0.165, 0.07, 3.4], boards);
  if (kind === 'hay') {
    b.ball(0xc4a349, [0, y + 0.55, -0.45], [0.98, 0.85, 1.45], matte);
    b.ball(0xb8963e, [0.2, y + 0.75, -0.9], [0.8, 0.7, 0.85], matte);
    for (let i = 0; i < 46; i++) b.rod(i % 2 ? 0xd6b862 : 0xa88735, [Math.cos(i * 2.4) * 0.9, y + 0.5 + 0.6 * Math.abs(Math.sin(i * 1.3)), -0.5 + Math.sin(i * 2.4) * 1.3], [Math.cos(i * 2.4) * 1.15, y + 0.35 + 0.6 * Math.abs(Math.sin(i * 1.3)), -0.5 + Math.sin(i * 2.4) * 1.55], 0.014, matte, 3);
  }
}

export function buckboard(kit, b, { color = 0x4a5b48, wheels = 0x8a4a2a, cargo = '', coats, single = true, driver = {}, woman = null, step = 1 } = {}) {
  const { satin, matte } = kit.finish, m = kit.finish.boards;
  axle(b, kit, 0.92, 0.48, 0.76, wheels, 10);
  axle(b, kit, -0.95, 0.6, 0.76, wheels);
  b.box(0x7d6a50, [0, 0.82, -0.05], [1.16, 0.07, 2.8], m);
  for (const s of [-1, 1]) {
    b.box(color, [s * 0.58, 0.99, -0.05], [0.05, 0.3, 2.8], satin);
    b.pipe(0x33312f, [[s * 0.45, 0.62, -1.4], [s * 0.45, 0.72, -0.95], [s * 0.45, 0.62, -0.5]], 0.025, satin);
  }
  b.box(color, [0, 0.99, -1.45], [1.16, 0.3, 0.05], satin);
  b.box(color, [0, 1.08, 1.38], [1.16, 0.5, 0.05], satin, [-0.25, 0, 0]);
  b.box(0x4d2d18, [0, 1.24, 0.5], [1.08, 0.08, 0.42], satin);
  b.box(0x4d2d18, [0, 1.48, 0.29], [1.08, 0.3, 0.05], satin, [-0.18, 0, 0]);
  for (const s of [-1, 1]) b.rod(0x33312f, [s * 0.45, 0.85, 0.5], [s * 0.45, 1.22, 0.5], 0.025, satin, 5);
  load(kit, b, cargo, 0.86);
  if (driver) b.stamp([woman ? 0.27 : 0, 1.34, 0.46], [0, 0, 0], 1, () => cowboy(kit, b, { legs: 'sit', left: 'rest', right: 'rest', gun: false, ...driver }));
  if (woman) b.stamp([-0.27, 1.28 - 0.62, 0.42], [0, 0, 0], 1, () => lady(kit, b, { seated: true, ...woman }));
  team(kit, b, 2.95, { single, coats, hands: [woman ? 0.27 : 0, 1.6, 0.8], step });
}

export function covered(kit, b, { color = 0x5f7272, canvas = 0xe6dcc4, chuck = false, horses = true, driver = true, coats } = {}) {
  const { satin, matte, boards } = kit.finish, red = 0x8a3b26;
  const cloth = kit.material({ roughness: 0.96, dress: { color: 'diffuseColor.rgb *= .84 + .24 * kNoise(kPos.xz * 1.6 + kPos.y); diffuseColor.rgb *= 1. - .18 * smoothstep(.5, .8, kNoise(kPos.zy * 2.3));' } });
  axle(b, kit, 1.35, 0.55, 0.86, red);
  axle(b, kit, -1.3, 0.72, 0.86, red, 14);
  b.box(color, [0, 1.12, 0], [1.24, 0.5, 3.7], boards);
  for (const s of [-1, 1]) for (const z of [-1.75, -0.9, 0, 0.9, 1.75]) b.box(0x4c4034, [s * 0.64, 1.12, z], [0.05, 0.54, 0.08], matte);
  b.box(0x3f3428, [0, 0.82, 0], [0.9, 0.14, 3.4], matte);
  const arc = (z, r, h) => {
    const p = (q) => Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return [Math.cos(a) * (r - q), 1.36 + Math.sin(a) * (h - q), z]; });
    return [...p(0), ...p(0.035).reverse()];
  };
  b.add(kit.loft([arc(-2.15, 0.86, 1.5), arc(-1.75, 0.76, 1.36), arc(-1.3, 0.72, 1.3), arc(-0.88, 0.76, 1.36), arc(-0.44, 0.72, 1.31), arc(0, 0.76, 1.36), arc(0.44, 0.72, 1.31), arc(0.88, 0.76, 1.36), arc(1.3, 0.72, 1.3), arc(1.75, 0.78, 1.38), arc(2.2, 0.9, 1.56)], 0xffffff), canvas, [0, 0, 0], [1, 1, 1], cloth);
  b.box(0x2b241d, [0, 1.75, -1.7], [1.25, 0.9, 0.03], matte);
  thing.barrel(b, kit, 0.98, 0.78, 0.1, 0.62);
  b.box(0x4d2d18, [0, 1.45, 1.92], [1.1, 0.07, 0.36], satin);
  if (chuck) {
    // Chuck box with drawers, a folding table and the cook's pots
    b.box(0x7d5c3a, [0, 1.6, -2.1], [1.2, 1.05, 0.5], boards);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { b.box(0x92704a, [-0.38 + i * 0.38, 1.3 + k * 0.32, -2.36], [0.34, 0.27, 0.03], boards); b.ball(0x2d2824, [-0.38 + i * 0.38, 1.3 + k * 0.32, -2.39], [0.02, 0.02, 0.02], satin); }
    b.box(0x92704a, [0, 1.06, -2.75], [1.2, 0.05, 0.8], boards);
    for (const s of [-1, 1]) b.rod(0x5b4530, [s * 0.5, 0, -3.05], [s * 0.5, 1.05, -3.05], 0.03, matte, 5);
    for (const [x, z, r, c] of [[-0.35, -2.75, 0.13, 0x2d2b29], [0.05, -2.85, 0.1, 0x3f5a6a], [0.38, -2.7, 0.12, 0xa9a59a]]) b.cyl(c, [x, 1.08 + r * 0.7, z], r, r * 1.4, 'y', satin, 12);
  }
  if (horses) {
    if (driver) b.stamp([0.2, 1.54, 1.9], [0, 0, 0], 1, () => cowboy(kit, b, { legs: 'sit', left: 'rest', right: 'rest', shirt: 0x8c5b3c, hat: 0x6f5a40, beard: 0x7c6a58, gun: false }));
    team(kit, b, 4.0, { pairs: 1, coats, hands: [0.2, 1.8, 2.25] });
  } else b.rod(0x5b3f28, [0, 0.6, 1.8], [0, 0.12, 4.6], 0.045, satin, 6);
}

// A covered wagon across, and the stage in front of it that faces -x
export function medicine(kit, b) {
  const { satin, boards, enamel } = kit.finish;
  covered(kit, b, { horses: false, color: 0x3f6b62, canvas: 0xe9dcb4 });
  b.stamp([-1.35, 0, -0.1], -Math.PI / 2, 1, () => {
    b.box(0x8a2f26, [0, 1.95, 0], [3.7, 1.05, 0.05], satin);
    b.box(0xd9b45a, [0, 1.95, 0.02], [3.55, 0.9, 0.03], satin);
    kit.sign(b, 'DR. BELL’S', [0, 2.17, 0.045], [2.1, 0.36], { ink: '#5a1d16', back: 'none' });
    kit.sign(b, 'WONDER ELIXIR', [0, 1.77, 0.045], [2.9, 0.36], { ink: '#1f3f3a', back: 'none' });
    b.box(0x8a7760, [0.2, 0.6, 1.1], [3.2, 0.1, 1.7], boards);
    for (const x of [-1.2, 0.2, 1.6]) thing.barrel(b, kit, x, 0, 1.1, 0.62);
    b.box(0x5b3b28, [1.2, 0.95, 1.1], [0.8, 0.6, 0.5], boards);
    for (let i = 0; i < 12; i++) b.cyl([0x2f5a48, 0x7a3a22, 0x35506b][i % 3], [0.88 + (i % 6) * 0.13, 1.36, 1 + Math.floor(i / 6) * 0.18], 0.035, 0.2, 'y', enamel, 8, 0.02);
    b.stamp([0.1, 0.65, 1.15], 0.1, 1, () => cowboy(kit, b, { hat: 0, bowler: 0x1f1c1a, coat: 0x6b2f3a, vest: 0x5b4a3a, trousers: 0x3a3a40, bandana: 0, shirt: 0xeee7d8, gun: false, moustache: 0x1f1714, left: 'up', right: 'hold' }));
  });
}

export function stagecoach(kit, b, { name = 'MONTANA STAGE LINE' } = {}) {
  const { satin, matte, paint, chrome } = kit.finish, red = 0x8f2b1f, gold = 0xcfa24a, leather = 0x3b2618;
  axle(b, kit, 1.42, 0.56, 0.86, 0xc99a35, 12);
  axle(b, kit, -1.22, 0.78, 0.86, 0xc99a35, 14);
  b.box(0xb98a30, [0, 0.72, 0.1], [0.16, 0.14, 3.4], satin);
  for (const s of [-1, 1]) {
    b.pipe(leather, [[s * 0.5, 1.05, 1.75], [s * 0.52, 0.8, 0.8], [s * 0.52, 0.74, 0], [s * 0.52, 0.82, -0.9], [s * 0.5, 1.1, -1.7]], 0.055, satin);
    for (const z of [1.7, -1.6]) b.rod(0xb98a30, [s * 0.5, 0.7, z], [s * 0.5, 1.12, z], 0.05, satin, 6);
  }
  // A body as round as an egg: belly, waist and shoulders
  const ring = (y, half, long) => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.42 * half, y, Math.sign(s) * Math.abs(s) ** 0.42 * long]; });
  b.add(kit.loft([ring(0.86, 0.42, 0.7), ring(0.98, 0.62, 0.98), ring(1.2, 0.72, 1.16), ring(1.48, 0.74, 1.2)], 0xffffff), red, [0, 0, 0], [1, 1, 1], paint);
  b.add(kit.loft([ring(1.48, 0.7, 1.14), ring(2.06, 0.7, 1.12)], 0xffffff), 0x1c1511, [0, 0, 0], [1, 1, 1], matte);
  b.add(kit.loft([ring(2.06, 0.74, 1.2), ring(2.22, 0.75, 1.21), ring(2.3, 0.7, 1.16), ring(2.32, 0.5, 0.9)], 0xffffff), red, [0, 0, 0], [1, 1, 1], paint);
  for (const s of [-1, 1]) {
    for (const z of [-1.0, -0.36, 0.36, 1.0]) b.box(red, [s * 0.71, 1.77, z], [0.07, 0.62, z * z > 0.5 ? 0.18 : 0.1], paint);
    for (const z of [-0.68, 0.68]) b.box(leather, [s * 0.73, 1.96, z], [0.03, 0.2, 0.52], matte);
    for (const y of [1.46, 2.08]) b.box(gold, [s * 0.755, y, 0], [0.02, 0.035, 1.9], satin);
    b.box(gold, [s * 0.755, 1.24, -0.36], [0.02, 0.5, 0.025], satin);
    b.box(gold, [s * 0.755, 1.24, 0.36], [0.02, 0.5, 0.025], satin);
    kit.sign(b, name, [s * 0.765, 2.17, 0], [1.9, 0.13], { ink: '#e8c46a', back: 'none', turn: (s * Math.PI) / 2 });
    kit.sign(b, 'U.S. MAIL', [s * 0.765, 1.25, 0], [0.6, 0.15], { ink: '#e8c46a', back: 'none', turn: (s * Math.PI) / 2 });
    b.cyl(gold, [s * 0.8, 1.95, 1.18], 0.07, 0.2, 'y', chrome, 8);
    b.rod(0x2a2622, [s * 0.66, 2.52, -1.0], [s * 0.66, 2.52, 0.75], 0.018, satin, 5);
    for (const z of [-1, -0.4, 0.2, 0.75]) b.rod(0x2a2622, [s * 0.66, 2.3, z], [s * 0.66, 2.52, z], 0.016, satin, 4);
  }
  // Boots, box seat, trunks on the roof
  b.box(leather, [0, 1.28, -1.55], [1.15, 0.85, 0.6], satin, [0.28, 0, 0]);
  b.box(red, [0, 1.35, 1.52], [1.1, 0.75, 0.6], paint, [-0.12, 0, 0]);
  b.box(leather, [0, 1.98, 1.42], [1.2, 0.12, 0.42], satin);
  b.box(leather, [0, 1.25, 2.0], [1.1, 0.06, 0.5], satin, [-0.5, 0, 0]);
  for (const [x, z, w, h, d, c] of [[-0.25, -0.65, 0.7, 0.36, 0.45, 0x5a3b24], [0.32, -0.3, 0.5, 0.3, 0.42, 0x7a4a2a], [-0.2, 0.05, 0.62, 0.42, 0.42, 0x3f4a45], [0.3, 0.45, 0.42, 0.24, 0.36, 0x8a6a42]]) {
    b.round(c, [x, 2.33 + h / 2, z], [w, h, d], 0.03, satin);
    b.box(gold, [x, 2.33 + h / 2, z], [0.05, h + 0.012, d + 0.012], satin);
  }
  b.stamp([0.28, 2.09, 1.42], [0, 0, 0], 1, () => cowboy(kit, b, { legs: 'sit', left: 'rest', right: 'rest', shirt: 0x7d7048, vest: 0x3b2c22, hat: 0xb59a6c, moustache: 0x8a8178, hair: 0x8a8178, gun: false }));
  b.stamp([-0.28, 2.09, 1.42], [0, 0, 0], 1, () => cowboy(kit, b, { legs: 'sit', left: 'hold', right: 'rest', shirt: 0x6b3a34, vest: 0x2b2825, hat: 0x3d3027, moustache: 0x2b1d14 }));
  b.rod(0x4a3020, [-0.5, 2.25, 1.75], [-0.1, 2.72, 1.6], 0.022, satin, 6);
  b.stamp([0.36, 1.72 - 0.75, -0.2], [0, 1.4, 0], 0.95, () => lady(kit, b, { dress: 0x4a5f78, trim: 0xefe4cc, hat: 0x6b3f3a, seated: true, left: 'clasp', right: 'clasp' }));
  team(kit, b, 3.55, { pairs: 2, hands: [0.28, 2.35, 1.8] });
}

export function baggageCart(kit, b, y = 0) {
  const { satin, matte, boards } = kit.finish, c = 0x35604f;
  for (const z of [-0.75, 0.75]) for (const s of [-1, 1]) thing.wheel(b, kit, [s * 0.52, y + 0.36, z], 0.36, 'x', 0x9a3226, 8, 0.05);
  b.box(0x7d6a50, [0, y + 0.76, 0], [1.05, 0.07, 2.3], boards);
  for (const z of [-1.12, 1.12]) { for (const x of [-0.46, 0, 0.46]) b.box(c, [x, y + 1.25, z], [0.06, 0.95, 0.06], satin); b.box(c, [0, y + 1.7, z], [1.05, 0.07, 0.07], satin); }
  for (const [x, h, z, w, t, d, k] of [[-0.18, 0, -0.6, 0.62, 0.42, 0.7, 0x5a3b24], [0.2, 0, 0.15, 0.55, 0.5, 0.65, 0x46513f], [-0.1, 0.44, -0.55, 0.5, 0.3, 0.5, 0x8a6a42], [0.05, 0, 0.8, 0.7, 0.34, 0.45, 0x6b3a2a]]) {
    b.round(k, [x, y + 0.8 + h + t / 2, z], [w, t, d], 0.03, satin);
    for (const s of [-0.3, 0.3]) b.box(0xb98f4a, [x, y + 0.8 + h + t / 2, z + s * d], [w + 0.012, t + 0.012, 0.035], satin);
  }
  b.rod(0x3a352f, [0, y + 0.5, 1.2], [0, y + 0.85, 2.05], 0.025, matte, 5);
}
