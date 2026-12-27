import { wood } from '../shared/western.js';
import { cowboy, lady } from '../shared/people.js';

export const info = {
  kind: 'building', type: 'worship',
  name: 'Prairie church',
  about: 'White clapboard, pointed windows and a bell',
  color: 0xe4dfd0,
  paints: [{ name: 'Roof', color: 0x5a5148 }],
};

export default function (kit) {
  const b = kit.batch('Church'), m = wood(kit), { matte, satin } = kit.finish, T = kit.T;
  const w = 7.4, d = 13, h = 4.6, F = 0.7, c = 0xe4dfd0, trim = 0xf2eee2, roof = 0x5a5148, front = d / 2;
  kit.wall(b, 0x837a6c, [0, F / 2, 0], [w + 0.25, F, d + 0.25], kit.finish.stone);
  b.box(c, [0, F + h / 2, 0], [w, h, d], m.siding);
  kit.gableRoof(b, { at: [0, F + h, 0], width: d, depth: w, rise: 4.1, over: 0.5, gableOver: 0.4, turn: Math.PI / 2, color: roof, skin: m.shingle, gable: c, gableSkin: m.siding });
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(trim, [(s * w) / 2, F + h / 2, (k * d) / 2], [0.22, h, 0.22], satin);
  // Pointed windows with colored panes
  const lancet = (x, y, z, ww, hh, turn) => b.stamp([x, y, z], [0, turn, 0], 1, () => {
    const arch = (r, up) => new T.Shape([new T.Vector2(-r, 0), new T.Vector2(r, 0), new T.Vector2(r, hh), new T.Vector2(r * 0.72, hh + up * 0.55), new T.Vector2(0, hh + up), new T.Vector2(-r * 0.72, hh + up * 0.55), new T.Vector2(-r, hh)]);
    b.add(new T.ExtrudeGeometry(arch(ww / 2 + 0.12, ww * 0.95 + 0.14), { depth: 0.08, bevelEnabled: false }), trim, [0, -0.08, 0], [1, 1, 1], satin);
    b.add(new T.ExtrudeGeometry(arch(ww / 2, ww * 0.95), { depth: 0.02, bevelEnabled: false }), 0xffffff, [0, 0, 0.08], [1, 1, 1], kit.finish.glass);
    b.box(trim, [0, hh / 2 + 0.3, 0.11], [0.05, hh + 0.6, 0.03], satin);
    for (const k of [0.33, 0.68, 1]) b.box(trim, [0, hh * k, 0.11], [ww, 0.04, 0.03], satin);
    b.box(trim, [0, -0.1, 0.1], [ww + 0.4, 0.1, 0.24], satin);
  });
  for (const s of [-1, 1]) for (const z of [-4.3, -1.4, 1.5, 4.4]) lancet(s * (w / 2), F + 1.15, z, 0.85, 1.9, (s * Math.PI) / 2);
  // The tower stands before the front wall
  const tw = 2.9, tz = front + 0.7, th = 8.9;
  b.box(c, [0, F + th / 2, tz], [tw, th, tw], m.siding);
  kit.wall(b, 0x837a6c, [0, F / 2, tz], [tw + 0.2, F, tw + 0.2], kit.finish.stone);
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(trim, [(s * tw) / 2, F + th / 2, tz + (k * tw) / 2], [0.18, th, 0.18], satin);
  for (const y of [5.7, 8.9]) b.box(trim, [0, F + y, tz], [tw + 0.45, 0.16, tw + 0.45], satin);
  // Bell stage, open on four sides
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(trim, [s * 1.15, F + th + 0.95, tz + k * 1.15], [0.34, 1.9, 0.34], satin);
  b.box(trim, [0, F + th + 1.98, tz], [tw + 0.3, 0.2, tw + 0.3], satin);
  b.rod(0x4a3728, [-1.1, F + th + 1.62, tz], [1.1, F + th + 1.62, tz], 0.06, matte, 6);
  b.add(kit.loft([[0.46, 0], [0.43, 0.08], [0.32, 0.32], [0.26, 0.6], [0.12, 0.74], [0.01, 0.76]].map(([r, y]) => Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * kit.TAU) * r, y, Math.sin((i / 16) * kit.TAU) * r])), 0xffffff), 0xb58a3c, [0, F + th + 0.8, tz], [1, 1, 1], kit.finish.chrome);
  b.add(new T.ConeGeometry(2.3, 4.5, 4), roof, [0, F + th + 4.3, tz], [1, 1, 1], m.shingle, [0, Math.PI / 4, 0]);
  b.rod(0xe8e0c8, [0, F + th + 6.4, tz], [0, F + th + 7.9, tz], 0.05, satin, 6);
  b.box(0xe8e0c8, [0, F + th + 7.4, tz], [0.72, 0.09, 0.09], satin);
  // Door, steps, a round window
  kit.door(b, [0, F, tz + tw / 2 + 0.02], [1.5, 2.5], { double: true, color: 0x6a3a2a });
  b.cyl(trim, [0, F + 4.3, tz + tw / 2 + 0.03], 0.62, 0.08, 'z', satin, 24);
  b.cyl(0xffffff, [0, F + 4.3, tz + tw / 2 + 0.08], 0.5, 0.03, 'z', kit.finish.glass, 24);
  for (const t of [0, 0.785, 1.571, 2.356]) b.box(trim, [0, F + 4.3, tz + tw / 2 + 0.105], [1.0, 0.04, 0.02], satin, [0, 0, t]);
  lancet(0, F + 6.3, tz + tw / 2, 0.8, 1.1, 0);
  for (let i = 0; i < 4; i++) b.box(0x8a7760, [0, F - 0.09 - i * 0.17, tz + tw / 2 + 0.55 + i * 0.32], [2.4, 0.17, 0.62], m.deck);
  for (const s of [-1, 1]) b.rod(trim, [s * 1.25, F + 0.95, tz + tw / 2 + 0.2], [s * 1.25, 0.95, tz + tw / 2 + 1.75], 0.035, satin, 5), b.rod(trim, [s * 1.25, 0, tz + tw / 2 + 1.75], [s * 1.25, 0.98, tz + tw / 2 + 1.75], 0.04, satin, 5);
  kit.wall(b, 0x87503a, [w * 0.28, F + h + 3.3, -d * 0.34], [0.6, 2.8, 0.6], kit.finish.brick);
  // The minister greets a family
  b.stamp([1.7, 0, tz + 3.1], [0, 0.5, 0], 1, () => cowboy(kit, b, { hat: 0x1f1c1a, coat: 0x201f20, vest: 0x201f20, shirt: 0xf3efe4, trousers: 0x201f20, bandana: 0xf3efe4, gun: false, left: 'hold', right: 'stand', beard: 0xb8b0a2, hair: 0xb8b0a2 }));
  b.stamp([2.4, 0, tz + 4.3], [0, -2.5, 0], 1, () => lady(kit, b, { dress: 0x6b7f96, trim: 0xf3ecdb, bonnet: 0xf0e8d2, left: 'clasp', right: 'clasp' }));
}
