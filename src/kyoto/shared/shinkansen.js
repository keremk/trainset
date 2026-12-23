// Shinkansen cars. One body section runs the whole length; the nose squeezes it down and in, with a cab bubble on top.
import { grid } from './roof.js';
const HALF = [[0.34, 0], [0.34, 1.0], [0.42, 1.27], [0.8, 1.42], [1.25, 1.5], [1.75, 1.535], [2.3, 1.53], [2.75, 1.47], [3.05, 1.36], [3.28, 1.17], [3.46, 0.88], [3.56, 0.48], [3.59, 0]];
const Y0 = 0.34, Y1 = 3.59;
const curve = (keys, t) => {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [a, va] = keys[i], [b, vb] = keys[i + 1], p = keys[i - 1] ?? keys[i], n = keys[i + 2] ?? keys[i + 1];
  const u = Math.min(1, Math.max(0, (t - a) / (b - a))), d = b - a;
  const ma = i ? ((vb - p[1]) / (b - p[0])) * d : 0, mb = ((n[1] - va) / (n[0] - a)) * d;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * va + (u3 - 2 * u2 + u) * ma + (-2 * u3 + 3 * u2) * vb + (u3 - u2) * mb;
};
const NOSE = {
  n700: { long: 10.4,
    top: [[0, 3.59], [0.12, 3.5], [0.26, 3.12], [0.4, 2.62], [0.55, 2.22], [0.7, 1.92], [0.84, 1.58], [0.94, 1.2], [1, 0.86]],
    low: [[0, 1], [0.45, 1], [0.66, 0.95], [0.82, 0.82], [0.92, 0.62], [0.975, 0.4], [1, 0.16]],
    high: [[0, 1], [0.12, 0.98], [0.3, 0.84], [0.5, 0.68], [0.7, 0.56], [0.86, 0.44], [1, 0.12]],
    cab: [[0.06, 3.5, 0.5], [0.14, 3.6, 0.95], [0.24, 3.58, 1.02], [0.33, 3.38, 0.98], [0.42, 3.02, 0.88], [0.51, 2.62, 0.74], [0.6, 2.24, 0.52], [0.68, 1.94, 0.22]], glass: [0.3, 0.5], lamp: [0.6, 0.72] },
  t700: { long: 9.2,
    top: [[0, 3.59], [0.14, 3.52], [0.3, 3.05], [0.44, 2.42], [0.58, 1.98], [0.74, 1.68], [0.88, 1.36], [0.96, 1.08], [1, 0.84]],
    low: [[0, 1], [0.6, 1], [0.78, 0.97], [0.9, 0.85], [0.965, 0.6], [1, 0.3]],
    high: [[0, 1], [0.14, 0.98], [0.34, 0.8], [0.52, 0.72], [0.74, 0.72], [0.9, 0.62], [1, 0.22]],
    cab: [[0.08, 3.5, 0.5], [0.16, 3.6, 0.95], [0.27, 3.55, 1.02], [0.36, 3.28, 0.98], [0.45, 2.84, 0.88], [0.54, 2.36, 0.72], [0.62, 1.98, 0.46], [0.68, 1.76, 0.2]], glass: [0.33, 0.53], lamp: [0.62, 0.76] },
};
export function car(kit, b, o) {
  const { L = 24, nose = null, body = 0xf1f2ee, stripe = 0x1f4fa3, thin = 0x1f4fa3, dir = 1, windows = true, panto = false, roofGear = true, skirt = 0xd9dcd8, name, number, small = false } = o;
  const { paint, tinted, satin, blackIron, metal } = kit.finish, cabin = kit.material({ roughness: 0.14, metalness: 0.2, dress: { glow: 'totalEmissiveRadiance += vec3(1., .84, .58) * kNight * (.5 + .22 * kHash(floor(kPos.xx * 1.9)));' } }), N = nose && NOSE[nose], xs = N ? L / 2 - N.long : L / 2;
  const white = kit.material({ roughness: 0.24, metalness: 0.04, dress: {
    color: 'diffuseColor.rgb *= .97 + .04 * kFbm(kPos.xy * 1.3); diffuseColor.rgb *= 1. - .16 * smoothstep(1., .35, kPos.y) * (.6 + .5 * kNoise(kPos.xz * 2.));' } });
  const half = (yn) => { const y = Y0 + yn * (Y1 - Y0); let i = 0; while (i < HALF.length - 2 && y > HALF[i + 1][0]) i++; const [a, c] = [HALF[i], HALF[i + 1]]; return c[0] === a[0] ? c[1] : a[1] + ((c[1] - a[1]) * (y - a[0])) / (c[0] - a[0]); };
  const place = (x, yn, z) => {
    if (!N || x <= xs) return [x, Y0 + yn * (Y1 - Y0), z];
    const t = (x - xs) / N.long, top = curve(N.top, t), low = curve(N.low, t), high = curve(N.high, t), k = kit.smooth(0.32, 1, yn);
    return [x, Y0 + yn * (top - Y0) + 0.05 * t * (1 - yn), z * (low + (high - low) * k)];
  };
  const skin = (x, yn, s, off = 0) => { const p = place(x, yn, (half(yn) + off) * s); return p; };
  const flip = dir < 0;
  b.stamp([0, 0, 0], [0, flip ? kit.PI : 0, 0], [1, 1, 1], () => {
    const add = (g, c, m) => b.add(g, c, [0, 0, 0], [1, 1, 1], m);
    // Body skin
    const xsList = [];
    for (let i = 0; i <= 8; i++) xsList.push(kit.mix(-L / 2 + 0.28, xs, i / 8));
    if (N) for (let i = 1; i <= 34; i++) { const u = i / 34; xsList.push(xs + N.long * (1 - (1 - u) ** 1.35)); }
    const prof = [...HALF.map(([y, z]) => [(y - Y0) / (Y1 - Y0), z]), ...HALF.slice(1, -1).reverse().map(([y, z]) => [(y - Y0) / (Y1 - Y0), -z]), [0, 0]];
    add(grid(kit, (u, v) => { const x = xsList[Math.round(u * (xsList.length - 1))], [yn, z] = prof[Math.round(v * (prof.length - 1))]; return place(x, yn, z); }, xsList.length - 1, prof.length - 1, false), body, white);
    // Colour bands follow the skin into the nose
    const x1 = N ? L / 2 - 0.12 : L / 2 - 0.28, x0 = -L / 2 + 0.28;
    const band = (y0, y1, c, m = paint, a = x0, e = x1, off = 0.009) => { for (const s of [-1, 1]) add(grid(kit, (u, v) => skin(kit.mix(a, e, u), kit.mix((y0 - Y0) / (Y1 - Y0), (y1 - Y0) / (Y1 - Y0), v), s, off), N ? 40 : 6, 3, s < 0), c, m); };
    band(1.42, 1.8, stripe); band(1.26, 1.34, thin);
    band(0.36, 0.74, skirt, satin, x0, N ? xs + N.long * 0.9 : x1, 0.006);
    // Bogie bays and floor
    const bogie = o.bogie ?? L * 0.355;
    for (const x of [-bogie, bogie]) band(0.4, 0.98, 0x53585b, satin, x - 1.9, x + 1.9, 0.012);
    for (const x of [-bogie, bogie]) for (const s of [-1, 1]) for (const k of [-1.92, 1.92]) b.box(0x9ea3a4, [x + k, 0.7, s * 1.42], [0.035, 0.62, 0.06], satin);
    b.box(0x202325, [N ? -2 : 0, 0.45, 0], [L - (N ? 5 : 1), 0.34, 2.0], blackIron);
    // Window row: small separate panes
    const wy = 2.3, last = N ? xs - 1.6 : L / 2 - 3.1, first = -L / 2 + 3.1;
    if (windows) for (let x = first; x <= last; x += small ? 2.08 : 1.04) for (const s of [-1, 1]) {
      b.round(0x15191d, [x, wy, s * 1.527], [0.7, 0.7, 0.03], 0.012, satin);
      b.round(0x1b2126, [x, wy, s * 1.533], [0.6, 0.6, 0.03], 0.012, cabin);
    }
    // Doors with a fine joint, a window and handrails
    for (const x of N ? [-L / 2 + 1.75, xs - 0.35] : [-L / 2 + 1.75, L / 2 - 1.75]) for (const s of [-1, 1]) {
      for (const k of [-0.42, 0.42]) b.box(0x7f8789, [x + k, 2.08, s * 1.522], [0.022, 1.86, 0.035], satin);
      b.box(0x7f8789, [x, 3.0, s * 1.4], [0.86, 0.022, 0.08], satin);
      b.round(0x15191d, [x, 2.42, s * 1.527], [0.42, 0.66, 0.03], 0.012, satin); b.round(0x1b2126, [x, 2.42, s * 1.533], [0.34, 0.56, 0.03], 0.012, cabin);
      b.box(0xe8a13c, [x + 0.72, 2.72, s * 1.488], [0.36, 0.12, 0.03], kit.finish.warm);
    }
    // Car end: bellows and couplings
    for (const e of N ? [-1] : [-1, 1]) { b.round(0x33383a, [e * (L / 2 - 0.17), 1.95, 0], [0.34, 2.9, 2.7], 0.12, satin); b.round(0x1b1e20, [e * (L / 2 - 0.04), 1.9, 0], [0.1, 2.3, 1.3], 0.03, blackIron); }
    // Roof: joints, low fairings, aerials
    for (let x = -L / 2 + 2; x < xs - 1; x += 4) b.box(0xc4c9c8, [x, 3.585, 0], [0.03, 0.02, 1.3], satin);
    if (roofGear) for (const x of N ? [-L * 0.3, -L * 0.08] : [-L * 0.3, L * 0.3]) { b.round(0xe2e5e1, [x, 3.62, 0], [2.9, 0.14, 1.5], 0.05, paint); for (let i = -4; i <= 4; i++) b.box(0x8d9495, [x + i * 0.28, 3.695, 0], [0.12, 0.012, 1.1], satin); }
    if (panto) {
      for (const s of [-1, 1]) { b.round(0xe8ebe7, [-2, 3.86, s * 1.0], [6.6, 0.62, 0.07], 0.03, paint, [s * 0.12, 0, 0]); }
      b.box(0xb9bfbf, [-2, 3.64, 0], [5.6, 0.1, 1.3], satin);
      for (const x of [-3.2, -0.8]) for (const s of [-0.45, 0.45]) b.cyl(0x7d4a34, [x, 3.78, s], 0.07, 0.24, 'y', kit.finish.enamel, 10);
      kit.pantograph(b, -2, 3.88, 1, true);
      b.pipe(0x3a4042, [[1.3, 3.72, 0.3], [4, 3.66, 0.3], [L / 2 - 0.4, 3.66, 0.3]], 0.05, blackIron);
    }
    if (name) for (const s of [-1, 1]) kit.sign(b, name, [N ? xs - 3.4 : 0, 1.872, s * 1.547], [1.7, 0.115], { ink: o.gold ?? '#b08a3a', back: 'none', turn: s < 0 ? kit.PI : 0 });
    if (number) for (const s of [-1, 1]) kit.sign(b, number, [-L / 2 + 3.4, 1.08, s * 1.485], [1.5, 0.2], { ink: '#2a3540', back: 'none', turn: s < 0 ? kit.PI : 0 });
    if (N) {
      // Cab bubble with wrap-round windscreen
      const cab = (t, a, off = 0) => { const y = curve(N.cab.map(([k, h]) => [k, h]), t) + off, w = curve(N.cab.map(([k, , g]) => [k, g]), t) + off, y0 = curve(N.top, t) - 0.5; return [xs + t * N.long, y0 + (y - y0) * Math.max(0, Math.cos(a)) ** 0.62, Math.sin(a) * w]; };
      const [c0, c1] = [N.cab[0][0], N.cab.at(-1)[0]], half90 = kit.PI / 2;
      add(grid(kit, (u, v) => cab(kit.mix(c0, c1, u), kit.mix(-half90, half90, v)), 26, 18, true), body, white);
      const [g0, g1] = N.glass;
      add(grid(kit, (u, v) => { const a = kit.mix(-1, 1, v); return cab(kit.mix(g0 + 0.1 * a * a * 0.4, g1 - 0.05 * a * a, u), a * 1.0, 0.012); }, 14, 16, true), 0x0f1316, satin);
      add(grid(kit, (u, v) => { const a = kit.mix(-1, 1, v); return cab(kit.mix(g0 + 0.012 + 0.04 * a * a, g1 - 0.012 - 0.05 * a * a, u), a * 0.92, 0.018); }, 14, 16, true), 0xffffff, tinted);
      for (const s of [-1, 1]) {
        // Side cab window and slim lamps in dark housings
        add(grid(kit, (u, v) => skin(xs + N.long * kit.mix(0.065, 0.175, u), kit.mix(0.55, 0.73, v), s, 0.01), 4, 3, s < 0), 0x12161a, satin); add(grid(kit, (u, v) => skin(xs + N.long * kit.mix(0.07, 0.17, u), kit.mix(0.56, 0.72, v), s, 0.016), 4, 3, s < 0), 0xffffff, tinted);
        const [l0, l1] = N.lamp;
        add(grid(kit, (u, v) => skin(xs + N.long * kit.mix(l0, l1, u), kit.mix(0.74 - 0.02 * u, 0.9 - 0.06 * u, v), s, 0.014), 8, 3, s < 0), 0x14181b, satin);
        add(grid(kit, (u, v) => skin(xs + N.long * kit.mix(l0 + 0.015, l1 - 0.02, u), kit.mix(0.78 - 0.02 * u, 0.86 - 0.05 * u, v), s, 0.022), 8, 2, s < 0), 0xffffff, dir > 0 ? kit.glow(0xfff3d4, 3, 1.1) : kit.glow(0xff2a18, 2.2, 0.55));
      }
      // Wipers and coupler hatch joint
      for (const z of [-0.28, 0.28]) { const a = cab(g1 - 0.03, z * 0.5, 0.03), c = cab(kit.mix(g0, g1, 0.55), z * 1.6, 0.03); b.rod(0x1a1d1f, a, c, 0.012, blackIron, 4); }
      add(grid(kit, (u, v) => { const x = xs + N.long * 0.945; const yn = kit.mix(0.12, 1, v); return skin(x + 0.02 * u, yn, 1, 0.006); }, 1, 10, false), 0xa9afb0, satin);
      add(grid(kit, (u, v) => { const x = xs + N.long * 0.945; const yn = kit.mix(0.12, 1, v); return skin(x + 0.02 * u, yn, -1, 0.006); }, 1, 10, true), 0xa9afb0, satin);
    }
  });
}
export const n700 = { L: 24, body: 0xf1f2ee, stripe: 0x1f4fa3, thin: 0x1f4fa3, name: 'N700S  Supreme' };
export const doctor = { L: 24, body: 0xe9b21c, stripe: 0x20479a, thin: 0x20479a, skirt: 0xcf9d18, small: true, name: 'Dr. Yellow', gold: '#20479a' };
