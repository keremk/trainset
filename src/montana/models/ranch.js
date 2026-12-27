import { wood, thing } from '../shared/western.js';
import { cowboy, lady } from '../shared/people.js';
import { dog } from '../shared/animals.js';

export const info = {
  kind: 'building', type: 'home',
  name: 'Log ranch house',
  about: 'Lodgepole logs with white chinking, a stone chimney and a long porch',
  color: 0x7a5a3c,
  paints: [{ name: 'Roof', color: 0x635548 }],
};

export default function (kit) {
  const b = kit.batch('Ranch house'), m = wood(kit), { matte, satin } = kit.finish;
  const bark = kit.material({
    roughness: 0.95,
    dress: {
      color: `float a = abs(kUp.x) > .5 ? kPos.z : kPos.x; diffuseColor.rgb *= .7 + .5 * kNoise(vec2(a * 1.4, floor(kPos.y * 3.2) * 7.)); diffuseColor.rgb *= 1. - .3 * kNoise(vec2(a * 6., kPos.y * 50.)) * kSeen(.05);`,
    },
  });
  const w = 12, d = 7.4, h = 2.9, F = 0.45, z = d / 2, c = 0x7a5a3c, R = 0.155;
  kit.wall(b, 0x857c6d, [0, F / 2, 0], [w + 0.4, F, d + 0.4], kit.finish.stone);
  b.box(0xb7ac94, [0, F + h / 2, 0], [w - 0.12, h, d - 0.12], matte);
  const rows = Math.round(h / (R * 1.9));
  for (let i = 0; i < rows; i++) {
    const y = F + R + i * R * 1.9;
    for (const s of [-1, 1]) {
      b.cyl(c, [0, y, s * z], R, w + 0.9, 'x', bark, 8);
      b.cyl(c, [(s * w) / 2, y + R * 0.95, 0], R, d + 0.9, 'z', bark, 8);
    }
  }
  const top = F + h + 0.15, roof = 0x635548;
  kit.gableRoof(b, { at: [0, top, 0], width: w, depth: d, rise: 2.4, over: 0.55, gableOver: 0.8, color: roof, skin: m.shingle, gable: c, gableSkin: m.planks });
  for (const s of [-1, 1]) for (const zz of [-2.4, 0, 2.4]) b.cyl(c, [s * (w / 2 + 0.45), top + 2.2 * (1 - Math.abs(zz) / z) - 0.1, zz], 0.12, 1.1, 'x', bark, 7);
  // Chimney of river stones
  kit.wall(b, 0x8d857a, [-w / 2 - 0.55, 1.6, -0.4], [1.0, 3.2, 1.9], kit.finish.stone);
  kit.wall(b, 0x8d857a, [-w / 2 - 0.5, 4.6, -0.4], [0.8, 3.6, 1.1], kit.finish.stone);
  b.box(0x6f675c, [-w / 2 - 0.5, 6.45, -0.4], [1.0, 0.16, 1.3], kit.finish.stone);
  // Porch on peeled posts
  b.box(0x86705a, [0, F - 0.05, z + 1.3], [w, 0.1, 2.4], m.deck);
  b.box(0x5a4b3b, [0, F / 2 - 0.08, z + 1.2], [w - 0.2, F - 0.14, 2.1], m.planks);
  for (let i = 0; i < 6; i++) {
    const x = -w / 2 + 0.2 + (i * (w - 0.4)) / 5;
    b.cyl(0x8a6a48, [x, F + 1.2, z + 2.35], 0.1, 2.4, 'y', bark, 8, 0.085);
    if (i !== 2 && i < 5) for (const y of [0.45, 0.85]) b.rod(0x8a6a48, [x, F + y, z + 2.35], [x + (w - 0.4) / 5, F + y, z + 2.35], 0.05, bark, 6);
  }
  b.cyl(0x8a6a48, [0, F + 2.45, z + 2.35], 0.12, w + 0.5, 'x', bark, 8);
  b.box(roof, [0, F + 2.95, z + 1.3], [w + 0.8, 0.09, 3.1], m.shingle, [0.26, 0, 0]);
  for (const k of [0, 1]) b.box(0x86705a, [-0.95, 0.14 * (2 - k), z + 2.65 + k * 0.3], [1.9, 0.14, 0.32], m.deck);
  kit.door(b, [-0.95, F, z + 0.16], [1.1, 2.1], { color: 0x54381f });
  for (const x of [-4.1, 2.0, 4.4]) kit.window(b, [x, F + 1.55, z + 0.15], [1.1, 1.15], { panes: [3, 2], frame: 0xd8cba9, sill: true, curtains: true });
  for (const x of [-3.2, 3.2]) kit.window(b, [x, F + 1.55, -z - 0.15], [1.1, 1.15], { turn: Math.PI, panes: [3, 2], frame: 0xd8cba9, sill: true, curtains: true });
  kit.window(b, [w / 2 + 0.16, F + 1.55, 0], [1.1, 1.15], { turn: Math.PI / 2, panes: [3, 2], frame: 0xd8cba9, sill: true, curtains: true });
  // Antlers, firewood, lamps
  for (const s of [-1, 1]) {
    b.pipe(0xd6c7a4, [[-0.95 + s * 0.05, F + 2.35, z + 0.25], [-0.95 + s * 0.4, F + 2.45, z + 0.4], [-0.95 + s * 0.55, F + 2.85, z + 0.42]], 0.022, matte);
    for (const t of [0.3, 0.46]) b.rod(0xd6c7a4, [-0.95 + s * t, F + 2.45, z + 0.38], [-0.95 + s * (t - 0.06), F + 2.72, z + 0.45], 0.016, matte, 4);
  }
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9 - r; i++) b.cyl([0x9a7a50, 0x86663f, 0xa88a5c][(i + r) % 3], [3.4 + i * 0.26 + r * 0.13, F + 0.13 + r * 0.22, z + 0.62], 0.125, 0.6, 'z', matte, 7);
  for (const x of [-2.4, 0.6]) thing.lantern(b, kit, x, F + 2.25, z + 1.8);
  thing.rocker(b, kit, -3.6, F, z + 1.3, 0.3);
  thing.barrel(b, kit, w / 2 + 0.6, 0, z - 0.3, 1.1);
  b.stamp([-1.9, F, z + 1.7], [0, 0.3, 0], 1, () => cowboy(kit, b, { shirt: 0x8d8468, vest: 0x44352a, hat: 0xb59a6c, left: 'belt', right: 'hip', beard: 0x9c9384, hair: 0x9c9384 }));
  b.stamp([0.9, F, z + 1.5], [0, -0.2, 0], 1, () => lady(kit, b, { dress: 0x7d4b45, trim: 0xeadfc6, apron: 0xefe8d8, left: 'basket', right: 'down', hair: 0x5a4030 }));
  b.stamp([-3.1, 0, z + 3.3], [0, 0.6, 0], 1, () => dog(kit, b));
}
