// The island platform with its roof, the glazed bridge over the tracks, and everything passengers use.
import { grid } from './roof.js';
import { skins, ink } from './skin.js';
import { city, drinks } from './city.js';
export function platformLife(kit, b, deck, bridgeX) {
  const S = skins(kit), C = city(kit), { satin, metal, matte } = kit.finish, y = deck.at(0, 0).y, z0 = deck.at(0, 0).z, zc = z0 - deck.depth / 2, half = deck.depth / 2;
  const X0 = -56, X1 = 40, white = 0xdedfda, steel = 0x7f888c;
  // Butterfly roof on Y-shaped posts, open at the eastern end
  const r0 = -55, r1 = 13, top = y + 4.3;
  for (let x = r0 + 2; x <= r1 - 1; x += 7.2) {
    if (Math.abs(x - bridgeX) < 4.6) continue;
    b.box(white, [x, y + 1.9, zc], [0.28, 3.8, 0.28], metal);
    for (const s of [-1, 1]) b.rod(white, [x, y + 3.1, zc], [x, top + 0.12, zc + s * (half - 1.2)], 0.09, metal, 6);
    b.box(steel, [x, y + 0.12, zc], [0.5, 0.24, 0.5], metal);
  }
  for (const s of [-1, 1]) {
    for (const [a, e] of [[r0, bridgeX - 3.9], [bridgeX + 3.9, r1]]) {
      const l = e - a, x = (a + e) / 2;
      b.box(0xc9cdca, [x, top + 0.02, zc + (s * half) / 2], [l, 0.1, half - 0.1], C.panel, [-s * 0.075, 0, 0]);
      b.box(white, [x, top + 0.2, zc + s * (half - 0.08)], [l, 0.3, 0.1], metal);
      for (let i = 0; i <= Math.round(l / 2.4); i++) b.box(0xb1b6b4, [a + i * 2.4 > e ? e : a + i * 2.4, top + 0.1, zc + (s * half) / 2], [0.07, 0.07, half - 0.2], metal, [-s * 0.075, 0, 0]);
      b.box(0xffffff, [x, top - 0.12, zc + s * half * 0.55], [l - 1, 0.05, 0.16], C.lamp);
    }
    // Low safety fence with gates where the doors stop
    const zf = zc + s * (half - 1.05);
    for (let x = X0 + 1; x < X1 - 1; x += 4) { b.box(0xf0f1ec, [x + 1.2, y + 0.66, zf], [2.4, 1.16, 0.12], satin); b.box(0x2a59a8, [x + 1.2, y + 1.16, zf], [2.42, 0.12, 0.14], satin); for (const k of [0.02, 2.38]) b.box(0x9ba2a3, [x + k, y + 0.66, zf], [0.1, 1.3, 0.2], metal); b.box(0xd9dbd7, [x + 3.2, y + 0.7, zf + s * 0.05], [1.5, 0.06, 0.05], metal); b.box(0xe2b93a, [x + 3.2, y + 0.013, zf - s * 0.4], [1.5, 0.016, 0.3], matte); }
  }
  // Platform numbers, departure boards, station names
  for (const x of [-48, -22, -4, 10]) for (const [s, no, line] of [[1, '11', 'のぞみ 225  東京 Tokyo  11:02'], [-1, '12', 'ひかり 507  新大阪 Osaka  11:06']]) {
    const z = zc + s * (half - 2.15);
    b.box(0x1a2026, [x, y + 3.05, z], [3.6, 0.62, 0.2], satin); for (const k of [-1.5, 1.5]) b.rod(0x9ba2a3, [x + k, y + 3.3, z], [x + k, top, z], 0.025, metal, 5);
    for (const f of [0, kit.PI]) { const o = f ? -1 : 1; b.box(0x2a59a8, [x - o * 1.42, y + 3.05, z + o * 0.105], [0.6, 0.52, 0.012], C.board); kit.sign(b, no, [x - o * 1.42, y + 3.05, z + o * 0.12], [0.44, 0.42], { ink: '#ffffff', back: 'none', turn: f }); kit.sign(b, line, [x + o * 0.36, y + 3.05, z + o * 0.12], [2.5, 0.3], { ink: '#ffb347', back: 'none', turn: f }); }
  }
  for (const x of [-42, -13, 4, 22, 34]) for (const f of [0, kit.PI]) {
    const o = f ? -1 : 1, z = zc;
    if (!f) { for (const k of [-1.35, 1.35]) b.box(0x9ba2a3, [x + k, y + 0.9, z], [0.09, 1.8, 0.09], metal); b.box(0xf6f6f1, [x, y + 1.55, z], [2.7, 1.0, 0.12], C.board); }
    b.box(0x2a59a8, [x, y + 1.17, z + o * 0.066], [2.7, 0.18, 0.01], satin);
    kit.sign(b, '京都', [x - 0.0, y + 1.76, z + o * 0.075], [1.0, 0.46], { ink: '#1a2333', back: 'none', turn: f }); kit.sign(b, 'Kyoto', [x, y + 1.42, z + o * 0.075], [0.9, 0.22], { ink: '#1a2333', back: 'none', turn: f });
  }
  // Benches, machines, kiosk, bins, clock
  for (const x of [-45, -29, -10, 1, 17, 26, 30.5]) for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { b.round([0x47719c, 0x47719c, 0x5e88ad, 0x47719c][i], [x - 0.9 + i * 0.6, y + 0.45, zc + s * 0.42], [0.5, 0.08, 0.44], 0.03, satin); b.round(0x47719c, [x - 0.9 + i * 0.6, y + 0.74, zc + s * 0.2], [0.5, 0.5, 0.07], 0.03, satin, [s * 0.14, 0, 0]); } b.box(0x8b9294, [x, y + 0.22, zc + s * 0.4], [2.2, 0.06, 0.08], metal); for (const k of [-0.9, 0.9]) b.box(0x8b9294, [x + k, y + 0.21, zc + s * 0.4], [0.07, 0.42, 0.4], metal); }
  for (const [x, list] of [[-51, [0xc43a32, 0x2d62a8, 0xe9e7e0]], [-17.8, [0xe9e7e0, 0xc43a32]], [12.4, [0x2d62a8, 0xe9e7e0, 0x3b7a55]]]) list.forEach((c, i) => { b.round(c, [x + i * 1.02, y + 0.93, zc], [0.98, 1.84, 0.72], 0.03, satin); for (const s of [-1, 1]) { b.box(0xffffff, [x + i * 1.02, y + 1.18, zc + s * 0.365], [0.84, 0.95, 0.02], C.vend); drinks(kit, b, [x + i * 1.02, y + 1.18, zc + s * 0.375], [0.78, 0.9], s); b.box(0x17191b, [x + i * 1.02, y + 0.35, zc + s * 0.365], [0.7, 0.2, 0.02], satin); } });
  b.box(0xe6e2d6, [-3.6 + 11, y + 1.35, zc], [5, 2.7, 2.6], C.panel); b.box(0x7a2c3a, [7.4, y + 2.55, zc], [5.3, 0.4, 2.95], satin);
  for (const s of [-1, 1]) { b.box(0xffffff, [7.4, y + 1.45, zc + s * 1.31], [4.4, 1.5, 0.05], C.lit); b.box(0x8a6a4a, [7.4, y + 0.5, zc + s * 1.42], [4.5, 0.8, 0.3], satin); kit.sign(b, '駅弁 Ekiben', [7.4, y + 2.55, zc + s * 1.49], [3, 0.3], { ink: '#fff3d8', back: 'none', turn: s < 0 ? kit.PI : 0 }); }
  for (const x of [-25, 15.4, 33]) for (let i = 0; i < 3; i++) b.round([0x4a7f5a, 0x4f6f9c, 0x8b8f90][i], [x + i * 0.46, y + 0.45, zc], [0.42, 0.88, 0.42], 0.05, satin);
  b.box(0x9ba2a3, [20, y + 1.6, zc], [0.1, 3.2, 0.1], metal); for (const s of [-1, 1]) { b.cyl(0xf8f7ef, [20, y + 3.4, zc + s * 0.1], 0.46, 0.05, 'z', C.lamp, 28); b.box(0x1c2226, [20.05, y + 3.5, zc + s * 0.14], [0.05, 0.28, 0.015], matte); b.box(0x1c2226, [20.1, y + 3.38, zc + s * 0.14], [0.24, 0.04, 0.015], matte); } b.ring(0x2c343b, [20, y + 3.4, zc], 0.47, 0.05, 'z', metal);
  // Lamps over the open end
  const spots = [];
  for (const x of [16, 24.5, 33, 39.4]) { b.cyl(white, [x, y + 2.4, zc], 0.07, 4.8, 'y', metal, 8); for (const s of [-1, 1]) { b.rod(white, [x, y + 4.7, zc], [x, y + 4.95, zc + s * 1.5], 0.045, metal, 6); b.round(0xffffff, [x, y + 4.92, zc + s * 1.6], [0.3, 0.09, 0.8], 0.03, C.lamp); } spots.push([x, y + 4.7, zc]); }
  for (const x of [-50, -28, -13, 2]) spots.push([x, y + 3.9, zc]);
  return spots;
}
// Glazed bridge from the hall over both tracks, with stairs to the platform and to the old town
export function overbridge(kit, b, deck, X, zs, zn, groundY) {
  const S = skins(kit), C = city(kit), { metal, satin } = kit.finish, f = 9.75, w = 6.8, h = 3.3, l = zs - zn, zc = (zs + zn) / 2, y = deck.at(0, 0).y, pz = deck.at(0, 0).z - deck.depth / 2;
  const glass = 0x8b98a3, frame = 0x5d666d, stone = 0xb9b4a9;
  b.box(frame, [X, f - 0.18, zc], [w + 0.3, 0.42, l], metal); b.box(0xc9cbc6, [X, f + h + 0.1, zc], [w + 0.5, 0.3, l + 0.3], C.panel); b.box(0x8a8f8f, [X, f + h + 0.32, zc], [w - 0.8, 0.16, l - 0.6], metal);
  for (const s of [-1, 1]) { b.box(glass, [X + (s * w) / 2, f + h / 2, zc], [0.1, h, l], C.curtain); for (let i = 0; i <= Math.round(l / 3); i++) b.box(frame, [X + s * (w / 2 + 0.05), f + h / 2, zn + (i * l) / Math.round(l / 3)], [0.16, h, 0.18], metal); for (const t of [0.1, 1.1, h]) b.box(frame, [X + s * (w / 2 + 0.06), f + t, zc], [0.14, 0.13, l], metal); }
  b.box(0x1f3f8a, [X + w / 2 + 0.14, f + 2.7, zc + 6], [0.06, 0.7, 9], satin); kit.sign(b, '京都駅 Kyoto Station', [X + w / 2 + 0.18, f + 2.7, zc + 6], [7.4, 0.52], { ink: '#ffffff', back: 'none', turn: kit.PI / 2 });
  // Pillars on the platform
  for (const s of [-1, 1]) { b.box(stone, [X + s * 2.4, (y + f) / 2 - 0.2, pz], [0.6, f - y - 0.4, 0.9], C.panel); b.box(frame, [X, f - 0.55, pz + s * 2.6], [w, 0.35, 0.4], metal); }
  // Stair to the platform: sloping glazed tube towards the east
  const sx = X + w / 2, ex = sx + 11.2, sw = 3.0, lerp = kit.mix;
  const quad = (z, flip) => grid(kit, (u, v) => [lerp(sx, ex, u), lerp(f, y, u) + v * lerp(h, 2.5, u), z], 12, 2, flip);
  for (const s of [-1, 1]) { b.add(quad(pz + (s * sw) / 2, s < 0), glass, [0, 0, 0], [1, 1, 1], C.curtain); b.add(quad(pz + s * (sw / 2 - 0.05), s > 0), glass, [0, 0, 0], [1, 1, 1], C.curtain); b.rod(frame, [sx, f + 1, pz + (s * sw) / 2], [ex, y + 1, pz + (s * sw) / 2], 0.05, metal, 6); }
  b.add(grid(kit, (u, v) => [lerp(sx - 0.2, ex + 0.5, u), lerp(f + h, y + 2.5, u), pz + lerp(sw / 2 + 0.2, -sw / 2 - 0.2, v)], 12, 2, false), 0xc9cbc6, [0, 0, 0], [1, 1, 1], C.panel);
  b.add(grid(kit, (u, v) => [lerp(sx - 0.2, ex + 0.5, u), lerp(f + h, y + 2.5, u) - 0.12, pz + lerp(sw / 2 + 0.2, -sw / 2 - 0.2, v)], 12, 2, true), 0xe4e6e1, [0, 0, 0], [1, 1, 1], C.panel);
  const n = 30; for (let i = 0; i < n; i++) b.box(0xa9a69c, [lerp(sx, ex, (i + 0.5) / n), lerp(f, y, (i + 0.5) / n) - 0.12, pz], [11.2 / n + 0.02, 0.22, sw - 0.1], S.granite);
  for (const e of [0, 1]) b.box(frame, [e ? ex + 0.1 : sx, (e ? y : f) + (e ? 1.25 : h / 2), pz + 0], [0.14, 0.12, sw], metal);
  // Tower on the old town side
  const tz = zn + 1.9, th = f + h + 0.9 - groundY;
  b.box(glass, [X, groundY + th / 2, tz], [w + 0.6, th, 3.7], C.curtain); b.box(stone, [X, groundY + th + 0.15, tz], [w + 1.1, 0.4, 4.2], C.panel); b.box(stone, [X, groundY + 0.15, tz], [w + 1, 0.4, 4.1], S.granite);
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(stone, [X + s * (w / 2 + 0.25), groundY + th / 2, tz + k * 1.7], [0.6, th, 0.5], C.panel);
  for (const s of [-1, 1]) { b.box(0x2c343b, [X + s * 0.72, groundY + 1.45, zn - 0.03], [1.36, 2.4, 0.06], metal); b.box(0xffffff, [X + s * 0.72, groundY + 1.45, zn - 0.07], [1.2, 2.2, 0.04], C.lit); }
  b.box(0xdedbd2, [X, groundY + 3.1, zn - 0.8], [5.4, 0.2, 1.7], satin); kit.sign(b, '京都駅 八条口', [X, groundY + 3.55, zn - 0.5], [3.8, 0.6], { ink: '#1d2836', back: 'none', turn: kit.PI });
}
