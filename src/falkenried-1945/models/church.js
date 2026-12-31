import { skins, wall, brokenRoof, rubble, cloth } from '../shared/ruin.js';
import { PI, ONE } from '../shared/shapes.js';
export const info = {
  kind: 'building', type: 'worship', name: 'St. Martin, shelled church', about: 'The tower lost a corner and half of its slates', color: 0xb9ae94,
  paints: [{ name: 'Slates', color: 0x45484c }],
};
export default function (kit) {
  const b = kit.batch('Church'), f = kit.finish, S = skins(kit, { soot: 0.5, seed: 4, bare: -0.06 }), r = kit.random(8);
  const W = 13, D = 21, ZN = -4.5, H = 9.5, RISE = 8, wallC = 0xb9ae94, trim = 0x9b9483, slate = 0x45484c;
  const bites = [{ x: 6, y: 15.5, z: -5.5, r: 6.8 }, { x: -5, y: 19.5, z: -11, r: 3.6 }];
  const cut = (x, z) => { let m = 1e3; for (const q of bites) { const k = Math.hypot(x - q.x, z - q.z); if (k < q.r) m = Math.min(m, q.y - Math.sqrt(q.r * q.r - k * k)); } return m; };
  kit.wall(b, trim, [0, 0.35, ZN], [W + 0.5, 0.7, D + 0.5], S.stone);
  const arches = (len, n) => Array.from({ length: n }, (_, i) => ({ x: ((i + 0.5) / n - 0.5) * (len - 1), y: 3, w: 1.6, h: 4.8, arch: true }));
  const dress = (got, out) => {
    for (const q of got.left) {
      b.box(trim, [q.x, q.y - 0.1, out], [q.w + 0.5, 0.18, 0.3], f.stone);
      b.box(0x3a3733, [q.x, q.y + 1.7, 0], [0.07, 3.4, 0.07], f.blackIron);
      for (let k = 0; k < 4; k++) if (r() < 0.75) b.box(0x3a3733, [q.x, q.y + 0.7 + k * 0.8, 0], [q.w, 0.05, 0.05], f.blackIron);
      // Splinters of the coloured glass
      for (let k = 0; k < 5; k++) if (r() < 0.6) b.box([0x3d5a72, 0x7a3b30, 0x6f7340][k % 3], [q.x + (r() - 0.5) * 1.1, q.y + 0.4 + r() * 3, 0], [0.4, 0.55, 0.03], f.satin, [0, 0, r()]);
    }
  };
  for (const s of [-1, 1])
    b.stamp([s * (W / 2 - 0.3), 0, ZN], (s * PI) / 2, () => {
      dress(wall(kit, b, { w: D, t: 0.6, full: () => H, cut: (x) => cut(s * (W / 2), ZN - s * x), holes: arches(D, 5), blasts: s < 0 ? [{ x: -6.4, y: 1.9, r: 1.1 }] : [], color: wallC, skin: S.facade, seed: 3 + s, step: 0.5 }), 0.32);
      for (let i = 0; i <= 5; i++) {
        const x = ((i / 5) - 0.5) * (D - 1), h = Math.min(7.4, cut(s * (W / 2), ZN - s * x) - 1);
        if (h > 1) { b.box(trim, [x, h / 2, 0.6], [0.8, h, 0.8], S.stone); b.box(trim, [x, h * 0.3, 0.9], [0.9, h * 0.6, 0.9], S.stone); b.box(slate, [x, h + 0.1, 0.62], [0.95, 0.14, 1], S.tiles, [0.5, 0, 0]); }
      }
    });
  const gable = (x) => H + RISE * (1 - Math.abs(x) / (W / 2));
  b.stamp([0, 0, ZN + D / 2 - 0.3], 0, () => wall(kit, b, { w: W, t: 0.6, full: gable, color: wallC, skin: S.facade, seed: 6, holes: [{ x: -5, y: 3.4, w: 0.9, h: 2.8, arch: true }, { x: 5, y: 3.4, w: 0.9, h: 2.8, arch: true }] }));
  b.stamp([0, 0, ZN - D / 2 + 0.3], PI, () => wall(kit, b, { w: W, t: 0.6, full: gable, cut: (x) => cut(-x, ZN - D / 2), color: wallC, skin: S.facade, seed: 7 }));
  // Choir
  for (let i = 0; i < 6; i++) {
    const a = PI + ((i + 0.5) / 6) * PI, x = Math.cos(a) * 4, z = ZN - D / 2 + Math.sin(a) * 4;
    b.stamp([x, 0, z], PI / 2 - a, () => dress(wall(kit, b, { w: 2.15, t: 0.5, full: () => 7.5, color: wallC, skin: S.facade, seed: 20 + i, holes: i % 2 ? [{ x: 0, y: 2.8, w: 0.9, h: 3.4, arch: true }] : [] }), 0.27));
  }
  b.cyl(slate, [0, 9.1, ZN - D / 2], 4.5, 3.2, 'y', S.tiles, 12, 0.2);
  b.stamp([0, 0, ZN], PI / 2, () => brokenRoof(kit, b, S, { w: D, d: W, y: H, rise: RISE, over: 0.55, color: slate, cutAt: (x, z) => cut(z, ZN - x), seed: 9, lost: 0.03 }));
  // Tie beams, a few pews and the altar
  for (let i = 0; i < 6; i++) { const z = ZN - 8.5 + i * 3.4; if (cut(0, z) > H + 1) b.box(0x4a3a2b, [0, H - 0.2, z], [W - 1, 0.3, 0.26], S.wood); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.box(0x4f3a28, [s * 2.7, 1.1, ZN - 7 + i * 1.5], [3.4, 0.75, 0.35], S.wood, [0, r() < 0.4 ? (r() - 0.5) * 0.9 : 0, 0]);
  rubble(kit, b, S, 5.2, -5.5, 3.6, 4.2, 1.8, 3, 0, 90);
  rubble(kit, b, S, 7.8, -4.6, 2.2, 3.2, 1.2, 8, 0, 60);

  // ---- Tower ----
  const T = 7.4, ZT = ZN + D / 2 + T / 2 - 0.6, HT = 24;
  const hit = [{ x: 3.6, y: 25.5, z: 3.8, r: 5.4 }];
  const tcut = (x, z) => { let m = 1e3; for (const q of hit) { const k = Math.hypot(x - q.x, z - q.z); if (k < q.r) m = Math.min(m, q.y - Math.sqrt(q.r * q.r - k * k)); } return m; };
  kit.wall(b, trim, [0, 0.5, ZT], [T + 0.6, 1, T + 0.6], S.stone);
  for (let k = 0; k < 4; k++) {
    const a = (k * PI) / 2, n = [Math.sin(a), Math.cos(a)];
    b.stamp([n[0] * (T / 2 - 0.35), 0, ZT + n[1] * (T / 2 - 0.35)], a, () => {
      const holes = [{ x: -1.35, y: 19, w: 1.3, h: 3.2, arch: true }, { x: 1.35, y: 19, w: 1.3, h: 3.2, arch: true }];
      if (k !== 2) holes.push({ x: 0, y: 10.6, w: 0.8, h: 2.2, arch: true });
      if (k === 0) holes.push({ x: 0, y: 0.4, w: 2.4, h: 4.2, arch: true });
      const got = wall(kit, b, { w: T, t: 0.7, full: () => HT, cut: (x) => tcut(n[0] * 3.7 + n[1] * x, n[1] * 3.7 - n[0] * x), holes, blasts: k === 3 ? [{ x: 0.6, y: 7, r: 1.2 }] : k === 0 ? [{ x: -2, y: 8, r: 0.8 }] : [], color: wallC, skin: S.facade, seed: 30 + k });
      const ok = (x, y) => got.top(x - 0.2, x + 0.2) > y;
      for (const y of [6.2, 14, 18.2]) for (let x = -3.6; x < 3.7; x += 0.6) if (ok(x, y + 0.3)) b.box(trim, [x, y, 0.4], [0.62, 0.26, 0.22], f.stone);
      for (const s of [-1, 1]) for (let y = 1.2; y < 24; y += 0.62) if (ok(s * 3.4, y + 0.4)) b.box(trim, [s * 3.45, y, 0.36], [y % 1.2 < 0.6 ? 0.7 : 0.5, 0.5, 0.1], S.stone);
      // Clock: stopped at ten past four
      if (k !== 2 && ok(0, 17.5)) {
        b.cyl(0x26292b, [0, 16.1, 0.38], 1.25, 0.1, 'z', f.satin, 28);
        b.ring(0xb59a55, [0, 16.1, 0.44], 1.2, 0.05, 'z', f.metal);
        for (let i = 0; i < 12; i++) b.box(0xb59a55, [Math.sin((i * PI) / 6) * 1, 16.1 + Math.cos((i * PI) / 6) * 1, 0.45], [0.07, 0.2, 0.03], f.metal, [0, 0, (-i * PI) / 6]);
        b.box(0xb59a55, [0.32, 15.92, 0.47], [0.08, 0.75, 0.03], f.metal, [0, 0, -2.09]);
        b.box(0xb59a55, [0.36, 16.31, 0.48], [0.06, 1, 0.03], f.metal, [0, 0, -1.05]);
      }
      if (k === 0) { b.box(0x4d3826, [-0.75, 2, 0.5], [0.09, 3.2, 1.2], f.boards, [0, -0.4, 0]); for (const s of [-1, 1]) b.cyl(trim, [s * 1.55, 2, 0.45], 0.2, 3.4, 'y', f.stone, 10); }
    });
  }
  b.box(0x4a3a2b, [0, 18.4, ZT], [T - 1.2, 0.3, T - 1.2], S.wood);
  // Bells
  for (const x of [-1.1, 1.1]) {
    b.box(0x4a3a2b, [x, 22.4, ZT], [0.3, 0.3, 5.6], S.wood);
    b.move({ does: 'sway', at: [x, 22.2, ZT], axis: 'x', angle: 0.12, seconds: 5, start: x > 0 ? 0.4 : 0 }, () => {
      b.cyl(0x7a6236, [x, 21.2, ZT], 0.62, 1.1, 'y', f.metal, 18, 0.34);
      b.cyl(0x7a6236, [x, 20.62, ZT], 0.72, 0.14, 'y', f.metal, 18);
    });
  }
  // Spire: slates that are left on eight ribs
  const R = 4.1, SH = 15, rows = 17, lean = Math.atan2(R, SH);
  for (let k = 0; k < 8; k++)
    b.stamp([0, HT, ZT], [0, (k * PI) / 4, 0], () => {
      const world = (y, z) => { const a = (k * PI) / 4; return tcut(Math.sin(a) * z, Math.cos(a) * z) < 21 && y < 6; };
      for (let j = 0; j < rows; j++) {
        const y = ((j + 0.5) / rows) * SH, z = R * (1 - (j + 0.5) / rows), len = 2 * z * Math.tan(PI / 8);
        const torn = Math.sin(j * 0.55 + k * 1.9) > 0.42 && k !== 4 && k !== 5;
        if (!world(y, z) && !torn) b.box(slate, [0, y, z], [len * 1.04, SH / rows / Math.cos(lean) + 0.06, 0.1], S.tiles, [-lean, 0, 0]);
        else if (j % 2) b.box(0x4d3d2e, [0, y, z - 0.1], [len, 0.1, 0.06], S.wood, [-lean, 0, 0]);
      }
      const q = R / Math.cos(PI / 8);
      if (k > 0 && k < 7) b.rod(0x4d3d2e, [q * Math.sin(PI / 8), 0, q * Math.cos(PI / 8)], [0, SH, 0], 0.1, S.wood, 5);
      else b.rod(0x4d3d2e, [q * 0.72 * Math.sin(PI / 8), SH * 0.28, q * 0.72 * Math.cos(PI / 8)], [0, SH, 0], 0.1, S.wood, 5);
    });
  b.stamp([0, HT + SH - 0.1, ZT], [0, 0, 0.16], () => {
    b.ball(0xb59a55, [0, 0.35, 0], [0.32, 0.32, 0.32], f.metal);
    b.box(0x2f2d2a, [0, 1.5, 0], [0.1, 2.2, 0.1], f.blackIron);
    b.box(0x2f2d2a, [0, 1.8, 0], [1.2, 0.1, 0.1], f.blackIron);
  });
  // A white sheet from the belfry
  b.rod(0x8a7350, [-1.35, 19.4, ZT + 3.4], [-1.35, 20, ZT + 5], 0.05, f.matte, 6);
  b.move({ does: 'wave', at: [-1.35, 20, ZT + 4.5], along: [0, -1, 0], axis: 'x', seconds: 2.4, angle: 0.24 }, () =>
    b.add(new kit.T.PlaneGeometry(1.3, 3.4, 6, 14), 0xe9e6dc, [-1.35, 18.3, ZT + 4.4], ONE, cloth(kit), [0, PI / 2, 0]));
  rubble(kit, b, S, 4.6, ZT + 4.6, 3, 2.6, 1.7, 12, 0, 90);
}
