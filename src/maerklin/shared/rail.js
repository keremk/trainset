// Parts that European rolling stock shares. Vehicles drive towards +x with the rail at y = 0.
export const TAU = Math.PI * 2;
export const sides = [-1, 1];
const iron = 0x232527;

// A body with the same outline along its length. "outline(x)" gives points [y, z] of one half, from the
// bottom up. The corners stay sharp, because each point of a corner is there twice.
export function shell(kit, b, color, xs, half, finish, caps = true) {
  const ring = (x) => {
    const pts = half(x), all = [...pts.map(([y, z]) => [x, y, z]), ...pts.map(([y, z]) => [x, y, -z]).reverse()];
    return all.flatMap((p) => [p, p]).slice(1).concat([all[0]]);
  };
  const rings = xs.map(ring);
  b.add(kit.loft(rings, 0xffffff), color, [0, 0, 0], [1, 1, 1], finish);
  if (!caps) return;
  for (const r of [rings[0], rings.at(-1)]) {
    const y = r.reduce((s, p) => s + p[1], 0) / r.length;
    // A thin lid, so that both of its sides have an outside
    const x = r[0][0], out = x > 0 ? 0.012 : -0.012;
    b.add(kit.loft([r.map(() => [x - out, y, 0]), r, r.map(([, v, z]) => [x + out, v, z]), r.map(() => [x + out, y, 0])], 0xffffff), color, [0, 0, 0], [1, 1, 1], finish);
  }
}

// Points of a roof between the tops of two walls: half of it, from the eaves to the middle
export const crown = (y, w, rise, power = 2.2, n = 9) =>
  Array.from({ length: n + 1 }, (_, i) => { const t = 1 - i / n; return [y + rise * (1 - t ** power), w * t]; });

// Buffers, hook, screw coupling and brake hoses at both ends of a vehicle with this length over buffers
export function ends(kit, b, length, { beam, thick = 0.16, y = 1.05, color = iron, plate = 0x2c2f31, width = 2.5, high = 0.34, step = true, only = 0 } = {}) {
  const { satin, casting, steel, chrome } = kit.finish;
  for (const s of only ? [only] : sides) {
    const tip = (s * length) / 2, foot = s * (length / 2 - 0.6);
    if (beam !== undefined) b.box(beam, [foot - (s * thick) / 2, y, 0], [thick, high, width], satin);
    for (const z of [-0.875, 0.875]) {
      b.box(color, [foot + s * 0.02, y, z], [0.05, 0.32, 0.32], satin);
      b.cyl(color, [foot + s * 0.16, y, z], 0.115, 0.3, 'x', satin, 16);
      b.cyl(0xa3a6a6, [foot + s * 0.4, y, z], 0.075, 0.24, 'x', chrome, 12);
      b.round(plate, [tip - s * 0.03, y, z], [0.06, 0.36, 0.46], 0.028, steel);
    }
    // Hook and hanging links
    b.box(0x34373a, [foot + s * 0.12, y, 0], [0.24, 0.1, 0.07], casting);
    b.pipe(0x34373a, [[foot + s * 0.22, y - 0.03, 0], [foot + s * 0.33, y - 0.02, 0], [foot + s * 0.34, y + 0.07, 0], [foot + s * 0.28, y + 0.1, 0]], 0.03, casting);
    for (const z of [-0.06, 0.06]) b.rod(0x3a3d40, [foot + s * 0.27, y - 0.02, z], [foot + s * 0.24, y - 0.42, z], 0.02, casting, 6);
    b.cyl(0x3a3d40, [foot + s * 0.24, y - 0.42, 0], 0.03, 0.2, 'z', casting, 8);
    for (const z of [-0.42, 0.42]) {
      b.pipe(0x17181a, [[foot, y - 0.02, z], [foot + s * 0.16, y - 0.06, z], [foot + s * 0.16, y - 0.36, z * 0.95], [foot + s * 0.05, y - 0.46, z * 0.9]], 0.028, satin);
      b.cyl(0xa52a22, [foot + s * 0.04, y - 0.02, z], 0.04, 0.09, 'x', satin, 8);
    }
    if (step) for (const e of sides) {
      b.box(0x2a2c2e, [foot - s * 0.2, 0.5, e * 1.22], [0.36, 0.035, 0.26], satin);
      for (const u of [-0.17, 0.17]) b.rod(0x2a2c2e, [foot - s * 0.2 + u, 0.5, e * 1.3], [foot - s * 0.2 + u, y - 0.06, e * 1.2], 0.018, satin, 5);
    }
  }
}

