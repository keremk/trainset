// Carpentry of temples and shrines: round posts, bracket sets, lattice windows, doors, railings, lanterns.
import { skins, ink, tone } from './skin.js';

// Three-on-one bracket under an eave, facing +z
export function bracket(kit, b, x, y, z, color, size = 1, white = ink.plaster) {
  const S = skins(kit), s = size, box = (p, d) => b.box(color, [x + p[0] * s, y + p[1] * s, z + p[2] * s], d.map((v) => v * s), S.lacquer);
  box([0, 0.12, 0], [0.42, 0.24, 0.42]);
  box([0, 0.33, 0], [1.25, 0.18, 0.18]);
  box([0, 0.33, 0.3], [0.18, 0.18, 0.8]);
  for (const i of [-0.5, 0, 0.5]) box([i, 0.5, 0], [0.26, 0.16, 0.26]);
  box([0, 0.5, 0.6], [0.26, 0.16, 0.26]);
  box([0, 0.66, 0.6], [1.1, 0.16, 0.16]);
  box([0, 0.66, 0], [1.6, 0.16, 0.18]);
  for (const i of [-0.63, 0.63]) b.box(white, [x + i * s, y + 0.33 * s, z], [0.02 * s, 0.13 * s, 0.13 * s], S.clay);
  b.box(white, [x, y + 0.33 * s, z + 0.71 * s], [0.13 * s, 0.13 * s, 0.02 * s], S.clay);
}
// Window with upright green bars, facing +z
export function renji(kit, b, [x, y, z], [w, h], color, bars = 0x3f6a55) {
  const S = skins(kit);
  b.box(0x2a241d, [x, y, z], [w, h, 0.04], S.wood);
  for (const s of [-1, 1]) { b.box(color, [x + (s * w) / 2, y, z + 0.05], [0.12, h + 0.24, 0.12], S.lacquer); b.box(color, [x, y + (s * h) / 2, z + 0.05], [w + 0.2, 0.12, 0.13], S.lacquer); }
  const n = Math.max(4, Math.round(w / 0.16));
  for (let i = 1; i < n; i++) b.box(bars, [x - w / 2 + (i * w) / n, y, z + 0.05], [0.07, h, 0.07], S.lacquer, [0, kit.PI / 4, 0]);
}
// Pair of plank doors with metal fittings, facing +z, at on the floor
export function planks(kit, b, [x, y, z], [w, h], color, frame) {
  const S = skins(kit);
  for (const s of [-1, 1]) {
    b.box(color, [x + (s * w) / 4, y + h / 2, z + 0.03], [w / 2 - 0.03, h, 0.07], S.lacquer);
    b.box(frame, [x + s * (w / 2 + 0.07), y + h / 2, z + 0.05], [0.16, h + 0.1, 0.16], S.lacquer);
    for (const t of [0.12, 0.5, 0.88]) b.box(0xb8923e, [x + s * w * 0.3, y + h * t, z + 0.075], [w * 0.36, 0.07, 0.02], S.gold);
    b.ring(0xb8923e, [x + s * 0.13, y + h * 0.46, z + 0.1], 0.07, 0.018, 'z', S.gold);
  }
  b.box(frame, [x, y + h + 0.08, z + 0.05], [w + 0.34, 0.18, 0.18], S.lacquer);
  b.box(frame, [x, y + 0.05, z + 0.05], [w + 0.34, 0.12, 0.2], S.lacquer);
}
// Sliding paper doors with a fine grid, facing +z
export function shoji(kit, b, [x, y, z], [w, h], o = {}) {
  const S = skins(kit), { frame = 0x3a2a1e, cols = Math.max(2, Math.round(w / 0.9)), low = 0.55, cells = 3 } = o;
  b.box(0xf3ead6, [x, y + h / 2, z], [w, h, 0.03], S.paper);
  if (low) b.box(0x6d5038, [x, y + low / 2, z + 0.02], [w, low, 0.03], S.wood);
  for (let i = 0; i <= cols; i++) b.box(frame, [x - w / 2 + (i * w) / cols, y + h / 2, z + 0.03], [0.07, h, 0.06], S.wood);
  for (const t of [low, h - 0.03, 0.03]) b.box(frame, [x, y + t, z + 0.03], [w, 0.06, 0.06], S.wood);
  for (let i = 0; i < cols; i++) for (let k = 1; k < cells; k++) b.box(frame, [x - w / 2 + ((i + k / cells) * w) / cols, y + (h + low) / 2, z + 0.02], [0.022, h - low, 0.025], S.wood);
  const rows = Math.max(2, Math.round((h - low) / 0.36));
  for (let k = 1; k < rows; k++) b.box(frame, [x, y + low + ((h - low) * k) / rows, z + 0.02], [w, 0.022, 0.025], S.wood);
}
// Upright timber lattice in front of a dark or lit opening, facing +z
export function lattice(kit, b, [x, y, z], [w, h], o = {}) {
  const S = skins(kit), { color = ink.wood, step = 0.13, lit = true, back = 0xe9d9b8, deep = 0.09 } = o;
  b.box(lit ? back : 0x1b1613, [x, y + h / 2, z - 0.05], [w, h, 0.03], lit ? S.paper : S.wood);
  const n = Math.round(w / step);
  for (let i = 0; i <= n; i++) b.box(color, [x - w / 2 + (i * w) / n, y + h / 2, z + deep / 2], [i % 4 ? 0.035 : 0.06, h, deep], S.wood);
  for (const t of [0.04, h * 0.36, h * 0.7, h - 0.04]) b.box(color, [x, y + t, z + 0.02], [w + 0.08, 0.07, deep * 0.7], S.wood);
}
// Railing with three bars along a line of points, posts with bronze caps
export function railing(kit, b, pts, h, color, o = {}) {
  const S = skins(kit), { step = 1.5, caps = true, skin = S.lacquer } = o;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p, q] = [pts[i], pts[i + 1]], l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(l / step));
    for (const t of [0.22, 0.58, 1]) b.rod(color, [p[0], p[1] + h * t, p[2]], [q[0], q[1] + h * t, q[2]], t === 1 ? 0.06 : 0.04, skin, t === 1 ? 6 : 4);
    for (let k = i ? 1 : 0; k <= n; k++) {
      const u = k / n, c = [0, 1, 2].map((j) => p[j] + (q[j] - p[j]) * u), end = k === 0 || k === n;
      b.box(color, [c[0], c[1] + h * (end ? 0.56 : 0.5), c[2]], [end ? 0.15 : 0.07, h * (end ? 1.12 : 1), end ? 0.15 : 0.07], skin);
      if (end && caps) { b.cyl(0x6f8f78, [c[0], c[1] + h * 1.16, c[2]], 0.1, 0.1, 'y', S.gold, 8); b.ball(0x6f8f78, [c[0], c[1] + h * 1.3, c[2]], [0.09, 0.14, 0.09], S.gold); }
    }
  }
}
// Paper lantern hanging with its top at y
export function lantern(kit, b, x, y, z, r = 0.24, h = 0.72, o = {}) {
  const S = skins(kit), { skin = S.lantern, text, color = 0xffffff } = o;
  b.cyl(color, [x, y - h * 0.28, z], r * 0.7, h * 0.3, 'y', skin, 10, r * 0.6);
  b.cyl(color, [x, y - h * 0.5, z], r, h * 0.34, 'y', skin, 10, r);
  b.cyl(color, [x, y - h * 0.76, z], r * 0.62, h * 0.22, 'y', skin, 10, r);
  for (const t of [0.12, 0.9]) b.cyl(0x18130f, [x, y - h * t, z], r * 0.62, h * 0.07, 'y', kit.finish.satin, 10);
  for (const t of [0.34, 0.42, 0.5, 0.58, 0.66]) b.ring(0x7a3a1c, [x, y - h * t, z], r * 1.005, 0.008, 'y', kit.finish.matte);
  if (text) kit.sign(b, text, [x, y - h * 0.5, z + r + 0.015], [r * 1.1, h * 0.5], { ink: '#2a1410', back: 'none' });
}
// Broad stone stair rising towards -z from the front edge at z
export function steps(kit, b, [x, y, z], w, rise, count, tread = 0.32, color = ink.stone) {
  const S = skins(kit);
  for (let i = 0; i < count; i++) {
    const h = (rise * (i + 1)) / count;
    b.box(color, [x, y + h / 2, z - i * tread - tread / 2], [w, h, tread], S.granite);
    b.box(tone(color, 0xffffff, 0.12), [x, y + h - 0.03, z - i * tread - 0.03], [w + 0.04, 0.07, 0.07], S.granite);
  }
  for (const s of [-1, 1]) b.box(color, [x + s * (w / 2 + 0.16), y + rise * 0.55, z - (count * tread) / 2], [0.3, 0.26, Math.hypot(count * tread, rise)], S.granite, [Math.atan2(rise, count * tread), 0, 0]);
}
