// Kyoto townhouses: narrow fronts with timber lattice, a tiled pent roof, clay upper floor and things on the doorstep.
import { roof } from './roof.js';
import { skins, ink, tone } from './skin.js';
import { lattice, shoji, lantern } from './temple.js';
import { cushion, bead } from './leaf.js';

// Split shop curtain hung from a rod, facing +z
export function noren(kit, b, [x, y, z], [w, h], color, text, o = {}) {
  const S = skins(kit), n = o.parts ?? Math.max(2, Math.round(w / 0.5)), part = w / n;
  b.rod(0x6b4a2c, [x - w / 2 - 0.12, y, z], [x + w / 2 + 0.12, y, z], 0.022, S.wood, 6);
  // Every panel hangs from the rod and stirs a little in the wind.
  const chars = [...(text ?? '')], size = Math.min(part * 0.95, h * 0.62), alone = chars.length === 1 && n % 2 === 1;
  const stir = (i, draw) => b.move({ does: 'sway', at: [x, y, z], axis: 'x', angle: 0.12, seconds: 3.1, start: i * 0.17 + x }, draw);
  const panel = (i) => { const k = ((i * 7) % 3) - 1; b.box(color, [x - w / 2 + part * (i + 0.5), y - h / 2, z + 0.02 * k], [part - 0.03, h, 0.014], S.cloth, [0.05 * k, 0.04 * k, 0]); };
  const letter = (t, i) => kit.sign(b, t, [x + (i - (chars.length - 1) / 2) * (w / chars.length), y - h * 0.5, z + 0.05], [size, size], { ink: o.ink ?? '#f3ecdc', back: 'none' });
  if (alone) for (let i = 0; i < n; i++) stir(i, () => { panel(i); if (i === (n - 1) / 2) letter(chars[0], 0); });
  else stir(0, () => { for (let i = 0; i < n; i++) panel(i); chars.forEach(letter); });
}
// Reed blind hanging in front of a window
export function blind(kit, b, [x, y, z], [w, h], color = 0xb79a62) {
  const S = skins(kit), n = Math.round(h / 0.07);
  b.box(tone(color, 0x4a3a20, 0.35), [x, y - h / 2, z], [w, h, 0.012], S.wood);
  for (let i = 0; i < n; i++) b.box(color, [x, y - (i + 0.5) * (h / n), z + 0.015], [w, 0.045, 0.02], S.wood);
  for (const s of [-0.38, 0, 0.38]) b.box(0x5b2f24, [x + s * w, y - h / 2, z + 0.03], [0.03, h, 0.01], S.cloth);
}
// Curved bamboo guard at the foot of a wall
export function guard(kit, b, [x, y, z], w) {
  const n = Math.round(w / 0.11), S = skins(kit);
  for (let i = 0; i <= n; i++) {
    const c = x - w / 2 + (i * w) / n;
    b.rod(0xb69a5a, [c, y, z + 0.42], [c, y + 0.55, z + 0.27], 0.024, S.wood, 4);
    b.rod(0xb69a5a, [c, y + 0.55, z + 0.27], [c, y + 0.86, z + 0.02], 0.024, S.wood, 4);
  }
  for (const [h, d] of [[0.2, 0.39], [0.55, 0.3], [0.8, 0.1]]) b.rod(0x8f743f, [x - w / 2, y + h, z + d], [x + w / 2, y + h, z + d], 0.022, S.wood, 4);
}
export function pots(kit, b, x, z, n, seed) {
  const r = kit.random(seed);
  for (let i = 0; i < n; i++) {
    const px = x + i * 0.42 * (r() > 0.5 ? 1 : 0.9), pz = z + r() * 0.16, s = 0.13 + r() * 0.07, h = 0.22 + r() * 0.12;
    b.cyl([0x7b5a45, 0x3f5560, 0x8d8a80, 0x5a4334][i % 4], [px, h / 2, pz], s * 0.8, h, 'y', kit.finish.satin, 10, s);
    const green = [0x4d6a36, 0x5d7a3c, 0x3f5a34][Math.floor(r() * 3)], tall = 0.3 + r() * 0.5;
cushion(kit, b, [px, h + tall * 0.55, pz], [s * 1.45, tall * 0.62, s * 1.45], [green, tone(green, 0x9aa858, 0.35)], { n: 60, size: 0.17, seed: i % 3 });
    if (r() > 0.45) for (let k = 0; k < 6; k++) { const a = r() * 6.3; bead(kit, b, [0xe58fa6, 0xf0e6ea, 0xd6485a][i % 3], [px + Math.cos(a) * 0.14, h + tall * (0.5 + 0.5 * r()), pz + Math.sin(a) * 0.14], [0.045, 0.04, 0.045], kit.finish.matte); }
  }
}
export function machiya(kit, b, o) {
  const S = skins(kit);
  const { w = 6, d = 11, low = 3.1, high = 2.5, wood = ink.wood, wall = ink.ochre, tile = ink.tile, style = 'shop', cloth = 0x2c3f63, name = '京', nameInk, seed = 1, upper = 'slits', full = false } = o;
  const r = kit.random(seed), top = low + high, f = d / 2, base = 0.22;
  // Plinth, ground floor in boards, upper floor in clay
  kit.wall(b, 0x837d71, [0, base / 2, 0], [w + 0.1, base, d + 0.1], S.granite);
  b.box(wood, [0, base + (low - base) / 2, -0.1], [w, low - base, d - 0.2], S.planks);
  b.box(wall, [0, low + high / 2, -0.35], [w - 0.02, high, d - 0.9], S.clay);
  // Corner posts and beams of the front
  for (const s of [-1, 1]) b.box(wood, [s * (w / 2 - 0.09), low / 2, f - 0.02], [0.2, low, 0.2], S.wood);
  b.box(wood, [0, low - 0.12, f], [w, 0.26, 0.2], S.wood);
  b.box(wood, [0, 0.3, f], [w, 0.18, 0.2], S.granite);
  // Entrance on one side, lattice bay or open shop on the other
  const side = seed % 2 ? 1 : -1, dw = Math.min(1.9, w * 0.32), dx = side * (w / 2 - dw / 2 - 0.25), fw = w - dw - 0.75, fx = -side * (w / 2 - fw / 2 - 0.25);
  b.box(0x17120e, [dx, 1.3, f - 0.02], [dw, 2.2, 0.04], S.wood);
  shoji(kit, b, [dx, base, f + 0.01], [dw, 2.05], { frame: wood, cols: 2, low: 0.4 });
  b.box(wood, [dx - side * (dw / 2 + 0.1), low / 2, f + 0.03], [0.16, low, 0.18], S.wood);
  b.box(0x8f8a7e, [dx, 0.08, f + 0.42], [dw * 0.8, 0.16, 0.62], S.granite);
  noren(kit, b, [dx, 2.32, f + 0.2], [dw * 0.96, style === 'tea' ? 0.62 : 0.85], cloth, name, { ink: nameInk, parts: 3 });
  if (style === 'open') {
    // Open shopfront with a stepped counter full of goods, lit from inside
    b.box(0x241a12, [fx, 1.5, f - 0.01], [fw, 2.35, 0.04], S.wood);
    b.box(0xf2d9a8, [fx, 2.05, f + 0.01], [fw - 0.2, 1.1, 0.02], S.paper);
    for (let i = 0; i < 4; i++) b.box(0x7a5636, [fx, 0.42 + i * 0.33, f + 0.62 - i * 0.19], [fw - 0.1, 0.05, 0.3], S.wood);
    b.box(0x6a4629, [fx, 0.3, f + 0.42], [fw - 0.1, 0.32, 0.62], S.planks);
    const goods = o.goods ?? [0xd8d0bd, 0x3f5b78, 0x8b3a2c, 0x59704a, 0xc99a3e];
    for (let i = 0; i < 4; i++) for (let k = 0; k < Math.floor(fw / 0.24); k++) {
      const c = goods[Math.floor(r() * goods.length)], gx = fx - fw / 2 + 0.2 + k * 0.24, gy = 0.45 + i * 0.33, gz = f + 0.62 - i * 0.19;
      k % 3 ? b.cyl(c, [gx, gy + 0.08, gz], 0.065, 0.16 + r() * 0.06, 'y', kit.finish.enamel, 8, 0.085) : b.box(c, [gx, gy + 0.07, gz], [0.17, 0.14, 0.2], kit.finish.satin);
    }
    for (let i = 0; i < 3; i++) kit.sign(b, ['抹茶', '八ツ橋', '清水焼'][(i + seed) % 3], [fx - fw / 3 + (i * fw) / 3, 2.25, f + 0.3], [0.7, 0.26], { ink: '#3a1d14', back: '#efe4c8' });
  } else {
    lattice(kit, b, [fx, 0.55, f + (style === 'tea' ? 0.12 : 0.24)], [fw, low - 1.05], { color: wood, step: style === 'tea' ? 0.1 : 0.14 });
    if (style !== 'tea') {
      b.box(wood, [fx, 0.48, f + 0.16], [fw + 0.14, 0.14, 0.42], S.wood);
      b.box(wood, [fx, low - 0.46, f + 0.16], [fw + 0.14, 0.12, 0.42], S.wood);
    }
    guard(kit, b, [fx, 0, f + (style === 'tea' ? 0.12 : 0.26)], fw);
  }
  // Tiled pent roof above the ground floor
  b.stamp([0, low - 0.02, f - 0.42], [0, 0, 0], [1, 1, 1], () => roof(kit, b, { w: w - 0.24, d: 0.02, over: 1.42, side: 0.16, rise: 0.62, gable: 0, lift: 0.03, half: true, ridge: 0.2, color: tile, pitch: 0.3, thick: 0.1, bend: 0.9, rafters: 0.38, under: wood }));
  // Upper floor
  if (upper === 'slits') {
    for (const i of w > 7 ? [-1, 0, 1] : [-0.5, 0.5]) {
      const cx = i * (w * (w > 7 ? 0.3 : 0.44)), ww = w * (w > 7 ? 0.22 : 0.34), wy = low + high * 0.62;
      b.box(0x1d1713, [cx, wy, f - 0.79], [ww, 0.8, 0.02], S.wood);
      for (let k = 0; k <= Math.round(ww / 0.2); k++) b.round(wall, [cx - ww / 2 + k * 0.2, wy, f - 0.76], [0.1, 0.82, 0.12], 0.03, S.clay);
      for (const s of [-1, 1]) b.box(wall, [cx, wy + s * 0.44, f - 0.75], [ww + 0.22, 0.09, 0.14], S.clay);
    }
  } else {
    const ww = w - 0.7, wy = low + 0.72;
    shoji(kit, b, [0, wy, f - 0.78], [ww, high - 1.0], { frame: wood, low: 0.25 });
    // Narrow gallery with a railing and reed blinds
    b.box(wood, [0, wy - 0.08, f - 0.42], [ww + 0.3, 0.09, 0.74], S.wood);
    for (const t of [0.24, 0.62]) b.box(wood, [0, wy + t, f - 0.09], [ww + 0.3, 0.06, 0.06], S.wood);
    for (let i = 0; i <= Math.round(ww / 0.32); i++) b.box(wood, [-ww / 2 + i * 0.32, wy + 0.3, f - 0.09], [0.035, 0.62, 0.035], S.wood);
    if (upper === 'blinds') for (const s of [-1, 1]) blind(kit, b, [s * ww * 0.25, top - 0.12, f - 0.12], [ww * 0.46, 1.02 + 0.22 * r()]);
  }
  for (const s of [-1, 1]) b.box(wood, [s * (w / 2 - 0.08), low + high / 2, f - 0.78], [0.16, high, 0.14], S.wood);
  b.box(wood, [0, top - 0.1, f - 0.78], [w, 0.2, 0.16], S.wood);
  // Side posts and rails in the clay, visible in the gaps between houses
  for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) b.box(wood, [s * (w / 2 + 0.005), low + high / 2, (i * (d - 1.4)) / 4.4], [0.05, high, 0.14], S.wood);
  b.stamp([0, top - 0.05, -0.35], [0, 0, 0], [1, 1, 1], () => roof(kit, b, { w, d: d - 0.9, over: 1.05, side: 0.34, rise: (d + 1.2) * (o.pitch ?? 0.24), gable: 0, lift: 0.06, color: tile, pitch: 0.32, bend: 0.82, rafters: 0.45, under: wood, ends: wall, trim: wood, ridge: 0.34 }));
  // Smoke vent on the ridge
  if (o.vent) b.stamp([w * 0.12 * side, top + (d + 1.2) * 0.24 - 0.15, -0.35], [0, 0, 0], [1, 1, 1], () => { b.box(wall, [0, 0.3, 0], [1.5, 0.7, 1.1], S.clay); b.box(0x1b1613, [0, 0.42, 0.56], [1.1, 0.34, 0.02], S.wood); b.stamp([0, 0.55, 0], [0, 0, 0], [1, 1, 1], () => roof(kit, b, { w: 1.5, d: 1.1, over: 0.34, side: 0.24, rise: 0.5, gable: 0, lift: 0, color: tile, pitch: 0.3, thick: 0.08, ridge: 0.18 })); });
  // Copper gutters and pipe, meter box, air conditioner behind
  b.cyl(0x6d5a48, [0, low + 0.02, f + 0.98], 0.05, w + 0.1, 'x', kit.finish.metal, 8);
  b.rod(0x6d5a48, [-side * (w / 2 - 0.04), low, f + 0.94], [-side * (w / 2 - 0.02), low - 0.4, f + 0.14], 0.035, kit.finish.metal, 6);
  b.rod(0x6d5a48, [-side * (w / 2 - 0.02), low - 0.4, f + 0.14], [-side * (w / 2 - 0.02), 0.1, f + 0.14], 0.035, kit.finish.metal, 6);
  b.round(0xb9b5aa, [w * 0.03, 0.5, -f - 0.25], [0.8, 0.62, 0.3], 0.04, kit.finish.satin);
  kit.window(b, [-w * 0.2, 1.7, -f - 0.02], [1.6, 1.1], { turn: kit.PI, panes: [2, 1], frame: 0x6b665c, curtains: true });
  kit.door(b, [w * 0.26, 0.2, -f - 0.02], [0.9, 2.05], { turn: kit.PI, color: 0x7a6048, glazed: true });
  if (high > 2) kit.window(b, [0, low + high * 0.55, -f + 0.08], [2, 1], { turn: kit.PI, panes: [3, 1], frame: wood, curtains: true });
  // Lantern by the door, a hanging sign, plants and what the neighbours left
  const lx = dx - side * (dw / 2 + 0.32);
  b.move({ does: 'sway', at: [lx, low - 0.42, f + 0.52], axis: 'z', angle: 0.13, seconds: 2.7, start: seed * 0.31 }, () => lantern(kit, b, lx, low - 0.42, f + 0.52, 0.2, 0.62, { skin: style === 'tea' ? S.red : S.lantern, text: o.lamp ?? '茶' }));
  if (o.board) {
    b.box(0x5a3c22, [fx, low + 0.92, f + 0.12], [Math.min(fw, 2.6), 0.62, 0.08], S.wood);
    kit.sign(b, o.board, [fx, low + 0.92, f + 0.17], [Math.min(fw, 2.6) * 0.86, 0.5], { ink: '#e7cf8d', back: 'none' });
  }
  if (o.flag) { b.rod(0x5b3a22, [side * (w / 2 - 0.1), 2.7, f + 0.2], [side * (w / 2 - 0.1), 2.8, f + 1.15], 0.02, S.wood, 5); b.move({ does: 'sway', at: [side * (w / 2 - 0.1), 2.75, f + 0.85], axis: 'z', angle: 0.16, seconds: 2.4, start: seed * 0.2 }, () => b.box(o.flag, [side * (w / 2 - 0.1), 2.05, f + 0.85], [0.015, 1.4, 0.5], S.cloth)); }
  pots(kit, b, fx - fw / 2 + 0.2, f + (style === 'open' ? 1.05 : 0.82), 2 + (seed % 3), seed);
  if (o.bench) {
    b.box(0xb23a2c, [fx, 0.46, f + 1.15], [1.9, 0.07, 0.72], S.cloth);
    for (const i of [-0.8, 0.8]) for (const k of [-0.28, 0.28]) b.box(0x4a3122, [fx + i, 0.22, f + 1.15 + k], [0.07, 0.44, 0.07], S.wood);
  }
  if (o.parasol) {
    const px = fx + 1.35, pz = f + 1.25;
    b.cyl(0x7b5a34, [px, 1.35, pz], 0.03, 2.7, 'y', S.wood, 6);
    b.cyl(0xb8382b, [px, 2.52, pz], 1.15, 0.42, 'y', S.cloth, 18, 0.06);
    b.ring(0xe9dfc8, [px, 2.33, pz], 1.13, 0.02, 'y', S.cloth);
  }
}
