// Heavy timber for the landscape: trestles, the wagon bridge, the engine house, pens and yards. Uses kit.y, so only for landscape.js.
import { wood, thing } from './western.js';

const TAR = 0x4f3f31, GREY = 0x7a6a55;

// Pile bents under a bridge that runs along x. y is where the caps carry the floor.
export function bents(kit, b, { x, z, y, long, step = 4.6, wide = 2.7, color = TAR, piles = 5, stringers = true }) {
  const f = kit.finish.boards, n = Math.max(1, Math.round(long / step)), feet = [];
  for (let i = 0; i <= n; i++) {
    const px = x + (i / n - 0.5) * long, top = y - 0.34, low = kit.y(px, z) - 0.5, h = top - low;
    if (h < 0.7) { feet.push(null); continue; }
    const at = (u, yy) => z + u * (1 + 0.055 * (top - yy));
    const us = Array.from({ length: piles }, (_, k) => (k / (piles - 1) - 0.5) * wide);
    b.box(color, [px, y - 0.17, z], [0.36, 0.34, wide + 0.9], f);
    for (const u of us) {
      const end = kit.y(px, at(u, low)) - 0.6;
      b.rod(color, [px, top, z + u], [px, end, at(u, end)], 0.17, f, 7);
    }
    const levels = Math.max(1, Math.round((h - 0.8) / 3.1)), u = us[0], v = us[piles - 1];
    if (h > 2.2)
      for (let k = 0; k < levels; k++) {
        const y1 = top - 0.15 - ((h - 0.9) * k) / levels, y0 = top - 0.15 - ((h - 0.9) * (k + 1)) / levels;
        for (const s of [-1, 1]) {
          b.rod(color, [px + s * 0.2, y1, at(s > 0 ? u : v, y1)], [px + s * 0.2, y0, at(s > 0 ? v : u, y0)], 0.07, f, 4);
          b.box(color, [px + s * 0.2, y0, z], [0.09, 0.24, (at(v, y0) - at(u, y0)) * 1.06], f);
        }
      }
    feet.push({ px, top, h, at, u, v });
  }
  for (let i = 1; i <= n; i++) {
    const p = feet[i - 1], q = feet[i];
    if (!p || !q || Math.min(p.h, q.h) < 3) continue;
    const yy = Math.max(p.top - p.h, q.top - q.h) + 1.2;
    for (const [e, g] of [[p.u, i % 2], [p.v, (i + 1) % 2]]) {
      const [s, t] = g ? [p, q] : [q, p];
      b.rod(color, [s.px, p.top - 0.3, p.at(e, p.top)], [t.px, yy, p.at(e, yy)], 0.07, f, 4);
    }
  }
  if (stringers) for (const s of [-1, 1]) for (const e of [0.55, 0.95]) b.box(color, [x, y + 0.02, z + s * e], [long + 1.6, 0.42, 0.24], f);
}

// Timber along both sides of a railway bridge: stringer, tie ends and guard rail. y is the top of the rail.
export function bridgeSides(kit, b, { x, z, y, long, half = 2.5, color = TAR }) {
  const f = kit.finish.boards;
  for (const s of [-1, 1]) {
    b.box(color, [x, y - 1.12, z + s * half], [long, 0.78, 0.2], f);
    for (let i = 0; i <= long / 0.8; i++) b.box(i % 3 ? 0x5d4b3b : 0x493a2e, [x - long / 2 + i * 0.8, y - 0.64, z + s * (half - 0.05)], [0.26, 0.2, 1.1], f);
    b.box(0x5d4b3b, [x, y - 0.46, z + s * (half + 0.25)], [long, 0.18, 0.2], f);
    for (let i = 0; i <= long / 4.4; i++) b.box(0x493a2e, [x - long / 2 + 0.3 + i * 4.4, y - 1.12, z + s * (half + 0.12)], [0.22, 0.82, 0.08], f);
  }
}

export function wagonBridge(kit, b, { x, z, y, long, wide = 4.6 }) {
  const m = wood(kit), f = kit.finish.boards;
  b.box(0x8a785e, [x, y - 0.07, z], [long, 0.14, wide], m.deck);
  for (const e of [-1.7, -0.6, 0.6, 1.7]) b.box(GREY, [x, y - 0.34, z + e], [long, 0.4, 0.22], f);
  bents(kit, b, { x, z, y: y - 0.52, long: long - 4, step: 5.2, wide: 3.7, color: GREY, stringers: false, piles: 4 });
  for (const s of [-1, 1]) {
    const e = z + s * (wide / 2 - 0.08), n = Math.round(long / 2.6);
    for (let i = 0; i <= n; i++) {
      const px = x + (i / n - 0.5) * (long - 0.2);
      b.box(GREY, [px, y + 0.45, e], [0.15, 1.3, 0.15], f);
      if (i % 2 === 0) b.rod(GREY, [px, y + 0.8, e], [px, y - 0.2, e + s * 0.75], 0.05, f, 4);
    }
    for (const h of [0.55, 1.05]) b.box(GREY, [x, y + h, e - s * 0.1], [long, 0.13, 0.07], f);
    b.box(GREY, [x, y + 0.08, e - s * 0.18], [long, 0.18, 0.2], f);
  }
}

