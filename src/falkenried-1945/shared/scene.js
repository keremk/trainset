import { PI, ONE, O, profile, sandbags } from './shapes.js';
import { skins, rubble } from './ruin.js';
import { depot } from './depot.js';

export function place(kit, map) {
  const S = skins(kit, { soot: 0.4, seed: 2 });
  bridges(kit, S);
  depot(kit);
  square(kit, S);
}

function bridges(kit, S) {
  const b = kit.batch('Bridges'), f = kit.finish, stone = 0x8a8272;
  // Stone bridge in the main road, three arches
  const L = 38, X = -57, Z = 1, top = 2.84;
  const half = L / 2, arch = (x, r) => [[x - r, -4.2], ...Array.from({ length: 13 }, (_, i) => { const a = PI - (i / 12) * PI; return [x + Math.cos(a) * r, -0.5 + Math.sin(a) * r * 0.62]; }), [x + r, -4.2]];
  b.stamp([X, 0, Z], 0, () => {
    b.add(profile(kit, [[-half, -4.4], [half, -4.4], [half, top], [-half, top]], 8.4, [arch(-11, 4.2), arch(0, 4.7), arch(11, 4.2)].map((p) => p.map(([x, y]) => [x, Math.max(y, -4.3)]))), stone, O, ONE, S.stone);
    for (const x of [-5.6, 5.6]) for (const s of [-1, 1]) b.cyl(stone, [x, -1.6, s * 4.4], 1.1, 5.4, 'y', S.stone, 8, 0.9);
    b.box(0x5b564f, [0, top + 0.03, 0], [L + 1, 0.08, 7.2], kit.material({ roughness: 0.95, dress: { color: 'diffuseColor.rgb*=.72+.5*kFbm(kPos.xz*.45); vec2 q=kPos.xz*2.; q.x+=.5*mod(floor(q.y),2.); diffuseColor.rgb*=mix(.9,.7+.4*kHash(floor(q)),kSeen(.3));' } }));
    // Parapet, shot away in two places
    for (const s of [-1, 1]) for (let i = 0; i < 38; i++) {
      const x = -half + 0.5 + i, gap = s > 0 ? i > 22 && i < 28 : i > 8 && i < 12;
      if (gap) continue;
      const h = (s > 0 ? Math.min(Math.abs(i - 22), Math.abs(i - 28)) : Math.min(Math.abs(i - 8), Math.abs(i - 12))) < 1 ? 0.5 : 1;
      b.box(stone, [x, top + h / 2, s * 3.95], [1.02, h, 0.45], S.stone);
      if (h === 1) b.box(0x9a9282, [x, top + 1.05, s * 3.95], [1.02, 0.12, 0.6], f.stone);
    }
    // Charges that were never fired
    for (const x of [-5.6, 5.6]) for (let k = 0; k < 3; k++) b.box(0x6f6640, [x - 0.6 + k * 0.6, 1.5, 4.35], [0.5, 0.35, 0.4], f.boards);
    b.pipe(0x1e1c1a, [[-5.6, 1.8, 4.5], [-2, 2.2, 4.4], [2, 2.2, 4.4], [5.6, 1.8, 4.5], [14, 2.6, 4.5], [21, 2.7, 5]], 0.03, f.matte);
  });
  kit.deck({ x: X, z: Z, y: top + 0.07, width: L + 1, depth: 7.2, turn: 0 });

  // Blown steel bridge at the front
  const steel = 0x4a3f38, span = (len) => {
    for (const s of [-1, 1]) {
      const z = s * 2.6;
      for (const y of [0, 2.6]) b.box(steel, [len / 2, y, z], [len, 0.24, 0.22], f.metal);
      const n = Math.round(len / 2.6);
      for (let i = 0; i <= n; i++) {
        const x = (i / n) * len;
        b.box(steel, [x, 1.3, z], [0.16, 2.6, 0.18], f.metal);
        if (i < n) b.rod(steel, [x, i % 2 ? 0 : 2.6, z], [x + len / n, i % 2 ? 2.6 : 0, z], 0.07, f.metal, 5);
      }
    }
    for (let x = 0.3; x < len; x += 0.5) b.box(0x4b3d2e, [x, 0.18, 0], [0.42, 0.12, 5], S.wood, [0, (x * 7) % 1 < 0.2 ? 0.12 : 0, 0]);
  };
  for (const [x, turn] of [[-53.5, 0], [-18.5, PI]]) {
    b.box(stone, [x, 0.4, 85], [4, 5.2, 7.4], S.stone);
    b.box(stone, [x, 3, 88.4], [4, 0.7, 0.4], S.stone); b.box(stone, [x, 3, 81.6], [4, 0.7, 0.4], S.stone);
    b.stamp([x + (turn ? -1.6 : 1.6), 2.6, 85], [0, turn, turn ? -0.31 : -0.42], () => span(turn ? 13 : 11));
  }
  b.stamp([-38, -1.6, 86.4], [0.5, 0.35, 0.12], () => span(7));
  b.box(stone, [-36, -1.6, 85], [2.2, 3, 6.4], S.stone);
}

