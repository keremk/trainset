import { wood, thing } from '../shared/western.js';
import { cowboy } from '../shared/people.js';

export const info = {
  kind: 'building', type: 'work',
  name: 'Red ranch barn',
  about: 'Gambrel roof, a hayloft and white crossed doors',
  color: 0x86392b,
  paints: [{ name: 'Trim', color: 0xe8dfca }],
};

export default function (kit) {
  const b = kit.batch('Barn'), m = wood(kit), { matte, satin } = kit.finish, T = kit.T;
  const w = 10.5, d = 14, h = 3.9, F = 0.35, z = d / 2, c = 0x86392b, trim = 0xe8dfca, roof = 0x6a6660;
  kit.wall(b, 0x857c6d, [0, F / 2, 0], [w + 0.15, F, d + 0.15], kit.finish.stone);
  b.box(c, [0, F + h / 2, 0], [w, h, d], m.planks);
  // Gambrel: steep below, flat above
  const y0 = F + h, kx = w * 0.3, y1 = y0 + 2.6, y2 = y1 + 1.35;
  const shape = new T.Shape([[-w / 2, y0], [w / 2, y0], [kx, y1], [0, y2], [-kx, y1]].map(([x, y]) => new T.Vector2(x, y)));
  b.add(new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }), c, [0, 0, -z], [1, 1, 1], m.planks);
  const slab = (xa, ya, xb, yb, out) => {
    const L = Math.hypot(xb - xa, yb - ya) + out, a = Math.atan2(yb - ya, xb - xa), n = [-Math.sin(a), Math.cos(a)], k = xa < 0 || xb < 0 ? 1 : 1;
    b.box(roof, [(xa + xb) / 2 + n[0] * 0.07 * k, (ya + yb) / 2 + n[1] * 0.07 * k, 0], [L, 0.1, d + 1.3], m.shingle, [0, 0, a]);
  };
  slab(-w / 2 - 0.25, y0 - 0.42, -kx, y1, 0.05);
  slab(-kx, y1, 0, y2, 0.08);
  slab(0, y2, kx, y1, 0.08);
  slab(kx, y1, w / 2 + 0.25, y0 - 0.42, 0.05);
  for (const k of [-1, 1]) {
    const f = k * (z + 0.03);
    for (const [p, q] of [[[-w / 2, y0 - 0.1], [-kx, y1]], [[-kx, y1], [0, y2]], [[0, y2], [kx, y1]], [[kx, y1], [w / 2, y0 - 0.1]]]) b.rod(trim, [p[0], p[1] - 0.05, f + k * 0.05], [q[0], q[1] - 0.05, f + k * 0.05], 0.1, satin, 4);
    for (const s of [-1, 1]) b.box(trim, [(s * w) / 2, F + h / 2, k * z], [0.22, h, 0.22], satin);
    b.box(trim, [0, y0 - 0.05, f], [w, 0.18, 0.1], satin);
    // Doors with white crosses
    for (const s of [-1, 1]) {
      b.box(0x7a3226, [s * 1.08, F + 1.65, f + k * 0.03], [2.1, 3.25, 0.08], m.planks);
      for (const u of [0.08, 1.65, 3.2]) b.box(trim, [s * 1.08, F + u, f + k * 0.08], [2.1, 0.16, 0.05], satin);
      for (const u of [0.1, 2.05]) b.box(trim, [s * u, F + 1.65, f + k * 0.08], [0.14, 3.25, 0.05], satin);
      for (const [u, v] of [[0.15, 1.58], [1.7, 3.12]]) b.rod(trim, [s * 0.15, F + u, f + k * 0.09], [s * 2.0, F + v, f + k * 0.09], 0.05, satin, 4), b.rod(trim, [s * 2.0, F + u, f + k * 0.09], [s * 0.15, F + v, f + k * 0.09], 0.05, satin, 4);
      kit.window(b, [s * 3.7, F + 1.9, f], [0.9, 0.9], { turn: k > 0 ? 0 : Math.PI, panes: [2, 2], frame: trim });
    }
    b.box(0x1a120d, [0, y0 + 1.35, f + k * 0.02], [1.7, 1.8, 0.05], matte);
    for (const s of [-1, 1]) b.box(trim, [s * 0.9, y0 + 1.35, f + k * 0.05], [0.13, 1.95, 0.08], satin);
    for (const y of [0.4, 2.3]) b.box(trim, [0, y0 + y, f + k * 0.05], [1.95, 0.13, 0.08], satin);
    b.box(0xc6a64c, [0, y0 + 0.85, f + k * 0.08], [1.6, 0.75, 0.16], matte);
  }
  b.box(0x4b392b, [0, y2 - 0.3, z + 1.0], [0.2, 0.24, 1.9], matte);
  // Cupola with a weather vane
  b.box(trim, [0, y2 + 0.5, 0], [1.3, 1.1, 1.3], satin);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box(0x5b2a20, [s * 0.66, y2 + 0.3 + i * 0.18, 0], [0.03, 0.09, 0.95], matte), b.box(0x5b2a20, [0, y2 + 0.3 + i * 0.18, s * 0.66], [0.95, 0.09, 0.03], matte);
  b.add(new T.ConeGeometry(1.2, 0.8, 4), roof, [0, y2 + 1.44, 0], [1, 1, 1], m.shingle, [0, Math.PI / 4, 0]);
  b.cyl(0xb58a3c, [0.62, y2 + 2.55, 0], 0.16, 0.03, 'z', satin, 3);
  b.rod(0x2a2622, [0, y2 + 1.7, 0], [0, y2 + 2.8, 0], 0.025, kit.finish.blackIron, 5);
  b.box(0x2a2622, [0.05, y2 + 2.55, 0], [1.0, 0.1, 0.02], kit.finish.blackIron);
  for (const s of [-1, 1]) for (const zz of [-4.4, 0, 4.4]) kit.window(b, [s * (w / 2 + 0.01), F + 2, zz], [0.8, 0.8], { turn: (s * Math.PI) / 2, panes: [2, 2], frame: trim });
  for (const [x, y, zz, t] of [[w / 2 + 0.7, 0.3, 3, 1.5], [w / 2 + 0.75, 0.3, 1.9, 1.6], [w / 2 + 0.7, 0.86, 2.45, 1.5]]) b.box(0xc4a349, [x, y, zz], [0.95, 0.56, 0.56], matte, [0, t, 0]);
  thing.wheel(b, kit, [-w / 2 - 0.2, 0.75, 4.6], 0.72, 'x', 0x54462f);
  thing.trough(b, kit, -3.6, z + 1.2, 2.2);
  b.stamp([2.9, 0, z + 1.2], [0, -0.3, 0], 1, () => cowboy(kit, b, { shirt: 0x5b6f52, vest: 0, hat: 0x8f7450, left: 'hold', right: 'hip', gun: false }));
  b.rod(0x8a6a48, [3.12, 0.05, z + 1.52], [2.98, 1.6, z + 1.4], 0.018, matte, 5);
}
