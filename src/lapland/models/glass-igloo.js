import { winter, icicles, wreath } from '../shared/winter.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', type: 'fun', name: 'Glass igloo', about: 'Heated glass dome with a bed under the northern lights', color: 0xe9eef2, paints: [{ name: 'Blanket', color: 0xb3261f }] };
export default function (kit) {
  const b = joined(kit, 'Glass igloo'), F = winter(kit), { satin, boards, matte, enamel, blackIron } = kit.finish, { T, PI, TAU } = kit;
  const R = 3.1, y0 = 0.35;
  b.cyl(0x8a5f3f, [0, 0.2, 0], R + 0.12, 0.4, 'y', boards, 36);
  b.cyl(0xa87a52, [0, 0.42, 0], R - 0.05, 0.05, 'y', boards, 36);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; if (Math.abs(a - PI / 2) < 0.4) continue; b.ball(0xf4f7fb, [Math.cos(a) * (R + 0.25), 0.16, Math.sin(a) * (R + 0.25)], [0.55, 0.36, 0.5], F.snow); }
  // The frame follows the edges of a triangle dome
  const ico = new T.IcosahedronGeometry(R, 2), p = ico.attributes.position, seen = new Set();
  const key = (v) => v.map((q) => q.toFixed(2)).join();
  for (let i = 0; i < p.count; i += 3) {
    const v = [0, 1, 2].map((k) => [p.getX(i + k), Math.max(0, p.getY(i + k)), p.getZ(i + k)]);
    if (v.every((q) => q[1] < 0.01)) continue;
    for (let k = 0; k < 3; k++) {
      const [q, w] = [v[k], v[(k + 1) % 3]], id = [key(q), key(w)].sort().join('|');
      if (seen.has(id) || key(q) === key(w)) continue;
      seen.add(id);
      b.rod(0xe9eef2, [q[0], q[1] + y0, q[2]], [w[0], w[1] + y0, w[2]], 0.035, satin, 5);
    }
  }
  const pane = kit.material({ roughness: 0.06, dress: { glow: 'totalEmissiveRadiance += vec3(.95, .62, .30) * .22 * kNight;' } });
  pane.transparent = true;
  pane.opacity = 0.26;
  pane.depthWrite = false;
  b.add(new T.SphereGeometry(R - 0.03, 28, 12, 0, TAU, 0, PI / 2), 0xbfe0ec, [0, y0, 0], [1, 1, 1], pane);
  // Bed, rug and lamps
  b.round(0x7d5233, [0, 0.68, -0.75], [2.1, 0.45, 2.4], 0.05, boards);
  b.round(0xf6f2ea, [0, 0.98, -0.75], [2.0, 0.24, 2.3], 0.1, matte);
  b.round(0xb3261f, [0, 1.06, -0.35], [2.08, 0.2, 1.6], 0.09, matte);
  for (let i = 0; i < 5; i++) b.box(0xf1ece0, [-0.8 + i * 0.4, 1.165, -0.35], [0.12, 0.01, 1.5], matte);
  for (const s of [-0.5, 0.5]) b.round(0xffffff, [s, 1.16, -1.6], [0.75, 0.2, 0.45], 0.09, matte);
  b.round(0x7d5233, [0, 1.2, -2.0], [2.2, 0.9, 0.1], 0.04, boards);
  for (const s of [-1.45, 1.45]) { b.cyl(0x7d5233, [s, 0.7, -1.3], 0.24, 0.5, 'y', boards, 10); b.cyl(0xffffff, [s, 1.12, -1.3], 0.13, 0.26, 'y', F.lantern, 10, 0.09); }
  b.cyl(0xe6dcc6, [0, 0.46, 1.2], 0.9, 0.03, 'y', matte, 20);
  // Entrance
  b.box(0x8a5f3f, [0, 1.3, R + 0.35], [1.7, 2.1, 1.5], boards);
  kit.door(b, [0, 0.35, R + 1.12], [0.95, 1.9], { color: 0x9c2b22, frame: 0xf1ece0, glazed: true });
  wreath(kit, b, F, [0, 1.75, R + 1.24], 0.2);
  b.box(0xf4f7fb, [0, 2.46, R + 0.35], [1.95, 0.24, 1.75], F.snow);
  icicles(kit, b, [-0.95, 2.34, R + 1.22], [0.95, 2.34, R + 1.22], 10, 3, 0.3);
  for (const s of [-0.7, 0.7]) { b.cyl(0x24211e, [s, 2.0, R + 1.22], 0.09, 0.05, 'y', blackIron, 6); b.cyl(0xffffff, [s, 1.87, R + 1.22], 0.06, 0.18, 'y', F.lantern, 6); }
}
