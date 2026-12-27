// Curved East Asian roofs with real rows of cover tiles: gable, hip-and-gable and pyramid.
import { skins, ink, tone } from './skin.js';

export function grid(kit, f, nu, nv, flip) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c);
  }
  return shape(kit, pos, uv, idx);
}
function shape(kit, pos, uv, idx) {
  const g = new kit.T.BufferGeometry();
  g.setAttribute('position', new kit.T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new kit.T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// A bar of rectangular section along a line of points. Section stays upright.
export function bar(kit, pts, wide, high) {
  const pos = [], uv = [], idx = [];
  const n = pts.length;
  const at = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)];
    const l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1;
    const sx = (-(c[2] - a[2]) / l) * wide / 2, sz = ((c[0] - a[0]) / l) * wide / 2;
    return [[p[0] - sx, p[1], p[2] - sz], [p[0] + sx, p[1], p[2] + sz], [p[0] + sx, p[1] + high, p[2] + sz], [p[0] - sx, p[1] + high, p[2] - sz]];
  });
  for (let s = 0; s < 4; s++) for (let i = 0; i < n - 1; i++) {
    const k = pos.length / 3;
    pos.push(...at[i][s], ...at[i][(s + 1) % 4], ...at[i + 1][s], ...at[i + 1][(s + 1) % 4]);
    uv.push(0, 0, 1, 0, 0, 1, 1, 1);
    idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }
  for (const [i, back] of [[0, 0], [n - 1, 1]]) {
    const k = pos.length / 3;
    at[i].forEach((p) => { pos.push(...p); uv.push(0, 0); });
    back ? idx.push(k, k + 2, k + 1, k, k + 3, k + 2) : idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  return shape(kit, pos, uv, idx);
}

