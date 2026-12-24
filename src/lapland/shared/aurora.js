// Night-blue sides with northern lights above a line of snowy fells
export const NIGHT = 0x14305e;
export function auroraSides(kit, b, { half, wide, from, top, shift = 0, side = (y) => wide }) {
  const { paint } = kit.finish, { noise, blend, smooth } = kit;
  const steps = Math.round(half * 9);
  for (const e of [-1, 1]) {
    // One thin panel: rings of points along x, each going up outside and down inside
    const panel = (low, high, levels, color, lift) => {
      const rings = [];
      for (let i = 0; i <= steps; i++) {
        const x = (i / steps - 0.5) * 2 * half, lo = low(x), hi = Math.max(lo + 0.01, high(x)), ring = [];
        for (let k = 0; k <= levels; k++) { const y = lo + ((hi - lo) * k) / levels; ring.push([x, y, e * (side(y) + lift)]); }
        for (let k = levels; k >= 0; k--) { const y = lo + ((hi - lo) * k) / levels; ring.push([x, y, e * (side(y) - 0.02)]); }
        rings.push(ring);
      }
      const n = 2 * levels + 1;
      b.add(kit.loft(rings, (r, c) => color(c <= levels ? c / levels : (n - c) / levels, rings[r][0][0])), 0xffffff, [0, 0, 0], [1, 1, 1], paint);
    };
    const X = (x) => x * e + shift;
    const wave = (x) => from + 0.95 + 0.3 * Math.sin(X(x) * 0.55) + 0.18 * Math.sin(X(x) * 1.25 + 1.7);
    const veil = (h, x) => {
      const ray = 0.6 + 0.4 * noise(X(x) * 2.6 + 40, 3), up = smooth(0, 0.1, h) * smooth(1, 0.12, h) * ray;
      return blend(NIGHT, blend(0x4ff0a0, 0x7a6be0, smooth(0.15, 0.8, h)), Math.min(0.95, up * 1.15));
    };
    panel(wave, (x) => Math.min(top, wave(x) + 1.0 + 0.75 * noise(X(x) * 1.4 + 9, 7)), 10, veil, 0.005);
    const fell = (x) => from + 0.26 + 0.62 * noise(X(x) * 0.42 + 20, 9) + 0.16 * noise(X(x) * 1.5, 4);
    panel(() => from, (x) => fell(x) + 0.16, 2, () => blend(0x6f8fc0, NIGHT, 0.35), 0.007);
    panel(() => from, fell, 3, (h) => blend(0xf2f6fb, 0xb9cbe4, 1 - h), 0.01);
    const r = kit.random(5 + e);
    for (let i = 0; i < half * 5; i++) {
      const x = (r() - 0.5) * 2 * half, y = from + 1.1 + r() * (top - from - 1.2);
      b.stone(0xffffff, [x, y, e * (side(y) + 0.012)], [0.018, 0.018, 0.006], kit.finish.enamel);
    }
  }
}
export function underframe(kit, b, L) {
  const { blackIron, steel } = kit.finish;
  b.box(0x26282b, [0, 0.82, 0], [L - 7.6, 0.55, 2.3], blackIron);
  for (let i = 0; i < 4; i++) b.round(0x34373b, [(i - 1.5) * ((L - 9) / 4), 0.72, 0], [(L - 9) / 4 - 0.35, 0.62, 2.55], 0.06, blackIron);
  for (const s of [-1, 1]) for (const z of [-0.87, 0.87]) { b.cyl(0x1d1e20, [s * (L / 2 - 0.28), 1.03, z], 0.1, 0.4, 'x', blackIron, 10); b.cyl(0x6f7478, [s * (L / 2 - 0.05), 1.03, z], 0.23, 0.07, 'x', steel, 18); }
}
