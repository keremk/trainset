import { roof, tiles } from '../shared/roof.js';
import { skins, ink } from '../shared/skin.js';
import { bracket, renji, planks, railing, steps } from '../shared/temple.js';
export const info = {
  kind: 'building', type: 'worship', name: 'Five-story pagoda', about: 'Vermilion tower with curved tile roofs, wind bells and a bronze spire',
  color: ink.red, paints: [{ name: 'Roof tiles', colors: tiles(ink.tile) }, { name: 'Walls', color: ink.plaster }],
};
export default function (kit) {
  const b = kit.batch('Pagoda'), S = skins(kit), red = ink.red, dark = 0x8f3021;
  const four = (f) => { for (let k = 0; k < 4; k++) b.stamp([0, 0, 0], [0, (k * kit.PI) / 2, 0], [1, 1, 1], () => f(k)); };
  // Two stone terraces with stairs
  kit.wall(b, ink.stone, [0, 0.3, 0], [13.6, 0.6, 13.6], S.granite);
  kit.wall(b, 0xaaa496, [0, 0.62, 0], [13.9, 0.1, 13.9], S.granite);
  kit.wall(b, ink.stone, [0, 0.98, 0], [10.6, 0.7, 10.6], S.granite);
  kit.wall(b, 0xaaa496, [0, 1.36, 0], [10.9, 0.12, 10.9], S.granite);
  four((k) => {
    steps(kit, b, [0, 0, 7.72], 2.6, 0.64, 3, 0.3);
    steps(kit, b, [0, 0.64, 6.42], 2.3, 0.76, 4, 0.26);
    for (let i = -4; i <= 4; i++) if (i) b.box(0x8b8577, [i * 1.18, 0.98, 5.32], [0.16, 0.62, 0.06], S.granite);
    if (k !== 0 && k !== 2) railing(kit, b, [[-5.2, 1.42, 5.2], [-1.35, 1.42, 5.2]], 0.8, red);
    if (k !== 0 && k !== 2) railing(kit, b, [[1.35, 1.42, 5.2], [5.2, 1.42, 5.2]], 0.8, red);
  });
  const storeys = [[7.4, 3.7, 2.45, 4.4], [6.7, 2.15, 2.3, 4.0], [6.0, 2.05, 2.15, 3.7], [5.35, 1.95, 2.05, 3.4], [4.75, 1.85, 2.0, 2.7]];
  let y = 1.42;
  storeys.forEach(([w, h, over, rise], n) => {
    const half = w / 2, bay = w / 3;
    b.box(ink.plaster, [0, y + h / 2, 0], [w - 0.16, h, w - 0.16], S.clay);
    four(() => {
      for (const i of [-1.5, -0.5, 0.5, 1.5]) {
        b.cyl(red, [i * bay, y + h / 2, half], 0.17, h, 'y', S.lacquer, 12);
        b.cyl(0x8a8272, [i * bay, y + 0.05, half], 0.26, 0.1, 'y', S.granite, 10);
      }
      for (const t of [0.09, 0.66, h - 0.12]) if (t < 0.5 || h > 3 || t > 1) b.box(red, [0, y + t, half + 0.02], [w, 0.16, 0.2], S.lacquer);
      if (n === 0) {
        planks(kit, b, [0, y + 0.16, half + 0.02], [1.7, 2.35], dark, red);
        for (const s of [-1, 1]) renji(kit, b, [s * bay, y + 1.72, half], [1.35, 1.35], red);
      } else {
        planks(kit, b, [0, y + 0.12, half + 0.02], [1.05, h - 0.5], dark, red);
        for (const s of [-1, 1]) renji(kit, b, [s * bay, y + h * 0.5, half], [1.05, h * 0.42], red);
        // Balcony on small brackets
        const e = half + 0.78;
        b.box(0x7a3a28, [0, y - 0.04, e - 0.36], [e * 2, 0.1, 0.78], S.wood);
        b.box(red, [0, y - 0.15, e - 0.1], [e * 2 + 0.1, 0.14, 0.14], S.lacquer);
        railing(kit, b, [[-e + 0.08, y, e - 0.08], [e - 0.08, y, e - 0.08]], 0.62, red, { step: 1.1, caps: false });
      }
      const s = 0.74 - n * 0.03;
      for (const i of [-1.5, -0.5, 0.5, 1.5]) bracket(kit, b, i * bay, y + h - 0.05, half + 0.1, red, s);
      for (const i of [-1, 0, 1]) b.box(red, [i * bay, y + h + 0.16, half + 0.06], [0.1, 0.4, 0.1], S.lacquer);
      b.box(red, [0, y + h + 0.5, half + 0.62], [w + 1.5, 0.14, 0.14], S.lacquer);
      // Corner bracket and wind bell
      b.rod(red, [half, y + h + 0.25, half], [half + over * 0.62, y + h + 0.5, half + over * 0.62], 0.1, S.lacquer, 4);
      const c = half + over;
      b.rod(0x4b4a40, [c - 0.1, y + h + 1.0, c - 0.1], [c - 0.1, y + h + 0.62, c - 0.1], 0.012, S.gold, 4);
      b.cyl(0x6f8f78, [c - 0.1, y + h + 0.5, c - 0.1], 0.13, 0.28, 'y', S.gold, 8, 0.07);
      b.box(0x6f8f78, [c - 0.1, y + h + 0.24, c - 0.1], [0.12, 0.16, 0.01], S.gold);
    });
    b.box(ink.plaster, [0, y + h + 0.3, 0], [w - 0.1, 0.7, w - 0.1], S.clay);
    b.stamp([0, y + h + 0.38, 0], [0, 0, 0], [1, 1, 1], () => roof(kit, b, { w, d: w, over, rise, gable: 1, lift: 0.62, pitch: 0.36, rafters: 0.32, under: dark, bend: 0.5, ridge: 0.34, tail: 0.5, ridgeSkin: S.kawara }));
    const inner = n < 4 ? storeys[n + 1][0] / 2 : 0, v = 1 - (inner + 0.5) / (half + over);
    y += h + 0.38 + rise * (0.5 * v + 0.5 * v * v) - 0.1;
  });
  // Bronze spire: dew basin, lotus, nine rings, flame and jewel
  y += 0.1;
  const g = 0x7fa08c, m = S.gold;
  b.box(g, [0, y + 0.1, 0], [1.1, 0.62, 1.1], m);
  b.box(g, [0, y + 0.45, 0], [1.35, 0.1, 1.35], m);
  b.ball(g, [0, y + 0.55, 0], [0.5, 0.42, 0.5], m);
  b.cyl(g, [0, y + 1.05, 0], 0.3, 0.2, 'y', m, 14, 0.52);
  b.cyl(g, [0, y + 3.9, 0], 0.085, 6.6, 'y', m, 8, 0.05);
  for (let i = 0; i < 9; i++) {
    const r = 0.56 - i * 0.03, h = y + 1.55 + i * 0.43;
    b.ring(g, [0, h, 0], r, 0.055, 'y', m);
    b.cyl(g, [0, h, 0], 0.15, 0.12, 'y', m, 10);
    for (let k = 0; k < 4; k++) b.box(g, [Math.cos(k * 1.5708) * r * 0.5, h, Math.sin(k * 1.5708) * r * 0.5], k % 2 ? [0.04, 0.04, r] : [r, 0.04, 0.04], m);
  }
  for (let k = 0; k < 4; k++) b.stamp([0, y + 5.95, 0], [0, (k * kit.PI) / 2, 0], [1, 1, 1], () => { for (const [i, t] of [[0.14, 1.2], [0.28, 0.8], [0.42, 0.42]]) b.box(g, [i, 0, 0], [0.1, t, 0.03], m, [0, 0, -0.2]); });
  b.ball(g, [0, y + 6.8, 0], [0.17, 0.17, 0.17], m);
  b.ball(0xc9a24a, [0, y + 7.2, 0], [0.16, 0.24, 0.16], m);
}