// The colors of a tiled roof: the tiles, and the ridge that is a little darker
export const tiles = (color) => [color, tone(color, 0x15181b, 0.22)];
// o: w, d walls; over; rise; gable 0 = plain gable, 0.45 = hip and gable, 1 = pyramid or full hip; lift; pitch between tile rows
export function roof(kit, b, o) {
  const S = skins(kit), T = kit.T;
  const { w, d, over = 1.2, rise, gable = 0.45, lift = 0.5, pitch = 0.36, bend = 0.55, thick = 0.16, color = ink.tile, skin = S.kawara, under = ink.wood,
    ends = ink.plaster, trim = ink.wood, side = over, rafters = 0, ridge = 0.42, ridgeSkin = skin, rows = true, tail = 0.35, half = false } = o;
  const HD = d / 2 + over, HW = w / 2 + side, vg = gable;
  const GW = vg >= 1 ? Math.max(0.02, HW - HD) : HW - vg * HD;
  const hang = vg >= 1 ? 0 : Math.min(0.55, side * 0.5 + 0.1);
  const prof = (v) => rise * (bend * v + (1 - bend) * v * v);
  const hw = (v) => (v < vg ? kit.mix(HW, GW, v / vg) : GW);
  const lifted = (u, v) => lift * Math.abs(u) ** 3.2 * (1 - v) ** 2;
  const front = (x, v, s, dy = 0) => [x, prof(v) + lifted(x / hw(v), v) + dy, s * HD * (1 - v) * (1 + 0.012 * lift * Math.abs(x / hw(v)) ** 4 * (1 - v))];
  const flank = (z, v, s, dy = 0) => { const hd = HD * (1 - v); return [s * kit.mix(HW, GW, v / vg), prof(v) + lifted(hd ? z / hd : 0, v) + dy, z]; };
  const put = (g, c, m) => b.add(g, c, [0, 0, 0], [1, 1, 1], m);
  const nu = 14, nv = 9;
  const sides = half ? [1] : [1, -1];
  for (const s of sides) {
    put(grid(kit, (u, v) => front((u * 2 - 1) * hw(v), v, s), nu, nv, s < 0), color, skin);
    put(grid(kit, (u, v) => front((u * 2 - 1) * hw(v), v, s, -thick), nu, nv, s > 0), under, S.wood);
    put(grid(kit, (u, v) => { const p = front((u * 2 - 1) * HW, 0, s); return [p[0], p[1] - thick * (1 - v), p[2]]; }, nu, 1, s < 0), color, skin);
    if (vg > 0) {
      put(grid(kit, (u, v) => { const q = v * vg, h = HD * (1 - q); return flank((u * 2 - 1) * h, q, s); }, nu, 5, s > 0), color, skin);
      put(grid(kit, (u, v) => { const q = v * vg, h = HD * (1 - q); return flank((u * 2 - 1) * h, q, s, -thick); }, nu, 5, s < 0), under, S.wood);
      put(grid(kit, (u, v) => { const p = flank((u * 2 - 1) * HD, 0, s); return [p[0], p[1] - thick * (1 - v), p[2]]; }, nu, 1, s > 0), color, skin);
    }
  }
  // Rows of round cover tiles
  if (rows) {
    const pos = [], uv = [], idx = [], r = pitch * 0.2;
    const rib = (line, sx, sz) => {
      const k = pos.length / 3;
      for (const p of line) {
        pos.push(p[0] - sx * r, p[1] - 0.01, p[2] - sz * r, p[0], p[1] + r * 1.15, p[2], p[0] + sx * r, p[1] - 0.01, p[2] + sz * r);
        uv.push(0, 0, 0, 0, 0, 0);
      }
      for (let i = 0; i < line.length - 1; i++) for (const j of [0, 1]) {
        const a = k + i * 3 + j;
        idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
      }
      idx.push(k, k + 2, k + 1);
    };
    const nx = Math.floor((HW - 0.12) / pitch), nz = Math.floor((HD - 0.12) / pitch);
    for (const s of sides) {
      for (let i = -nx; i <= nx; i++) {
        const x = i * pitch, a = Math.abs(x), top = a <= GW ? 1 : (vg * (HW - a)) / (HW - GW), n = Math.max(1, Math.ceil(7 * top));
        rib(Array.from({ length: n + 1 }, (_, j) => front(x, (top * j) / n, s)), s, 0);
      }
      if (vg > 0) for (let i = -nz; i <= nz; i++) {
        const z = i * pitch, top = Math.min(vg, 1 - Math.abs(z) / HD), n = Math.max(1, Math.ceil(7 * top));
        rib(Array.from({ length: n + 1 }, (_, j) => flank(z, (top * j) / n, s)), 0, -s);
      }
    }
    put(shape(kit, pos, uv, idx), color, skin);
  }
  // Main ridge, hip ridges with upturned ends, barge boards and the gable wall
  const [, dark] = tiles(color);
  const RL = vg >= 1 ? GW : GW - 0.05;
  if (ridge && RL > 0.3) {
    const line = Array.from({ length: 9 }, (_, i) => { const u = (i / 4) - 1; return [u * RL, rise - 0.08 + 0.16 * lift * u * u, 0]; });
    put(bar(kit, line, ridge * 0.8, ridge), dark, ridgeSkin);
    put(bar(kit, line.map((p) => [p[0], p[1] + ridge, 0]), ridge * 1.05, ridge * 0.2), dark, ridgeSkin);
    for (const s of [-1, 1]) {
      b.round(dark, [s * (RL + 0.05), rise + 0.2 * lift + ridge * 0.55, 0], [0.14, ridge * 1.7, ridge * 1.35], 0.05, ridgeSkin);
      b.cyl(dark, [s * (RL - 0.02), rise + 0.2 * lift + ridge * 1.45, 0], ridge * 0.17, ridge * 1.1, 'x', ridgeSkin, 8);
    }
  }
  if (vg > 0) for (const s of [-1, 1]) for (const t of sides) {
    const n = 8, line = Array.from({ length: n + 1 }, (_, i) => { const v = (vg * i) / n, p = front(s * hw(v), v, t); return [p[0], p[1] - 0.03, p[2]]; });
    put(bar(kit, line, ridge * 0.62, ridge * 0.62), dark, ridgeSkin);
    const e = line[0], f = line[1], l = Math.hypot(e[0] - f[0], e[2] - f[2]);
    b.rod(dark, [e[0], e[1] + 0.12, e[2]], [e[0] + ((e[0] - f[0]) / l) * tail, e[1] + 0.12 + tail * 0.55, e[2] + ((e[2] - f[2]) / l) * tail], ridge * 0.2, ridgeSkin, 6);
  }
  if (vg < 1) for (const s of [-1, 1]) {
    const x = s * (GW - hang), n = 8, pos = [], uv = [], idx = [];
    const base = vg > 0 ? prof(vg) - 0.1 : prof(over / HD) - thick - 0.05;
    const levels = Array.from({ length: n + 1 }, (_, i) => { const v = kit.mix(vg, 1, i / n); return [Math.max(base, prof(v) - thick * 0.5), HD * (1 - v)]; });
    // Begin where the wall leaves its foot and end in one corner at the top. Three corners along
    // one line have no normal, and a pixel that such a triangle hits comes out black.
    const wall = levels.slice(Math.max(0, levels.findIndex(([y]) => y > base) - 1)), last = wall.length - 1;
    wall.forEach(([y, z], i) => {
      pos.push(x, y, z); uv.push(0, 0);
      if (i < last) { pos.push(x, y, -z); uv.push(0, 0); }
      if (!i) return;
      const k = (i - 1) * 2;
      s > 0 ? idx.push(k, k + 1, k + 2) : idx.push(k, k + 2, k + 1);
      if (i < last) s > 0 ? idx.push(k + 1, k + 3, k + 2) : idx.push(k + 1, k + 2, k + 3);
    });
    put(shape(kit, pos, uv, idx), ends, S.clay);
    if (vg > 0) put(grid(kit, (u, v) => { const z = (u * 2 - 1) * HD * (1 - vg); return [kit.mix(s * GW, x, v), prof(vg) + 0.05 * v, z]; }, 2, 1, s > 0), color, skin);
    for (const t of sides) {
      const line = Array.from({ length: n + 1 }, (_, i) => { const v = kit.mix(vg, 1, i / n); return [s * (GW - 0.06), prof(v) - thick - 0.2, t * HD * (1 - v)]; });
      put(bar(kit, line, 0.1, 0.3), trim, S.wood);
      put(bar(kit, line.map((p) => [p[0], p[1] + 0.33, p[2]]), 0.22, 0.14), dark, ridgeSkin);
    }
    // Gable post, tie beam and pendant
    const g0 = vg > 0 ? prof(vg) : prof(over / HD) - thick;
    b.box(trim, [x + s * 0.05, (g0 + rise) / 2 - 0.1, 0], [0.1, rise - g0 - 0.2, 0.2], S.wood);
    b.box(trim, [x + s * 0.05, kit.mix(g0, rise, 0.42), 0], [0.12, 0.18, HD * (1 - vg) * 0.95], S.wood);
    b.box(trim, [s * (GW - 0.02), rise - 0.55, 0], [0.07, 0.55, 0.34], S.wood);
  }
  // Rafters under the eaves
  if (rafters) for (const s of sides) {
    const n = Math.floor((w / 2 + 0.1) / rafters), q = Math.min(0.96, over / HD);
    const beam = (p, e) => b.rod(under, [p[0], p[1] - thick - 0.07, p[2]], [e[0], e[1] - thick - 0.07, e[2]], 0.055, S.wood, 4);
    for (let i = -n; i <= n; i++) beam(front(i * rafters, 0.03, s), front(i * rafters, q, s));
    if (vg > 0) {
      const m = Math.floor((d / 2 + 0.1) / rafters), t = Math.min(vg, side / (HW - GW || 1) * vg);
      for (let i = -m; i <= m; i++) beam(flank(i * rafters, 0.03, s), flank(i * rafters, t, s));
    }
  }
}
// Draw a roof somewhere else, turned
export const roofAt = (kit, b, at, turn, o) => b.stamp(at, Array.isArray(turn) ? turn : [0, turn, 0], [1, 1, 1], () => roof(kit, b, o));
