import { PI, ONE, O, profile } from './shapes.js';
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
    // Dressed arch rings on each face, with a projecting crown stone.
    for (const [centre, r] of [[-11, 4.2], [0, 4.7], [11, 4.2]]) {
      const curve = (i, off) => {
        const a = i * PI / 13;
        return [centre + Math.cos(a) * (r + off), -0.5 + Math.sin(a) * (r * 0.62 + off)];
      };
      for (let i = 0; i < 13; i++) {
        const a = i + 0.019, c = i + 0.981, h = i === 6 ? 0.383 : 0.305;
        const block = profile(kit, [curve(a, -0.037), curve(a, h), curve(c, h), curve(c, -0.037)], i === 6 ? 0.35 : 0.208);
        for (const sign of [-1, 1]) b.add(block, [0x938776, 0xa59c88, 0x9a8f81][i % 3],
          [0, 0, sign * 4.224], ONE, f.stone);
      }
    }
    for (const x of [-5.6, 5.6]) for (const s of [-1, 1]) {
      b.cyl(stone, [x, -1.6, s * 4.4], 1.1, 5.4, 'y', S.stone, 8, 0.9);
      kit.turned(b, 0x796f63, [x, 1.1, s * 4.4], [[-0.18, 0.905], [-0.06, 0.986], [0.09, 0.986], [0.503, 0]], 'y', f.stone, 8);
    }
    for (const s of [-1, 1]) b.box(0x736b5b, [0, top - 0.062, s * 4.21], [L, 0.128, 0.22], f.stone);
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
        b.box(0x382f2a, [x, 1.3, z + s * 0.083], [0.217, 2.6, 0.038], f.blackIron);
        for (const y of [0.061, 2.539]) {
          b.box(0x56493c, [x, y, z + s * 0.128], [0.372, 0.32, 0.033], f.satin);
          for (const dx of [-0.116, 0.116]) b.cyl(0x847765, [x + dx, y, z + s * 0.158], 0.029, 0.038, 'z', f.satin, 5);
        }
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
  b.box(0x67615a, [36.5, y - 0.1, 9.4], [35, 0.2, 24], cobbles);
  kit.deck({ x: 36.5, z: 9.4, y, width: 35, depth: 24, turn: 0 });
  // Fountain with a headless knight
  b.stamp([30, y, 2], 0, () => {
    for (let i = 0; i < 8; i++) { if (i === 2) continue; b.stamp(O, (i * PI) / 4, () => b.box(0x8a8272, [0, 0.45, 2.5], [2.15, 0.9, 0.4], S.stone)); }
    b.cyl(0x39413c, [0, 0.3, 0], 2.4, 0.1, 'y', f.satin, 8);
    statue(kit, b);
    rubble(kit, b, S, 1.6, 1.9, 1.3, 1, 0.5, 3, 0, 24);
  });
  // Lamps, bent and straight
  for (const [x, z, lean] of [[21.5, 19.6, 0], [51.5, 19.6, 0.5], [51.5, -3.6, 0], [44, 20.2, -0.12]]) b.stamp([x, y, z], [0, 0, lean], () => {
    kit.turned(b, 0x23302c, O, [[-0.09, 0.2], [0.06, 0.2], [0.14, 0.145], [0.7, 0.121], [0.77, 0.151],
      [0.88, 0.074], [3.74, 0.051], [3.83, 0.112], [4, 0.071], [4.1, 0.214]], 'y', f.blackIron, 9);
    kit.turned(b, 0x222b26, [0, 4.1, 0], [[0.471, 0.25], [0.52, 0.335], [0.676, 0.112], [0.87, 0]], 'y', f.blackIron, 4);
    if (!lean) b.cyl(0xffdf98, [0, 4.34, 0], 0.177, 0.51, 'y', f.warm, 4, 0.242);
    for (let i = 0; i < 4; i++) b.stamp(O, i * PI / 2, () => {
      b.rod(0x232e2e, [0, 4.066, 0.18], [0, 4.607, 0.27], 0.022, f.blackIron, 5);
    });
  });
}

// The broken figure on the well still carries its shield. Cut stone,
// a fluted stem and four tarnished spouts survive below it.
function statue(kit, b) {
  const f = kit.finish, stone = 0x8c8272, shade = 0x655f56, patina = 0x3e5548;
  kit.turned(b, stone, O, [[0.04, 0.95], [0.32, 0.95], [0.41, 0.767], [0.51, 0.783],
    [0.575, 0.51], [1.32, 0.46], [1.48, 0.57], [1.58, 0.57], [1.703, 0.485],
    [2.251, 0.46], [2.331, 0.563], [2.437, 0.54], [2.586, 0.733], [2.705, 0.733],
    [2.721, 0]], 'y', f.stone, 12);
  for (let i = 0; i < 12; i++) b.stamp(O, i * PI / 6, () => {
    b.cyl(stone, [0, 0.95, 0.472], 0.072, 0.841, 'y', f.stone, 7);
    if (i % 3) return;
    b.stone(shade, [0, 1.961, 0.456], [0.201, 0.253, 0.084], f.stone);
    kit.turned(b, patina, [0, 1.91, 0.519], [[0, 0.082], [0.196, 0.054], [0.272, 0.095], [0.32, 0.068],
      [0.318, 0.043]], 'z', f.satin, 10);
    b.cyl(0x1d201c, [0, 1.91, 0.823], 0.044, 0.02, 'z', f.matte, 10);
  });
  b.stamp([0, 2.71, 0], 0.4, () => {
    for (const s of [-1, 1]) {
      b.stone(shade, [s * 0.146, 0.08, 0.062], [0.127, 0.121, 0.216], f.stone);
      b.rod(shade, [s * 0.146, 0.08, 0], [s * 0.119, 0.761, 0.03], 0.116, f.stone, 7);
      b.stone(stone, [s * 0.24, 1.246, 0], [0.169, 0.134, 0.176], f.stone);
      b.rod(shade, [s * 0.246, 1.273, 0], [s * 0.347, 0.94, 0.072], 0.116, f.stone, 7);
    }
    kit.sections(b, stone, [[0.54, 0.3, 0.221], [0.622, 0.32, 0.24], [0.918, 0.225, 0.161],
      [1.114, 0.26, 0.205], [1.293, 0.25, 0.124], [1.39, 0.095, 0.111], [1.405, 0, 0]], 10, f.stone);
    b.cyl(shade, [0, 0.887, 0], 0.231, 0.084, 'y', f.stone, 12);
    b.stamp([0.303, 0.954, 0.29], 0.298, () => {
      b.add(profile(kit, [[-0.282, 0.292], [0.282, 0.292], [0.216, -0.162], [0, -0.397], [-0.216, -0.162]], 0.108),
        patina, O, ONE, f.satin);
      b.box(0x9a8651, [0, 0.02, 0.062], [0.318, 0.142, 0.03], f.satin, [0, 0, -PI / 4]);
    });
  });
}