// A bent grab rail: a foot at each end and a rounded corner
export const rail = (b, kit, color, from, to, out, r = 0.02, finish = kit.finish.chrome) =>
  b.pipe(color, [from, from.map((v, i) => v + out[i]), to.map((v, i) => v + out[i]), to], r, finish);

// Upright handrails with a little space behind them
export function upright(b, kit, color, x, z, y0, y1, r = 0.02) {
  const e = Math.sign(z);
  b.rod(color, [x, y0, z + e * 0.07], [x, y1, z + e * 0.07], r, kit.finish.chrome, 6);
  for (const y of [y0, y1]) b.rod(color, [x, y, z], [x, y, z + e * 0.07], r * 0.9, kit.finish.chrome, 5);
}

// A row of slats in a frame, on the side of a body
export function louvres(b, kit, { x, y, z, w, h, color, dark = 0x1f2123, slat = 0.07, upright: vertical = false, lean = 0 }) {
  const { satin } = kit.finish, e = Math.sign(z);
  const n = Math.max(2, Math.round((vertical ? w : h) / slat));
  b.stamp([x, y, z], [-e * lean, 0, 0], 1, () => {
    b.box(dark, [0, 0, e * 0.004], [w, h, 0.02], satin);
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n - 0.5);
      if (vertical) b.box(color, [t * w, 0, e * 0.02], [(w / n) * 0.56, h - 0.05, 0.022], satin, [0, e * 0.35, 0]);
      else b.box(color, [0, t * h, e * 0.02], [w - 0.05, (h / n) * 0.62, 0.022], satin, [-e * 0.45, 0, 0]);
    }
    for (const u of sides) {
      b.box(color, [u * (w / 2), 0, e * 0.018], [0.045, h + 0.045, 0.04], satin);
      b.box(color, [0, u * (h / 2), e * 0.018], [w, 0.045, 0.04], satin);
    }
  });
}

// A dark pane with a frame, on the side of a body
export function pane(b, kit, { x, y, z, w, h, frame = 0x1b1d1f, r = 0.07, edge = 0.06, lean = 0, glass = kit.finish.glass, shine = false }) {
  const e = Math.sign(z);
  b.stamp([x, y, z], [-e * lean, 0, 0], 1, () => {
    b.round(frame, [0, 0, 0], [w + edge * 2, h + edge * 2, 0.045], r, shine ? kit.finish.chrome : kit.finish.satin);
    b.round(0xffffff, [0, 0, e * 0.012], [w, h, 0.045], Math.max(0.02, r - 0.02), glass);
  });
}

// Letters on both sides of a vehicle. They read from left to right on each.
export function letter(kit, b, text, x, y, z, size, ink = '#f2f1ec', lean = 0, mirror = true) {
  for (const e of sides) {
    const at = [mirror ? e * x : x, y, 0];
    b.stamp(at, [0, e > 0 ? 0 : Math.PI, 0], 1, () => b.stamp([0, 0, z], [-lean, 0, 0], 1, () => kit.sign(b, text, [0, 0, -0.042], size, { ink, back: 'none' })));
  }
}

