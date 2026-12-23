// Wooden cars of the 1900s: truss rods, roof walks, open platforms.
import { wood } from './western.js';
import { coupler } from './engines.js';
import { steer } from './animals.js';
import { cowboy, lady } from './people.js';

function under(b, kit, L, w, color = 0x3a2a20) {
  const { matte, satin, casting } = kit.finish, h = L / 2;
  b.box(color, [0, 1.0, 0], [L, 0.24, w - 0.1], matte);
  for (const s of [-1, 1]) {
    b.box(color, [s * (h - 0.06), 0.98, 0], [0.18, 0.3, w], matte);
    coupler(b, kit, s * (h + 0.18), s);
    for (const z of [-0.7, -0.3, 0.3, 0.7]) b.pipe(0x33312f, [[-h + 1, 0.92, z], [-h * 0.42, 0.56, z], [h * 0.42, 0.56, z], [h - 1, 0.92, z]], 0.02, satin);
    b.box(0x33312f, [s * h * 0.42, 0.72, 0], [0.1, 0.34, 1.6], satin);
    b.rod(0x33312f, [s * (h + 0.12), 1.0, s * 0.7], [s * (h + 0.12), 0.55, s * 0.55], 0.025, satin, 5);
  }
  b.cyl(0x33312f, [0.6, 0.72, 0.5], 0.16, 0.9, 'x', casting, 12);
}
const ladder = (b, kit, x, z, turn, y0, y1, color = 0x33312f) => {
  const n = Math.round((y1 - y0) / 0.36);
  for (let i = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n, dx = Math.cos(turn) * 0.24, dz = Math.sin(turn) * 0.24;
    b.rod(color, [x - dx, y, z - dz], [x + dx, y, z + dz], 0.016, kit.finish.satin, 4);
  }
};
const brakeWheel = (b, kit, x, y, z, y0) => {
  b.rod(0x33312f, [x, y0, z], [x, y, z], 0.02, kit.finish.satin, 5);
  b.ring(0x33312f, [x, y, z], 0.2, 0.025, 'y', kit.finish.satin);
  for (const a of [0, 1.05, 2.1]) b.rod(0x33312f, [x - Math.cos(a) * 0.2, y, z - Math.sin(a) * 0.2], [x + Math.cos(a) * 0.2, y, z + Math.sin(a) * 0.2], 0.012, kit.finish.satin, 4);
};
function peaked(b, kit, m, L, w, y, color, rise = 0.32) {
  for (const s of [-1, 1]) b.box(color, [0, y + rise / 2 + 0.03, (s * w) / 4], [L + 0.12, 0.05, Math.hypot(w / 2 + 0.1, rise)], m.planks, [s * Math.atan2(rise, w / 2 + 0.1), 0, 0]);
  for (const z of [-0.19, 0, 0.19]) b.box(0x8f8069, [0, y + rise + 0.15, z], [L + 0.4, 0.035, 0.16], kit.finish.boards);
  for (let i = 0; i <= 8; i++) b.box(0x5b4a38, [(i / 8 - 0.5) * (L - 0.4), y + rise + 0.08, 0], [0.08, 0.12, 0.55], kit.finish.matte);
}