function square(kit, S) {
  const b = kit.batch('Market square'), f = kit.finish, y = 2.88, r = kit.random(4);
  const cobbles = kit.material({
    roughness: 0.95,
    dress: {
      color: `vec2 q=kPos.xz*2.; q.x+=.5*mod(floor(q.y),2.); vec2 k=fract(q); float e=smoothstep(0.,.16,min(min(k.x,1.-k.x),min(k.y,1.-k.y)));
        diffuseColor.rgb*=mix(.82,(.68+.5*kHash(floor(q)))*(.5+.5*e),kSeen(.3))*(.6+.55*kFbm(kPos.xz*.25));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.1,.075),.7*smoothstep(.5,.68,kFbm(kPos.xz*.4+3.)));`,
    },
  });
  b.box(0x67615a, [36.5, y - 0.1, 9.4], [33, 0.2, 24], cobbles);
  kit.deck({ x: 36.5, z: 9.4, y, width: 33, depth: 24, turn: 0 });
  // Fountain with a headless knight
  b.stamp([30, y, 2], 0, () => {
    for (let i = 0; i < 8; i++) { if (i === 2) continue; b.stamp(O, (i * PI) / 4, () => b.box(0x8a8272, [0, 0.45, 2.5], [2.15, 0.9, 0.4], S.stone)); }
    b.cyl(0x39413c, [0, 0.3, 0], 2.4, 0.1, 'y', f.satin, 8);
    b.cyl(0x8a8272, [0, 1.3, 0], 0.55, 2.6, 'y', S.stone, 8, 0.4);
    b.box(0x8a8272, [0, 2.7, 0], [1.2, 0.25, 1.2], f.stone);
    b.rod(0x7d776a, [0, 2.8, 0], [0, 4.1, 0], 0.32, f.stone, 9); b.rod(0x7d776a, [0.2, 3.9, 0], [0.65, 3.3, 0.3], 0.1, f.stone, 6);
    rubble(kit, b, S, 1.6, 1.9, 1.3, 1, 0.5, 3, 0, 24);
  });
  sandbags(kit, b, [], 1, 1);
  // Lamps, bent and straight
  for (const [x, z, lean] of [[21.5, 19.6, 0], [51.5, 19.6, 0.5], [51.5, -3.6, 0], [44, 20.2, -0.12]]) b.stamp([x, y, z], [0, 0, lean], () => {
    b.cyl(0x23302c, [0, 0.3, 0], 0.16, 0.6, 'y', f.blackIron, 8, 0.1); b.cyl(0x23302c, [0, 2, 0], 0.06, 4, 'y', f.blackIron, 8, 0.045);
    b.box(0x23302c, [0, 4.35, 0], [0.34, 0.5, 0.34], f.blackIron); b.box(0x1a1f1d, [0, 4.66, 0], [0.46, 0.08, 0.46], f.blackIron);
  });
}
