import { auroraSides, underframe, NIGHT } from '../shared/aurora.js';
import { winter } from '../shared/winter.js';
export const info = { kind: 'wagon', type: 'coach', name: 'Night train sleeper', about: 'Double-deck sleeping car with glowing windows', color: 0x14305e, paints: [{ name: 'Roof', color: 0x3c4148 }], length: 20, pivots: 13.6, axles: 4, axleSpan: 2.4, wheel: 0.46 };
export default function (kit) {
  const b = kit.batch('Night train sleeper'), F = winter(kit), skin = kit.finish.paint, { satin, blackIron, glass, chrome, tinted } = kit.finish;
  const L = 9.72, W = 1.5;
  kit.hull(b, NIGHT, [[0.62, -L + 0.05, L - 0.05, W - 0.08, 0.14], [0.8, -L, L, W, 0.14], [3.55, -L, L, W, 0.14]], skin);
  kit.hull(b, 0x3c4148, [[3.55, -L, L, W, 0.14], [3.95, -L + 0.03, L - 0.03, W - 0.14, 0.16], [4.22, -L + 0.08, L - 0.08, W - 0.55, 0.2]], satin);
  kit.hull(b, 0xf4f7fb, [[4.1, -L + 0.25, L - 0.25, W - 0.45, 0.2], [4.24, -L + 0.3, L - 0.3, W - 0.52, 0.2], [4.34, -L + 0.5, L - 0.5, W - 0.85, 0.2]], F.snow);
  underframe(kit, b, 20);
  auroraSides(kit, b, { half: 9.55, wide: W, from: 0.82, top: 3.52, shift: 17 });
  for (const e of [-1, 1]) {
    const z = e * (W + 0.005);
    for (let i = 0; i < 11; i++) for (const [y, h] of [[1.62, 0.66], [3.08, 0.6]]) {
      const x = (i - 5) * 1.42, lit = (i * 5 + (y > 2 ? 3 : 0) + (e > 0 ? 1 : 0)) % 7 !== 0;
      b.round(0x12161b, [x, y, z - e * 0.005], [1.02, h + 0.12, 0.05], 0.03, satin);
      b.box(0xffffff, [x, y, z + e * 0.012], [0.9, h, 0.03], lit ? glass : tinted);
      if (lit && i % 2) b.box(0x7a2a28, [x - 0.33, y, z + e * 0.03], [0.2, h - 0.04, 0.012], satin);
      if (lit && i % 3 === 0) b.stone(0xffffff, [x + 0.1, y - 0.12, z + e * 0.035], [0.05, 0.08, 0.012], F.lights);
    }
    for (const s of [-1, 1]) {
      b.box(0x0e1c33, [s * 8.85, 1.78, z], [0.95, 2.1, 0.04], satin);
      b.round(0xffffff, [s * 8.85, 2.2, z + e * 0.01], [0.55, 0.75, 0.05], 0.03, glass);
      b.rod(0xd8d8d2, [s * 8.3, 1.0, z + e * 0.05], [s * 8.3, 2.2, z + e * 0.05], 0.02, chrome, 5);
      b.box(0x2a2c2f, [s * 8.85, 0.5, e * 1.36], [0.85, 0.05, 0.3], blackIron);
    }
    kit.sign(b, 'NORTHERN LIGHTS SLEEPER', [0, 2.36, e * (W + 0.02)], [5.6, 0.3], { ink: '#ffffff', back: 'none', turn: e > 0 ? 0 : kit.PI });
  }
  for (const s of [-1, 1]) { b.round(0x1c1f23, [s * (L + 0.1), 2.0, 0], [0.3, 2.5, 1.15], 0.1, blackIron); for (const z of [-1.15, 1.15]) b.cyl(0xffffff, [s * (L + 0.01), 3.3, z], 0.07, 0.04, 'x', F.red, 10); }
}