export function boxcar(kit, { color = 0x7a3a2a, name = 'MONTANA CENTRAL', number = '4127', roof = 0x4b3a30, L = 9.8 } = {}) {
  const b = kit.batch('Boxcar'), m = wood(kit), { matte, satin } = kit.finish, w = 2.62, h = 2.35, y = 1.12, z = w / 2;
  under(b, kit, L, w);
  b.box(color, [0, y + h / 2, 0], [L, h, w], m.planks);
  peaked(b, kit, m, L, w, y + h, roof);
  for (const s of [-1, 1]) {
    b.box(color, [0, y + 0.08, s * z], [L, 0.16, 0.08], satin);
    b.box(color, [0, y + h - 0.06, s * z], [L, 0.14, 0.08], satin);
    b.box(color, [s * 0.05, y + h / 2, s * (z + 0.06)], [1.8, h - 0.2, 0.07], m.planks);
    for (const u of [-0.85, 0.85]) b.box(color, [s * 0.05 + u, y + h / 2, s * (z + 0.1)], [0.1, h - 0.2, 0.05], satin);
    b.box(0x33312f, [s * 0.5, y + h - 0.04, s * (z + 0.12)], [3.4, 0.05, 0.05], satin);
    b.box(0x33312f, [s * 0.75, y + h * 0.45, s * (z + 0.13)], [0.4, 0.05, 0.04], satin);
    const t = s > 0 ? 0 : Math.PI;
    kit.sign(b, name, [-s * 3.0, y + h * 0.74, s * (z + 0.012)], [2.9, 0.32], { ink: '#ece3cd', back: 'none', turn: t });
    kit.sign(b, number, [-s * 3.0, y + h * 0.5, s * (z + 0.012)], [1.1, 0.34], { ink: '#ece3cd', back: 'none', turn: t });
    kit.sign(b, 'CAPACITY 60000 LBS', [s * 3.0, y + h * 0.3, s * (z + 0.012)], [1.9, 0.18], { ink: '#ece3cd', back: 'none', turn: t });
    ladder(b, kit, s * (L / 2 - 0.4), s * (z + 0.05), 0, y + 0.1, y + h);
    ladder(b, kit, s * (L / 2 + 0.05), s * 0.85, Math.PI / 2, y + 0.1, y + h);
    for (const u of [-1, 1]) b.box(color, [u * (L / 2), y + h / 2, s * z], [0.12, h, 0.12], satin);
  }
  brakeWheel(b, kit, -L / 2 - 0.12, y + h + 0.7, 0.5, y);
}

export function stockcar(kit, { color = 0x86553a, name = 'NORTHERN STOCK EXPRESS', L = 9.8 } = {}) {
  const b = kit.batch('Cattle car'), m = wood(kit), { matte, satin } = kit.finish, w = 2.62, h = 2.35, y = 1.12, z = w / 2;
  under(b, kit, L, w);
  b.box(0x8a7452, [0, y + 0.03, 0], [L - 0.1, 0.06, w - 0.1], m.deck);
  for (const s of [-1, 1]) {
    for (const [v, t] of [[0.1, 0.2], [0.38, 0.18], [0.66, 0.18], [0.94, 0.18], [1.22, 0.18], [1.55, 0.16], [1.86, 0.16], [2.24, 0.24]]) b.box(color, [0, y + v, s * z], [L, t, 0.05], m.siding);
    for (let i = 0; i <= 10; i++) b.box(color, [(i / 10 - 0.5) * (L - 0.1), y + h / 2, s * (z - 0.05)], [0.1, h, 0.09], satin);
    for (let i = 0; i < 4; i++) { const u = [-4.7, -2.9, 1.0, 2.9][i]; b.rod(color, [u, y + 0.1, s * (z + 0.03)], [u + 1.8, y + h - 0.2, s * (z + 0.03)], 0.04, satin, 4); }
    b.box(color, [0, y + h / 2, s * (z + 0.05)], [0.1, h, 0.06], satin);
    b.box(0x33312f, [0.6, y + h - 0.05, s * (z + 0.08)], [3.2, 0.05, 0.05], satin);
    b.box(0xe4d9bf, [0, y + 1.72, s * (z + 0.055)], [5.4, 0.34, 0.03], satin);
    kit.sign(b, name, [0, y + 1.72, s * (z + 0.075)], [5.2, 0.27], { ink: '#3a1f16', back: 'none', turn: s > 0 ? 0 : Math.PI });
    ladder(b, kit, s * (L / 2 + 0.05), s * 0.85, Math.PI / 2, y + 0.1, y + h);
    for (const v of [0.25, 0.7, 1.15, 1.6, 2.1]) b.box(color, [s * (L / 2 - 0.02), y + v, 0], [0.05, 0.24, w], m.siding);
  }
  peaked(b, kit, m, L, w, y + h, 0x4b3a30);
  brakeWheel(b, kit, -L / 2 - 0.12, y + h + 0.7, 0.5, y);
  const coats = [0x7c3f22, 0x5a2f1c, 0x8f5a34, 0x3b2a20];
  for (let i = 0; i < 9; i++) b.stamp([-4.1 + i * 1.02, y + 0.06, (i % 2 ? 0.55 : -0.55)], [0, i % 2 ? Math.PI + 0.15 : -0.1, 0], 0.88, () => steer(kit, b, { coat: coats[i % 4], horns: 0.26 }));
}

