import { FIXED, dull, planks } from '../shared/shapes.js';
import { gear } from '../shared/gear.js';
export const info = {
  kind: 'wagon', type: 'freight', name: 'Covered goods wagon G10', about: 'Reichsbahn wagon with brakeman’s cab, branches on the roof', color: 0x5e3024,
  paints: [{ name: 'Roof', color: 0x55534c }],
  length: 10, pivots: 4.8, axles: 2, axleSpan: 4.8, wheel: 0.5, gear: false,
};
export default function (kit) {
  const b = kit.batch('G10'), { matte } = kit.finish, boards = planks(kit), satin = dull(kit), steel = satin, blackIron = satin, body = 0x5e3024, iron = 0x26241f, r = kit.random(4);
  gear(kit, info);
  b.box(iron, [0, 1.02, 0], [9, 0.24, 2.5], blackIron);
  for (const s of [-1, 1]) for (const z of [-0.87, 0.87]) { b.cyl(iron, [s * 4.72, 1.05, z], 0.1, 0.4, 'x', blackIron, 12); b.cyl(0x4b4843, [s * 4.94, 1.05, z], 0.23, 0.06, 'x', steel, 18); }
  kit.wall(b, body, [0.35, 2.2, 0], [7.9, 2.15, 2.7], boards);
  for (const s of [-1, 1]) {
    for (const x of [-3.55, -2.4, -1.2, 1.9, 3.1, 4.25]) b.box(0x3b231b, [x, 2.2, s * 1.37], [0.1, 2.15, 0.07], satin);
    b.rod(0x3b231b, [-3.5, 1.2, s * 1.39], [-2.45, 3.2, s * 1.39], 0.045, satin, 4);
    b.rod(0x3b231b, [4.2, 1.2, s * 1.39], [3.15, 3.2, s * 1.39], 0.045, satin, 4);
    // Sliding door
    kit.wall(b, body, [0.35, 2.15, s * 1.4], [2, 2.05, 0.07], boards);
    for (const y of [1.25, 2.1, 3.05]) b.box(0x3b231b, [0.35, y, s * 1.45], [2, 0.08, 0.05], satin);
    b.rod(iron, [-1.4, 3.26, s * 1.44], [2.6, 3.26, s * 1.44], 0.035, blackIron, 6);
    b.rod(iron, [-0.55, 1.6, s * 1.5], [-0.55, 2.4, s * 1.5], 0.025, blackIron, 5);
    kit.sign(b, 'München', [-2.9, 2.7, s * 1.42], [0.9, 0.24], { ink: '#d8d2bd', back: 'none', turn: s > 0 ? 0 : Math.PI });
    kit.sign(b, '18 457  G', [-1.75, 2.35, s * 1.42], [0.95, 0.22], { ink: '#d8d2bd', back: 'none', turn: s > 0 ? 0 : Math.PI });
    kit.sign(b, '15,0 t', [2.5, 1.7, s * 1.42], [0.8, 0.2], { ink: '#d8d2bd', back: 'none', turn: s > 0 ? 0 : Math.PI });
    for (const x of [-3, 3.6]) b.box(0x2a2320, [x, 2.95, s * 1.4], [0.7, 0.32, 0.04], satin);
    for (const x of [-2.4, 2.4]) { b.box(iron, [x, 0.72, s * 1.02], [0.24, 0.5, 0.14], blackIron); b.box(iron, [x, 0.95, s * 1.02], [1.3, 0.09, 0.1], blackIron); }
    b.box(iron, [0, 0.55, s * 1.2], [0.9, 0.05, 0.3], blackIron);
  }
  // Roof
  const ring = (x) => Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return [x, 3.26 + Math.sin(a) * 0.42, Math.cos(a) * 1.46]; });
  b.add(kit.loft([ring(-3.72), ring(4.42)], 0xffffff), 0x55534c, [0, 0, 0], [1, 1, 1], kit.material({ roughness: 0.9, side: kit.T.DoubleSide, dress: { ...FIXED, color: 'diffuseColor.rgb*=.6+.6*kFbm(aPos.xz*1.3); diffuseColor.rgb*=mix(1.,.75+.25*smoothstep(0.,.06,fract(aPos.x*1.1)),kSeen(.1));' } }));
  for (const x of [-3.62, 4.32]) b.box(body, [x, 3.4, 0], [0.06, 0.32, 2.5], boards);
  // Brakeman's cab
  b.box(body, [-4.05, 2.6, 0], [0.72, 2.2, 1.3], boards); b.box(0x55534c, [-4.05, 3.78, 0], [0.95, 0.1, 1.6], satin);
  for (const s of [-1, 1]) b.box(0xffffff, [-4.05, 3.15, s * 0.66], [0.42, 0.45, 0.03], kit.finish.tinted);
  b.box(0xffffff, [-4.42, 3.15, 0], [0.03, 0.45, 0.7], kit.finish.tinted);
  for (const y of [0.6, 1.1, 1.6]) b.box(iron, [-4.2, y, 0.95], [0.4, 0.05, 0.4], blackIron);
  // Bullet holes and branches against aircraft
  for (let i = 0; i < 26; i++) b.ball(0x15110e, [-2.4 + i * 0.12 + r() * 0.3, 1.9 + r() * 1.2, (i % 2 ? 1 : -1) * 1.385], [0.05, 0.05, 0.02], matte);
  for (let i = 0; i < 24; i++) {
    const x = -3.2 + r() * 7, z = (r() - 0.5) * 2;
    b.rod(0x4b3b26, [x, 3.7, z], [x + 0.9 * (r() - 0.5), 3.85, z + r() - 0.5], 0.015, matte, 4);
    b.ball([0x4a5429, 0x5a5c30, 0x3f4a26][i % 3], [x, 3.72, z], [0.42, 0.07, 0.24], matte, [r() * 0.3, r() * 6, r() * 0.3]);
  }
}
