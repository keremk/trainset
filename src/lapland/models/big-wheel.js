import { winter } from '../shared/winter.js';
import { moved } from '../shared/motion.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', name: 'Big wheel', about: 'Lit wheel that turns, with fourteen covered cabins', color: 0xf0ece2, paints: [{ name: 'Cabins', color: 0xb3261f }] };
export default function (kit) {
  const b = joined(kit, 'Big wheel'), F = winter(kit), { boards, enamel, steel } = kit.finish, { TAU } = kit;
  const white = 0xf0ece2, red = 0xb3261f, gold = 0xd9a63a, R = 6.6, hub = 8.95, n = 14, dz = 0.75;
  // The rim turns round the hub. Each cabin finds its own hook and moves with it, but stays upright.
  const rim = moved(kit, `float wt = kTime * .1; vec2 wq = transformed.xy - vec2(0., ${hub}); transformed.xy = vec2(wq.x * cos(wt) - wq.y * sin(wt), ${hub} + wq.x * sin(wt) + wq.y * cos(wt));`);
  const hang = moved(kit, `float wt = kTime * .1, wa = 0., wd = 1e9;
    for (int i = 0; i < ${n}; i++) { float a = float(i) * ${(TAU / n).toFixed(6)}; float d = distance(transformed.xy, vec2(cos(a) * ${R}, ${hub} + sin(a) * ${R} - .85)); if (d < wd) { wd = d; wa = a; } }
    transformed.xy += ${R} * vec2(cos(wa + wt) - cos(wa), sin(wa + wt) - sin(wa));`);
  const E = rim.kit.finish.enamel, L = rim.F;
  kit.wall(b, 0x8a5c39, [0, 0.2, 0], [9.6, 0.4, 4.6], boards);
  for (let i = 0; i < 3; i++) b.box(0x9c6b43, [0, 0.07 + i * 0.13, 2.95 - i * 0.28], [2.6, 0.13, 0.3], boards);
  for (const s of [-1, 1]) {
    for (const x of [-3.6, 3.6]) {
      b.rod(white, [x, 0.4, s * 1.9], [0, hub, s * 1.25], 0.15, enamel, 8);
      for (let i = 1; i < 12; i++) { const t = i / 12; b.stone(0xffffff, [x * (1 - t), kit.mix(0.4, hub, t), s * (kit.mix(1.9, 1.25, t) + 0.17)], [0.06, 0.06, 0.06], F.lights); }
    }
    b.rod(white, [-2.15, 3.9, s * 1.65], [2.15, 3.9, s * 1.65], 0.09, enamel, 6);
    const p = (i, q) => { const a = (i / (n * 2)) * TAU; return [Math.cos(a) * q, hub + Math.sin(a) * q, s * dz]; };
    for (let i = 0; i < n * 2; i++) {
      b.rod(white, p(i, R), p(i + 1, R), 0.075, E, 6);
      b.rod(white, p(i, R - 0.7), p(i + 1, R - 0.7), 0.05, E, 6);
      b.rod(white, p(i, R - 0.7), p(i + (i % 2 ? -1 : 1), R), 0.03, E, 4);
      b.stone(0xffffff, [p(i, R)[0], p(i, R)[1], s * (dz + 0.1)], [0.085, 0.085, 0.085], L.lights);
      b.stone(0xffffff, [p(i + 0.5, R)[0], p(i + 0.5, R)[1], s * (dz + 0.1)], [0.07, 0.07, 0.07], i % 2 ? L.red : L.lights);
      if (i % 2 === 0) {
        b.rod(white, [0, hub, s * dz], p(i, R), 0.05, E, 6);
        for (let k = 2; k < 10; k++) b.stone(0xffffff, [p(i, (R * k) / 10)[0], p(i, (R * k) / 10)[1], s * (dz + 0.08)], [0.05, 0.05, 0.05], k % 3 ? L.lights : L.red);
      }
    }
    b.cyl(gold, [0, hub, s * (dz + 0.12)], 0.75, 0.12, 'z', rim.kit.finish.metal, 24);
    b.cyl(red, [0, hub, s * (dz + 0.2)], 0.5, 0.08, 'z', E, 24);
  }
  b.cyl(0x55595c, [0, hub, 0], 0.22, 2.7, 'z', steel, 12);
  const H = hang.kit.finish;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, x = Math.cos(a) * R, y = hub + Math.sin(a) * R, c = [red, 0x2f5a3c, gold, 0x2f4f7d][i % 4];
    b.rod(0x55595c, [x, y, -dz], [x, y, dz], 0.05, E, 6);
    b.rod(0x55595c, [x, y, 0], [x, y - 0.35, 0], 0.04, H.enamel, 5);
    b.cyl(c, [x, y - 0.42, 0], 0.72, 0.34, 'y', H.enamel, 10, 0.12);
    b.ball(0xf4f7fb, [x, y - 0.3, 0], [0.5, 0.13, 0.5], hang.F.snow);
    for (let k = 0; k < 6; k++) { const q = (k / 6) * TAU; b.rod(white, [x + Math.cos(q) * 0.58, y - 0.58, Math.sin(q) * 0.58], [x + Math.cos(q) * 0.55, y - 1.25, Math.sin(q) * 0.55], 0.022, H.enamel, 4); }
    b.cyl(c, [x, y - 1.45, 0], 0.5, 0.48, 'y', H.enamel, 12, 0.62);
    b.ring(gold, [x, y - 1.2, 0], 0.62, 0.035, 'y', H.metal);
    b.stone(0xffffff, [x, y - 0.66, 0], [0.09, 0.07, 0.09], hang.F.lantern);
    if (i % 3 !== 1) for (const s of [-0.24, 0.24]) {
      b.ball([0x9c2b22, 0x2f5a7d, 0xd9a24a, 0x3c6548][(i + (s > 0 ? 1 : 0)) % 4], [x + s, y - 1.12, 0], [0.15, 0.2, 0.13], H.satin);
      b.ball(0xe3b394, [x + s, y - 0.86, 0], [0.09, 0.1, 0.09], H.satin);
      b.ball([0xf0ece2, 0xb3261f][i % 2], [x + s, y - 0.79, 0], [0.1, 0.07, 0.1], H.satin);
    }
  }
  // Ticket hut and fence
  kit.wall(b, red, [-3.9, 1.45, 1.3], [1.3, 2.1, 1.3], boards);
  kit.window(b, [-3.9, 1.7, 1.97], [0.8, 0.8], { panes: [1, 1], frame: white });
  kit.gableRoof(b, { at: [-3.9, 2.5, 1.3], width: 1.3, depth: 1.3, rise: 0.6, over: 0.25, color: 0x3d4148, gable: red, snow: 0.18 });
  for (let i = 0; i < 9; i++) { const x = 1.6 + i * 0.36; b.rod(white, [x, 0.4, 2.15], [x, 1.35, 2.15], 0.025, enamel, 5); }
  b.rod(white, [1.5, 1.35, 2.15], [4.7, 1.35, 2.15], 0.035, enamel, 6);
}