export function logcar(kit, { L = 9.8 } = {}) {
  const b = kit.batch('Log car'), m = wood(kit), { matte, satin, boards } = kit.finish, y = 1.18;
  under(b, kit, L, 2.6);
  b.box(0x7d6a50, [0, y, 0], [L, 0.1, 2.6], m.deck);
  for (const s of [-1, 1]) for (const x of [-3.9, -1.3, 1.3, 3.9]) {
    b.box(0x5b4838, [x, y + 0.75, s * 1.27], [0.13, 1.7, 0.11], matte);
    b.box(0x33312f, [x, y - 0.12, s * 1.33], [0.2, 0.26, 0.06], satin);
  }
  const bark = kit.material({ roughness: 0.97, dress: { color: 'diffuseColor.rgb *= .6 + .7 * kNoise(vec2(kPos.x * 2., (kPos.y + kPos.z) * 14.)); diffuseColor.rgb *= 1. - .3 * kNoise(kPos.xy * 30.) * kSeen(.05);' } });
  const rows = [[-1.0, -0.5, 0, 0.5, 1.0], [-0.76, -0.25, 0.26, 0.76], [-0.5, 0.02, 0.5], [-0.24, 0.26]];
  rows.forEach((row, k) => row.forEach((z, i) => {
    const r = 0.23 + 0.03 * ((i * 7 + k * 3) % 3) - 0.02, len = L - 1.1 + 0.25 * ((i + k) % 3), x = 0.12 * ((i * 5 + k) % 3 - 1), v = y + 0.29 + k * 0.42;
    b.cyl([0x7a5a3e, 0x6b4e38, 0x86664a][(i + k) % 3], [x, v, z], r, len, 'x', bark, 10);
    for (const s of [-1, 1]) { b.cyl(0xd0ab74, [x + s * (len / 2 + 0.005), v, z], r - 0.03, 0.02, 'x', boards, 10); b.cyl(0xb58d58, [x + s * (len / 2 + 0.012), v, z], r * 0.4, 0.02, 'x', matte, 8); }
  }));
  for (const x of [-2.6, 2.6]) b.pipe(0x33312f, [[x, y, 1.33], [x, y + 1.0, 1.12], [x, y + 1.8, 0.4], [x, y + 1.82, -0.4], [x, y + 1.0, -1.12], [x, y, -1.33]], 0.02, satin);
  brakeWheel(b, kit, -L / 2 - 0.08, y + 0.95, 0.4, y);
}

const roofArc = (kit, b, color, L, w, y, rise, finish, thick = 0.07) => {
  const n = 14, arc = (x) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n - 0.5; return [x, y + rise * (1 - Math.abs(2 * t) ** 2.4), t * w]; });
  const ring = (x) => [...arc(x), ...arc(x).map(([u, v, z]) => [u, v - thick, z]).reverse()];
  b.add(kit.loft([ring(-L / 2), ring(L / 2)], 0xffffff), color, [0, 0, 0], [1, 1, 1], finish);
};

