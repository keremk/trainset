// Finishes and small things that all winter buildings share.
export function winter(kit) {
  return {
    snow: kit.material({
      season: 'melts',
      roughness: 0.92,
      dress: {
        color: 'diffuseColor.rgb *= .93 + .09 * kNoise(kPos.xz * 2.6);',
        normal: 'normal = kBump(normal, kNoise(kPos.xz * 4.) * .04 * kSeen(.12), 1.);',
      },
    }),
    // What stands only as long as the snow under it
    coal: kit.material({ season: 'melts', roughness: 0.6 }),
    logs: kit.material({
      roughness: 0.86,
      dress: {
        color: `float grain = kNoise(vec2((kPos.x + kPos.z) * 1.3, kPos.y * 26.));
          diffuseColor.rgb *= .70 + .42 * grain + .12 * kNoise(vec2((kPos.x + kPos.z) * 7., kPos.y * 60.)) * kSeen(.03);`,
        normal: 'normal = kBump(normal, kNoise(vec2((kPos.x + kPos.z) * 3., kPos.y * 40.)) * .008 * kSeen(.03), 1.);',
      },
    }),
    shingle: kit.material({
      roughness: 0.85,
      dress: {
        color: `float row = floor(kPos.y * 5.5); float id = kHash(vec2(floor((kPos.x + kPos.z) * 4. + row * .5), row));
          diffuseColor.rgb *= .66 + .5 * id;`,
      },
    }),
    needles: kit.material({
      roughness: 0.95,
      dress: { color: 'diffuseColor.rgb *= .55 + .75 * kNoise(kPos.xy * 9. + kPos.zz * 7.);' },
    }),
    lights: kit.glow(0xffc36b, 4, 1.1, { twinkle: 0.55 }),
    red: kit.glow(0xff4a32, 3.4, 0.9, { twinkle: 0.7 }),
    green: kit.glow(0x59e07a, 2.6, 0.7, { twinkle: 0.7 }),
    blue: kit.glow(0x66b8ff, 3, 0.8, { twinkle: 0.7 }),
    lantern: kit.glow(0xffb45e, 3.6, 0.8),
  };
}

// Four log walls with crossing corners, round a dark core that closes the gaps.
export function logBox(kit, b, F, { x = 0, y = 0, z = 0, w, h, d, color = 0x8a5c39, r = 0.17 }) {
  b.box(0x2f2119, [x, y + h / 2, z], [w - 0.12, h, d - 0.12], kit.finish.matte);
  const n = Math.round(h / (r * 1.82)), step = h / n;
  for (let i = 0; i < n; i++) {
    const shade = kit.blend(color, i % 3 ? 0x6e4629 : 0xa87a50, 0.18 + 0.16 * ((i * 7) % 5) / 4);
    for (const s of [-1, 1]) {
      b.cyl(shade, [x, y + step * (i + 0.5), z + (s * d) / 2], r, w + 0.62, 'x', F.logs, 9);
      b.cyl(shade, [x + (s * w) / 2, y + step * (i + 0.72), z], r, d + 0.62, 'z', F.logs, 9);
    }
  }
}

export function icicles(kit, b, a, c, n, seed = 1, long = 0.45) {
  const r = kit.random(seed);
  for (let i = 0; i < n; i++) {
    const t = (i + r() * 0.8) / n, l = long * (0.3 + 0.9 * r());
    b.cyl(0xd5e8f3, [kit.mix(a[0], c[0], t), kit.mix(a[1], c[1], t) - l / 2, kit.mix(a[2], c[2], t)], 0.004, l, 'y', kit.finish.satin, 5, 0.03);
  }
}

// A sagging wire with small bulbs
export function lightString(kit, b, F, a, c, { sag = 0.4, gap = 0.55, size = 0.055, mixed = false } = {}) {
  const long = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(2, Math.round(long / gap));
  const at = (t) => [kit.mix(a[0], c[0], t), kit.mix(a[1], c[1], t) - sag * 4 * t * (1 - t), kit.mix(a[2], c[2], t)];
  const parts = Math.min(8, n);
  for (let i = 0; i < parts; i++) b.rod(0x20231f, at(i / parts), at((i + 1) / parts), 0.012, kit.finish.matte, 4);
  for (let i = 0; i <= n; i++) {
    const p = at(i / n);
    b.stone(0xffffff, [p[0], p[1] - size, p[2]], [size, size * 1.3, size], mixed ? [F.lights, F.red, F.green, F.blue][i % 4] : F.lights);
  }
}

