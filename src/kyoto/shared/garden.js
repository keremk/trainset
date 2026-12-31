// Things of gardens, shrines and temple yards. Each draws one object at 0, 0, 0 for kit.repeat.
import { skins, ink } from './skin.js';
import { bar, roof } from './roof.js';
import { cushion, puff, leafSkin } from './leaf.js';
export function torii(kit, b, w = 2.2, h = 2.9, r = 0.13) {
  const S = skins(kit), red = 0xb23c22;
  for (const s of [-1, 1]) { b.rod(red, [s * (w / 2 + 0.06), 0.3, 0], [s * w / 2 * 0.96, h, 0], r, S.lacquer, 10); b.cyl(0x1d1a19, [s * (w / 2 + 0.06), 0.18, 0], r * 1.25, 0.42, 'y', S.lacquer, 10); }
  b.box(red, [0, h * 0.8, 0], [w * 1.22, r * 1.7, r * 1.1], S.lacquer);
  const line = (k, y) => Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return [u * w * k, y + 0.1 * u * u * h * 0.35, 0]; });
  b.add(bar(kit, line(0.7, h), r * 1.7, r * 1.6), red, [0, 0, 0], [1, 1, 1], S.lacquer);
  b.add(bar(kit, line(0.76, h + r * 1.6), r * 2.2, r * 1.1), 0x1d1a19, [0, 0, 0], [1, 1, 1], S.lacquer);
  b.box(red, [0, h * 0.9, 0], [r * 1.4, h * 0.2, r], S.lacquer);
}
export function lamp(kit, b, h = 1.9) {
  const S = skins(kit), g = S.granite, c = 0x9d998c;
  b.cyl(c, [0, 0.1, 0], 0.42, 0.2, 'y', g, 6, 0.38); b.cyl(c, [0, 0.28, 0], 0.3, 0.18, 'y', g, 10, 0.18);
  b.cyl(c, [0, h * 0.36, 0], 0.13, h * 0.4, 'y', g, 10); b.cyl(c, [0, h * 0.36, 0], 0.17, 0.08, 'y', g, 10);
  b.cyl(c, [0, h * 0.6, 0], 0.18, 0.16, 'y', g, 6, 0.36); b.box(0xffd9a0, [0, h * 0.72, 0], [0.3, h * 0.13, 0.3], S.lantern);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(c, [x * 0.17, h * 0.72, z * 0.17], [0.09, h * 0.15, 0.09], g);
  b.cyl(c, [0, h * 0.85, 0], 0.5, h * 0.13, 'y', g, 6, 0.14); b.ball(c, [0, h * 0.95, 0], [0.12, 0.16, 0.12], g);
}
export function bamboo(kit, b, seed) {
  const r = kit.random(seed), S = skins(kit), leaf = kit.finish.matte;
  for (let i = 0; i < 5; i++) {
    const a = r() * 6.28, d = 0.3 + r() * 0.9, h = 8 + r() * 4.5, x = Math.cos(a) * d, z = Math.sin(a) * d, lx = (r() - 0.5) * 1.5, lz = (r() - 0.5) * 1.5, c = [0x7f9a4e, 0x6f8c45, 0x94a65a][i % 3];
    const p = (u) => [x + lx * u * u, h * u, z + lz * u * u];
    let q = p(0);
    for (let k = 1; k <= 5; k++) { const n = p(k / 5); b.rod(c, q, n, 0.055 - k * 0.007, kit.finish.satin, 5); b.cyl(0xb7bd8a, n, 0.06 - k * 0.006, 0.03, 'y', kit.finish.satin, 5); q = n; }
    for (let k = 0; k < 9; k++) { const u = 0.42 + 0.6 * r(), n = p(Math.min(1.02, u)), t = r() * 6.28, e = (0.3 + r() * 0.6) * (1.3 - u * 0.7); b.add(puff(kit, 34, 0.62, 'needle', 3 + (k % 3)), [0x5d7436, 0x71863f, 0x4c632e, 0x808f4a][Math.floor(r() * 4)], [n[0] + Math.cos(t) * e, n[1] - 0.15 - r() * 0.3, n[2] + Math.sin(t) * e], [0.75, 0.5, 0.75], leafSkin(kit), [0.3, -t, 0.3]); }
  }
}
// Garden pine trained into flat clouds
export function pine(kit, b, seed, h = 4.6) {
  const r = kit.random(seed), S = skins(kit), leaf = kit.finish.matte;
  let q = [0, 0, 0]; const pts = [q];
  for (let k = 1; k <= 5; k++) { q = [q[0] + (r() - 0.42) * 0.9, (h * k) / 5.4, q[2] + (r() - 0.5) * 0.7]; pts.push(q); }
  pts.forEach((p, i) => { if (i) b.rod(0x5a4636, pts[i - 1], p, 0.17 - i * 0.022, S.wood, 7); });
  const cloud = (x, y, z, s) => cushion(kit, b, [x, y + 0.1, z], [s, 0.34, s * 0.9], [0x3b5733, 0x53703f], { n: 330, size: 0.12, kind: 'needle', seed: Math.floor(r() * 4) });
  for (let i = 2; i < pts.length; i++) { const p = pts[i], a = i * 2.3 + r(), e = i === pts.length - 1 ? 0 : 1.5 - i * 0.12, x = p[0] + Math.cos(a) * e, z = p[2] + Math.sin(a) * e; if (e) b.rod(0x5a4636, p, [x, p[1] + 0.12, z], 0.07, S.wood, 5); cloud(x, p[1] + 0.2, z, i === pts.length - 1 ? 1.0 : 1.05); if (e) cloud(p[0] - Math.cos(a) * 0.7, p[1] + 0.42, p[2] - Math.sin(a) * 0.7, 0.75); }
}
// Weeping cherry on crutches, 8 m
export function weeping(kit, b, seed, size = 1) {
  const r = kit.random(seed), S = skins(kit), M = kit.finish.matte, bark = 0x4f4138;
  b.stamp([0, 0, 0], [0, 0, 0], [size, size, size], () => {
    b.pipe(bark, [[0, -0.2, 0], [0.12, 1.2, 0.05], [-0.1, 2.6, 0.1], [0.15, 4.2, 0]], 0.4, S.wood); b.pipe(bark, [[0.1, 3.6, 0], [0.3, 5.4, 0.2], [0.1, 6.6, 0.1]], 0.2, S.wood);
    for (let i = 0; i < 6; i++) b.rod(bark, [Math.cos(i) * 0.75, -0.1, Math.sin(i) * 0.75], [0.05, 1.0, 0.05], 0.13, S.wood, 5);
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * 6.28 + r() * 0.3, y0 = 3.2 + (i % 3) * 1.35, reach = 2.6 + r() * 1.7 - (i % 3) * 0.35;
      const lift = y0 + 1.3 + r() * 0.6, mid = [Math.cos(a) * reach * 0.5, lift, Math.sin(a) * reach * 0.5], end = [Math.cos(a) * reach, lift - 0.25, Math.sin(a) * reach];
      b.pipe(bark, [[0.1, y0, 0], mid, end], 0.07, S.wood);
      for (let k = 0; k < 7; k++) {
        const u = 0.35 + 0.72 * (k / 6), t = a + (r() - 0.5) * 0.55, d = reach * u, top = lift - 0.3 * Math.max(0, u - 0.6), fall = 1.6 + r() * 2.6, n = Math.ceil(fall / 0.36);
        for (let j = 0; j < n; j++) { const v = j / n, w = 0.3 - 0.13 * v; b.add(puff(kit, 9, 0.78, 'petal', 1 + (j % 4)), [0xecb9c7, 0xf3cfd8, 0xe3a3b6, 0xf7e0e5][Math.floor(r() * 4)], [Math.cos(t) * (d + 0.25 * v) + (r() - 0.5) * 0.14, Math.max(0.7, top - v * fall), Math.sin(t) * (d + 0.25 * v) + (r() - 0.5) * 0.14], [w, 0.26, w], leafSkin(kit, 'blossom'), [0, r() * 6, 0]); }
      }
    }
    for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = r() * 1.9; b.add(puff(kit, 44, 0.34, 'petal', 5 + (i % 3)), [0xecb9c7, 0xf3cfd8, 0xf7e0e5][i % 3], [Math.cos(a) * d, 6.2 + r() * 0.9 - d * 0.3, Math.sin(a) * d], [0.6, 0.42, 0.6], leafSkin(kit, 'blossom'), [0, r() * 6, 0]); }
    for (const a of [0.6, 2.5, 4.4]) { b.rod(0x9b8a6a, [Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6], [Math.cos(a) * 2.3, 4.3, Math.sin(a) * 2.3], 0.06, S.wood, 6); }
  });
}
// Clipped azalea
export function azalea(kit, b, seed) { cushion(kit, b, [0, 0.3, 0], [0.62, 0.46, 0.6], [0x47602f, 0x5a763c], { n: 120, size: 0.19, seed }); b.add(puff(kit, 26, 0.24, 'petal', seed + 3), 0xd0587d, [0, 0.33, 0], [0.66, 0.48, 0.64], leafSkin(kit, 'flowers'), [0, 1, 0]); b.add(puff(kit, 20, 0.22, 'petal', seed + 4), 0xeaa9bd, [0, 0.33, 0], [0.66, 0.48, 0.64], leafSkin(kit, 'flowers'), [0, 3, 0]); }
// White temple wall with grey lines and a tiled coping
export function templeWall(kit, b, p, q, y, h = 2.1) {
  const S = skins(kit), l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = -Math.atan2(q[1] - p[1], q[0] - p[0]);
  b.stamp([(p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2], [0, t, 0], [1, 1, 1], () => {
    b.box(ink.stone, [0, 0.05, 0], [l, 0.9, 0.7], S.granite); b.box(0xcaa676, [0, h / 2 + 0.3, 0], [l, h - 0.4, 0.42], S.clay);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.box(0xf3eee2, [0, 0.72 + i * 0.4, s * 0.215], [l, 0.07, 0.015], S.clay);
    for (let i = 0; i <= Math.round(l / 3); i++) b.box(ink.wood, [-l / 2 + (i * l) / Math.round(l / 3), h / 2 + 0.3, 0], [0.14, h - 0.35, 0.46], S.wood);
    b.box(ink.wood, [0, h + 0.08, 0], [l, 0.1, 0.9], S.wood);
    b.stamp([0, h + 0.1, 0], [0, 0, 0], [1, 1, 1], () => roof(kit, b, { w: l - 0.1, d: 0.3, over: 0.42, side: 0.1, rise: 0.42, gable: 0, lift: 0, pitch: 0.28, thick: 0.07, ridge: 0.18, bend: 0.9 }));
  });
}
export function person0() {}
