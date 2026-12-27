import { winter, lightString } from '../shared/winter.js';
import { folk } from '../shared/folk.js';
import { joined } from '../shared/joined.js';
export const info = { kind: 'building', type: 'fun', name: 'Ice castle', about: 'Towers of clear ice with a slide', color: 0x6fb9da, paints: [{ name: 'Pale ice', color: 0xb4def0 }] };
export default function (kit) {
  const b = joined(kit, 'Ice castle'), F = winter(kit), { TAU, PI } = kit;
  const ice = kit.material({
    roughness: 0.12,
    dress: {
      color: `float a = kNoise(kPos.xy * 1.3 + kPos.zz) ; diffuseColor.rgb *= .72 + .5 * a;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.92, .97, 1.), smoothstep(.62, .8, kNoise(kPos.xy * 3.1 + kPos.zz * 2.)) * .6);`,
      glow: 'totalEmissiveRadiance += vec3(.10, .42, .62) * (.05 + .75 * kNight) * (.4 + .6 * kNoise(kPos.xy * .8));',
    },
  });
  const blue = 0x6fb9da, pale = 0xb4def0;
  // Walls laid in blocks, with battlements
  const wall = (x1, z1, x2, z2, h) => {
    const L = Math.hypot(x2 - x1, z2 - z1), n = Math.round(L / 0.95), turn = Math.atan2(-(z2 - z1), x2 - x1);
    for (let k = 0; k < h / 0.6; k++) for (let i = 0; i < n; i++) {
      const t = (i + 0.5 + (k % 2 ? 0.25 : -0.25)) / n;
      if (t < 0.02 || t > 0.98) continue;
      b.round((i + k) % 3 ? blue : pale, [x1 + (x2 - x1) * t, 0.3 + k * 0.6, z1 + (z2 - z1) * t], [L / n - 0.05, 0.56, 0.75], 0.05, ice, [0, turn, 0]);
    }
    for (let i = 0; i < n; i += 2) { const t = (i + 0.5) / n; b.round(pale, [x1 + (x2 - x1) * t, h + 0.3, z1 + (z2 - z1) * t], [0.62, 0.55, 0.62], 0.06, ice, [0, turn, 0]); b.ball(0xf4f7fb, [x1 + (x2 - x1) * t, h + 0.6, z1 + (z2 - z1) * t], [0.32, 0.12, 0.32], F.snow); }
  };
  wall(-5, 0, -1.6, 0, 2.4); wall(1.6, 0, 5, 0, 2.4); wall(-5, -5.5, 5, -5.5, 2.4); wall(-5, -5.5, -5, 0, 2.4); wall(5, -5.5, 5, 0, 2.4);
  const tower = (x, z, r, h) => {
    for (let k = 0; k < h / 0.7; k++) for (let i = 0; i < 9; i++) { const a = ((i + (k % 2) / 2) / 9) * TAU; b.round((i + k) % 2 ? blue : pale, [x + Math.cos(a) * r, 0.35 + k * 0.7, z + Math.sin(a) * r], [r * 0.68, 0.66, 0.5], 0.06, ice, [0, -a + PI / 2, 0]); }
    b.cyl(blue, [x, h / 2, z], r - 0.1, h, 'y', ice, 18);
    b.ring(pale, [x, h + 0.05, z], r + 0.22, 0.2, 'y', ice);
    b.cyl(blue, [x, h + 0.2 + r * 1.1, z], r + 0.25, r * 2.2, 'y', ice, 18, 0.05);
    b.cyl(0xf4f7fb, [x, h + 0.35 + r * 1.65, z], (r + 0.25) * 0.52, r * 1.15, 'y', F.snow, 18, 0.04);
    b.rod(0xe7c35c, [x, h + r * 2.3, z], [x, h + r * 2.3 + 1.2, z], 0.03, kit.finish.metal, 5);
    b.box(0xc4302b, [x + 0.42, h + r * 2.3 + 0.95, z], [0.8, 0.4, 0.03], kit.finish.matte);
    for (let i = 0; i < 3; i++) b.box(0xffffff, [x + Math.cos(PI / 2 + (i - 1) * 1.1) * (r + 0.24), h * 0.66, z + Math.sin(PI / 2 + (i - 1) * 1.1) * (r + 0.24)], [0.3, 0.8, 0.06], F.lantern, [0, (1 - i) * 1.1 * -1, 0]);
  };
  tower(-5, 0, 1.15, 5.4); tower(5, 0, 1.15, 5.4); tower(-5, -5.5, 1.0, 4.4); tower(5, -5.5, 1.0, 4.4); tower(0, -5.4, 1.7, 7.4);
  // The gate
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * PI; b.round(i % 2 ? pale : blue, [Math.cos(a) * 1.6, 1.7 + Math.sin(a) * 1.5, 0], [0.62, 0.56, 0.95], 0.06, ice, [0, 0, a]); }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.round(k % 2 ? pale : blue, [s * 1.6, 0.3 + k * 0.58, 0], [0.62, 0.56, 0.95], 0.06, ice);
  // The slide out of the right tower
  for (let i = 0; i < 16; i++) {
    const t = i / 15, z = 1.3 + t * 6.6, y = 2.7 * (1 - t) ** 1.7 + 0.12;
    b.box(pale, [5, y, z], [1.3, 0.2, 0.52], ice, [Math.atan(2.7 * 1.7 * (1 - t) ** 0.7 / 6.6), 0, 0]);
    for (const s of [-0.68, 0.68]) b.ball(0xf4f7fb, [5 + s, y + 0.2, z], [0.2, 0.26, 0.36], F.snow);
    if (y > 0.5) b.box(blue, [5, y / 2, z], [1.1, y, 0.46], ice);
  }
  folk(kit, b, { at: [5, 0.62, 4.4], size: 0.62, coat: 0xd0502c, trousers: 0x2f4f7d, hat: 0x2f4f7d, scarf: 0xf1ece0, hem: 0.72, footL: [0.13, 0.52, 0.62], footR: [-0.13, 0.52, 0.62], handL: [0.44, 1.7, 0.1], handR: [-0.44, 1.7, 0.1] });
  lightString(kit, b, F, [-5, 5.2, 1.3], [0, 4.4, 1.0], { sag: 0.7, gap: 0.45 });
  lightString(kit, b, F, [0, 4.4, 1.0], [5, 5.2, 1.3], { sag: 0.7, gap: 0.45 });
}
