import { winter, garland } from '../shared/winter.js';
import { folk } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', type: 'fun', name: 'Reindeer carousel', about: 'Wooden reindeer and horses under a striped roof', color: 0xb3261f, paints: [{ name: 'Gold', color: 0xd9a63a }] };
export default function (kit) {
  const b = joined(kit, 'Carousel'), F = winter(kit);
  // The whole platform turns, and every other animal goes up and down on its pole.
  b.move({ does: 'turn', axis: 'y', seconds: -28 }, () => carousel(kit, b, F));
}
function carousel(kit, b, F) {
  const { boards, enamel, metal, satin, chrome } = kit.finish, { PI, TAU, T } = kit;
  const red = 0xb3261f, cream = 0xf3ead6, gold = 0xd9a63a;
  b.cyl(0x6b4630, [0, 0.14, 0], 4.7, 0.28, 'y', boards, 40);
  b.cyl(0x9c6b43, [0, 0.42, 0], 4.4, 0.28, 'y', boards, 40);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; b.box(i % 2 ? red : cream, [Math.cos(a) * 4.42, 0.42, Math.sin(a) * 4.42], [1.1, 0.24, 0.05], satin, [0, -a + PI / 2, 0]); }
  // Drum with mirrors and painted panels
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, t = [0, -a + PI / 2, 0], at = (q, y) => [Math.cos(a) * q, y, Math.sin(a) * q];
    b.box(i % 2 ? cream : red, at(1.12, 2.3), [0.62, 3.5, 0.08], enamel, t);
    b.box(i % 2 ? 0x9fc0cc : gold, at(1.17, 2.5), [0.4, 1.5, 0.04], i % 2 ? chrome : metal, t);
    b.box(gold, at(1.2, 3.55), [0.66, 0.14, 0.06], metal, t);
    b.box(gold, at(1.2, 0.95), [0.66, 0.14, 0.06], metal, t);
    b.stone(0xffffff, at(1.24, 3.75), [0.07, 0.07, 0.07], F.lights);
  }
  // Roof: striped cone, scalloped edge, bulbs, snow
  for (let i = 0; i < 24; i++) {
    const g = new T.CylinderGeometry(0.35, 5.0, 1.9, 2, 1, true, (i / 24) * TAU, TAU / 24);
    b.add(g, i % 2 ? red : cream, [0, 5.05, 0], [1, 1, 1], satin);
    const a = ((i + 0.5) / 24) * TAU, at = (q, y) => [Math.sin(a) * q, y, Math.cos(a) * q];
    b.box(i % 2 ? cream : red, at(4.94, 3.95), [1.3, 0.42, 0.07], satin, [0, a, 0]);
    for (const k of [-0.33, 0, 0.33]) b.ball(i % 2 ? cream : red, [Math.sin(a) * 4.94 + Math.cos(a) * k, 3.74, Math.cos(a) * 4.94 - Math.sin(a) * k], [0.17, 0.15, 0.05], satin, [0, a, 0]);
    b.box(gold, at(4.99, 4.16), [1.32, 0.09, 0.07], metal, [0, a, 0]);
    for (const s of [-0.3, 0.3]) b.stone(0xffffff, [Math.sin(a + s * 0.22) * 5.04, 3.96, Math.cos(a + s * 0.22) * 5.04], [0.065, 0.065, 0.065], F.lights);
    if (i % 2) for (let k = 0; k < 6; k++) b.stone(0xffffff, [Math.sin(a) * (4.4 - k * 0.72), 4.42 + k * 0.295, Math.cos(a) * (4.4 - k * 0.72)], [0.05, 0.05, 0.05], F.lights);
  }
  b.cyl(0xf4f7fb, [0, 5.87, 0], 1.18, 0.34, 'y', F.snow, 24, 0.4);
  b.cyl(gold, [0, 6.15, 0], 0.4, 0.3, 'y', metal, 16);
  b.ball(gold, [0, 6.55, 0], [0.32, 0.32, 0.32], metal);
  b.cyl(gold, [0, 7.05, 0], 0.05, 0.8, 'y', metal, 6);
  b.box(red, [0.35, 7.2, 0], [0.66, 0.32, 0.03], satin);
  b.cyl(0x3a2c22, [0, 4.1, 0], 4.75, 0.06, 'y', satin, 32);
  // Reindeer and horses
  const ride = (n, a, q, y, deer, child) => {
    const c = Math.cos(a), s = Math.sin(a);
    const P = (x, h, z = 0) => [c * q - s * x + c * z, y + h, s * q + c * x + s * z];
    b.rod(gold, [c * q, 0.56, s * q], [c * q, 4.1, s * q], 0.035, metal, 8);
    if (n % 2) b.move({ does: 'bob', by: [0, 0.2, 0], seconds: 3.4, start: n * 0.27 }, () => animal(a, q, y, deer, child, P));
    else animal(a, q, y, deer, child, P);
  };
  const animal = (a, q, y, deer, child, P) => {
    const c = Math.cos(a), s = Math.sin(a), hide = deer ? 0x9b6b43 : 0xf2ebdf;
    b.rod(hide, P(-0.42, 0.95), P(0.36, 1.0), 0.23, enamel, 12);
    b.ball(hide, P(-0.42, 0.95), [0.24, 0.24, 0.24], enamel);
    b.ball(hide, P(0.38, 1.0), [0.24, 0.25, 0.24], enamel);
    b.rod(hide, P(0.4, 1.05), P(0.68, 1.5), 0.12, enamel, 9);
    b.rod(hide, P(0.64, 1.5), P(0.95, 1.38), 0.09, enamel, 9);
    b.ball(hide, P(0.68, 1.5), [0.12, 0.12, 0.12], enamel);
    b.stone(deer ? 0xc1281f : 0x3a2c28, P(0.97, 1.38), [0.055, 0.055, 0.055], enamel);
    for (const [x, z, f] of [[0.38, 0.11, 0.28], [0.34, -0.11, -0.02], [-0.44, 0.11, -0.2], [-0.4, -0.11, 0.12]]) {
      b.rod(hide, P(x, 0.85, z), P(x + f * 0.6, 0.5, z), 0.06, enamel, 7);
      b.rod(hide, P(x + f * 0.6, 0.5, z), P(x + f, 0.18, z), 0.045, enamel, 7);
      b.stone(0x2b221d, P(x + f, 0.15, z), [0.06, 0.06, 0.06], enamel);
    }
    if (deer) for (const e of [-1, 1]) {
      b.rod(0xe0cfa8, P(0.64, 1.58, 0.05 * e), P(0.5, 1.95, 0.24 * e), 0.02, satin, 5);
      b.rod(0xe0cfa8, P(0.5, 1.95, 0.24 * e), P(0.62, 2.2, 0.28 * e), 0.017, satin, 5);
      b.rod(0xe0cfa8, P(0.57, 1.78, 0.15 * e), P(0.76, 1.95, 0.2 * e), 0.015, satin, 5);
    } else for (let k = 0; k < 6; k++) b.stone(gold, P(0.34 + k * 0.055, 1.24 + k * 0.07), [0.07, 0.09, 0.05], satin);
    b.ball(red, P(-0.04, 1.17), [0.28, 0.09, 0.26], satin);
    b.ring(gold, P(-0.04, 1.02), 0.25, 0.035, 'y', metal);
    if (child) folk(kit, b, { at: [c * q, y + 0.72, s * q], turn: Math.atan2(-s, c), size: 0.66, coat: child, hat: child, scarf: cream, footL: [0.32, 0.42, 0.1], footR: [-0.32, 0.42, 0.1], handL: [0.1, 1.15, 0.3], handR: [-0.1, 1.15, 0.3], hem: 0.74 });
  };
  const kids = [0xd98a2b, 0x2f6fa8, null, 0x7a3b7a, 0x3c8a5a, 0xc43a32];
  for (let i = 0; i < 12; i++) ride(i, (i / 12) * TAU, 3.65, 0.72 + 0.14 * Math.abs(Math.sin(i * 1.9)), i % 2 === 0, kids[i % 6]);
  for (let i = 0; i < 8; i++) ride(i, ((i + 0.5) / 8) * TAU, 2.25, 0.72 + 0.14 * Math.abs(Math.cos(i * 1.7)), i % 2 === 1, i % 3 === 0 ? kids[(i + 1) % 6] : null);
  for (let i = 0; i < 8; i++) { const p = (k) => { const a = (k / 8) * TAU; return [Math.sin(a) * 4.7, 3.72, Math.cos(a) * 4.7]; }; garland(kit, b, F, p(i), p(i + 1), { sag: 0.12, thick: 0.07 }); }
}
