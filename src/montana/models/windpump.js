import { wood } from '../shared/western.js';

export const info = {
  kind: 'building', type: 'work',
  name: 'Prairie windmill',
  about: 'Steel wheel on a timber tower that fills the stock tank',
  color: 0x9a8a70,
  paints: [{ name: 'Vane', color: 0xa33a2c }],
};

export default function (kit) {
  const b = kit.batch('Windmill'), m = wood(kit), { matte, satin, steel } = kit.finish;
  const H = 9.6, c = 0x9a8a70, half = (y) => 1.35 - (y / H) * 1.08;
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.rod(c, [s * half(0), 0, k * half(0)], [s * half(H), H, k * half(H)], 0.08, matte, 5);
  for (let i = 0; i < 5; i++) {
    const y = 0.4 + i * 1.95, y2 = Math.min(H - 0.2, y + 1.95), u = half(y), v = half(y2);
    for (const s of [-1, 1]) {
      b.rod(c, [-u, y, s * u], [u, y, s * u], 0.045, matte, 4);
      b.rod(c, [s * u, y, -u], [s * u, y, u], 0.045, matte, 4);
      b.rod(c, [-u, y, s * u], [v, y2, s * v], 0.028, matte, 4);
      b.rod(c, [u, y, s * u], [-v, y2, s * v], 0.028, matte, 4);
      b.rod(c, [s * u, y, -u], [s * v, y2, v], 0.028, matte, 4);
      b.rod(c, [s * u, y, u], [s * v, y2, -v], 0.028, matte, 4);
    }
  }
  b.box(c, [0, H - 0.5, 0], [1.5, 0.07, 1.5], m.deck);
  for (let i = 0; i < 24; i++) b.box(c, [0.5, 0.4 + i * 0.36, half(0.4 + i * 0.36) + 0.06], [0.4, 0.035, 0.04], matte);
  b.rod(0x6c6a64, [0, 0.4, 0], [0, H, 0], 0.03, steel, 5);
  // The wheel looks towards +z
  const hub = [0, H + 0.45, 0.65];
  b.rod(0x5a5853, [0, H + 0.45, -0.3], hub, 0.09, steel, 8);
  b.cyl(0x5a5853, [0, H + 0.2, 0], 0.13, 0.7, 'y', steel, 8);
  b.move({ does: 'turn', at: hub, axis: 'z', seconds: 4.4 }, () => {
  for (const r of [0.62, 1.55]) b.ring(0x8a8c88, hub, r, 0.035, 'z', steel);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * kit.TAU, p = (r, t = 0) => [hub[0] + Math.cos(a + t) * r, hub[1] + Math.sin(a + t) * r, hub[2]];
    b.add(new kit.T.BoxGeometry(1.1, 0.26, 0.02), i % 6 ? 0xb9bab2 : 0xa33a2c, p(1.12), [1, 1, 1], steel, [0.45, 0, a]);
    if (i % 3 === 0) b.rod(0x6c6a64, hub, p(1.55), 0.02, steel, 4);
  }
  });
  b.rod(0x6c6a64, [0, H + 0.45, -0.2], [0, H + 0.45, -2.1], 0.03, steel, 5);
  b.box(0xa33a2c, [0, H + 0.5, -2.35], [0.03, 0.85, 1.3], satin);
  b.box(0xe8dfca, [0.02, H + 0.5, -2.35], [0.02, 0.16, 1.1], satin);
  // Stock tank and pump
  b.cyl(0x7a6146, [2.6, 0.4, 0.6], 1.3, 0.8, 'y', kit.finish.boards, 24);
  for (const y of [0.18, 0.62]) b.cyl(0x3a342e, [2.6, y, 0.6], 1.315, 0.05, 'y', satin, 24);
  b.cyl(0x4b686c, [2.6, 0.72, 0.6], 1.2, 0.18, 'y', kit.finish.enamel, 24);
  b.pipe(0x5a5853, [[0, 0.95, 0], [0.8, 1.05, 0.2], [1.6, 1.0, 0.45], [1.75, 0.85, 0.5]], 0.045, steel);
  b.cyl(0x39424a, [0, 0.6, 0], 0.12, 1.2, 'y', steel, 8);
}