export function coach(kit, { color = 0x3d4b38, trim = 0xd9c999, name = 'MONTANA CENTRAL', title = 'GALLATIN', roof = 0x3a3836, L = 13.2, baggage = false } = {}) {
  const b = kit.batch('Coach'), { paint, satin, matte, chrome, glass, curtains, blackIron } = kit.finish, m = wood(kit);
  const body = L - 1.9, w = 2.74, z = w / 2, y = 1.12, h = 2.18, hb = body / 2;
  under(b, kit, L, w - 0.1);
  b.box(color, [0, y + 0.44, 0], [body, 0.88, w], paint);
  b.box(color, [0, y + h - 0.15, 0], [body, 0.34, w], paint);
  b.box(0x5b3a24, [0, y + 0.1, 0], [body - 0.1, 0.06, w - 0.1], matte);
  const first = baggage ? 0.2 : -hb + 0.45, last = hb - 0.45, n = baggage ? 6 : 13, step = (last - first) / n;
  for (const s of [-1, 1]) {
    // Matchboard below, a row of windows above
    for (let i = 0; i <= Math.round(body / 0.16); i++) b.box(color, [-hb + i * 0.16, y + 0.44, s * (z + 0.006)], [0.022, 0.76, 0.012], satin);
    if (baggage) b.box(color, [(-hb + first) / 2, y + 1.36, s * z * 0.985], [first + hb, 1.0, 0.05], paint);
    for (let i = 0; i <= n; i++) {
      const end = i === n || (i === 0 && !baggage);
      b.box(color, [first + i * step + (end ? (i ? 0.18 : -0.18) : 0), y + 1.4, s * (z - 0.02)], [end ? 0.55 : i === 0 ? 0.4 : 0.2, 1.1, 0.06], paint);
    }
    for (let i = 0; i < n; i++) {
      const x = first + (i + 0.5) * step;
      b.box(0xffffff, [x, y + 1.38, s * (z - 0.045)], [step - 0.16, 0.92, 0.02], i % 4 === 1 ? curtains : glass);
      b.box(trim, [x, y + 1.42, s * (z - 0.02)], [step - 0.18, 0.03, 0.03], satin);
      b.box(trim, [x, y + 0.92, s * (z + 0.02)], [step - 0.12, 0.05, 0.05], satin);
    }
    for (const v of [0.05, 0.84, 1.9]) b.box(trim, [0, y + v, s * (z + 0.014)], [body - 0.1, 0.022, 0.012], satin);
    const t = s > 0 ? 0 : Math.PI;
    kit.sign(b, name, [baggage ? 1.7 : 0, y + 0.6, s * (z + 0.022)], [4.6, 0.27], { ink: '#e3be68', back: 'none', turn: t });
    kit.sign(b, title, [baggage ? 1.7 : 0, y + 0.27, s * (z + 0.022)], [title.length * 0.18, 0.18], { ink: '#e3be68', back: 'none', turn: t });
    if (baggage) {
      const x = (-hb + first) / 2;
      b.box(color, [x, y + 1.02, s * (z + 0.03)], [1.7, 1.86, 0.06], paint);
      for (const u of [-0.42, 0.42]) b.box(0xffffff, [x + u, y + 1.5, s * (z + 0.065)], [0.6, 0.6, 0.02], glass);
      for (const u of [-0.87, 0, 0.87]) b.box(trim, [x + u, y + 1.02, s * (z + 0.065)], [0.04, 1.86, 0.02], satin);
      b.box(0x33312f, [x + 0.6, y + 1.98, s * (z + 0.07)], [3.0, 0.05, 0.05], satin);
    }
  }
  // Ends with doors, open platforms, railings and steps
  for (const s of [-1, 1]) {
    b.box(color, [s * hb, y + h / 2, 0], [0.08, h + 0.25, w], paint);
    b.box(0x5b3320, [s * (hb + 0.05), y + 0.98, 0], [0.05, 1.9, 0.76], satin);
    b.box(0xffffff, [s * (hb + 0.08), y + 1.42, 0], [0.02, 0.72, 0.5], glass);
    for (const u of [-0.88, 0.88]) b.box(0xffffff, [s * (hb + 0.05), y + 1.42, u], [0.02, 0.72, 0.48], glass);
    b.box(0x7d6a50, [s * (hb + 0.5), y - 0.02, 0], [0.92, 0.08, w - 0.7], m.deck);
    const e = s * (L / 2 - 0.06);
    for (const k of [-1, 1]) {
      b.rod(0x2a2826, [e, y, k * 0.98], [e, y + 2.18, k * 0.98], 0.035, blackIron, 6);
      b.rod(trim, [e, y + 0.98, k * 0.3], [e, y + 0.98, k * 0.98], 0.028, chrome, 6);
      for (let i = 0; i < 5; i++) b.rod(0x2a2826, [e, y, k * (0.32 + i * 0.155)], [e, y + 0.98, k * (0.32 + i * 0.155)], 0.014, blackIron, 4);
      for (const [v, q] of [[0.72, 0.04], [0.42, 0.16]]) b.box(0x5b4838, [s * (hb + 0.5), v, k * (z - 0.2 + q)], [0.76, 0.05, 0.3], matte);
      for (const u of [0.12, 0.88]) b.box(0x2a2826, [s * (hb + u), 0.72, k * (z - 0.14)], [0.04, 0.72, 0.42], satin);
      b.rod(trim, [s * (hb + 0.1), y + 0.1, k * (z + 0.04)], [s * (hb + 0.1), y + 1.0, k * (z + 0.04)], 0.018, chrome, 5);
    }
    brakeWheel(b, kit, s * (L / 2 + 0.03), y + 1.25, 0.6, y);
  }
  // Main roof and clerestory
  roofArc(kit, b, roof, L + 0.15, w + 0.3, y + h - 0.08, 0.42, satin);
  b.box(color, [0, y + h + 0.42, 0], [body - 0.6, 0.36, 1.36], paint);
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) b.box(0xffffff, [(i / 13 - 0.5) * (body - 1.3), y + h + 0.45, s * 0.69], [0.5, 0.18, 0.015], glass);
  roofArc(kit, b, roof, L - 0.7, 1.66, y + h + 0.6, 0.16, satin);
  for (const x of [-3.6, 0, 3.6]) { b.cyl(0x2a2826, [x, y + h + 0.86, 0], 0.09, 0.24, 'y', blackIron, 10); b.cyl(0x2a2826, [x, y + h + 1.0, 0], 0.17, 0.05, 'y', blackIron, 10); }
  // Someone enjoys the view from the platform
  b.stamp([-(hb + 0.55), y + 0.02, 0.35], [0, -1.2, 0], 0.98, () => (baggage ? cowboy(kit, b, { hat: 0, cap: 0x23262e, coat: 0x2b3140, vest: 0x2b3140, trousers: 0x2b3140, bandana: 0, gun: false, moustache: 0x6b5a4a, left: 'belt', right: 'stand' }) : lady(kit, b, { dress: 0x8a3c44, trim: 0xefe4cc, hat: 0x4a3530, left: 'clasp', right: 'wave' })));
}