// Wheels with spokes on one axle, for engines that show them. "phases" is where the crank pins start
// on the near and the far side.
export function spoked(kit, axle, { color, tire = 0x9b9c9a, spokes = 12, crank = 0, phases = [Math.PI / 2, 0], pin = 0.1, name = 'Wheels', weight = true, gauge = 0.77 }) {
  const w = kit.moving(axle, name), { satin, steel, chrome } = kit.finish, R = axle.radius;
  w.cyl(0x3a3b3c, [0, 0, 0], 0.08, gauge * 1.95, 'z', steel, 12);
  for (const [k, z] of [-gauge, gauge].entries()) {
    const s = Math.sign(z);
    w.ring(tire, [0, 0, z], R - 0.035, 0.07, 'z', steel);
    w.ring(0x55585a, [0, 0, z - s * 0.06], R + 0.015, 0.032, 'z', steel);
    w.ring(color, [0, 0, z], R - 0.1, 0.065, 'z', satin);
    w.cyl(color, [0, 0, z], R * 0.21, 0.17, 'z', satin, 16);
    w.cyl(0x8f918f, [0, 0, z + s * 0.09], R * 0.1, 0.02, 'z', steel, 12);
    for (let i = 0; i < spokes; i++) {
      const a = ((i + 0.5) / spokes) * TAU;
      w.rod(color, [Math.cos(a) * R * 0.15, Math.sin(a) * R * 0.15, z], [Math.cos(a) * (R - 0.1), Math.sin(a) * (R - 0.1), z], 0.026, satin, 6);
    }
    if (!crank) continue;
    const p = phases[k], cx = Math.cos(p) * crank, cy = Math.sin(p) * crank;
    w.cyl(color, [cx, cy, z + s * 0.02], R * 0.17, 0.15, 'z', satin, 14);
    w.box(color, [cx / 2, cy / 2, z + s * 0.02], [crank, R * 0.24, 0.13], satin, [0, 0, p]);
    w.cyl(0xc6c5be, [cx, cy, z + s * (0.09 + pin)], 0.06, pin * 2, 'z', chrome, 12);
    if (weight) for (const t of [-0.42, -0.14, 0.14, 0.42]) w.box(color, [-Math.cos(p + t) * R * 0.68, -Math.sin(p + t) * R * 0.68, z], [R * 0.27, R * 0.22, 0.11], satin, [0, 0, p + t]);
  }
  return w;
}

// A flat rod between bearings at these places
export function rod(kit, b, z, [from, to], bearings, { color = 0xb9b7ae, high = 0.12, y = 0 } = {}) {
  const { chrome } = kit.finish;
  b.box(color, [(from + to) / 2, y, z], [Math.abs(to - from), high, 0.05], chrome);
  for (const u of bearings) {
    b.cyl(color, [u, y, z], high * 0.95, 0.075, 'z', chrome, 16);
    b.cyl(0x8a7340, [u, y, z + Math.sign(z) * 0.045], high * 0.45, 0.03, 'z', chrome, 10);
  }
}

// Frame of a wagon on two axles, with the longitudinal beams, brake gear and tie rods
export function chassis(kit, b, long, { y = 1.12, color = iron, wide = 2.3 } = {}) {
  const { satin, casting } = kit.finish;
  for (const e of sides) {
    b.box(color, [0, y, e * (wide / 2 - 0.05)], [long, 0.24, 0.1], satin);
    for (const v of sides) b.box(color, [0, y + v * 0.12, e * (wide / 2 - 0.02)], [long, 0.03, 0.18], satin);
    for (const x of [-0.42, -0.2, 0, 0.2, 0.42]) b.box(color, [x * long, y, e * (wide / 2 + 0.03)], [0.06, 0.24, 0.06], satin);
  }
  for (const x of [-0.36, -0.12, 0.12, 0.36]) b.box(color, [x * long, y - 0.02, 0], [0.12, 0.18, wide - 0.1], satin);
  b.cyl(0x2b2d2f, [0.25, y - 0.42, 0.45], 0.17, 0.9, 'x', casting, 16);
  b.box(0x2b2d2f, [-0.65, y - 0.36, -0.35], [0.36, 0.26, 0.3], casting);
  b.rod(0x303335, [-long * 0.22, y - 0.52, 0], [long * 0.22, y - 0.52, 0], 0.028, casting, 6);
}