// Post and board fence that follows the ground
export function boards(kit, b, points, { h = 1.45, rails = 4, gap = 2.4, color = 0x86755c, gate = [] } = {}) {
  const f = kit.finish.boards;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i], long = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(long / gap)), turn = Math.atan2(-(bz - az), bx - ax);
    let last = null;
    for (let k = 0; k <= n; k++) {
      const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = kit.y(x, z);
      b.box(color, [x, y + h / 2 - 0.1, z], [0.17, h + 0.35, 0.17], f, [0, turn, 0]);
      if (last && !gate.includes(`${i}:${k}`)) {
        const dy = y - last[1], run = Math.hypot(long / n, dy);
        for (let r = 0; r < rails; r++) b.box(color, [(x + last[0]) / 2, (y + last[1]) / 2 + 0.28 + (r * (h - 0.36)) / (rails - 1), (z + last[2]) / 2], [run + 0.06, 0.15, 0.05], f, [0, turn, Math.atan2(dy, long / n)]);
      }
      last = [x, y, z];
    }
  }
}

// Loading chute: high at 0, 0, 0 beside the car, down to the ground towards +z
export function chute(kit, b, { long = 6.4, rise = 1.15, wide = 1.7 } = {}) {
  const m = wood(kit), f = kit.finish.boards, a = Math.atan2(rise, long), c = 0x86755c;
  b.box(c, [0, rise / 2 - 0.05, long / 2], [wide, 0.1, Math.hypot(long, rise)], m.deck, [a, 0, 0]);
  for (let i = 1; i < 14; i++) b.box(0x6a5a45, [0, rise * (1 - i / 14) + 0.03, (i / 14) * long], [wide - 0.1, 0.05, 0.07], f);
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 4; i++) { const y = rise * (1 - i / 4), z = (i / 4) * long; b.box(c, [(s * wide) / 2, y / 2 + 0.6, z], [0.16, y + 1.7, 0.16], f); }
    for (let r = 0; r < 4; r++) b.box(c, [(s * wide) / 2, rise / 2 + 0.35 + r * 0.32, long / 2], [0.06, 0.17, Math.hypot(long, rise)], f, [a, 0, 0]);
  }
  b.box(c, [0, rise + 1.9, 0], [wide + 0.3, 0.14, 0.14], f);
}

// Single stall engine house. The track runs along z and enters from -z.
export function engineHouse(kit, b) {
  const m = wood(kit), { matte, satin, stone } = kit.finish, half = 3.0, L = 13.6, h = 6.2, c = 0x7a3f2e, trim = 0xcabd9c, roof = 0x5c5047;
  for (const s of [-1, 1]) {
    b.box(0x7c7467, [s * (half + 0.1), -0.4, 0], [0.4, 1.4, L], stone);
    b.box(c, [s * (half + 0.1), h / 2, 0], [0.22, h, L], m.planks);
    for (const z of [-4.6, -1.5, 1.6, 4.7]) {
      kit.window(b, [s * (half + 0.22), 2.7, z], [1.35, 2.5], { turn: (s * Math.PI) / 2, panes: [3, 5], frame: trim, sill: true });
      b.box(0x1a1512, [s * (half - 0.02), 2.7, z], [0.03, 2.5, 1.35], matte);
    }
    b.box(trim, [s * (half + 0.12), h / 2, -L / 2], [0.3, h, 0.24], satin);
    b.box(trim, [s * (half + 0.12), h / 2, L / 2], [0.3, h, 0.24], satin);
    // Tall doors, folded back
    b.stamp([s * (half + 0.15), 0, -L / 2 - 0.05], [0, s * 0.5, 0], 1, () => {
      b.box(0x6d4a30, [s * 1.45, 2.6, 0], [2.9, 5.1, 0.1], m.planks);
      for (const y of [0.35, 2.6, 4.85]) b.box(trim, [s * 1.45, y, -0.08], [2.9, 0.18, 0.06], satin);
      b.rod(trim, [s * 0.15, 0.4, -0.09], [s * 2.8, 2.5, -0.09], 0.06, satin, 4);
      b.rod(trim, [s * 0.15, 2.7, -0.09], [s * 2.8, 4.8, -0.09], 0.06, satin, 4);
    });
  }
  b.box(c, [0, h / 2 - 0.2, L / 2], [half * 2 + 0.4, h + 0.4, 0.22], m.planks);
  b.box(c, [0, h - 0.25, -L / 2], [half * 2 + 0.4, 0.55, 0.22], m.planks);
  kit.window(b, [0, 3.0, L / 2 + 0.12], [2.2, 2.6], { panes: [4, 5], frame: trim, sill: true });
  kit.door(b, [2.1, 0.1, L / 2 + 0.13], [0.95, 2.1], { color: 0x43594c });
  kit.gableRoof(b, { at: [0, h, 0], width: L, depth: half * 2 + 0.4, rise: 2.3, over: 0.5, gableOver: 0.5, turn: Math.PI / 2, color: roof, skin: m.tin, gable: c, gableSkin: m.planks });
  kit.sign(b, 'M. C. RY.  ENGINE HOUSE', [0, h + 0.5, L / 2 + 0.16], [4.3, 0.42], { ink: '#efe3c4', back: '#3b2a1f' });
  // Smoke jacks
  for (const z of [-3.6, 2.2]) {
    b.box(0x3c342e, [0, h + 2.6, z], [0.95, 1.7, 0.95], matte);
    b.box(0x2d2723, [0, h + 3.75, z], [1.3, 0.12, 1.3], matte);
    for (const s of [-1, 1]) b.box(0x2d2723, [s * 0.4, h + 3.55, z], [0.08, 0.36, 0.8], matte);
  }
  b.cyl(0xffffff, [0, h - 0.3, 0], 0.14, 0.24, 'y', kit.glow(0xffb765, 3, 0.6), 10);
  thing.barrel(b, kit, half + 0.7, 0, 5.2);
  thing.barrel(b, kit, half + 0.75, 0, 4.4);
  for (let i = 0; i < 7; i++) b.ring(0x5a4a3e, [-half - 0.9, 0.42, -4 + i * 0.16], 0.4, 0.05, 'z', kit.finish.steel);
}