export function caboose(kit, { color = 0x9a3226, trim = 0xe6dcc4 } = {}) {
  const L = 8.8, b = kit.batch('Caboose'), m = wood(kit), { paint, satin, matte, glass, blackIron, chrome } = kit.finish;
  const body = 6.9, w = 2.62, z = w / 2, y = 1.12, h = 2.1, hb = body / 2;
  under(b, kit, L, w - 0.1);
  b.box(color, [0, y + h / 2, 0], [body, h, w], m.planks);
  roofArc(kit, b, 0x3a3836, L + 0.1, w + 0.3, y + h - 0.05, 0.34, satin);
  // Lookout cupola
  b.box(color, [0.9, y + h + 0.68, 0], [2.0, 0.95, 2.2], m.planks);
  b.stamp([0.9, 0, 0], [0, 0, 0], 1, () => roofArc(kit, b, 0x3a3836, 2.4, 2.5, y + h + 1.12, 0.17, satin));
  for (const s of [-1, 1]) {
    for (const u of [-0.45, 0.45]) { b.box(trim, [0.9 + u, y + h + 0.75, s * 1.105], [0.72, 0.6, 0.03], satin); b.box(0xffffff, [0.9 + u, y + h + 0.75, s * 1.12], [0.58, 0.46, 0.02], glass); }
    for (const u of [-0.55, 0.55]) { b.box(trim, [0.9 + s * 1.0, y + h + 0.75, u], [0.03, 0.6, 0.76], satin); b.box(0xffffff, [0.9 + s * 1.015, y + h + 0.75, u], [0.02, 0.46, 0.62], glass); }
    for (const x of [-2.4, -0.9, 2.2]) { b.box(trim, [x, y + 1.35, s * (z + 0.01)], [0.78, 0.92, 0.04], satin); b.box(0xffffff, [x, y + 1.35, s * (z + 0.03)], [0.6, 0.74, 0.02], glass); b.box(trim, [x, y + 1.35, s * (z + 0.045)], [0.6, 0.03, 0.02], satin); }
    kit.sign(b, 'MONTANA CENTRAL', [0, y + 0.52, s * (z + 0.012)], [3.6, 0.3], { ink: '#f0e6cc', back: 'none', turn: s > 0 ? 0 : Math.PI });
    kit.sign(b, '10', [0.75, y + 1.35, s * (z + 0.012)], [0.6, 0.5], { ink: '#f0e6cc', back: 'none', turn: s > 0 ? 0 : Math.PI });
    b.box(trim, [0, y + h - 0.08, s * z], [body, 0.08, 0.05], satin);
    // End platforms
    b.box(0x7d6a50, [s * (hb + 0.46), y - 0.02, 0], [0.92, 0.08, w - 0.3], m.deck);
    b.box(0x5b3320, [s * (hb + 0.02), y + 0.96, 0], [0.05, 1.86, 0.74], satin);
    b.box(0xffffff, [s * (hb + 0.05), y + 1.42, 0], [0.02, 0.6, 0.46], glass);
    const e = s * (L / 2 - 0.05);
    for (const k of [-1, 1]) {
      b.rod(0x2a2826, [e, y, k * 1.12], [e, y + 2.1, k * 1.12], 0.03, blackIron, 5);
      b.rod(trim, [e, y + 0.95, k * 0.35], [e, y + 0.95, k * 1.12], 0.025, chrome, 5);
      for (let i = 0; i < 5; i++) b.rod(0x2a2826, [e, y, k * (0.37 + i * 0.18)], [e, y + 0.95, k * (0.37 + i * 0.18)], 0.014, blackIron, 4);
      for (const v of [0.45, 0.76]) b.box(0x5b4838, [s * (hb + 0.45), v, k * 1.15], [0.7, 0.05, 0.28], matte);
      b.cyl(0xffffff, [e, y + 1.75, k * 1.2], 0.08, 0.18, 'y', kit.glow(0xff3a2a, 3, 0.7), 8);
    }
    ladder(b, kit, e, -s * 0.75, Math.PI / 2, y + 0.2, y + h + 0.3);
    brakeWheel(b, kit, s * (L / 2 + 0.02), y + 1.2, s * 0.6, y);
  }
  b.cyl(0x2a2826, [-1.9, y + h + 0.75, 0.6], 0.1, 0.9, 'y', blackIron, 9);
  b.cyl(0x2a2826, [-1.9, y + h + 1.25, 0.6], 0.2, 0.12, 'y', blackIron, 9, 0.05);
  b.stamp([-(hb + 0.5), y + 0.02, 0.4], [0, -1.3, 0], 0.98, () => cowboy(kit, b, { hat: 0, cap: 0x23262e, coat: 0x30353f, vest: 0x30353f, trousers: 0x30353f, bandana: 0, gun: false, moustache: 0x8a8178, hair: 0x8a8178, left: 'belt', right: 'up' }));
}
