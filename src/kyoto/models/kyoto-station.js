import { grid, bar } from '../shared/roof.js';
import { skins, ink } from '../shared/skin.js';
import { city } from '../shared/city.js';
import { cushion, puff, leafSkin } from '../shared/leaf.js';
export const info = { kind: 'building', type: 'station', name: 'Kyoto Station', about: 'Glass and steel hall with a vaulted atrium, shops and a ticket office', color: 0x8b98a3, paints: [{ name: 'Stone panels', color: 0xb9b4a9 }, { name: 'Steel', color: 0x5d666d }] };
export default function (kit) {
  const b = kit.batch('Station'), S = skins(kit), C = city(kit), { satin, metal, matte } = kit.finish;
  const glass = 0x8b98a3, stone = 0xb9b4a9, steel = 0x5d666d, W = 42, D = 11;
  kit.wall(b, 0x8f8b83, [0, 0.1, 0.6], [W + 1.4, 0.2, D + 3.4], S.granite);
  // Two wings: glass between stone piers, with a parapet
  const wing = (x0, x1, h, floors) => {
    const w = x1 - x0, x = (x0 + x1) / 2;
    b.box(glass, [x, 0.2 + h / 2, 0], [w - 0.3, h, D - 0.5], C.curtain);
    b.box(stone, [x, h + 0.55, 0], [w + 0.2, 0.7, D + 0.2], C.panel);
    b.box(0x77736b, [x, h + 0.92, 0], [w - 0.5, 0.06, D - 0.5], matte);
    for (let f = 1; f < floors; f++) for (const z of [-1, 1]) b.box(steel, [x, 0.2 + (f * h) / floors, z * (D / 2 - 0.16)], [w, 0.26, 0.24], metal);
    const n = Math.round(w / 3.6);
    for (let i = 0; i <= n; i++) for (const z of [-1, 1]) b.box(i % 2 ? steel : stone, [x0 + (i * w) / n, 0.2 + h / 2, z * (D / 2 - 0.05)], [i % 2 ? 0.22 : 0.62, h, 0.42], i % 2 ? metal : C.panel);
    for (const s of [-1, 1]) if ((s < 0 && x0 < -W / 2 + 0.1) || (s > 0 && x1 > W / 2 - 0.1)) {
      b.box(stone, [s < 0 ? x0 : x1, 0.2 + h / 2, 0], [0.36, h, D], C.panel);
      for (let f = 0; f < floors; f++) for (const z of [-3, 0, 3]) kit.window(b, [(s < 0 ? x0 : x1) + s * 0.2, 1.9 + (f * h) / floors, z], [1.7, 1.5], { turn: (s * kit.PI) / 2, panes: [2, 1], frame: steel, sill: false });
    }
  };
  wing(-W / 2, -8, 9.6, 3);
  wing(8, W / 2, 8.2, 2);
  // Atrium: a tall glass front under a vaulted steel and glass roof
  const R = 8.2, h0 = 9.6, up = 4.6, arc = (u, z, r = 0) => { const a = kit.PI * (1 - u); return [Math.cos(a) * (R + r), h0 + Math.sin(a) * (up + r), z]; };
  b.add(grid(kit, (u, v) => arc(u, kit.mix(D / 2 + 1.5, -D / 2 - 0.6, v)), 28, 8, false), 0x9fb2be, [0, 0, 0], [1, 1, 1], C.vault);
  for (let i = 0; i <= 8; i++) { const z = kit.mix(D / 2 + 1.5, -D / 2 - 0.6, i / 8); b.add(bar(kit, Array.from({ length: 25 }, (_, k) => { const p = arc(k / 24, z, 0.02); return [p[0], p[1], p[2] + 0.0001 * k]; }), i % 8 ? 0.12 : 0.34, i % 8 ? 0.14 : 0.36), steel, [0, 0, 0], [1, 1, 1], metal); }
  for (let k = 0; k <= 12; k++) { const p = arc(k / 12, 0, 0.1); b.box(steel, [p[0], p[1], 0.45], [0.1, 0.1, D + 2.1], metal); }
  for (const z of [D / 2 + 0.1, -D / 2 - 0.1]) {
    const f = z > 0 ? 1 : -1;
    b.box(glass, [0, 0.2 + h0 / 2, z - f * 0.1], [R * 2 - 0.6, h0, 0.1], C.curtain);
    b.add(grid(kit, (u, v) => { const p = arc(u, z - f * 0.1, -0.1); return [p[0] * 1, kit.mix(h0, p[1], v), p[2]]; }, 24, 4, f < 0), glass, [0, 0, 0], [1, 1, 1], C.curtain);
    for (let i = -4; i <= 4; i++) { const x = i * 1.95, top = h0 + Math.sqrt(Math.max(0, 1 - (x / R) ** 2)) * up; b.box(steel, [x, (top + 0.2) / 2, z + f * 0.02], [i % 2 ? 0.12 : 0.24, top - 0.2, i % 2 ? 0.16 : 0.4], metal); }
    for (const y of [3.9, 6.4, 8.9, 11.2]) b.box(steel, [0, y, z + f * 0.06], [R * 2 * Math.min(1, Math.sqrt(Math.max(0, 1 - Math.max(0, (y - h0) / up) ** 2))) - 0.3, 0.16, 0.2], metal);
  }
  for (const x of [-R - 0.05, R + 0.05]) for (const z of [-1, 1]) b.box(stone, [x, 5.1, z * (D / 2 - 0.3)], [1.0, 10, 1.4], C.panel);
  // Entrance canopy, name in steel letters, clock
  b.box(0xdedbd2, [0, 3.7, D / 2 + 1.5], [17.5, 0.26, 3.1], satin);
  b.box(steel, [0, 3.7, D / 2 + 3.07], [17.7, 0.42, 0.12], metal);
  for (let i = -3; i <= 3; i++) b.box(0xfff1d0, [i * 2.4, 3.55, D / 2 + 1.6], [1.5, 0.03, 0.4], C.lamp);
  for (const x of [-8, -3, 3, 8]) { b.cyl(steel, [x, 1.95, D / 2 + 2.7], 0.13, 3.5, 'y', metal, 12); b.cyl(0x77736b, [x, 0.3, D / 2 + 2.7], 0.24, 0.24, 'y', S.granite, 12); }
  kit.sign(b, '京都駅', [-3.6, 4.72, D / 2 + 2.95], [5, 1.35], { ink: '#1d2836', back: 'none' });
  kit.sign(b, 'KYOTO STATION', [3.7, 4.45, D / 2 + 2.95], [8, 0.8], { ink: '#1d2836', back: 'none' });
  b.cyl(0xf5f3ea, [0, 8.05, D / 2 + 0.42], 0.95, 0.1, 'z', C.lamp, 32);
  b.ring(0x2c343b, [0, 8.05, D / 2 + 0.46], 0.96, 0.07, 'z', metal);
  for (let i = 0; i < 12; i++) b.box(0x20262b, [Math.sin((i * kit.PI) / 6) * 0.78, 8.05 + Math.cos((i * kit.PI) / 6) * 0.78, D / 2 + 0.49], [0.05, 0.15, 0.02], matte, [0, 0, (-i * kit.PI) / 6]);
  b.box(0x20262b, [-0.18, 8.2, D / 2 + 0.5], [0.07, 0.55, 0.02], matte, [0, 0, 0.9]); b.box(0x20262b, [0.02, 8.4, D / 2 + 0.51], [0.05, 0.75, 0.02], matte);
  // Automatic doors, posters, shops
  for (const x of [-5.8, -1.95, 1.95, 5.8]) for (const s of [-1, 1]) { b.box(0x2c343b, [x + s * 0.75, 1.45, D / 2 + 0.12], [1.42, 2.5, 0.06], metal); b.box(0xffffff, [x + s * 0.75, 1.45, D / 2 + 0.16], [1.28, 2.34, 0.05], C.lit); }
  const shop = [['お土産', 0x7a2c3a], ['きっぷ', 0x2f5f4a], ['珈琲', 0x5a3c26], ['弁当', 0xb0562a], ['書店', 0x2c4a6e], ['案内', 0x3b6a8a]];
  shop.forEach(([t, c], i) => { const x = i < 3 ? -18.4 + i * 4.1 : 10.2 + (i - 3) * 4.0; b.box(c, [x, 3.05, D / 2 + 0.72], [3.5, 0.62, 0.16], satin); kit.sign(b, t, [x, 3.05, D / 2 + 0.82], [2.3, 0.48], { ink: '#fff6e2', back: 'none' }); b.box(0xffffff, [x, 1.45, D / 2 + 0.02], [3.2, 2.3, 0.08], C.lit); b.box(c, [x, 2.6, D / 2 + 0.75], [3.5, 0.08, 1.0], S.cloth, [0.35, 0, 0]); for (const k of [-1, 1]) b.box(0x8a857a, [x + k * 1.2, 0.5, D / 2 + 0.6], [0.8, 0.6, 0.4], satin); });
  // Long shinkansen sign on the wing, spring banners
  b.box(0x1f3f8a, [14.6, 6.9, D / 2 + 0.28], [9.6, 1.0, 0.14], satin);
  kit.sign(b, '新幹線のりば  Shinkansen', [14.6, 6.9, D / 2 + 0.37], [8.8, 0.72], { ink: '#ffffff', back: 'none' });
  for (const x of [-17.6, -14, -10.4]) { b.box(0xf4dfe5, [x, 6.4, D / 2 + 0.45], [1.3, 4, 0.03], S.cloth); b.box(0xc9527a, [x, 4.55, D / 2 + 0.47], [1.3, 0.3, 0.02], S.cloth); [...'京の春'].forEach((t, i) => kit.sign(b, t, [x, 7.6 - i * 1.0, D / 2 + 0.49], [0.85, 0.85], { ink: '#a5385f', back: 'none' })); }
  // Roof plant: air handling, solar panels, skylights, aerials
  const r = kit.random(4);
  for (let i = 0; i < 5; i++) { const x = -19 + i * 2.2; b.round(0xa9aba6, [x, 11.05, -2.6], [1.7, 1.1, 1.5], 0.05, metal); b.cyl(0x4b4f50, [x, 11.63, -2.6], 0.5, 0.08, 'y', metal, 14); }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { b.box(0x1b2740, [9.7 + i * 2.8, 9.75, -3 + k * 2.4], [2.4, 0.06, 1.5], C.solar, [-0.35, 0, 0]); b.box(steel, [9.7 + i * 2.8, 9.4, -3.4 + k * 2.4], [2.2, 0.6, 0.06], metal); }
  for (const x of [-18, -11]) { b.cyl(0xc9c7c0, [x, 12.4, 2.4], 0.05, 3, 'y', metal, 6); for (let i = 0; i < 4; i++) b.box(0xc9c7c0, [x, 13 + i * 0.25, 2.4], [0.9 - i * 0.12, 0.03, 0.03], metal); }
  b.pipe(0x8c9092, [[-19.5, 10.7, 1], [-13, 10.7, 1], [-13, 10.7, 3.6]], 0.16, metal);
  for (let i = 0; i < 6; i++) b.box(0xb7b4aa, [-19.5 + r() * 10, 10.75, r() * 3], [0.5, 0.4, 0.4], satin);
  // Planters and bins in front
  for (const x of [-20, -12.4, 9.9, 20]) { b.box(0x8f8a80, [x, 0.45, D / 2 + 2.6], [1.8, 0.55, 0.8], S.granite); for (let i = 0; i < 3; i++) { const at = [x - 0.55 + i * 0.55, 0.86, D / 2 + 2.6]; cushion(kit, b, at, [0.42, 0.34, 0.4], [0x4f6a38, 0x6b8449], { n: 70, size: 0.15, seed: i }); b.add(puff(kit, 24, 0.3, 'petal', i + 2), [0xd58ba3, 0xe9b9c5, 0xc9587d][i], at, [0.46, 0.37, 0.43], leafSkin(kit)); } }
}
