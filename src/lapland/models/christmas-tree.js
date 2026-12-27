import { winter, present, star } from '../shared/winter.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', type: 'fun', name: 'Giant Christmas tree', about: 'Twenty-meter spruce with baubles, lights and presents', color: 0x2c5638, paints: [{ name: 'Baubles', color: 0xb3231d }] };
export default function (kit) {
  const b = joined(kit, 'Christmas tree'), F = winter(kit), { boards, enamel, matte, stone, metal, blackIron } = kit.finish;
  const r = kit.random(11), TAU = kit.TAU;
  const H = 19.5, base = 2.3, R = 5.6;
  const radius = (y) => R * Math.pow(kit.clamp((H - y) / (H - base), 0, 1), 0.92);
  // Trunk in a timber tub
  b.cyl(0x5b4029, [0, 2.6, 0], 0.34, 5.2, 'y', matte, 12, 0.26);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, w = 0.92;
    b.box(i % 2 ? 0x7d5233 : 0x8d5e39, [Math.cos(a) * 1.72, 0.62, Math.sin(a) * 1.72], [w, 1.1, 0.12], boards, [0, -a + kit.PI / 2, 0]);
  }
  b.ring(0x2c2a27, [0, 0.3, 0], 1.8, 0.05, 'y', blackIron);
  b.ring(0x2c2a27, [0, 0.95, 0], 1.8, 0.05, 'y', blackIron);
  b.cyl(0xf3f6fa, [0, 1.13, 0], 1.68, 0.12, 'y', F.snow, 24);
  kit.wall(b, 0x8d8f94, [0, 0.06, 0], [5.4, 0.12, 5.4], stone);
  // Boughs: flat sprays that droop and turn up at the tip, with snow on top
  const bough = (y, a, long, wide, droop, snowy) => {
    const ca = Math.cos(a), sa = Math.sin(a);
    const at = (t, side, up) => [ca * long * t - sa * side, y - droop * Math.sin(t * 2.2) + up, sa * long * t + ca * side];
    const slice = (t, w, h, lift = 0) => [at(t, -w, lift - h * 0.6), at(t, -w * 0.4, lift + h), at(t, w * 0.4, lift + h), at(t, w, lift - h * 0.6), at(t, 0, lift - h * 1.3)];
    const green = kit.blend(0x23482d, 0x3f6d43, r());
    b.add(kit.loft([slice(0.05, wide * 0.3, 0.12), slice(0.45, wide, 0.16), slice(0.78, wide * 0.72, 0.12), slice(1, 0.03, 0.03)], 0xffffff), green, [0, 0, 0], [1, 1, 1], F.needles);
    if (snowy) b.add(kit.loft([slice(0.42, wide * 0.35, 0.05, 0.16), slice(0.62, wide * 0.72, 0.09, 0.14), slice(0.84, wide * 0.5, 0.07, 0.11), slice(0.99, 0.04, 0.03, 0.04)], 0xffffff), 0xf3f6fa, [0, 0, 0], [1, 1, 1], F.snow);
  };
  const tiers = 19;
  for (let t = 0; t < tiers; t++) {
    const y = base + ((H - base - 0.7) * t) / (tiers - 1), R0 = radius(y) + 0.25, n = Math.round(kit.mix(22, 7, t / tiers));
    for (let i = 0; i < n; i++) {
      const a = ((i + (t % 2) * 0.5 + r() * 0.3) / n) * TAU;
      bough(y + r() * 0.25, a, R0 * (0.9 + r() * 0.18), Math.max(0.22, (R0 * kit.PI) / n * 0.82), 0.16 * R0 + 0.12, r() < 0.62);
    }
  }
  b.cyl(0x24482e, [0, H - 0.5, 0], 0.22, 1.6, 'y', F.needles, 8, 0.03);
  // Baubles, lights and a golden ribbon that winds up the tree
  for (let i = 0; i < 150; i++) {
    const k = i / 150, y = base + 0.1 + (H - base - 1.6) * (1 - Math.sqrt(1 - k * 0.97)), a = i * 2.39996, q = radius(y) + 0.12, s = kit.mix(0.23, 0.12, k);
    b.ball([0xb3231d, 0xd9a63a, 0xb3231d, 0xece6da, 0x8f1a2a][i % 5], [Math.cos(a) * q, y - 0.42, Math.sin(a) * q], [s, s, s], i % 5 === 1 ? metal : enamel);
  }
  for (let i = 0; i < 520; i++) {
    const k = i / 520, y = base + (H - base - 0.8) * (1 - Math.sqrt(1 - k * 0.985)), a = i * 2.39996 + 1, q = radius(y) + 0.24 + r() * 0.12;
    b.stone(0xffffff, [Math.cos(a) * q, y - 0.2 + r() * 0.2, Math.sin(a) * q], [0.07, 0.085, 0.07], i % 11 === 0 ? F.red : F.lights);
  }
  let last = null;
  for (let i = 0; i <= 200; i++) {
    const k = i / 200, y = base + 0.2 + (H - base - 1.4) * k, a = k * TAU * 6.5, q = radius(y) + 0.2 + 0.1 * Math.sin(i * 0.9);
    const p = [Math.cos(a) * q, y - 0.15 - 0.12 * Math.abs(Math.sin(i * 0.45)), Math.sin(a) * q];
    if (last) b.rod(0xd9a63a, last, p, 0.055, metal, 5);
    last = p;
  }
  star(kit, b, [0, H + 0.95, 0], 0.95, F.lights);
  // Presents round the tub
  for (let i = 0; i < 26; i++) {
    const a = i * 0.78 + r() * 0.4, q = 2.2 + (i % 3) * 0.5 + r() * 0.2, s = 0.35 + r() * 0.45;
    present(kit, b, [Math.cos(a) * q, 0.12, Math.sin(a) * q], [s, s * (0.6 + r() * 0.6), s * (0.8 + r() * 0.4)], i, r() * 3);
  }
}