export function garland(kit, b, F, a, c, { sag = 0.25, thick = 0.09, bulbs = true } = {}) {
  const long = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(4, Math.round(long / 0.16));
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = [kit.mix(a[0], c[0], t), kit.mix(a[1], c[1], t) - sag * 4 * t * (1 - t), kit.mix(a[2], c[2], t)];
    b.stone(i % 2 ? 0x2f5a37 : 0x244a2d, p, [thick * 1.5, thick, thick], F.needles, [i, i * 2, i * 3]);
    if (bulbs && i % 3 === 1) b.stone(0xffffff, [p[0], p[1] - thick * 0.6, p[2] + thick * 0.7], [0.035, 0.035, 0.035], F.lights);
    if (i % 5 === 3) b.stone(0xb3231d, [p[0], p[1] + 0.02, p[2] + thick], [0.04, 0.04, 0.04], kit.finish.enamel);
  }
}

export function wreath(kit, b, F, at, r = 0.34, turn = 0) {
  const dx = Math.cos(turn), dz = -Math.sin(turn);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * kit.TAU, u = Math.cos(a) * r;
    b.stone(i % 2 ? 0x2f5a37 : 0x23482b, [at[0] + u * dx, at[1] + Math.sin(a) * r, at[2] + u * dz], [0.1, 0.1, 0.1], F.needles, [i, i, 0]);
    if (i % 4 === 0) b.stone(0xb3231d, [at[0] + u * dx - dz * -0.08, at[1] + Math.sin(a) * r, at[2] + u * dz + dx * 0.08], [0.045, 0.045, 0.045], kit.finish.enamel);
  }
  for (const s of [-1, 1]) b.stone(0xb3231d, [at[0] + s * 0.11 * dx, at[1] - r, at[2] + s * 0.11 * dz + 0.05], [0.12, 0.07, 0.05], kit.finish.satin);
}

export const WRAPS = [[0xa8231d, 0xe9c25a], [0x24553a, 0xc8302a], [0xe9e2d0, 0xb0251f], [0x2b4f86, 0xe8e6de], [0xcf9b35, 0x9d1f1b], [0x6d2c56, 0xe6d9a8]];
export function present(kit, b, at, [w, h, d], kind = 0, turn = 0) {
  const [paper, ribbon] = WRAPS[kind % WRAPS.length], { satin, enamel } = kit.finish;
  const y = at[1] + h / 2, t = [0, turn, 0];
  b.box(paper, [at[0], y, at[2]], [w, h, d], satin, t);
  b.box(ribbon, [at[0], y, at[2]], [w * 0.16, h + 0.02, d + 0.02], enamel, t);
  b.box(ribbon, [at[0], y, at[2]], [w + 0.02, h + 0.02, d * 0.16], enamel, t);
  const k = Math.min(w, d) * 0.2;
  for (const s of [-1, 1]) b.stone(ribbon, [at[0] + s * k * 0.8, at[1] + h + k * 0.35, at[2]], [k, k * 0.5, k * 0.6], enamel, [0, s, 0.4 * s]);
}

export function candyCane(kit, b, at, h = 2.4, r = 0.09, side = 1) {
  const pts = [], bend = h * 0.17;
  for (let i = 0; i <= 14; i++) pts.push([at[0], at[1] + ((h - bend) * i) / 14, at[2]]);
  for (let i = 1; i <= 8; i++) {
    const a = (i / 8) * kit.PI;
    pts.push([at[0] + side * bend * (1 - Math.cos(a)), at[1] + h - bend + Math.sin(a) * bend, at[2]]);
  }
  for (let i = 0; i < pts.length - 1; i++) b.rod(i % 2 ? 0xc1241e : 0xf4f0ea, pts[i], pts[i + 1], r, kit.finish.enamel, 9);
}

// A five-pointed star with depth, facing +z
export function star(kit, b, at, r, finish, color = 0xffd36b) {
  const tip = (z) => [at[0], at[1], at[2] + z];
  const ring = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * kit.TAU + kit.PI / 2, k = i % 2 ? 0.42 : 1;
    return [at[0] + Math.cos(a) * r * k, at[1] + Math.sin(a) * r * k, at[2]];
  });
  const same = (p) => ring.map(() => p);
  b.add(kit.loft([same(tip(-r * 0.26)), ring, same(tip(r * 0.26))], 0xffffff), color, [0, 0, 0], [1, 1, 1], finish);
}
